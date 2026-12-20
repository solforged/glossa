"""Materialize the locked editions from the network or seed Nix from an offline archive."""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile


def verify(path, expected):
    with path.open('rb') as file:
        actual = hashlib.file_digest(file, 'sha256').hexdigest()
    if actual != expected:
        raise ValueError(f'{path}: expected {expected}, got {actual}')


def download(url, dest):
    request = urllib.request.Request(url, headers={'User-Agent': 'Glossa/1 (https://github.com/solforged/glossa)'})
    with urllib.request.urlopen(request, timeout=180) as response, dest.open('wb') as file:
        shutil.copyfileobj(response, file)


def materialize(sources, root, archive):
    root.mkdir()
    # Only the listed members are used. Hash the container before interpreting it.
    with tempfile.TemporaryDirectory() as temp:
        archives = {}
        for spec in sources.values():
            if 'member' not in spec or spec['archive'] in archives:
                continue
            digest = spec['archive']
            if archive:
                path = archive / 'archives/sha256' / f'{digest}.zip'
            else:
                path = Path(temp) / digest
                download(spec['url'], path)
            verify(path, digest)
            archives[digest] = path

        def install(item):
            name, spec = item
            dest = root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            if 'member' in spec:
                with ZipFile(archives[spec['archive']]) as z:
                    data = z.read(spec['member'])
                if 'encoding' in spec:
                    data = data.decode(spec['encoding']).encode('utf-8')
                dest.write_bytes(data)
            elif archive:
                shutil.copyfile(archive / 'tree' / spec.get('original', name), dest)
            else:
                try:
                    download(spec['url'], dest)
                except urllib.error.URLError:
                    if 'fallback' not in spec:
                        raise
                    download(spec['fallback'], dest)
            verify(dest, spec['sha256'])

        with ThreadPoolExecutor(max_workers=6) as pool:
            for _ in pool.map(install, sources.items()):
                pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--lock', type=Path, default=Path(__file__).with_name('sources.json'))
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--archive', type=Path)
    mode.add_argument('--out', type=Path)
    args = parser.parse_args()
    lock = json.loads(args.lock.read_text())
    if args.out:
        materialize(lock['files'], args.out, None)
        return
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory) / 'glossa-inputs'
        materialize(lock['files'], root, args.archive)
        for name, digest in lock['manual'].items():
            path = args.archive / 'tree' / name
            verify(path, digest)
            subprocess.run(['nix-store', '--add-fixed', 'sha256', path], check=True)
        scans = args.archive / 'tree/.cache/sources/altertum/meyer'
        subprocess.run(['nix-store', '--add-fixed', 'sha256', *sorted(scans.glob('*.xml')), *sorted(scans.glob('*.zip'))], check=True)
        actual = subprocess.check_output(['nix', 'hash', 'path', root], text=True).strip()
        print('Verified source tree:', actual, flush=True)
        if actual != lock['hash']:
            raise ValueError(f"Expected {lock['hash']}")
        subprocess.run(['nix-store', '--add-fixed', '--recursive', 'sha256', root], check=True)


if __name__ == '__main__':
    main()