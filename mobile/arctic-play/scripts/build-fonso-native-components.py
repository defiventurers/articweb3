#!/usr/bin/env python3
"""Compile public-source native components for a private APK assembly.
No full package is uploaded, no recovered runtime inputs, no signing.
"""
import argparse, hashlib, json, shutil, subprocess, tempfile, zipfile
from pathlib import Path, PurePosixPath
import xml.etree.ElementTree as ET
MOBILE=Path(__file__).resolve().parents[1]
NS='{http://schemas.android.com/apk/res/android}'
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def run(*args):
    result=subprocess.run([str(x) for x in args],text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if result.returncode:print(result.stdout,flush=True);result.check_returncode()
    return result.stdout
def unpack(src,dst):
    with zipfile.ZipFile(src) as z:
        require(z.testzip() is None,'Corrupt component archive')
        for n in z.namelist():
            require(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts,'Unsafe component')
            if not n.endswith('/') and not n.startswith('META-INF/'):
                require(n=='AndroidManifest.xml' or n in ('resources.arsc','resources.pb') or n.startswith('res/') or n.endswith('.dex'),'Unexpected shell entry '+n)
                t=dst/n;t.parent.mkdir(parents=True,exist_ok=True);t.write_bytes(z.read(n))
def main():
    p=argparse.ArgumentParser()
    for x in ('sdk','jdk','bundletool','output'):p.add_argument('--'+x,type=Path,required=True)
    p.add_argument('--commit',required=True)
    a=p.parse_args();out=a.output.resolve();require(not out.exists(),'Output already exists')
    sdk=a.sdk/'build-tools/36.0.0';platform=a.sdk/'platforms/android-36/android.jar'
    require(sha(a.bundletool)=='a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29','Wrong bundletool')
    app=MOBILE/'android/app/src/main';out.mkdir(parents=True)
    evidence={'commit':a.commit,'kind':'native-source-components-only','containsRecoveredAssets':False,'signed':False,'variants':{}}
    with tempfile.TemporaryDirectory() as td:
        w=Path(td);res=w/'res';shutil.copytree(app/'res',res)
        approved=MOBILE/'art/launcher-current/res'
        if approved.is_dir():shutil.copytree(approved,res,dirs_exist_ok=True)
        for n,h in json.loads((MOBILE/'approved-launcher.json').read_text())['files'].items():
            require(n.startswith('res/') and sha(res/n[4:])==h,'Launcher checksum mismatch '+n)
        compiled=w/'resources.zip';run(sdk/'aapt2','compile','--dir',res,'-o',compiled)
        fonso_manifest=MOBILE/'android/app/src/fonso/AndroidManifest.xml'
        manifest_root=ET.parse(fonso_manifest).getroot()
        fonso_version=manifest_root.get(NS+'versionName')
        fonso_code=int(manifest_root.get(NS+'versionCode'))
        require((fonso_version,fonso_code) in (('5.12.0',120),('5.12.1',121)),'Unreviewed FONSO manifest version')
        for variant,manifest,package,version,code,target,label in (
            ('fonso',fonso_manifest,'antarcticgaming.co.fonso',fonso_version,fonso_code,36,'FONSO'),
            ('legacy-transfer',MOBILE/'android/app/src/legacyTransfer/AndroidManifest.xml','xyz.arcticdominion.play','5.11.5',115,35,'Antarctic Kingdoms')):
            v=w/variant;v.mkdir();generated=v/'generated';generated.mkdir();base=v/'base.apk'
            run(sdk/'aapt2','link','-I',platform,'--manifest',manifest,'--custom-package','xyz.arcticdominion.play','--min-sdk-version','24','--target-sdk-version',target,'--java',generated,'-o',base,compiled)
            cls=v/'classes';cls.mkdir()
            run(a.jdk/'bin/javac','-encoding','UTF-8','-source','8','-target','8','-classpath',platform,'-d',cls,*sorted((app/'java').rglob('*.java')),*sorted(generated.rglob('*.java')))
            jar=v/'classes.jar'
            with zipfile.ZipFile(jar,'w',zipfile.ZIP_DEFLATED) as z:
                for f in sorted(cls.rglob('*.class')):z.write(f,f.relative_to(cls))
            dex=v/'dex';dex.mkdir()
            run(a.jdk/'bin/java','-cp',sdk/'lib/d8.jar','com.android.tools.r8.D8','--lib',platform,'--min-api','24','--output',dex,jar)
            with zipfile.ZipFile(base,'a',zipfile.ZIP_DEFLATED) as z:
                for f in sorted(dex.glob('*.dex')):z.write(f,f.name)
            apk=v/'aligned.apk';run(sdk/'zipalign','-f','-p','4',base,apk)
            badging=run(sdk/'aapt2','dump','badging',apk)
            require("package: name='"+package+"' versionCode='"+str(code)+"' versionName='"+version+"'" in badging,'Package mismatch')
            require("targetSdkVersion:'"+str(target)+"'" in badging and "application-label:'"+label+"'" in badging,'SDK or label mismatch')
            xml=run(sdk/'aapt2','dump','xmltree','--file','AndroidManifest.xml',apk)
            require(package+'.apk' in xml and package+'.postcards' in xml,'Provider mismatch')
            require(('antarcticgaming.co.fonso' if variant=='fonso' else 'arcticplay') in xml,'Callback mismatch')
            run(sdk/'zipalign','-c','-p','4',apk)
            unpack(apk,out/variant/'apk')
            if variant=='fonso':
                proto=v/'proto.apk';run(sdk/'aapt2','convert','--output-format','proto','-o',proto,apk)
                unpack(proto,out/variant/'proto')
                module=v/'base.zip'
                with zipfile.ZipFile(proto) as z,zipfile.ZipFile(module,'w',zipfile.ZIP_DEFLATED) as m:
                    for n in z.namelist():
                        if n.endswith('/') or n.startswith('META-INF/'):continue
                        dest='manifest/AndroidManifest.xml' if n=='AndroidManifest.xml' else 'dex/'+n if n.endswith('.dex') else n
                        m.writestr(dest,z.read(n))
                aab=v/'shell.aab';bt=[a.jdk/'bin/java','-jar',a.bundletool]
                run(*bt,'build-bundle','--modules='+str(module),'--output='+str(aab))
                run(*bt,'validate','--bundle='+str(aab))
                manifest_xml=run(*bt,'dump','manifest','--bundle='+str(aab),'--module=base')
                parsed=ET.fromstring(manifest_xml)
                require(parsed.get('package')==package and parsed.find('uses-sdk').get(NS+'targetSdkVersion')=='36','Proto package mismatch')
            else:manifest_xml=None
            evidence['variants'][variant]={'package':package,'version':version,'code':code,'targetSdk':target,'badging':badging,'apkManifestTree':xml,'protoManifest':manifest_xml}
        # Public Android CLI verification programs only, no platform SDK or signing material.
        tools=out/'verification-tools';tools.mkdir()
        for n in ('aapt2','zipalign'):
            shutil.copy2(sdk/n,tools/n)
        shutil.copy2(sdk/'lib/apksigner.jar',tools/'apksigner.jar')
        shutil.copy2(a.bundletool,tools/'bundletool.jar')
        if (sdk/'NOTICE.txt').is_file():shutil.copy2(sdk/'NOTICE.txt',tools/'android-build-tools-NOTICE.txt')
        if (sdk/'lib64').is_dir():
            for name in ('libc++.so','libc++_shared.so'):
                if (sdk/'lib64'/name).is_file():
                    (tools/'lib64').mkdir(exist_ok=True);shutil.copy2(sdk/'lib64'/name,tools/'lib64'/name)
        evidence['sha256ByFile']={f.relative_to(out).as_posix():sha(f) for f in sorted(out.rglob('*')) if f.is_file()}
        (out/'native-evidence.json').write_text(json.dumps(evidence,indent=2)+'\n')
        print(json.dumps({'commit':a.commit,'variants':{k:{x:v[x] for x in ('package','version','code','targetSdk')} for k,v in evidence['variants'].items()},'componentCount':len(evidence['sha256ByFile']),'nativeEvidenceSha256':sha(out/'native-evidence.json')},indent=2))
if __name__=='__main__':main()
