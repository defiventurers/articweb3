#!/usr/bin/env python3
"""Assemble and verify private unsigned packages from CI-compiled native components and pinned recovered assets."""
import argparse,hashlib,json,os,re,subprocess,tempfile,zipfile,shutil,struct
import xml.etree.ElementTree as ET
from pathlib import Path,PurePosixPath
ROOT=Path(__file__).resolve().parent
NATIVE_COMMIT='07c668fbbd6a7674cde42dd6a491812391a2464d'
NATIVE_ZIP_SHA='175ae513eeaaf3c38a0a4855aa4c0fdeded41006b2552c53d40bee2392379fbb'
NATIVE_EVIDENCE_SHA='5c6bf7c1bbde8afb8702e14c206f4a09337a0f7166dbe040856c0d47c09854d2'
NS='{http://schemas.android.com/apk/res/android}'
CERT='20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37'
BUNDLETOOL='a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29'
CONFIG={'fonso':('antarcticgaming.co.fonso','FONSO','5.12.0',120,36),'legacy-transfer':('xyz.arcticdominion.play','Antarctic Kingdoms','5.11.5',115,35)}
def require(ok,msg):
    if not ok:raise ValueError(msg)
def digest(b):return hashlib.sha256(b).hexdigest()
def fsha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read_files(folder):
    result={}
    for p in sorted(folder.rglob('*')):
        require(not p.is_symlink(),'Symlink rejected')
        if p.is_file():result[p.relative_to(folder).as_posix()]=p.read_bytes()
    return result
def unpack(path,out):
    with zipfile.ZipFile(path) as z:
        require(z.testzip() is None,'Corrupt native component ZIP')
        entries=z.infolist();require(len({x.filename for x in entries})==len(entries),'Duplicate archive entry')
        for e in entries:
            n=e.filename;require(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts and '\\' not in n and e.file_size<=100*1024*1024,'Unsafe entry')
            if not e.is_dir():p=out/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(e))
def run(*args,env=None):
    r=subprocess.run([str(x) for x in args],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,env=env)
    if r.returncode:print(r.stdout,flush=True);r.check_returncode()
    return r.stdout
def deterministic_zip(path,items,apk=False):
    with zipfile.ZipFile(path,'w',allowZip64=False) as z:
        for n,b in sorted(items.items()):
            info=zipfile.ZipInfo(n,(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_STORED if apk and n=='resources.arsc' else zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
            z.writestr(info,b,compresslevel=6)
def parse_badging(text,config):
    package,label,version,code,target=config
    require(re.findall(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'",text,re.M)==[(package,str(code),version)],'APK identity mismatch')
    require(re.findall(r"^(?:minSdkVersion|sdkVersion):'(\d+)'$",text,re.M)==['24'],'APK min SDK mismatch')
    require(re.findall(r"^targetSdkVersion:'(\d+)'$",text,re.M)==[str(target)],'APK target SDK mismatch')
    require(re.findall(r"^application-label:'([^']+)'$",text,re.M)==[label],'APK label mismatch')
def verify_xml(text,config):
    package,label,version,code,target=config;root=ET.fromstring(text);app=root.find('application');sdk=root.find('uses-sdk')
    require(root.get('package')==package and root.get(NS+'versionName')==version and root.get(NS+'versionCode')==str(code),'AAB identity mismatch')
    require(sdk.get(NS+'minSdkVersion')=='24' and sdk.get(NS+'targetSdkVersion')==str(target),'AAB SDK mismatch')
    require(app.get(NS+'label')==label and app.get(NS+'allowBackup')=='false' and app.get(NS+'usesCleartextTraffic')=='false','AAB application policy mismatch')
    require({e.get(NS+'authorities') for e in app.findall('provider')}=={package+'.apk',package+'.postcards'} and all(e.get(NS+'exported')=='false' for e in app.findall('provider')),'AAB provider mismatch')
    activity=app.find('activity');require(activity.get(NS+'name')=='xyz.arcticdominion.play.MainActivity','AAB native class mismatch')
    require([(d.get(NS+'scheme'),d.get(NS+'host')) for d in activity.findall('intent-filter/data') if d.get(NS+'host')=='auth']==[(package,'auth')],'AAB callback mismatch')
def verify_layout(apk):
    with zipfile.ZipFile(apk) as z,apk.open('rb') as f:
        require(z.testzip() is None,'APK CRC mismatch');r=z.getinfo('resources.arsc');require(r.compress_type==zipfile.ZIP_STORED,'Resource table compressed')
        f.seek(r.header_offset);header=f.read(30);n,e=struct.unpack_from('<HH',header,26);offset=r.header_offset+30+n+e;require(offset%4==0,'Resource table misaligned')
        require(not any(n.upper().startswith('META-INF/') and n.upper().endswith(('.RSA','.SF','.DSA','.EC')) for n in z.namelist()),'APK unexpectedly signed')
        return {'resourcesAligned':True,'resourcesUncompressed':True,'zipCRC':True}
def artifact(p):return{'file':p.name,'bytes':p.stat().st_size,'sha256':fsha(p)}
def main():
    p=argparse.ArgumentParser();p.add_argument('--native-zip',type=Path,required=True);p.add_argument('--recovered-apk',type=Path,required=True);p.add_argument('--staged-fonso',type=Path,required=True);p.add_argument('--staged-legacy',type=Path,required=True);p.add_argument('--stage-evidence-fonso',type=Path,required=True);p.add_argument('--stage-evidence-legacy',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    out=a.output.resolve();require(not out.exists(),'Output directory already exists');require(fsha(a.native_zip)==NATIVE_ZIP_SHA,'Native component archive digest mismatch');require(fsha(a.recovered_apk)=='18646292c7053bedbb42920cec20c581454df6e93bd9b7124337777190a0668e','Recovered input mismatch')
    report={'status':'UNSIGNED PRIVATE REVIEW ONLY','nativeCommit':NATIVE_COMMIT,'nativeArchiveSha256':NATIVE_ZIP_SHA,'recoveredApkSha256':fsha(a.recovered_apk),'physicalDeviceTested':False,'liveAuthenticationTested':False,'signed':False,'published':False,'variants':{}}
    with tempfile.TemporaryDirectory(prefix='fonso-private-assembly-') as tmp:
        tmp=Path(tmp);native=tmp/'native';unpack(a.native_zip,native);e=native/'native-evidence.json';require(fsha(e)==NATIVE_EVIDENCE_SHA,'Native evidence mismatch');ev=json.loads(e.read_text());require(ev['commit']==NATIVE_COMMIT and ev['containsRecoveredAssets'] is False,'Unexpected native provenance')
        require({k:digest(b) for k,b in read_files(native).items() if k!='native-evidence.json'}==ev['sha256ByFile'],'Native component integrity mismatch')
        tools=native/'verification-tools';require(fsha(tools/'bundletool.jar')==BUNDLETOOL,'Bundletool mismatch');env={**os.environ,'LD_LIBRARY_PATH':str(tools/'lib64')}
        for n in ('aapt2','zipalign'):(tools/n).chmod(0o755)
        signed=run('java','-jar',tools/'apksigner.jar','verify','--verbose','--print-certs',a.recovered_apk)
        require('Verified using v2 scheme (APK Signature Scheme v2): true' in signed and 'Verified using v3 scheme (APK Signature Scheme v3): true' in signed and 'Signer #1 certificate SHA-256 digest: '+CERT in signed and 'Number of signers: 1' in signed,'Recovered release signer mismatch');report['recoveredSignatureVerified']=True;report['originalCertificateSha256']=CERT
        generated=tmp/'delivery';generated.mkdir()
        for variant,assets,stage_file in (('fonso',a.staged_fonso,a.stage_evidence_fonso),('legacy-transfer',a.staged_legacy,a.stage_evidence_legacy)):
            conf=CONFIG[variant];package,label,version,code,target=conf;stage=json.loads(stage_file.read_text());require(stage['variant']==variant and stage['inputApkSha256']==report['recoveredApkSha256'],'Wrong staged evidence')
            web=read_files(assets);require({k:digest(b) for k,b in web.items()}==stage['sha256ByAsset'],'Staged asset digest mismatch')
            shell=read_files(native/variant/'apk');require(all(not n.startswith('assets/') for n in shell),'Native component contains unexpected assets')
            files={**shell,**{'assets/'+n:b for n,b in web.items()}};base=tmp/(variant+'-unaligned.apk');deterministic_zip(base,files,apk=True)
            name='FONSO-v5.12.0-unsigned.apk' if variant=='fonso' else 'AntarcticKingdoms-v5.11.5-local-transfer-unsigned.apk';apk=generated/name
            run(tools/'zipalign','-f','-p','4',base,apk,env=env);run(tools/'zipalign','-c','-p','4',apk,env=env)
            layout=verify_layout(apk);badging=run(tools/'aapt2','dump','badging',apk,env=env);parse_badging(badging,conf)
            xml=run(tools/'aapt2','dump','xmltree','--file','AndroidManifest.xml',apk,env=env)
            require(xml==ev['variants'][variant]['apkManifestTree'],'Actual APK manifest differs from official compiled shell')
            with zipfile.ZipFile(apk) as z:
                require({n:z.read(n) for n in z.namelist() if not n.endswith('/')}==files,'Actual APK payload mismatch')
            info={'package':package,'label':label,'versionName':version,'versionCode':code,'targetSdk':target,'minSdk':24,'apk':artifact(apk),'apkManifestVerified':True,'apkBadging':badging,'apkManifestTree':xml,'layout':layout,'retainedRuntime':{k:v for k,v in stage.items() if k!='sha256ByAsset'}}
            if variant=='fonso':
                proto=read_files(native/'fonso'/'proto');module={('manifest/AndroidManifest.xml' if n=='AndroidManifest.xml' else 'dex/'+n if n.endswith('.dex') else n):b for n,b in proto.items()};require('resources.pb' in module and 'dex/classes.dex' in module,'Invalid protobuf module')
                module.update({'assets/'+n:b for n,b in web.items()});mod=tmp/'base.zip';deterministic_zip(mod,module)
                bundle=generated/'FONSO-v5.12.0-unsigned.aab';bt=['java','-jar',tools/'bundletool.jar'];run(*bt,'build-bundle','--modules='+str(mod),'--output='+str(bundle));run(*bt,'validate','--bundle='+str(bundle));manifest=run(*bt,'dump','manifest','--bundle='+str(bundle),'--module=base');verify_xml(manifest,conf)
                with zipfile.ZipFile(bundle) as z:
                    require(z.testzip() is None,'AAB CRC mismatch');require(not any(n.upper().startswith('META-INF/') and n.upper().endswith(('.RSA','.SF','.DSA','.EC')) for n in z.namelist()),'AAB unexpectedly signed')
                    require({n[12:]:z.read(n) for n in z.namelist() if n.startswith('base/assets/') and not n.endswith('/')}==web,'AAB assets differ from APK')
                    require(z.read('base/dex/classes.dex')==shell['classes.dex'],'AAB dex differs from APK')
                info.update(aab=artifact(bundle),aabManifestVerified=True,bundletoolValidated=True,aabManifest=manifest)
            report['variants'][variant]=info;print(json.dumps({k:v for k,v in info.items() if k not in ('apkBadging','apkManifestTree','aabManifest')},indent=2),flush=True)
        (generated/'FONSO-build-evidence.json').write_text(json.dumps(report,indent=2)+'\n');out.mkdir(parents=True)
        for p in generated.iterdir():shutil.copyfile(p,out/p.name)
    print('Private unsigned APK/AAB verification passed; no signing or publication.')
if __name__=='__main__':main()
