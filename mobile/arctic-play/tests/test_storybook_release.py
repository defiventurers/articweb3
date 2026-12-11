"""Key-free release-package regressions; synthetic fixtures cannot be released."""
from contextlib import contextmanager
from pathlib import Path
import hashlib
import importlib.util
import json
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import test_retained_apks as retained_fixtures

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
SCRIPT = SCRIPTS / 'prepare-storybook-release.py'
SPEC = importlib.util.spec_from_file_location('prepare_storybook_release', SCRIPT)
RELEASE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RELEASE)

OLD_LITERAL = b'versionName:`5.11.1`,versionCode:111'
NEW_LITERAL = b'versionName:`5.11.2`,versionCode:112'
OLD_CACHE = b'ak-public-game-art-bundled-5.11.1'
NEW_CACHE = b'ak-public-game-art-bundled-5.11.2'
EXPECTED_CHANGES = {'AndroidManifest.xml', 'assets/app.js', 'assets/app.css',
                    'assets/app-version.json', 'assets/game-assets.json',
                    'assets/game-assets-sw.js'}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def fixture_payload():
    correction = b'.app[data-tab="games"] .sb-games { color: #f2ead3; }\n'
    files = {
        'AndroidManifest.xml': retained_fixtures.manifest('5.11.1', 111),
        'resources.arsc': b'unchanged resource table',
        'classes.dex': b'unchanged native shell and save bridge',
        'assets/app.js': b'const release={' + OLD_LITERAL + b'}; OriginalRulesAndSave();',
        'assets/app.css': b'.home { color: white; } .sb-games { color: darkblue; }',
        'assets/app-version.json': json.dumps({'version': '5.11.1', 'versionCode': 111,
                                               'capabilities': ['existing-save', 'para-return']}).encode(),
        'assets/game-assets-sw.js': b'const CACHE="' + OLD_CACHE + b'"; OriginalServiceWorker();',
        'assets/bot.js': b'unchanged bot legal moves',
        'assets/learn.js': b'unchanged learning moves',
        'assets/fair-worker.js': b'unchanged current authority and historical hold',
        'assets/art/approved.webp': b'unchanged approved artwork',
    }
    preload = [{'url': path[7:], 'bytes': len(files[path]), 'group': 'retained'}
               for path in ['assets/art/approved.webp', 'assets/app.js', 'assets/app.css',
                            'assets/app-version.json', 'assets/game-assets-sw.js']]
    files['assets/game-assets.json'] = json.dumps({'version': '5.11.1', 'assets': preload,
                                                  'label': 'preserve this field'}).encode()
    return files, correction


def release_badging():
    return ("package: name='xyz.arcticdominion.play' versionCode='112' versionName='5.11.2'\n"
            "minSdkVersion:'24'\ntargetSdkVersion:'35'\n"
            "uses-permission: name='android.permission.INTERNET'\n")


class StorybookReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.review, self.correction = fixture_payload()

    @contextmanager
    def fixture_pins(self):
        """Only permit these synthetic assets inside the current unit test."""
        with patch.multiple(RELEASE,
                            REVIEW_JS_SHA256=sha(self.review['assets/app.js']),
                            REVIEW_CSS_SHA256=sha(self.review['assets/app.css']),
                            CORRECTION_SHA256=sha(self.correction),
                            CANDIDATE_CSS_SHA256=sha(self.review['assets/app.css'] + b'\n' + self.correction)):
            yield

    def candidate(self):
        with self.fixture_pins():
            return RELEASE.expected_payload(self.review, self.correction)

    def test_manifest_changes_only_the_two_existing_release_values(self):
        original = self.review['AndroidManifest.xml']
        candidate = RELEASE.release_manifest(original)
        self.assertEqual(candidate, retained_fixtures.manifest('5.11.2', 112))
        self.assertEqual(len(candidate), len(original))
        self.assertEqual(original, retained_fixtures.manifest('5.11.1', 111))

    def test_manifest_rejects_wrong_version_duplicate_fields_and_invalid_structure(self):
        valid = self.review['AndroidManifest.xml']
        corrupt_header = bytearray(valid)
        struct.pack_into('<I', corrupt_header, 4, len(valid) + 4)
        for value in [b'<manifest/>', valid[:-1], bytes(corrupt_header),
                      retained_fixtures.manifest('5.10.2', 106),
                      retained_fixtures.manifest('5.11.1', 110),
                      retained_fixtures.manifest('5.11.2', 112),
                      retained_fixtures.manifest('5.11.1', 111, duplicate=True)]:
            with self.subTest(value=value[:20]), self.assertRaises((ValueError, struct.error)):
                RELEASE.release_manifest(value)

    def test_complete_payload_keeps_art_native_workers_and_release_independent_logic(self):
        original = dict(self.review)
        candidate = self.candidate()
        self.assertEqual(set(candidate), set(original))
        self.assertEqual({name for name in original if original[name] != candidate[name]}, EXPECTED_CHANGES)
        self.assertEqual(candidate['assets/app.js'].replace(NEW_LITERAL, OLD_LITERAL), original['assets/app.js'])
        self.assertEqual(candidate['assets/game-assets-sw.js'].replace(NEW_CACHE, OLD_CACHE),
                         original['assets/game-assets-sw.js'])
        self.assertEqual(candidate['assets/app.css'], original['assets/app.css'] + b'\n' + self.correction)
        for path in set(original) - EXPECTED_CHANGES:
            self.assertEqual(candidate[path], original[path], path)
        self.assertEqual(self.review, original, 'Preparation must not mutate its input mapping.')
        with self.fixture_pins():
            RELEASE.compare_payload(original, candidate, candidate)

    def test_release_metadata_keeps_capabilities_order_and_all_asset_byte_counts(self):
        candidate = self.candidate()
        before = json.loads(self.review['assets/app-version.json'])
        after = json.loads(candidate['assets/app-version.json'])
        self.assertEqual(after, {**before, 'version': '5.11.2', 'versionCode': 112})
        old_preload = json.loads(self.review['assets/game-assets.json'])
        new_preload = json.loads(candidate['assets/game-assets.json'])
        self.assertEqual(new_preload['version'], '5.11.2')
        self.assertEqual(new_preload['label'], old_preload['label'])
        self.assertEqual([item['url'] for item in new_preload['assets']],
                         [item['url'] for item in old_preload['assets']])
        for old, new in zip(old_preload['assets'], new_preload['assets']):
            self.assertEqual(new, {**old, 'bytes': len(candidate['assets/' + old['url']])})
        self.assertGreater(new_preload['assets'][2]['bytes'], old_preload['assets'][2]['bytes'])

    def test_only_exact_approved_css_and_correction_are_accepted(self):
        with self.assertRaises(ValueError):
            RELEASE.expected_payload(self.review, self.correction)
        with self.fixture_pins():
            for altered_review, altered_css in [
                ({**self.review, 'assets/app.css': self.review['assets/app.css'] + b' unreviewed'}, self.correction),
                (self.review, self.correction + b' unreviewed'),
            ]:
                with self.subTest(altered=altered_css[-20:]), self.assertRaises(ValueError):
                    RELEASE.expected_payload(altered_review, altered_css)

    def test_missing_or_duplicate_release_and_cache_literals_fail_closed(self):
        with self.fixture_pins():
            for name, literal in [('assets/app.js', OLD_LITERAL), ('assets/game-assets-sw.js', OLD_CACHE)]:
                for value in [self.review[name].replace(literal, b'unknown'), self.review[name] + literal]:
                    fixture_js = value if name == 'assets/app.js' else self.review['assets/app.js']
                    with patch.object(RELEASE, 'REVIEW_JS_SHA256', sha(fixture_js)):
                        with self.subTest(name=name, value=value), self.assertRaises(ValueError):
                            RELEASE.expected_payload({**self.review, name: value}, self.correction)

    def test_preload_rejects_duplicate_missing_traversal_and_self_references(self):
        original = json.loads(self.review['assets/game-assets.json'])
        cases = [original['assets'] + [original['assets'][0]],
                 original['assets'] + [{'url': 'missing.webp', 'bytes': 0}],
                 original['assets'] + [{'url': '../classes.dex', 'bytes': 0}],
                 original['assets'] + [{'url': 'game-assets.json', 'bytes': 0}]]
        with self.fixture_pins():
            for items in cases:
                altered = {**self.review, 'assets/game-assets.json':
                           json.dumps({**original, 'assets': items}).encode()}
                with self.subTest(items=items[-1]), self.assertRaises(ValueError):
                    RELEASE.expected_payload(altered, self.correction)

    def test_wrong_existing_release_metadata_is_not_silently_overwritten(self):
        with self.fixture_pins():
            for name, field, value in [('assets/app-version.json', 'version', '5.10.2'),
                                       ('assets/app-version.json', 'versionCode', 106),
                                       ('assets/game-assets.json', 'version', '5.10.2')]:
                metadata = json.loads(self.review[name]); metadata[field] = value
                with self.subTest(name=name, field=field), self.assertRaises(ValueError):
                    RELEASE.expected_payload({**self.review, name: json.dumps(metadata).encode()}, self.correction)

    def test_payload_comparison_rejects_every_unexpected_change_or_entry(self):
        expected = self.candidate()
        for name in expected:
            candidate = {**expected, name: expected[name] + b' unexpected'}
            with self.subTest(name=name), self.assertRaises(ValueError):
                RELEASE.compare_payload(self.review, candidate, expected)
        for candidate in [{**expected, 'assets/unreviewed.webp': b'extra'},
                          {name: value for name, value in expected.items() if name != 'classes.dex'},
                          dict(self.review)]:
            with self.assertRaises(ValueError):
                RELEASE.compare_payload(self.review, candidate, expected)

    def test_badging_requires_exact_package_version_sdk_and_permissions(self):
        result = RELEASE.parse_release_badging(release_badging())
        self.assertEqual(result['versionName'], '5.11.2')
        self.assertEqual(result['versionCode'], 112)
        for original, replacement in [('xyz.arcticdominion.play', 'another.package'),
                                      ("versionName='5.11.2'", "versionName='5.11.1'"),
                                      ("versionCode='112'", "versionCode='111'"),
                                      ("minSdkVersion:'24'", "minSdkVersion:'23'"),
                                      ("targetSdkVersion:'35'", "targetSdkVersion:'34'")]:
            with self.subTest(original=original), self.assertRaises(ValueError):
                RELEASE.parse_release_badging(release_badging().replace(original, replacement))
        with self.assertRaises(ValueError):
            RELEASE.parse_release_badging(release_badging() + "uses-permission: name='android.permission.CAMERA'\n")
        with self.assertRaises(ValueError):
            RELEASE.parse_release_badging(release_badging() + release_badging().splitlines()[0] + '\n')

    def test_fresh_output_never_replaces_existing_files_directories_or_links(self):
        originals = self.root / 'originals'; originals.mkdir()
        original = originals / 'original.apk'; original.write_bytes(b'preserve original')
        accepted = self.root / 'new-output'
        self.assertEqual(RELEASE.require_fresh_output(accepted, [original]), accepted.resolve())
        self.assertFalse(accepted.exists(), 'Validation must not create the output.')
        directory = self.root / 'existing-output'; directory.mkdir()
        marker = directory / 'keep.txt'; marker.write_text('preserve marker')
        link = self.root / 'output-link'; link.symlink_to(directory)
        broken = self.root / 'broken-link'; broken.symlink_to(self.root / 'missing')
        for output in (original, directory, link, broken):
            with self.subTest(output=output.name), self.assertRaises(ValueError):
                RELEASE.require_fresh_output(output, [original])
        self.assertEqual(original.read_bytes(), b'preserve original')
        self.assertEqual(marker.read_text(), 'preserve marker')

    def test_output_cannot_be_nested_under_an_input_path(self):
        source = self.root / 'originals'; source.mkdir()
        baseline = source / 'baseline.apk'; baseline.write_bytes(b'preserve')
        with self.assertRaises(ValueError):
            RELEASE.require_fresh_output(baseline / 'candidate', [baseline])

    def archive(self, extra=()):
        path = self.root / 'unsigned.apk'
        with zipfile.ZipFile(path, 'w') as archive:
            archive.writestr('classes.dex', b'unchanged fixture dex')
            for name, data in extra:
                archive.writestr(name, data)
        return path

    def test_unsigned_archive_rejects_old_jar_signature_metadata(self):
        RELEASE.check_unsigned_archive(self.archive())
        for name in ('META-INF/ARCTIC-P.SF', 'META-INF/ARCTIC-P.RSA', 'META-INF/MANIFEST.MF',
                     'META-INF/OTHER.SF', 'META-INF/OTHER.RSA'):
            with self.subTest(name=name), self.assertRaises(ValueError):
                RELEASE.check_unsigned_archive(self.archive([(name, b'old signing material')]))

    def test_unsigned_archive_rejects_a_retained_apk_signing_block(self):
        path = self.archive()
        data = path.read_bytes()
        end = data.rfind(b'PK\x05\x06')
        central = struct.unpack_from('<I', data, end + 16)[0]
        block = struct.pack('<Q', 24) + struct.pack('<Q', 24) + b'APK Sig Block 42'
        amended = bytearray(data[:central] + block + data[central:])
        struct.pack_into('<I', amended, end + len(block) + 16, central + len(block))
        path.write_bytes(amended)
        with self.assertRaises(ValueError):
            RELEASE.check_unsigned_archive(path)

    def test_cli_cannot_sign_or_accept_keystore_credentials(self):
        for arguments in [('sign',), ('prepare', '--keystore', 'not-accessed.jks')]:
            process = subprocess.run([sys.executable, str(SCRIPT), *arguments],
                                     capture_output=True, text=True)
            self.assertNotEqual(process.returncode, 0)
            self.assertIn('error:', process.stderr)
        self.assertFalse((self.root / 'not-accessed.jks').exists())

    def input_files(self):
        originals = self.root / 'inputs'; originals.mkdir()
        baseline, review = originals / 'baseline.apk', originals / 'review.apk'
        baseline.write_bytes(b'not the real baseline')
        review.write_bytes(b'not the real review')
        return baseline, review

    def test_unknown_original_fails_before_any_sdk_call_or_output_creation(self):
        baseline, review = self.input_files()
        baseline_before, review_before = baseline.read_bytes(), review.read_bytes()
        output = self.root / 'candidate'
        with patch.object(RELEASE.RETAINED, 'checked_command') as verifier_command, \
                patch.object(RELEASE, 'checked_command') as package_command:
            with self.assertRaisesRegex(ValueError, 'size differs'):
                RELEASE.prepare(baseline, review, self.root / 'missing-sdk', output)
            verifier_command.assert_not_called()
            package_command.assert_not_called()
        self.assertFalse(output.exists())
        self.assertEqual(baseline.read_bytes(), baseline_before)
        self.assertEqual(review.read_bytes(), review_before)

    def test_failed_zipalign_exposes_no_candidate_and_keeps_originals(self):
        baseline, review = self.input_files()
        with zipfile.ZipFile(review, 'w') as archive:
            for name, data in self.review.items():
                archive.writestr(name, data)
            archive.writestr('META-INF/ARCTIC-P.SF', b'fixture signature metadata')
        baseline_before, review_before = baseline.read_bytes(), review.read_bytes()
        output = self.root / 'candidate'
        expected = self.candidate()
        with patch.object(RELEASE, 'verified_inputs', return_value=({'fixtureOnly': True}, self.review, expected)), \
                patch.object(RELEASE, 'checked_command', side_effect=subprocess.CalledProcessError(1, 'fixture zipalign')):
            with self.assertRaises(subprocess.CalledProcessError):
                RELEASE.prepare(baseline, review, self.root / 'fixture-sdk', output)
        self.assertFalse(output.exists())
        self.assertEqual(list(self.root.glob('.fonso-release-*')), [])
        self.assertEqual(baseline.read_bytes(), baseline_before)
        self.assertEqual(review.read_bytes(), review_before)

    def test_signed_verification_rejects_original_paths_and_symlinks_without_sdk(self):
        baseline, review = self.input_files()
        alias = self.root / 'candidate-alias.apk'; alias.symlink_to(review)
        with patch.object(RELEASE, 'verified_inputs') as provenance, \
                patch.object(RELEASE, 'checked_command') as sdk:
            for candidate in (baseline, review, alias):
                with self.subTest(candidate=candidate.name), self.assertRaises(ValueError):
                    RELEASE.verify_signed(baseline, review, candidate, self.root / 'missing-sdk')
            provenance.assert_not_called()
            sdk.assert_not_called()
        self.assertEqual(baseline.read_bytes(), b'not the real baseline')
        self.assertEqual(review.read_bytes(), b'not the real review')

    def test_signed_verification_rejects_unsigned_sdk_failure_and_wrong_certificate(self):
        baseline, review = self.input_files()
        candidate = self.root / 'separately-supplied.apk'
        candidate.write_bytes(b'synthetic candidate, not a real signed APK')
        originals = {path: path.read_bytes() for path in (baseline, review, candidate)}
        expected = self.candidate()
        invalid_signature = retained_fixtures.signature().replace(RELEASE.RETAINED.CERTIFICATE, '0' * 64)
        cases = [
            ('unsigned', subprocess.CalledProcessError(1, ['apksigner', 'verify'], stderr='DOES NOT VERIFY'),
             subprocess.CalledProcessError, None),
            ('wrong-certificate', invalid_signature, ValueError, 'signing certificate differs'),
        ]
        for label, sdk_result, error_type, message in cases:
            with self.subTest(case=label), \
                    patch.object(RELEASE, 'verified_inputs', return_value=({'fixtureOnly': True}, self.review, expected)), \
                    patch.object(RELEASE, 'checked_command') as sdk, \
                    patch.object(RELEASE, 'inspect_candidate') as inspection, \
                    patch.object(RELEASE, 'check_inputs_unchanged') as final_check:
                if isinstance(sdk_result, Exception):
                    sdk.side_effect = sdk_result
                else:
                    sdk.return_value = sdk_result
                if message is None:
                    with self.assertRaises(error_type):
                        RELEASE.verify_signed(baseline, review, candidate, self.root / 'fixture-sdk')
                else:
                    with self.assertRaisesRegex(error_type, message):
                        RELEASE.verify_signed(baseline, review, candidate, self.root / 'fixture-sdk')
                sdk.assert_called_once()
                command = sdk.call_args.args[0]
                self.assertEqual(Path(command[0]).name, 'apksigner')
                self.assertEqual(command[1:4], ['verify', '--verbose', '--print-certs'])
                inspection.assert_not_called()
                final_check.assert_not_called()
                for path, content in originals.items():
                    self.assertEqual(path.read_bytes(), content, 'Verification must leave all supplied files intact.')

    def test_signed_verification_does_not_discard_unrecognized_signature_files(self):
        baseline, review = self.input_files()
        expected = self.candidate()
        candidate = self.root / 'synthetic-extra-signature.apk'
        for unknown in ('META-INF/OTHER.SF', 'META-INF/OTHER.RSA', 'META-INF/unreviewed-config.json'):
            with self.subTest(unknown=unknown):
                with zipfile.ZipFile(candidate, 'w') as archive:
                    for name, data in expected.items():
                        archive.writestr(name, data)
                    archive.writestr('META-INF/ARCTIC-P.SF', b'known fixture signing metadata')
                    archive.writestr(unknown, b'not an allowed payload or signing entry')
                originals = {path: path.read_bytes() for path in (baseline, review, candidate)}
                # Only original provenance and the signature command are fixtures.
                # The real ZIP reader and complete-payload comparison must reject
                # this extra entry before layout/badging or final acceptance.
                with patch.object(RELEASE, 'verified_inputs', return_value=({'fixtureOnly': True}, self.review, expected)), \
                        patch.object(RELEASE, 'checked_command', return_value=retained_fixtures.signature()) as sdk, \
                        patch.object(RELEASE, 'check_inputs_unchanged') as final_check:
                    with self.assertRaisesRegex(ValueError, 'payload entry set changed'):
                        RELEASE.verify_signed(baseline, review, candidate, self.root / 'fixture-sdk')
                    sdk.assert_called_once()
                    final_check.assert_not_called()
                for path, content in originals.items():
                    self.assertEqual(path.read_bytes(), content, 'Rejected input must not be modified.')


if __name__ == '__main__':
    unittest.main()
