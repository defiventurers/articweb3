"""Build a private unsigned AAB using the native kit and the verified APK payload."""
import sys
sys.dont_write_bytecode=True
import argparse, json, subprocess, tempfile, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from build import TOOLS, BASE, check, digest, change
NS='{http://schemas.android.com/apk/res/android}'
APP='antarcticgaming.co.fonso'
def bundle(kit,folder):
    check(digest(kit.read_bytes())==TOOLS,'Unknown native kit')
    report=json.loads((folder/'build.json').read_text())
    apk=folder/'unsigned.apk'
    check(digest(apk.read_bytes())==report['unsignedSha256'] and report['baseSha256']==BASE,'APK input mismatch')
    check((report['version'],report['code'])==('5.12.5',125),'Build version')
    out=folder/'unsigned.aab'
    check(not out.exists(),'AAB already exists')
    with tempfile.TemporaryDirectory() as temp:
        temp=Path(temp)
        with zipfile.ZipFile(kit) as z:
            tool=Path(z.extract('verification-tools/bundletool.jar',temp))
            proto={p.removeprefix('fonso/proto/'):z.read(p) for p in z.namelist()
                   if p.startswith('fonso/proto/') and not p.endswith('/')}
        # The pinned proto uses a single-byte int for versionCode. Match the
        # complete attribute tail, including the resource id and typed value.
        field=b'versionCode"\x00(\x9b\x84\x84\x082\x04:\x020'
        xml=change(proto.pop('AndroidManifest.xml'),field+bytes([121]),field+bytes([125]))
        proto['manifest/AndroidManifest.xml']=change(xml,b'5.12.1',b'5.12.5')
        proto['dex/classes.dex']=proto.pop('classes.dex')
        with zipfile.ZipFile(apk) as z:
            check({n:digest(z.read(n)) for n in z.namelist()}==report['sha256ByFile'],'APK data')
            check(proto['dex/classes.dex']==z.read('classes.dex'),'DEX mismatch')
            assets={n:z.read(n) for n in z.namelist() if n.startswith('assets/')}
        module=temp/'base.zip'
        with zipfile.ZipFile(module,'w') as z:
            for n,f in sorted({**proto,**assets}.items()):
                z.writestr(zipfile.ZipInfo(n),f,compress_type=8)
        def bt(*cmd):
            return subprocess.check_output(['java','-jar',tool,*cmd],text=True)
        aab=temp/'unsigned.aab'
        bt('build-bundle','--modules='+str(module),'--output='+str(aab))
        arg='--bundle='+str(aab)
        bt('validate',arg)
        manifest=bt('dump','manifest',arg,'--module=base')
        root=ET.fromstring(manifest)
        app=root.find('application')
        main=app.find('activity')
        sdk=root.find('uses-sdk')
        check(root.get('package')==APP and root.get(NS+'versionName')=='5.12.5' and root.get(NS+'versionCode')=='125','AAB id')
        check(sdk.get(NS+'minSdkVersion')=='24' and sdk.get(NS+'targetSdkVersion')=='36','AAB SDK')
        check(app.get(NS+'label')=='FONSO' and app.get(NS+'allowBackup')=='false' and app.get(NS+'usesCleartextTraffic')=='false','Security policy')
        check(main.get(NS+'name')=='xyz.arcticdominion.play.MainActivity','Entry point')
        check([d.get(NS+'scheme') for d in main.findall('intent-filter/data') if d.get(NS+'host')=='auth']==[APP],'Callback')
        with zipfile.ZipFile(aab) as z:
            check(z.testzip() is None and z.read('base/dex/classes.dex')==proto['dex/classes.dex'],'Native code')
            check({n[5:]:z.read(n) for n in z.namelist() if n.startswith('base/assets/')}==assets,'Assets')
        (folder/'bundle-manifest.xml').write_text(manifest)
        out.write_bytes(aab.read_bytes())
        print(digest(out.read_bytes()),len(assets),'assets and DEX match')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--kit',type=Path,required=True)
    p.add_argument('--build',type=Path,required=True)
    args=p.parse_args()
    bundle(args.kit,args.build)
