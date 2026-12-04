# Aeschylus (?), *Prometheus Bound*: review notes

The Greek is the Perseus Digital Library's text (Herbert Weir Smyth's Loeb, 1926), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0085-003`). Every one of its 5,916 words has an analysis.

At line 550, GLAUx marks a lacuna the editor prints as empty angle brackets, a word with no form. [packs/grc/build/glaux.ts](../../../packs/grc/build/glaux.ts) now prints it as "…", where it previously stopped the build. Two rare words go in `NO_ENTRY` in [build.ts](build.ts): τηλέπλαγκτοι (577) and εὐνάτειραν (896).

The English in [prometheus-bound.en.md](prometheus-bound.en.md) is a new AI-assisted prose draft. It has 50 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Seven translators drafted it, four reviewers checked every line against the Greek, and three auditors read it again. The review fixed, for example:

- 18 (Prometheus is the child of Themis);
- 262–263 (no pleasure for me to say, and pain for you);
- 774 (the thirteenth generation from Io);
- 834–835 (the wife of Zeus that Io was to be);
- 1024 (the eagle, an uninvited banqueter).

## Conventions

- The silent Force (Βία) has no cue.
- Smyth's text numbers some lines out of order (128–135, 150–151). The English follows the printed order.
- The play's authorship is disputed, and the introduction says so.

## Check first

1. **436–506**: Prometheus' speeches on his gifts to mortals.
2. **545–555**: the Chorus's ode, with the lacuna at 550 and τὸ διαμφίδιον μέλος.
3. **859** φθόνον δὲ σωμάτων ἕξει θεός.
4. **904** ἄπορα πόριμος.
5. **166** Οὐρανίαν γένναν: the race of Heaven, or of Uranus.

## Recommendations

- GLAUx also has Aeschylus' *Persians* (`0085-002`), *Seven against Thebes* (`0085-004`) and *Suppliants* (`0085-001`). Each needs only a `WORKS` entry and its English.
- Griffith's commentary (Cambridge, 1983) would settle most of the doubts above.
