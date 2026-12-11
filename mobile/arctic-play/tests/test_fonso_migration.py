import importlib.util, json, sys, tempfile, unittest
from pathlib import Path
import xml.etree.ElementTree as ET
MOBILE=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('migration_assets',MOBILE/'scripts/prepare-fonso-assets.py')
assets=importlib.util.module_from_spec(spec);spec.loader.exec_module(assets)
sys.path.insert(0,str(MOBILE/'scripts'))
bspec=importlib.util.spec_from_file_location('migration_builder',MOBILE/'scripts/build-fonso-package.py')
builder=importlib.util.module_from_spec(bspec);bspec.loader.exec_module(builder)
NS='{http://schemas.android.com/apk/res/android}'
class MigrationTests(unittest.TestCase):
    def test_manifest_identity_and_exclusive_auth(self):
        old=ET.parse(MOBILE/'android/app/src/main/AndroidManifest.xml').getroot()
        new=ET.parse(MOBILE/'android/app/src/fonso/AndroidManifest.xml').getroot()
        self.assertEqual(old.get('package'),'xyz.arcticdominion.play')
        self.assertEqual(new.get('package'),'antarcticgaming.co.fonso')
        self.assertEqual(new.find('uses-sdk').get(NS+'targetSdkVersion'),'36')
        self.assertEqual(new.find('application').get(NS+'label'),'FONSO')
        oldp={p.get(NS+'authorities') for p in old.findall('application/provider')}
        newp={p.get(NS+'authorities') for p in new.findall('application/provider')}
        self.assertFalse(oldp & newp)
        self.assertTrue(all(p.get(NS+'exported')=='false' for p in new.findall('application/provider')))
        self.assertEqual([(d.get(NS+'scheme'),d.get(NS+'host')) for d in new.findall('application/activity/intent-filter/data') if d.get(NS+'host')=='auth'],[('antarcticgaming.co.fonso','auth')])
        self.assertEqual(new.find('application/activity').get(NS+'name'),'xyz.arcticdominion.play.MainActivity')
    def test_targeted_patch_and_fail_closed(self):
        b=b'const r={packageName:\x60xyz.arcticdominion.play\x60,versionName:\x605.11.2\x60,versionCode:112}; f(\x60/auth/para/start\x60,{data:{challenge,purpose,platform:window.Android?\x60android\x60:\x60web\x60}});'
        patched=assets.patch_app(b)
        self.assertIn(b'android-fonso',patched);self.assertIn(b'antarcticgaming.co.fonso',patched)
        self.assertIn(b'challenge,purpose',patched);self.assertIn(b'versionCode:120',patched)
        with self.assertRaises(ValueError):assets.patch_app(b+b)
        with self.assertRaises(ValueError):assets.patch_app(b.replace(b'/auth/para/start',b'/other'))
    def test_reject_wrong_tree(self):
        with tempfile.TemporaryDirectory() as d:
            src=Path(d)/'in';src.mkdir();(src/'app.js').write_text('wrong')
            out=Path(d)/'out'
            with self.assertRaises(ValueError):assets.prepare(src,out)
            self.assertFalse(out.exists())
    def test_badging_formats_require_exact_identity_sdk_and_label(self):
        valid="package: name='antarcticgaming.co.fonso' versionCode='120' versionName='5.12.0'\nminSdkVersion:'24'\ntargetSdkVersion:'36'\napplication-label:'FONSO'\n"
        builder.verify_badging(valid)
        builder.verify_badging(valid.replace('minSdkVersion','sdkVersion'))
        for invalid in (valid.replace("'36'","'35'"),valid.replace("'24'","'23'"),
                        valid.replace("'FONSO'","'Antarctic Kingdoms'"),
                        valid.replace("antarcticgaming.co.fonso","xyz.arcticdominion.play"),
                        valid+"sdkVersion:'24'\n"):
            with self.assertRaises(ValueError):builder.verify_badging(invalid)
    def test_legacy_release_untouched(self):
        old=json.loads((MOBILE/'release-config.json').read_text())
        self.assertEqual(old['packageName'],'xyz.arcticdominion.play')
        self.assertEqual(old['versionCode'],109)
if __name__=='__main__':unittest.main()
