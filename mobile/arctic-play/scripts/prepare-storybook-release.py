#!/usr/bin/env python3
"""Prepare an unsigned, guarded 5.11.2 candidate or verify a separately signed copy.

There is deliberately no signing, installation, network or publication command.
Both original APKs remain mandatory, unchanged provenance inputs. The original
5.11.1 builder and retained-pair verifier keep their original meaning and pins.
"""
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
import argparse
import importlib.util
import json
import os
import re
import struct
import subprocess
import tempfile
import zipfile

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parents[2]
SPEC = importlib.util.spec_from_file_location('retained_release_inputs', SCRIPTS / 'verify-retained-apks.py')
RETAINED = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RETAINED)
require = RETAINED.require
digest = RETAINED.digest
file_digest = RETAINED.file_digest
checked_command = RETAINED.checked_command

VERSION, CODE = '5.11.2', 112
REVIEW_JS_SHA256 = '982f167b4e4bcd9be7a11366d0ed36893dc9adcfc7595437ab49337e12b12d3e'
REVIEW_CSS_SHA256 = 'b50756be7173df93e6d51c058375d7fa29660bafba51666f796b7d05c3a1022f'
CORRECTION_SHA256 = '0c8406b13feb9afbfba5855aaf8cca185a7d11b0ef44adb0c5871e5ffb87f0a9'
CANDIDATE_CSS_SHA256 = '19b95ee469b9bc1a1239e4c36336b381d5b5d5d2c1a48e2f0a85f2c2f8a7c078'
CORRECTION = SCRIPTS.parent / 'src/storybook-accessibility-review.css'
OLD_RELEASE = b'versionName:`5.11.1`,versionCode:111'
NEW_RELEASE = b'versionName:`5.11.2`,versionCode:112'
OLD_CACHE = b'ak-public-game-art-bundled-5.11.1'
NEW_CACHE = b'ak-public-game-art-bundled-5.11.2'
APK_NAME = 'AntarcticKingdoms-v5.11.2-unsigned.apk'


def release_manifest(original):
    """Patch only the two existing typed version values in pinned review XML."""
    data = bytearray(original)
    require(len(data) >= 8, 'Truncated Android manifest.')
    u16 = lambda offset: struct.unpack_from('<H', data, offset)[0]
    u32 = lambda offset: struct.unpack_from('<I', data, offset)[0]
    require(u16(0) == 3 and u16(2) == 8 and u32(4) == len(data), 'Invalid Android XML header.')
    strings, locations, found, pools = [], [], set(), 0
    offset = 8
    while offset < len(data):
        require(offset + 8 <= len(data), 'Truncated Android XML chunk.')
        kind, header, size = struct.unpack_from('<HHI', data, offset)
        require(8 <= header <= size and offset + size <= len(data), 'Invalid Android XML chunk.')
        if kind == 1:
            pools += 1
            require(pools == 1 and header >= 28, 'Unexpected Android string pool.')
            count, styles, flags, start = struct.unpack_from('<IIII', data, offset + 8)
            require(styles == 0 and not flags & 256 and header + 4 * count <= start < size,
                    'Unsupported Android string pool.')
            for index in range(count):
                location = offset + start + u32(offset + header + 4 * index)
                require(offset + start <= location < offset + size - 2, 'Invalid string offset.')
                length = u16(location)
                end = location + 2 + length * 2
                require(length < 32768 and end + 2 <= offset + size and u16(end) == 0,
                        'Invalid Android string length.')
                strings.append(bytes(data[location + 2:end]).decode('utf-16le'))
                locations.append((location + 2, end))
        if kind == 0x102:
            ext = offset + header
            require(ext + 20 <= offset + size and strings, 'Invalid Android element.')
            name = u32(ext + 4)
            require(name < len(strings), 'Invalid Android element name.')
            if strings[name] == 'manifest':
                start, stride, count = struct.unpack_from('<HHH', data, ext + 8)
                require(start >= 20 and stride >= 20 and ext + start + stride * count <= offset + size,
                        'Invalid manifest attributes.')
                for index in range(count):
                    attribute = ext + start + stride * index
                    name_index = u32(attribute + 4)
                    require(name_index < len(strings), 'Invalid attribute name.')
                    name = strings[name_index]
                    if name not in ('versionName', 'versionCode'):
                        continue
                    require(name not in found, 'Duplicate manifest version attribute.')
                    found.add(name)
                    if name == 'versionCode':
                        require(data[attribute + 15] == 0x10 and u32(attribute + 16) == 111,
                                'Expected original review versionCode 111.')
                        struct.pack_into('<I', data, attribute + 16, CODE)
                    else:
                        value = u32(attribute + 16)
                        require(data[attribute + 15] == 3 and value < len(strings)
                                and strings[value] == '5.11.1', 'Expected original review versionName 5.11.1.')
                        begin, end = locations[value]
                        replacement = VERSION.encode('utf-16le')
                        require(end - begin == len(replacement), 'Manifest version length changed.')
                        data[begin:end] = replacement
        offset += size
    require(found == {'versionName', 'versionCode'}, 'Manifest version fields are missing.')
    return bytes(data)


def expected_payload(review, correction):
    require(digest(correction) == CORRECTION_SHA256, 'Presentation correction differs from reviewed CSS.')
    require(digest(review['assets/app.js']) == REVIEW_JS_SHA256, 'Expected exact original review app.js.')
    require(digest(review['assets/app.css']) == REVIEW_CSS_SHA256, 'Expected exact original review app.css.')
    files = dict(review)
    files['AndroidManifest.xml'] = release_manifest(review['AndroidManifest.xml'])
    require(NEW_RELEASE not in review['assets/app.js'], 'Already-versioned candidate is not an input.')
    files['assets/app.js'] = RETAINED.replace_once(review['assets/app.js'], OLD_RELEASE, NEW_RELEASE)
    files['assets/app.css'] = review['assets/app.css'] + b'\n' + correction
    require(digest(files['assets/app.css']) == CANDIDATE_CSS_SHA256, 'Corrected CSS digest differs.')
    metadata = json.loads(review['assets/app-version.json'])
    require(metadata.get('version') == '5.11.1' and metadata.get('versionCode') == 111,
            'Expected original review app version metadata.')
    metadata.update(version=VERSION, versionCode=CODE)
    files['assets/app-version.json'] = json.dumps(metadata).encode()
    require(NEW_CACHE not in review['assets/game-assets-sw.js'], 'Candidate cache key already exists.')
    files['assets/game-assets-sw.js'] = RETAINED.replace_once(review['assets/game-assets-sw.js'], OLD_CACHE, NEW_CACHE)
    preload = json.loads(review['assets/game-assets.json'])
    require(preload.get('version') == '5.11.1' and isinstance(preload.get('assets'), list),
            'Expected original review asset manifest.')
    preload['version'] = VERSION
    seen = set()
    for item in preload['assets']:
        require(isinstance(item, dict) and isinstance(item.get('url'), str), 'Invalid preload entry.')
        url = item['url']
        require(url and '\\' not in url and '\0' not in url and not PurePosixPath(url).is_absolute()
                and '..' not in PurePosixPath(url).parts and url not in seen, 'Unsafe or duplicate preload URL.')
        require('assets/' + url in files and url != 'game-assets.json', 'Missing or self-referential preload asset.')
        seen.add(url)
        item['bytes'] = len(files['assets/' + url])
    files['assets/game-assets.json'] = json.dumps(preload).encode()
    return files


def compare_payload(review, candidate, expected):
    comparison = RETAINED.compare_payloads(review, candidate, expected)
    require(candidate['assets/app.js'].count(NEW_RELEASE) == 1
            and candidate['assets/app.js'].replace(NEW_RELEASE, OLD_RELEASE) == review['assets/app.js'],
            'Candidate JavaScript changed outside its release literal.')
    require(digest(candidate['assets/app.css']) == CANDIDATE_CSS_SHA256, 'Candidate CSS differs.')
    for item in json.loads(candidate['assets/game-assets.json'])['assets']:
        require(item['bytes'] == len(candidate['assets/' + item['url']]), 'Stale preload asset size.')
    return comparison


def parse_release_badging(output):
    packages = re.findall(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'", output, re.M)
    require(packages == [(RETAINED.PACKAGE, str(CODE), VERSION)], 'Candidate package or release version differs.')
    require(re.findall(r"^minSdkVersion:'(\d+)'$", output, re.M) == ['24']
            and re.findall(r"^targetSdkVersion:'(\d+)'$", output, re.M) == ['35'], 'Candidate SDK requirements differ.')
    permissions = re.findall(r"^uses-permission: name='([^']+)'", output, re.M)
    require(permissions == ['android.permission.INTERNET'], 'Candidate permissions differ.')
    return {'package': RETAINED.PACKAGE, 'versionName': VERSION, 'versionCode': CODE,
            'minSdk': 24, 'targetSdk': 35, 'permissions': permissions}


def require_fresh_output(output, input_paths):
    requested = Path(output)
    require(not requested.exists() and not requested.is_symlink(), 'Output must be a new directory.')
    resolved = requested.resolve()
    for original in input_paths:
        original = Path(original).resolve(strict=True)
        protected = original if original.is_dir() else original.parent
        require(resolved != protected and protected not in resolved.parents and resolved not in protected.parents,
                'Output must be disjoint from input directories and the source checkout.')
    return resolved


def check_unsigned_archive(path):
    with zipfile.ZipFile(path) as archive:
        require(not any(name.upper().startswith('META-INF/') and
                        (name.upper().endswith(('.SF', '.RSA', '.DSA', '.EC')) or name.upper() == 'META-INF/MANIFEST.MF')
                        for name in archive.namelist()), 'Unsigned candidate retains signing metadata.')
    data = Path(path).read_bytes()
    eocd = data.rfind(b'PK\x05\x06', max(0, len(data) - 65557))
    require(eocd >= 0 and eocd + 22 <= len(data), 'APK end-of-central-directory is missing.')
    require(eocd + 22 + struct.unpack_from('<H', data, eocd + 20)[0] == len(data), 'Unexpected APK trailer.')
    central = struct.unpack_from('<I', data, eocd + 16)[0]
    require(16 <= central <= eocd and data[central:central + 4] == b'PK\x01\x02', 'Invalid APK central directory.')
    require(data[central - 16:central] != b'APK Sig Block 42', 'Unsigned candidate retains an APK signing block.')


def verified_inputs(baseline, review, build_tools, node):
    retained = RETAINED.verify_pair(baseline, review, build_tools, node)
    payload, _ = RETAINED.read_payload(review)
    expected = expected_payload(payload, CORRECTION.read_bytes())
    return retained, payload, expected


def check_inputs_unchanged(baseline, review):
    RETAINED.check_file_pin(baseline, '5.10.2')
    RETAINED.check_file_pin(review, '5.11.1')
    require(file_digest(CORRECTION) == CORRECTION_SHA256, 'Correction changed during preparation.')


def inspect_candidate(candidate, review, expected, build_tools):
    payload, entry_count = RETAINED.read_payload(candidate)
    comparison = compare_payload(review, payload, expected)
    tools = Path(build_tools).resolve()
    manifest = parse_release_badging(checked_command([tools / 'aapt2', 'dump', 'badging', candidate]))
    checked_command([tools / 'zipalign', '-c', '-P', '16', '4', candidate])
    return {**manifest, 'sha256': file_digest(candidate), 'bytes': candidate.stat().st_size,
            'zipEntries': entry_count, 'layout': RETAINED.verify_apk_layout(candidate),
            'zipalignVerified': True, 'comparisonToOriginalReview': comparison}


def prepare(baseline, review, build_tools, output, node='node'):
    output = require_fresh_output(output, [baseline, review, ROOT])
    retained, original, expected = verified_inputs(baseline, review, build_tools, node)
    tools = Path(build_tools).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.fonso-release-', dir=output.parent) as temporary:
        temporary = Path(temporary)
        raw, aligned = temporary / 'raw.apk', temporary / APK_NAME
        with zipfile.ZipFile(review) as source, zipfile.ZipFile(raw, 'w') as archive:
            for prior in source.infolist():
                if prior.filename not in expected:
                    require(prior.filename in RETAINED.SIGNATURE_ENTRIES, 'Unexpected discarded APK entry.')
                    continue
                info = zipfile.ZipInfo(prior.filename, prior.date_time)
                info.external_attr, info.internal_attr = prior.external_attr, prior.internal_attr
                info.create_system = prior.create_system
                info.compress_type = zipfile.ZIP_STORED if prior.filename == 'resources.arsc' else prior.compress_type
                archive.writestr(info, expected[prior.filename])
        checked_command([tools / 'zipalign', '-P', '16', '4', raw, aligned])
        check_unsigned_archive(aligned)
        candidate = inspect_candidate(aligned, original, expected, tools)
        check_inputs_unchanged(baseline, review)
        report = {
            'schema': 1, 'kind': 'unsigned-guarded-release-preparation',
            'observedAt': datetime.now(timezone.utc).isoformat(),
            'releaseIdentity': 'proposed-owner-signing-and-acceptance-required',
            'candidate': {**candidate, 'filename': APK_NAME, 'signed': False, 'signatureMetadataAbsent': True},
            'retainedInputs': retained,
            'sourceSha256': {str(path.relative_to(ROOT)): file_digest(path) for path in
                             [Path(__file__).resolve(), CORRECTION, SCRIPTS / 'verify-retained-apks.py', SCRIPTS / 'apk_layout.py']},
            'originalApksUnchanged': True, 'apkSigned': False, 'apkInstalled': False,
            'physicalDeviceAccepted': False, 'realParaSignInTested': False,
            'productionDeployed': False, 'liveAccountsOrMintsCreated': False,
            'requiredSignerCertificateSha256': RETAINED.CERTIFICATE,
        }
        report_path = temporary / 'release-preparation.json'
        report_path.write_text(json.dumps(report, indent=2) + '\n')
        # mkdir is atomic and refuses even an empty pre-existing directory.
        # link never replaces a destination. Failed validation exposes no output.
        output.mkdir()
        created = []
        try:
            for source in (aligned, report_path):
                destination = output / source.name
                os.link(source, destination)
                created.append(destination)
        except BaseException:
            for path in created:
                path.unlink()
            try:
                output.rmdir()
            except OSError:
                pass
            raise
    return report


def verify_signed(baseline, review, signed, build_tools, node='node'):
    signed = Path(signed)
    require(signed.is_file() and not signed.is_symlink(), 'Supply a regular separately signed APK.')
    require(signed.resolve() not in {Path(baseline).resolve(), Path(review).resolve()}, 'Candidate must not be an original APK.')
    original_digest = file_digest(signed)
    retained, original, expected = verified_inputs(baseline, review, build_tools, node)
    signature = RETAINED.parse_signatures(checked_command([
        Path(build_tools).resolve() / 'apksigner', 'verify', '--verbose', '--print-certs', signed]))
    candidate = inspect_candidate(signed, original, expected, build_tools)
    check_inputs_unchanged(baseline, review)
    require(file_digest(signed) == original_digest, 'Candidate changed during read-only verification.')
    return {'schema': 1, 'kind': 'separately-signed-guarded-candidate-verification',
            'observedAt': datetime.now(timezone.utc).isoformat(),
            'candidate': {**candidate, **signature}, 'retainedInputs': retained,
            'inputsUnchanged': True, 'signedByThisCommand': False, 'apkInstalled': False,
            'physicalDeviceAccepted': False, 'realParaSignInTested': False,
            'productionDeployed': False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    for name in ('prepare', 'verify-signed'):
        command = commands.add_parser(name)
        command.add_argument('--baseline', required=True, type=Path)
        command.add_argument('--review', required=True, type=Path)
        command.add_argument('--build-tools', required=True, type=Path)
        command.add_argument('--node', default='node')
        command.add_argument('--output' if name == 'prepare' else '--signed', required=True, type=Path)
    args = parser.parse_args()
    try:
        result = (prepare(args.baseline, args.review, args.build_tools, args.output, args.node)
                  if args.command == 'prepare'
                  else verify_signed(args.baseline, args.review, args.signed, args.build_tools, args.node))
    except (ValueError, OSError, zipfile.BadZipFile, struct.error, KeyError, TypeError,
            subprocess.SubprocessError, UnicodeError) as error:
        parser.exit(1, 'Guarded release verification failed: ' + str(error) + '\n')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
