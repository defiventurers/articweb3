#!/usr/bin/env python3
"""Stage the pinned 5.11.2 web payload for a separate, unsigned FONSO review."""
import argparse, hashlib, json, re, shutil
from pathlib import Path

MOBILE = Path(__file__).resolve().parents[1]
CONFIG = json.loads((MOBILE / 'release-config.fonso.json').read_text())
OLD = 'xyz.arcticdominion.play'
NEW = CONFIG['packageName']
VERSION = CONFIG['versionName']
CODE = CONFIG['versionCode']

def require(ok, message):
    if not ok:
        raise ValueError(message)

def records(folder):
    require(folder.is_dir() and not folder.is_symlink(), 'Expected asset directory')
    out = {}
    for item in folder.rglob('*'):
        require(not item.is_symlink(), 'Symlink in asset directory')
        if item.is_file():
            out[item.relative_to(folder).as_posix()] = hashlib.sha256(item.read_bytes()).hexdigest()
    return out

def tree_hash(items):
    return hashlib.sha256(''.join(n+'\0'+d+'\n' for n,d in sorted(items.items())).encode()).hexdigest()

def replace_one(data, old, new):
    require(data.count(old) == 1, 'Retained literal absent or ambiguous: '+repr(old))
    return data.replace(old,new,1)

def patch_app(data):
    data = replace_one(data,b'versionName:\x605.11.2\x60,versionCode:112',f'versionName:\x60{VERSION}\x60,versionCode:{CODE}'.encode())
    # Restrict identity replacement to the release config property, never the Java namespace or arbitrary text.
    identity = rb'(packageName\s*:\s*)([\x22\x27\x60])xyz\.arcticdominion\.play\2'
    data, count = re.subn(identity, lambda m:m[1]+m[2]+NEW.encode()+m[2], data)
    require(count == 1, 'Expected one retained package metadata property')
    # Scope auth edit to the exact Para start call; the PKCE verifier, challenge, account and wallet paths stay intact.
    pattern = rb'(/auth/para/start.{0,500}?platform\s*:\s*window\.Android\s*\?\s*)([\x22\x27\x60])android\2(\s*:\s*[\x22\x27\x60]web[\x22\x27\x60])'
    data, count = re.subn(pattern, lambda m:m[1]+m[2]+b'android-fonso'+m[2]+m[3], data, flags=re.S)
    require(count == 1, 'Expected one retained Para Android routing expression; inspect pinned bundle before proceeding')
    return data

def prepare(source, output):
    source,output=Path(source).resolve(),Path(output).resolve()
    require(not output.exists() and source not in output.parents and output not in source.parents,'Use a fresh separate output')
    before=records(source)
    require(len(before)==428 and tree_hash(before)==CONFIG['retainedAssetTreeSha256'],'Wrong retained asset tree; refuse source substitution')
    try:
        shutil.copytree(source,output)
        app=output/'app.js'
        app.write_bytes(patch_app(app.read_bytes()))
        metadata=output/'app-version.json'
        value=json.loads(metadata.read_text())
        require(value['version']=='5.11.2' and value['versionCode']==112,'Unexpected retained metadata')
        value.update(version=VERSION,versionCode=CODE,packageName=NEW)
        metadata.write_text(json.dumps(value))
        cache=output/'game-assets-sw.js'
        cache.write_bytes(replace_one(cache.read_bytes(),b'ak-public-game-art-bundled-5.11.2',('ak-public-game-art-bundled-fonso-'+VERSION).encode()))
        manifest=output/'manifest.webmanifest'
        value=json.loads(manifest.read_text())
        value.update(name='FONSO',short_name='FONSO')
        manifest.write_text(json.dumps(value))
        preload=output/'game-assets.json'
        value=json.loads(preload.read_text())
        require(value['version']=='5.11.2','Unexpected preload version')
        value['version']=VERSION
        for item in value['assets']:
            url=item['url']
            require(url in before and url!='game-assets.json','Unexpected preload path')
            item['bytes']=(output/url).stat().st_size
        preload.write_text(json.dumps(value))
        after=records(output)
        changed={n for n in before if before[n]!=after.get(n)}
        require(before.keys()==after.keys() and changed=={'app.js','app-version.json','game-assets-sw.js','game-assets.json','manifest.webmanifest'},'Unexpected retained payload changes')
        require(records(source)==before,'Original assets changed')
        return {'inputTreeSha256':tree_hash(before),'outputTreeSha256':tree_hash(after),'assetCount':len(after),'changedAssets':sorted(changed),'sha256ByAsset':after}
    except BaseException:
        if output.is_dir(): shutil.rmtree(output)
        raise

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',required=True,type=Path)
    parser.add_argument('--output',required=True,type=Path)
    a=parser.parse_args()
    print(json.dumps(prepare(a.source,a.output),indent=2))
