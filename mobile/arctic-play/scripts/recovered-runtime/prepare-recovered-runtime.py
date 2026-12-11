#!/usr/bin/env python3
"""Stage the exact recovered v5.11.4 assets, preserving all artwork and rule workers."""
import argparse,hashlib,json,re,shutil,zipfile
from pathlib import Path,PurePosixPath
ROOT=Path(__file__).resolve().parent
APK_SHA='18646292c7053bedbb42920cec20c581454df6e93bd9b7124337777190a0668e'
TREE_SHA='d307a60673c39a82a69e05687976a3be96b59d8ddbda4efa40a16933a28ab3d9'
APP_SHA='89f338f13f10a830b93f2091d5b39bb897cfe4ee8725d5afa82554a7e9168ca5'
OLD='xyz.arcticdominion.play'; NEW='antarcticgaming.co.fonso'

def sha(data):return hashlib.sha256(data).hexdigest()
def file_sha(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def need(ok,msg):
    if not ok:raise ValueError(msg)
def one(text,old,new):
    need(text.count(old)==1,'Unexpected retained literal: '+old[:110]);return text.replace(old,new,1)
def tree(records):return sha(''.join(k+'\0'+v+'\n' for k,v in sorted(records.items())).encode())
def stage(apk,out,variant):
    apk,out=Path(apk).resolve(),Path(out).resolve();need(apk.is_file() and file_sha(apk)==APK_SHA,'Incorrect recovered signed v5.11.4 APK')
    need(not out.exists(),'Refuse to overwrite staged runtime');need(variant in ('fonso','legacy-transfer'),'Unknown variant')
    fonso=variant=='fonso';version,code,package=('5.12.0',120,NEW) if fonso else ('5.11.5',115,OLD)
    with zipfile.ZipFile(apk) as z:
        entries=z.infolist();names=[x.filename for x in entries];need(len(names)==len(set(names)) and z.testzip() is None,'Damaged APK')
        for n in names:need(not PurePosixPath(n).is_absolute() and '..' not in PurePosixPath(n).parts and '\\' not in n,'Unsafe APK path')
        original={x.filename[7:]:z.read(x) for x in entries if x.filename.startswith('assets/') and not x.is_dir()}
    before={k:sha(v) for k,v in original.items()};need(len(before)==472 and tree(before)==TREE_SHA and before['app.js']==APP_SHA,'Recovered asset provenance mismatch')
    files=dict(original);app=files['app.js'].decode()
    app=one(app,'var Av={packageName:`xyz.arcticdominion.play`,versionName:`5.11.4`,versionCode:114,distribution:`direct-apk`}',f'var Av={{packageName:`{package}`,versionName:`{version}`,versionCode:{code},distribution:`'+('google-play-review' if fonso else 'direct-apk')+'`}')
    app=one(app,'function B_(e,t){','window.FonsoLocalTransfer?.setEngine({initial:(id,team,profile)=>F_(id,id===`dominion`?{teamMode:team,rulesProfile:profile===`retained-legacy`?undefined:profile}:{}),legal:R_,apply:(id,state,action,roll)=>z_(id,state,action,roll?{roll:{values:roll}}:{}),finished:I_,seats:id=>$(id).seats});function B_(e,t){')
    if fonso:
        app=one(app,'platform:window.Android?`android`:`web`','platform:window.Android?`android-fonso`:`web`')
        app=one(app,'if(window.Android){if(typeof window.Android.openAuth!=`function`)','if(window.Android){if(i.searchParams.get(`client`)!==`fonso`||i.searchParams.get(`provider`)!==`para`)throw Error(`FONSO sign-in requires the compatible account service. Your original account is unchanged.`);if(typeof window.Android.openAuth!=`function`)')
        app=one(app,'s=!!globalThis.window?.Android,c=(0,d.useRef)(t)','s=!!globalThis.window?.Android&&Av.distribution!==`google-play-review`,c=(0,d.useRef)(t)')
        # Disable only the legacy update feed for the separate Play-managed package. Preserve legacy enforcement.
        app=one(app,'function zv({onRelease:e}={}){','function zv({onRelease:e}={}){if(Av.distribution===`google-play-review`)return d.createElement(`div`,{className:`app-updates`},d.createElement(`div`,{className:`update-status`},d.createElement(`h3`,null,`FONSO ${Av.versionName}`),d.createElement(`p`,null,`Google Play manages updates for this application. The old Antarctic Kingdoms APK is a separate installation.`)),d.createElement(`button`,{className:`primary full`,onClick:()=>window.Android?.openPlayListing?.()},`Open Google Play`),d.createElement(`button`,{className:`secondary full`,onClick:()=>window.FonsoLocalTransfer?.import()},`Restore local saves`),d.createElement(`p`,{className:`update-install-help`},`Sign in with your existing account to restore your wallet and collectibles. A local transfer does not copy credentials or online rooms.`));')
        app=one(app,'async function At(e,{method:t=`GET`,data:n,auth:r=!0,token:i=Tt.session?.session,timeoutMs:a=15e3}={}){','async function At(e,{method:t=`GET`,data:n,auth:r=!0,token:i=Tt.session?.session,timeoutMs:a=15e3}={}){if(t===`POST`&&[`/checkout`,`/access/checkout`].includes(e))throw Error(`Purchases are not available in this Google Play review build. Existing account access is preserved.`);')
        # Imported local games are replay-validated but cannot grant progression or duplicate completion credit.
        app=one(app,'if(!K||!q||!dn)return;let e=ln?`room:`+U.roomCode:Be?.matchId?`local:`+Be.matchId:null;','if(!K||!q||!dn||(!ln&&Be?.migratedLocal===true))return;let e=ln?`room:`+U.roomCode:Be?.matchId?`local:`+Be.matchId:null;')
        app=one(app,'history:[],actionLog:[],progressEligible:Be.mode===`bots`,guide:!1','history:[],actionLog:[],progressEligible:Be.mode===`bots`,migratedLocal:false,guide:!1')
    else:
        # Existing update page is the entry point for a deliberately minimal legacy migration companion.
        app=one(app,'className:`app-updates`,children:[/* @__PURE__ */ (0,x.jsxs)(`div`,{className:`update-status ${n}`','className:`app-updates`,children:[d.createElement(`button`,{className:`primary full`,onClick:()=>window.FonsoLocalTransfer?.export()},`Export local saves for FONSO`),/* @__PURE__ */ (0,x.jsxs)(`div`,{className:`update-status ${n}`')
    files['app.js']=app.encode()
    html=files['index.html'].decode();html=one(html,'<script src="app.js"></script>','<script src="local-transfer.js"></script><script src="app.js"></script>')
    if fonso:
        html=one(html,'<title>Antarctic Kingdoms</title>','<title>FONSO</title>');html=one(html,'Opening Antarctic Kingdoms…','Opening FONSO…')
    files['index.html']=html.encode();files['local-transfer.js']=(ROOT/'local-transfer.js').read_bytes()
    metadata=json.loads(files['app-version.json']);need(metadata['version']=='5.11.4' and metadata['versionCode']==114,'Unexpected metadata');metadata.update(version=version,versionCode=code,packageName=package);files['app-version.json']=json.dumps(metadata,separators=(',',':')).encode()
    cache=files['game-assets-sw.js'].decode();cache=one(cache,'ak-public-game-art-bundled-5.11.4','ak-public-game-art-bundled-'+version+('-fonso' if fonso else '-local-transfer'));files['game-assets-sw.js']=cache.encode()
    if fonso:
        web=json.loads(files['manifest.webmanifest']);web.update(name='FONSO',short_name='FONSO');files['manifest.webmanifest']=json.dumps(web,separators=(',',':')).encode()
    preload=json.loads(files['game-assets.json']);need(preload['version']=='5.11.4','Unexpected asset metadata');preload['version']=version
    seen=set()
    for item in preload['assets']:
        name=item['url'];need(name in files and name not in seen and name!='game-assets.json','Invalid preload URL');seen.add(name);item['bytes']=len(files[name])
    # Include the exact approved Games v3 payload in the packaged preload inventory.
    for name in sorted(files):
        if (name.startswith('games-v3/') or name=='local-transfer.js') and name not in seen:preload['assets'].append({'url':name,'bytes':len(files[name])});seen.add(name)
    files['game-assets.json']=json.dumps(preload,separators=(',',':')).encode()
    after={k:sha(v) for k,v in files.items()};changed=sorted(k for k in before if before[k]!=after[k]);allowed={'app.js','index.html','app-version.json','game-assets-sw.js','game-assets.json'}|({'manifest.webmanifest'} if fonso else set())
    need(set(changed)==allowed and set(after)-set(before)=={'local-transfer.js'},'Unintended recovered payload change')
    need(all(before[k]==after[k] for k in before if k.startswith('games-v3/') or k.endswith(('.webp','.png','.jpg','.svg')) or k in ('bot.js','learn.js','fair-worker.js','verifier.js')),'Artwork or rules worker changed')
    try:
        out.mkdir(parents=True)
        for n,b in files.items():f=out/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
    except BaseException:
        if out.exists():shutil.rmtree(out)
        raise
    return {'variant':variant,'inputApkSha256':APK_SHA,'inputAssetTreeSha256':TREE_SHA,'outputAssetTreeSha256':tree(after),'inputAssets':len(before),'outputAssets':len(after),'changed':changed,'added':['local-transfer.js'],'sha256ByAsset':after}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--apk',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--variant',choices=['fonso','legacy-transfer'],required=True);a=p.parse_args();print(json.dumps(stage(a.apk,a.output,a.variant),indent=2))
