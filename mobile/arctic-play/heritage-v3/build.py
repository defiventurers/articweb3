"""Private FONSO APK assembly from the signed v5.12.1 release and its native kit."""
import sys
sys.dont_write_bytecode=True
import argparse, hashlib, json, os, struct, subprocess, tempfile, zipfile
from pathlib import Path
from integrate import adapt, check, change, GAMES
BASE='ca97915b2d773cfdc71ba086da25245955d9359995f9c7b5e764190ad22a0476'
TOOLS='13b6ab633fa47d068349c37d988e032f211f03a5a051d0e8daddaeef73c10f40'
CERT='20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37'
digest=lambda b:hashlib.sha256(b).hexdigest()
def axml(data):
    # Same-length name in the string pool. Change only the typed android:versionCode attribute.
    b=bytearray(change(data,'5.12.1'.encode('utf-16le'),'5.12.5'.encode('utf-16le')))
    pos=8; edits=0; u16=lambda i:struct.unpack_from('<H',b,i)[0]; u32=lambda i:struct.unpack_from('<I',b,i)[0]
    while pos<len(b):
        kind,head,sz=struct.unpack_from('<HHI',b,pos)
        check(sz>=head>=8 and pos+sz<=len(b),'Bad XML chunk')
        if kind==0x180: resources=[u32(i) for i in range(pos+head,pos+sz,4)]
        if kind==0x102:
            a=pos+head
            for n in range(u16(a+12)):
                attr=a+u16(a+8)+n*u16(a+10)
                idx=u32(attr+4)
                if idx<len(resources) and resources[idx]==0x0101021b:
                    check(u32(attr+16)==121 and b[attr+15]==16,'Unexpected version code')
                    struct.pack_into('<I',b,attr+16,125);edits+=1
        pos+=sz
    check(edits==1,'Expected one versionCode')
    return bytes(b)
def build(args):
    check(digest(args.base.read_bytes())==BASE and digest(args.kit.read_bytes())==TOOLS,'Wrong base or native kit')
    check(not args.out.exists(),'Use a fresh output directory')
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        with zipfile.ZipFile(args.kit) as z:
            for n in z.namelist():
                if n.startswith('verification-tools/'): z.extract(n,tmp)
        tool=tmp/'verification-tools'
        for n in ['zipalign','aapt2']:(tool/n).chmod(0o700)
        def run(*a):
            return subprocess.check_output(a,env={**os.environ,'LD_LIBRARY_PATH':str(tool/'lib64')},text=True)
        sig=run('java','-jar',tool/'apksigner.jar','verify','--verbose','--print-certs',args.base)
        check(CERT in sig and 'Number of signers: 1' in sig,'Base signer')
        with zipfile.ZipFile(args.base) as z:
            check(z.testzip() is None and len(z.namelist())==len(set(z.namelist())),'Invalid APK')
            files={n:z.read(n) for n in z.namelist() if not n.startswith('META-INF/')}
        before=files.copy()
        adapt(files)
        files['AndroidManifest.xml']=axml(files['AndroidManifest.xml'])
        changed={n for n in before if before[n]!=files[n]}
        check(changed=={'AndroidManifest.xml','assets/app-version.json','assets/app.js','assets/game-assets-sw.js','assets/game-assets.json',GAMES+'games.js',GAMES+'games.css'},'Unexpected changes')
        check(len(files)-len(before)==111,'Additional entries')
        with zipfile.ZipFile(tmp/'input.zip','w') as z:
            for p,v in sorted(files.items()):
                info=zipfile.ZipInfo(p,(1980,1,1,0,0,0));info.external_attr=0o100644<<16
                z.writestr(info,v,compress_type=0 if p=='resources.arsc' else 8,compresslevel=6)
        apk=tmp/'unsigned.apk'
        run(tool/'zipalign','-p','4',tmp/'input.zip',apk)
        run(tool/'zipalign','-c','-p','4',apk)
        with zipfile.ZipFile(apk) as z:
            check(z.testzip() is None and {n:z.read(n) for n in z.namelist()}==files,'Payload mismatch')
        def tree(p):return run(tool/'aapt2','dump','xmltree','--file','AndroidManifest.xml',p)
        check(tree(apk)==tree(args.base).replace('5.12.1','5.12.5').replace('0x0101021b)=121','0x0101021b)=125'),'Unexpected XML change')
        badge=run(tool/'aapt2','dump','badging',apk)
        check(all(n in badge for n in ("name='antarcticgaming.co.fonso' versionCode='125' versionName='5.12.5'","targetSdkVersion:'36'","minSdkVersion:'24'","application-label:'FONSO'")),'Identity check failed')
        report=dict(version='5.12.5',code=125,baseSha256=BASE,unsignedSha256=digest(apk.read_bytes()),existingUnchanged=len(before)-len(changed),changed=sorted(changed),newWebP=111,sha256ByFile={n:digest(v) for n,v in files.items()})
        args.out.mkdir(parents=True)
        (args.out/'unsigned.apk').write_bytes(apk.read_bytes())
        (args.out/'build.json').write_text(json.dumps(report,indent=2)+'\n')
        print(report['unsignedSha256'],report['existingUnchanged'],'unchanged')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for opt in ('base','kit','out'):p.add_argument('--'+opt,type=Path,required=True)
    build(p.parse_args())
