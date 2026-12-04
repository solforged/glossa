# Aeschylus, *Persians*: review notes

The Greek is Herbert Weir Smyth's text (Loeb, 1926), as Perseus and GLAUx 2.1 give it (`0085-002`, pinned in [sources.ts](sources.ts)), with GLAUx's hand-checked annotation and its speakers. It has 1,076 numbered lines. In the lyrics, GLAUx leaves some numbers out and prints 1012 before 1011, and the reader keeps GLAUx's lines.

[build.ts](build.ts) adds the following for this play:

- `TAG_FIXES`, a new option of the shared GLAUx reader ([lib/glaux-text.ts](../lib/glaux-text.ts)). It corrects GLAUx's tag of *κἀθέων* (808), "and godless", which GLAUx tags as a pronoun.
- `LEMMA_FIXES` maps eight lemmas to the dictionaries' headwords, among them the cries οἰοῖ and οἰοιοῖ, mapped to οἴ.
- `NO_ENTRY` glosses three Persian commanders (Amistres, Astaspes, Masistres) and three rare compounds (*prōtomoiros*, *podoucheō*, *haimatosphagēs*).

The English in [persians.en.md](persians.en.md) is a new AI-assisted prose draft, a speech, exchange or stanza to a row, with each turn under its speaker. **No reader of Greek has reviewed it yet.** Six translators drafted it, and three reviewers checked every speech against the Greek.

## Conventions

- Speakers are named as GLAUx assigns the lines. At his first appearance (681) the ghost is "Ghost of Darius", and after that he is "Darius".
- The lament's cries are transliterated (*oioi*, *otototoi*), not translated.
- The catalogues of Persian names keep the names as printed, with one note for each catalogue.

## Check first

1. **353–514**: the Messenger's account of Salamis and Psyttaleia.
2. **675–676**: a crux (†).
3. **739–842**: Darius' judgement on Xerxes and his prophecy of Plataea.
4. **852–907**: the ode on Darius' empire and its places.
5. **908–1076**: the final lament, the lyric lines most damaged.

## Recommendations

- GLAUx also has the *Seven against Thebes* (`0085-004`) and the *Suppliants* (`0085-001`). With them every surviving play of Aeschylus would be in the reader.
- Garvie's commentary (Oxford, 2009) and Hall's (Aris & Phillips, 1996) are the standard aids for checking the draft.
