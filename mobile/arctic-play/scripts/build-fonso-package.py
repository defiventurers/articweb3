#!/usr/bin/env python3
"""Unsigned APK + AAB review only. Never signs, installs, publishes or overwrites inputs."""
import argparse, hashlib, importlib.util, json, re, shutil, subprocess, tempfile, zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
from apk_layout import verify_apk_layout

MOBILE=Path(__file__).resolve().parents[1]
SPEC=importlib.util.spec_from_file_location('migration_assets',Path(__file__).with_name('prepare-fonso-assets.py'))
ASSETS=importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ASSETS)
C=ASSETS.CONFIG
NS='{http://schemas.android.com/apk/res/android}'
CERT='20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37'
BUNDLETOOL_SHA='a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29'

def digest(p):
    with p.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()
def require(ok,message): ASSETS.require(ok,message)
def run(*args):
    try:
        return subprocess.check_output([str(x) for x in args],stderr=subprocess.STDOUT,text=True)
    except subprocess.CalledProcessError as error:
        # Every command in this unsigned-only builder uses public tools and inputs.
        print(error.output, flush=True)
        raise
def verify_manifest(root):
    require(root.attrib['package']==C['packageName'],'Manifest package mismatch')
    require(root.get(NS+'versionName')==C['versionName'] and int(root.get(NS+'versionCode'))==C['versionCode'],'Version mismatch')
    sdk=root.find('uses-sdk')
    require(int(sdk.get(NS+'minSdkVersion'))==C['minSdk'] and int(sdk.get(NS+'targetSdkVersion'))==C['targetSdk'],'SDK mismatch')
    app=root.find('application')
    require(app.get(NS+'label')=='FONSO' and app.get(NS+'allowBackup')=='false','App label or backup policy differs')
    require({x.get(NS+'authorities') for x in app.findall('provider')}=={C['packageName']+'.apk',C['packageName']+'.postcards'},'Provider identity differs')
    require(all(x.get(NS+'exported')=='false' for x in app.findall('provider')),'Provider must not be exported')
    activity=app.find('activity')
    require(activity.get(NS+'name')==C['namespace']+'.MainActivity','Native activity namespace differs')
    require([(x.get(NS+'scheme'),x.get(NS+'host')) for x in activity.findall('intent-filter/data') if x.get(NS+'host')=='auth']==[(C['packageName'],'auth')],'Authentication callback collision')
def verify_badging(badging):
    require(re.findall(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'",badging,re.M)==[(C['packageName'],str(C['versionCode']),C['versionName'])],'APK identity mismatch')
    # Official aapt2 outputs differ in the minimum SDK field name across versions.
    # Check the complete, unique values rather than substring matches.
    require(re.findall(r"^(?:minSdkVersion|sdkVersion):'(\d+)'$",badging,re.M)==[str(C['minSdk'])],'APK minimum SDK mismatch')
    require(re.findall(r"^targetSdkVersion:'(\d+)'$",badging,re.M)==[str(C['targetSdk'])],'APK target SDK mismatch')
    require(re.findall(r"^application-label:'([^']*)'$",badging,re.M)==[C['appName']],'APK application label mismatch')
def verify_apk(apk,tools,expected):
    badging=run(tools/'aapt2','dump','badging',apk)
    try:
        verify_badging(badging)
    except ValueError:
        print(badging,flush=True)
        raise
    tree=run(tools/'aapt2','dump','xmltree','--file','AndroidManifest.xml',apk)
    for value in (C['packageName']+'.apk',C['packageName']+'.postcards',C['namespace']+'.MainActivity'):
        require(value in tree,'APK manifest missing '+value)
    run(tools/'zipalign','-c','-p','4',apk)
    verify_apk_layout(apk)
    with zipfile.ZipFile(apk) as z:
        require(z.testzip() is None,'Corrupt APK')
        actual={n[7:]:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist() if n.startswith('assets/') and not n.endswith('/')}
        require(actual==expected,'APK runtime payload mismatch')
        require(not any(n.upper().startswith('META-INF/') and n.upper().endswith(('.RSA','.SF','.DSA','.EC')) for n in z.namelist()),'Unexpected signing metadata')
    return badging,tree
def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('retained-assets','sdk','jdk','bundletool','output'): p.add_argument('--'+name,required=True,type=Path)
    a=p.parse_args()
    out=a.output.resolve()
    require(not out.exists(),'Output must be new; refuse overwrite')
    require(MOBILE.parent.parent not in out.parents,'Keep held package outputs outside the repository')
    tools=a.sdk.resolve()/'build-tools/36.0.0'
    platform=a.sdk.resolve()/'platforms/android-36/android.jar'
    for f in (tools/'aapt2',tools/'zipalign',tools/'lib/d8.jar',platform,a.jdk/'bin/javac',a.jdk/'bin/java',a.bundletool):
        require(f.is_file(),'Missing exact tool: '+str(f))
    require(digest(a.bundletool)==BUNDLETOOL_SHA,'Bundletool 1.18.3 checksum mismatch')
    app=MOBILE/'android/app/src/main'
    manifest=MOBILE/'android/app/src/fonso/AndroidManifest.xml'
    verify_manifest(ET.parse(manifest).getroot())
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='fonso-review-',dir=out.parent) as tmp:
        w=Path(tmp)
        evidence=ASSETS.prepare(a.retained_assets,w/'assets')
        res=w/'res';shutil.copytree(app/'res',res)
        approved=MOBILE/'art/launcher-current/res'
        if approved.is_dir():shutil.copytree(approved,res,dirs_exist_ok=True)
        for relative,sha in json.loads((MOBILE/'approved-launcher.json').read_text())['files'].items():
            require(relative.startswith('res/') and digest(res/relative[4:])==sha,'Approved launcher differs: '+relative)
        generated=w/'generated';generated.mkdir()
        compiled=w/'resources.zip'
        run(tools/'aapt2','compile','--dir',res,'-o',compiled)
        base=w/'base.apk'
        run(tools/'aapt2','link','-I',platform,'--manifest',manifest,'--custom-package',C['namespace'],'--min-sdk-version','24','--target-sdk-version','36','--java',generated,'-A',w/'assets','-o',base,compiled)
        classes=w/'classes';classes.mkdir()
        sources=sorted((app/'java').rglob('*.java'))+sorted(generated.rglob('*.java'))
        run(a.jdk/'bin/javac','-encoding','UTF-8','-source','8','-target','8','-classpath',platform,'-d',classes,*sources)
        jar=w/'classes.jar'
        with zipfile.ZipFile(jar,'w',zipfile.ZIP_DEFLATED) as z:
            for f in sorted(classes.rglob('*.class')):z.write(f,f.relative_to(classes))
        dex=w/'dex';dex.mkdir()
        run(a.jdk/'bin/java','-cp',tools/'lib/d8.jar','com.android.tools.r8.D8','--lib',platform,'--min-api','24','--output',dex,jar)
        with zipfile.ZipFile(base,'a',zipfile.ZIP_DEFLATED) as z:
            for f in sorted(dex.glob('*.dex')):z.write(f,f.name)
        apk=w/('FONSO-v'+C['versionName']+'-unsigned.apk')
        run(tools/'zipalign','-f','-p','4',base,apk)
        badging,xmltree=verify_apk(apk,tools,evidence['sha256ByAsset'])
        proto=w/'proto.apk'
        run(tools/'aapt2','convert','--output-format','proto','-o',proto,apk)
        module=w/'base.zip'
        with zipfile.ZipFile(proto) as z,zipfile.ZipFile(module,'w',zipfile.ZIP_DEFLATED) as m:
            for name in z.namelist():
                if name.endswith('/') or name.startswith('META-INF/'):continue
                require(name!='resources.arsc','Expected protobuf resources')
                dest='manifest/AndroidManifest.xml' if name=='AndroidManifest.xml' else 'dex/'+name if name.endswith('.dex') else name
                m.writestr(dest,z.read(name))
        aab=w/('FONSO-v'+C['versionName']+'-unsigned.aab')
        bt=[a.jdk/'bin/java','-jar',a.bundletool.resolve()]
        run(*bt,'build-bundle','--modules='+str(module),'--output='+str(aab))
        run(*bt,'validate','--bundle='+str(aab))
        xml=run(*bt,'dump','manifest','--bundle='+str(aab),'--module=base')
        verify_manifest(ET.fromstring(xml))
        with zipfile.ZipFile(aab) as bundle,zipfile.ZipFile(apk) as z:
            require(bundle.testzip() is None,'Corrupt bundle')
            require(not any(n.upper().startswith('META-INF/') and n.upper().endswith(('.RSA','.SF','.DSA','.EC')) for n in bundle.namelist()),'Unexpected bundle signature')
            for n in z.namelist():
                if n.endswith('/'):continue
                if n.startswith('assets/') or n.endswith('.dex'):
                    dest='base/dex/'+n if n.endswith('.dex') else 'base/'+n
                    require(z.read(n)==bundle.read(dest),'APK/AAB runtime mismatch: '+n)
        report={'status':'UNSIGNED PROVISIONAL REVIEW ONLY','package':C['packageName'],'versionName':C['versionName'],'versionCode':C['versionCode'],'targetSdk':36,'nativeSourceRebuilt':True,'retainedRuntime':{k:v for k,v in evidence.items() if k!='sha256ByAsset'},'apk':{'file':apk.name,'sha256':digest(apk),'bytes':apk.stat().st_size},'aab':{'file':aab.name,'sha256':digest(aab),'bytes':aab.stat().st_size},'apkBadging':badging,'apkManifestTree':xmltree,'aabManifest':xml,'bundletoolValidated':True,'expectedOriginalCertificateSha256':CERT,'signed':False,'deviceTested':False,'liveAuthTested':False,'playSubmitted':False,'provenanceNote':'Rebuilt native shell is not byte-identical to the retained signed APK. Later v5.11.4 reference unavailable; founder acceptance required.'}
        out.mkdir()
        for f in (apk,aab):shutil.copyfile(f,out/f.name)
        (out/'migration-build-evidence.json').write_text(json.dumps(report,indent=2)+'\n')
        print(json.dumps(report,indent=2))
if __name__=='__main__':main()
