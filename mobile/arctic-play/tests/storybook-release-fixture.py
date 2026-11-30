#!/usr/bin/env python3
"""Reconstruct public 5.11.2 browser assets; no private APK, SDK or signing input."""
from pathlib import Path
import argparse
import importlib.util
import json
import os
import struct
import subprocess
import sys
import tempfile
import zipfile

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
SPEC = importlib.util.spec_from_file_location('public_storybook_release', SCRIPTS / 'prepare-storybook-release.py')
RELEASE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RELEASE)
RETAINED = RELEASE.RETAINED
PARTS = RELEASE.ROOT / 'frontend/public/early/downloads'
BASELINE_TREE = 'd1f045ab3635f3e3e104714b06fc9a4dc2ac84d1c18fbfce7febfb89186fd911'
REVIEW_TREE = '9a4a3d51b27d745ee71b81002c0cf4ad530003c1d99441615381dc678c11a043'


def asset_records(payload):
    return {name[7:]: RELEASE.digest(data) for name, data in payload.items() if name.startswith('assets/')}


def tree_hash(records):
    return RELEASE.digest(''.join(name + '\0' + digest + '\n' for name, digest in sorted(records.items())).encode())


def reconstruct_baseline():
    manifest = json.loads((PARTS / 'manifest.json').read_text())
    pin = RETAINED.PINS['5.10.2']
    RELEASE.require(manifest.get('version') == '5.10.2' and manifest.get('versionCode') == pin['code']
                    and manifest.get('sha256') == pin['sha256'] and manifest.get('bytes') == pin['bytes'],
                    'Public baseline manifest differs from retained release identity.')
    pieces = manifest.get('parts')
    RELEASE.require(isinstance(pieces, list) and len(pieces) == 7, 'Expected the seven retained baseline parts.')
    assembled = bytearray()
    for index, piece in enumerate(pieces):
        name = f'part-{index:03}.bin'
        RELEASE.require(piece.get('file') == name, 'Unexpected public part name or ordering.')
        path = PARTS / name
        RELEASE.require(path.is_file() and not path.is_symlink(), 'Expected a regular public APK part.')
        RELEASE.require(path.stat().st_size == piece['bytes'] and piece['bytes'] <= 8388608,
                        'Public APK part size differs.')
        content = path.read_bytes()
        RELEASE.require(RELEASE.digest(content) == piece['sha256'], 'Public APK part digest differs.')
        assembled.extend(content)
    RELEASE.require(len(assembled) == pin['bytes'] and RELEASE.digest(assembled) == pin['sha256'],
                    'Combined public APK differs from approved v5.10.2.')
    return bytes(assembled)


def publish_fixture(staging, output):
    """Publish only to a new directory; never replace an existing output entry."""
    output.mkdir()
    made_files, made_directories = [], [output]
    try:
        for source in sorted(staging.rglob('*')):
            destination = output / source.relative_to(staging)
            if source.is_dir():
                destination.mkdir()
                made_directories.append(destination)
            else:
                os.link(source, destination)
                made_files.append(destination)
    except BaseException:
        for path in reversed(made_files):
            path.unlink()
        for path in reversed(made_directories):
            try:
                path.rmdir()
            except OSError:
                pass
        raise


def stage(output):
    output = RELEASE.require_fresh_output(output, [RELEASE.ROOT])
    baseline_bytes = reconstruct_baseline()
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.public-storybook-release-', dir=output.parent) as temporary:
        temporary = Path(temporary)
        baseline_path = temporary / 'retained-baseline.apk'
        baseline_path.write_bytes(baseline_bytes)
        RETAINED.check_file_pin(baseline_path, '5.10.2')
        baseline, _ = RETAINED.read_payload(baseline_path)
        source, patched, staging = temporary / 'patch-input', temporary / 'patch-output', temporary / 'fixture'
        source.mkdir()
        for name in ('app.js', 'app.css'):
            (source / name).write_bytes(baseline['assets/' + name])
        RETAINED.checked_command(['node', SCRIPTS / 'patch-storybook-v5102.mjs', source, patched])
        overlay = {name: (patched / name).read_bytes() for name in ('app.js', 'app.css')}
        review = RETAINED.expected_review_payload(baseline, overlay)
        RETAINED.compare_payloads(baseline, review, review)
        before_records, review_records = asset_records(baseline), asset_records(review)
        RELEASE.require(tree_hash(before_records) == BASELINE_TREE, 'Baseline asset tree differs.')
        RELEASE.require(tree_hash(review_records) == REVIEW_TREE, 'Reconstructed original review asset tree differs.')
        candidate = RELEASE.expected_payload(review, RELEASE.CORRECTION.read_bytes())
        comparison = RELEASE.compare_payload(review, candidate, candidate)
        after_records = asset_records(candidate)
        for variant, payload in (('before', baseline), ('after', candidate)):
            for name, content in payload.items():
                if name.startswith('assets/'):
                    target = staging / variant / name[7:]
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(content)
        for variant, expected in (('before', before_records), ('after', after_records)):
            written = {path.relative_to(staging / variant).as_posix(): RELEASE.file_digest(path)
                       for path in (staging / variant).rglob('*') if path.is_file()}
            RELEASE.require(written == expected, 'Published fixture payload differs from reconstructed assets.')
        report = {
            'schema': 1, 'kind': 'public-reconstructed-browser-fixture',
            'releaseIdentity': 'proposed-owner-signing-and-acceptance-required',
            'version': RELEASE.VERSION, 'versionCode': RELEASE.CODE,
            'baselineSha256': RETAINED.PINS['5.10.2']['sha256'], 'verifiedPublicParts': 7,
            'assetTreeSha256': {'before': tree_hash(before_records), 'originalReview': tree_hash(review_records),
                                'after': tree_hash(after_records)},
            'assetCounts': {'before': len(before_records), 'after': len(after_records)},
            'candidateAppJsSha256': after_records['app.js'], 'candidateCssSha256': after_records['app.css'],
            'comparisonToOriginalReview': comparison,
            'privateSignedApkUsed': False, 'correctedApkProduced': False, 'apkSigned': False,
            'apkInstalled': False, 'physicalDeviceAccepted': False, 'realParaSignInTested': False,
            'productionDeployed': False, 'networkAccess': False,
        }
        (staging / 'release-fixture.json').write_text(json.dumps(report, indent=2) + '\n')
        publish_fixture(staging, output)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path, help='New fixture directory outside the source checkout')
    arguments = parser.parse_args()
    try:
        report = stage(arguments.output)
    except (ValueError, OSError, KeyError, TypeError, UnicodeError, struct.error,
            subprocess.SubprocessError, zipfile.BadZipFile) as error:
        parser.exit(1, 'Public release fixture failed: ' + str(error) + '\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
