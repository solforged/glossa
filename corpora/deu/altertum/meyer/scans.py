"""Source witnesses for Meyer. Indices are zero-based IA scan numbers."""

import hashlib
import io
import re
import shutil
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

HERE = Path(__file__).resolve().parent
CACHE = HERE.parents[3] / '.cache/sources/altertum/meyer'
ART = CACHE / 'illustrations'
# A: Munich H.un. 401 n,I-1. B: Michigan. C: Munich H.un. 401 na,I-1,2.
# The second Munich volume includes Meyer's pp. 13–14 and inserts missing in A.
SOURCES = {
    'A': ('11623000bsb', 'd87004466072f010f151d69d41f84a30', 'b8e620119757b913638e6a2573af60d4'),
    'B': ('bub_gb_U6TNAAAAMAAJ', '40c68e895ade5e3c342b9567a3b28322', None),
    'C': ('17051560078888bsb-11623048', '9cb24bdef1fbd0aa6515e3a37f9683b9', '41230344e0697e4d28718d9d9c42392b'),
}


def material(item, suffix, digest):
    filename = item.replace('-', '') + suffix
    path = CACHE / ('bsb.xml' if filename == '11623000bsb_djvu.xml' else filename)
    src = path
    if not path.exists():
        src = path.with_suffix('.part')
        url = f'https://archive.org/download/{item}/{filename}'
        with urllib.request.urlopen(url, timeout=180) as response, src.open('wb') as out:
            shutil.copyfileobj(response, out)
    with src.open('rb') as raw:
        if hashlib.file_digest(raw, 'md5').hexdigest() != digest:
            raise ValueError(f'{filename}: not the pinned Internet Archive file')
    if src != path:
        src.replace(path)
    return path


def letters(text):
    # Ignore lineation and the common Fraktur OCR confusions in both directions.
    folded = unicodedata.normalize('NFKD', text.casefold()).replace('f', 's').replace('j', 'i')
    return re.sub('[^a-z]', '', folded)


def read_ocr(path):
    for _, node in ET.iterparse(path):
        if node.tag == 'OBJECT':
            yield letters(''.join(w.text or '' for w in node.iter('WORD')))
            node.clear()


def landmarks(ocr, refs, german, key):
    # Independent of the block concordance: find runs attested by two OCRs of this
    # page. A long run with no surviving ten-letter fragment warrants inspection.
    # Layout, spelling and OCR differ, so do not equate OCR tokens with paragraphs.
    witnesses = [ocr[r] for r in refs]
    text = letters(german)
    if len(witnesses) == 1:
        return 0
    count = 0
    for i, witness in enumerate(witnesses[1:], 1):
        for pos in range(0, len(witness) - 47, 8):
            run = witness[pos:pos + 48]
            if not any(run in witnesses[j] for j in range(i)):
                continue
            count += 1
            if not any(run[j:j + 10] in text for j in range(39)):
                raise ValueError(f'{key}: unaccounted parallel OCR passage: {run}')
    return count


def main():
    ART.mkdir(parents=True, exist_ok=True)
    check = sys.argv[1:] == ['--check']
    scans = {}
    ocr = {}
    for letter, (item, xml, images) in SOURCES.items():
        if check:
            path = material(item, '_djvu.xml', xml)
            for i, text in enumerate(read_ocr(path)):
                ocr[f'{letter}{i}'] = text
        if images:
            archive = ZipFile(material(item, '_jp2.zip', images))
            for i, member in enumerate(sorted(n for n in archive.namelist() if n.endswith('.jp2'))):
                scans[f'{letter}{i}'] = archive, member

    german = dict(line.split('\t', 1) for line in (HERE / 'de.tsv').read_text().splitlines())
    pages = (HERE / 'pages.tsv').read_text().splitlines()
    used = set()
    jobs = []
    hits = compared = 0
    for line in pages:
        key, source, parallel, rotate, kinds, _ = line.split('\t')
        refs = source.split(',')
        for ref in refs:
            if ref not in scans or ref in used:
                raise ValueError(f'{key}: invalid or repeated source leaf {ref}')
            used.add(ref)
        if check:
            text = ''.join(german[f'{key}.{i}'] for i in range(1, len(kinds) + 1))
            others = [] if parallel == '-' else parallel.split(',')
            # Two halves of a foldout are not independent witnesses.
            n = landmarks(ocr, [refs[0], *others], text, key)
            hits += n
            compared += int(n > 0)
        path = ART / f'{key}-{source}-{rotate}.webp'
        if not path.exists():
            if check:
                raise ValueError(f'{key}: missing illustration {path}')
            jobs.append((refs, int(rotate), path))

    # The rest of the 901 scans in A: bindings/library matter, blanks, backs,
    # partial/repeated foldouts and the three readings replaced by C, respectively.
    excluded = [
        0, 1, 2, 3, 4, 5, 6, 18, 19, 895, 896, 897, 898, 899, 900,
        9, 16, 24, 32, 36, 60, 63, 68, 72, 92, 100, 107, 110, 127, 132, 136, 139, 141,
        145, 148, 156, 162, 176, 201, 204, 301, 315, 347, 350, 363, 366, 388, 408, 410,
        411, 414, 415, 418, 420, 431, 434, 491, 494, 538, 547, 550, 563, 625, 628, 629,
        632, 663, 666, 681, 684, 697, 722, 762, 768, 770, 780, 831,
        146, 546, 548, 696, 698, 700, 718, 719, 720,
        432, 433, 664, 665, 890,
    ]
    if {x for x in scans.keys() - used if x.startswith('A')} != {f'A{i}' for i in excluded}:
        raise ValueError('unaccounted Munich scan or overlap with the exclusion inventory')

    def render(job):
        refs, angle, path = job
        parts = []
        for ref in refs:
            archive, member = scans[ref]
            part = Image.open(io.BytesIO(archive.read(member)))
            part.load()
            parts.append(part)
        image = parts[0]
        if len(parts) == 2:
            left, right = parts
            image = Image.new('RGB', (left.width + right.width, max(left.height, right.height)), 'white')
            image.paste(left)
            image.paste(right, (left.width, 0))
        if angle:
            image = image.rotate(angle, expand=True)
        tmp = path.with_suffix('.tmp')
        image.save(tmp, 'WEBP', quality=74, method=2)
        tmp.replace(path)

    if jobs:
        with ThreadPoolExecutor(max_workers=5) as pool:
            list(pool.map(render, jobs))
    if check:
        print(f'Scans: {len(used)} used; all 901 primary leaves classified; '
              f'{hits} parallel OCR landmarks on {compared} pages.')


if __name__ == '__main__':
    main()
