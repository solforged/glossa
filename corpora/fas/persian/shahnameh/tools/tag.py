"""Machine pre-pass for the Persian annotation: Stanza's Persian pipeline (UD_Persian-PerDT model) over the lines of a
TSV (number, "<section>.<number>", text): Ganjoor's couplets, or the source lines of the House of Wisdom
(../../wisdom/tools/lines.ts). It writes draft CoNLL-U, one file per section, in the layout of data/ANNOTATION.md. The
draft is the starting point of the hand annotation, not the annotation: Stanza is trained on modern prose, does not
split clitics in this text and often misreads classical forms, so every word is then corrected by hand in data/conllu/.

    uv venv --python 3.12 ~/.cache/shahnameh-tools/.venv
    uv pip install --python ~/.cache/shahnameh-tools/.venv/bin/python stanza==1.15.1
    bun corpora/shahnameh/tools/dump.ts fa > /tmp/couplets.tsv
    ~/.cache/shahnameh-tools/.venv/bin/python corpora/shahnameh/tools/tag.py /tmp/couplets.tsv <out dir>

Tokens are the text's space-separated words, with the punctuation marks split off; the break between a couplet's
hemistichs, " ... ", is a "..." token. The draft has no multiword tokens: the annotator adds them.
"""

import os
import re
import sys

import stanza

PUNCT = "،؟!:.؛«»()[]-"

# The feature inventory of data/ANNOTATION.md; Stanza's other features (Voice) are dropped from the draft.
ALLOWED = {
    "Number": {"Sing", "Plur"}, "Person": {"1", "2", "3"}, "Tense": {"Past", "Pres"},
    "Mood": {"Ind", "Sub", "Imp", "Opt"}, "Aspect": {"Imp"}, "VerbForm": {"Fin", "Inf", "Part"},
    "Polarity": {"Neg"}, "PronType": {"Prs", "Dem", "Int", "Rel", "Ind", "Tot", "Neg"}, "Reflex": {"Yes"},
    "Definite": {"Ind"}, "Degree": {"Cmp", "Sup"}, "NumType": {"Card", "Ord"},
}


def draft(lemma: str, upos: str, feats: str) -> tuple[str, str]:
    """Stanza's lemma and features brought nearer the conventions: a verb's lemma (a past stem) as its infinitive, a
    finite verb marked so, features outside the inventory dropped."""
    pairs = dict(p.split("=", 1) for p in feats.split("|")) if feats and feats != "_" else {}
    pairs = {k: v for k, v in pairs.items() if k in ALLOWED and all(x in ALLOWED[k] for x in v.split(","))}
    if upos in ("VERB", "AUX"):
        lemma = lemma.split("#")[0]
        if lemma.endswith(("ت", "د")):
            lemma += "ن"
        if "Person" in pairs and "VerbForm" not in pairs:
            pairs["VerbForm"] = "Fin"
    out = "|".join(f"{k}={pairs[k]}" for k in sorted(pairs, key=str.lower))
    return lemma, out or "_"


def tokens(hemistich: str) -> list[tuple[str, bool]]:
    """(token, space after) for one hemistich or prose line."""
    out: list[tuple[str, bool]] = []
    for word in hemistich.split(" "):
        parts = [p for p in re.split(f"([{re.escape(PUNCT)}])", word) if p]
        for i, part in enumerate(parts):
            out.append((part, i == len(parts) - 1))
    return out


def main(couplets_tsv: str, out_dir: str) -> None:
    resources = os.path.expanduser("~/.cache/shahnameh-tools/stanza")
    stanza.download("fa", model_dir=resources, processors="tokenize,mwt,pos,lemma", verbose=False)
    nlp = stanza.Pipeline("fa", dir=resources, processors="tokenize,mwt,pos,lemma", tokenize_pretokenized=True,
                          download_method=None, verbose=False)
    sections: dict[str, list[str]] = {}
    rows = [line.rstrip("\n").split("\t") for line in open(couplets_tsv, encoding="utf-8") if line.strip()]
    sentences = []
    for n, where, text in rows:
        toks = []
        for half in text.split(" ... "):
            toks += [("...", True), *tokens(half)] if toks else tokens(half)
        sentences.append((n, where, text, toks))
    doc = nlp([[t for t, _ in toks] for _, _, _, toks in sentences])
    for (n, where, text, toks), sent in zip(sentences, doc.sentences):
        words = sent.words
        if len(words) != len(toks):
            raise SystemExit(f"{n}: stanza returned {len(words)} words for {len(toks)} tokens")
        section = where.split(".")[0]
        lines = [f"# sent_id = {n}", f"# section = {where}", f"# text = {text}"]
        for i, ((form, space), word) in enumerate(zip(toks, words), start=1):
            if form in PUNCT or form == "...":
                lemma, upos, feats = form, "PUNCT", "_"
            else:
                upos = word.upos or "X"
                lemma, feats = draft(word.lemma or form, upos, word.feats or "_")
            misc = "_" if space or i == len(toks) else "SpaceAfter=No"
            lines.append("\t".join([str(i), form, lemma, upos, "_", feats, "_", "_", "_", misc]))
        sections.setdefault(section, []).append("\n".join(lines))
    os.makedirs(out_dir, exist_ok=True)
    for section, blocks in sections.items():
        header = f"# generator = Stanza {stanza.__version__}, Persian (PerDT), draft before hand correction\n"
        with open(os.path.join(out_dir, f"{section}.conllu"), "w", encoding="utf-8") as f:
            f.write(header + "\n" + "\n\n".join(blocks) + "\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
