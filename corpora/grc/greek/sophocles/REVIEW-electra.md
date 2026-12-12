# Sophocles, *Electra*: review notes

The Greek is Francis Storr's text (Loeb, 1912), as Perseus and GLAUx 2.1 give it (`0011-005`, pinned in [sources.ts](sources.ts)), with GLAUx's hand-checked annotation and its speakers. It has 1,510 numbered lines. In the lyrics GLAUx gives some lines a letter and leaves some numbers out, and the reader keeps its numbering. One word needed help from the dictionaries ([build.ts](build.ts)): GLAUx lemmatizes *panchrysōn* (510) as πάγχρυσος, which LSJ lists as παγχρύσεος (`LEMMA_FIXES`). The build reports 100.0% of its 8,698 words annotated.

The English in [electra.en.md](electra.en.md) is a new AI-assisted prose draft in 80 rows, each a speech, an exchange or a stanza, with each turn under its speaker. **No reader of Greek has reviewed it yet.** Eight translators drafted it, and eight reviewers checked every line against the Greek. The reviewers corrected about forty renderings, among them 264–265 (*archomai* is passive), 537–538, 792–793 (Nemesis) and 1127–1130 (the opening of the urn speech).

## Conventions

- Speakers are named as GLAUx assigns the lines. Παιδαγωγός, Orestes' old tutor, is "Old Man". Pylades is on stage but never speaks.
- Speeches over about 40 lines are split into rows at a sentence, with the speaker named again at the head of the new row. The chariot race (680–763) is three rows, and the urn speech (1126–1170) is two.
- 1486–1487 follows the printed οὐ: "what mortal … about to die would not gain by delay?", so Electra urges Orestes to be quick.

## Check first

1. **472–515**: the first stasimon is split into three rows (472, 487, 503), not strictly by strophe and antistrophe. The sense of 493–497 is difficult.
2. **823–870**: the kommos after the news, with the Amphiaraus exchange (841–848) and the elliptical 861–864.
3. **1058–1097**: the second stasimon (the birds, the "double Fury" at 1080).
4. **1264–1287**: the broken sentences of the recognition duet.
5. **1384–1397**: the "hounds" ode. The note no longer says who they are.

## Recommendations

- Sophocles' remaining two plays, *Trachiniae* (`0011-001`) and *Philoctetes* (`0011-006`), would complete the seven. Each needs one line in [sources.ts](sources.ts), an entry in [site.ts](site.ts) and its English.
- Finglass's commentary (Cambridge, 2007) and Jebb's (1894) are the standard aids for checking the draft. Aeschylus' *Libation Bearers* (already in the reader) tells the same story.
