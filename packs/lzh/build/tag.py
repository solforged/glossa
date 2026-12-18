"""Shared Stanza Classical Chinese (lzh, kyoto_nocharlm) tagger for Classical Chinese corpora.

Input TSV columns:
    slug <TAB> rowNumber <TAB> continues(0|1) <TAB> sentIndex <TAB> punctuatedText

Usage:
    ~/.cache/shahnameh-tools/.venv/bin/python packs/lzh/build/tag.py <sents.tsv> <out-dir>

UD_Classical_Chinese-Kyoto contains no punctuation, so each sentence is stripped of punctuation
before tagging. If any multi-character token bridges a punctuation mark in the original text,
that sentence is re-tagged split at its punctuation boundaries so no token crosses punctuation.
"""

import os
import re
import sys
from collections import defaultdict

import stanza

HAN_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0002ebef]")


def strip_punct_with_boundaries(text: str) -> tuple[str, set[int]]:
    han: list[str] = []
    punct_after: set[int] = set()
    for ch in text:
        if HAN_RE.match(ch):
            han.append(ch)
        elif han:
            punct_after.add(len(han) - 1)
    return "".join(han), punct_after


def tag_text(nlp: stanza.Pipeline, text: str) -> list[tuple[str, str, str, str, str]]:
    clean, punct_after = strip_punct_with_boundaries(text)
    doc = nlp(clean)
    words = [w for sent in doc.sentences for w in sent.words]

    crosses = False
    pos = 0
    for w in words:
        for k in range(pos, pos + len(w.text) - 1):
            if k in punct_after:
                crosses = True
                break
        if crosses:
            break
        pos += len(w.text)

    if crosses:
        clauses = [seg for seg in re.split(r"[^\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0002ebef]+", text) if seg]
        words = []
        for clause in clauses:
            cdoc = nlp(clause)
            for sent in cdoc.sentences:
                words.extend(sent.words)

    joined = "".join(w.text for w in words)
    if joined != clean:
        raise SystemExit(f"Token mismatch for {text!r}: got {joined!r}, expected {clean!r}")

    return [(w.text, w.text, w.upos or "X", w.xpos or "_", w.feats or "_") for w in words]


def resolve_model_dir() -> str:
    path = os.path.expanduser("~/.cache/lzh-tools/stanza")
    os.makedirs(path, exist_ok=True)
    return path


def main(tsv_path: str, out_dir: str) -> None:
    model_dir = resolve_model_dir()
    stanza.download("lzh", model_dir=model_dir, processors="tokenize,pos,lemma", verbose=False)
    nlp = stanza.Pipeline("lzh", dir=model_dir, processors="tokenize,pos,lemma", download_method=None, verbose=False)

    by_slug: dict[str, list[str]] = defaultdict(list)
    total_tokens = 0
    with open(tsv_path, encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.rstrip("\n")
            if not line:
                continue
            slug, row_idx, continues, sent_idx, text = line.split("\t")
            toks = tag_text(nlp, text)
            total_tokens += len(toks)
            block = [
                f"# sent_id = {slug}-{row_idx}.{sent_idx}",
                f"# row = {row_idx}",
            ]
            if continues == "1":
                block.append("# continues = true")
            block.append(f"# text = {text}")
            for i, (form, lemma, upos, xpos, feats) in enumerate(toks, start=1):
                block.append("\t".join([str(i), form, lemma, upos, xpos, feats, "_", "_", "_", "SpaceAfter=No"]))
            by_slug[slug].append("\n".join(block))

    os.makedirs(out_dir, exist_ok=True)
    for slug, blocks in by_slug.items():
        header = f"# generator = Stanza {stanza.__version__}, Classical Chinese (lzh, kyoto_nocharlm)\n"
        with open(os.path.join(out_dir, f"{slug}.conllu"), "w", encoding="utf-8") as out:
            out.write(header + "\n" + "\n\n".join(blocks) + "\n")
    print(f"Tagged {len(by_slug)} works, {total_tokens:,} tokens -> {out_dir}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: tag.py <sents.tsv> <out-dir>")
    main(sys.argv[1], sys.argv[2])
