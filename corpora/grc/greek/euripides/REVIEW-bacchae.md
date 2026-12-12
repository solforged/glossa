# Euripides, *Bacchae*: review notes

The Greek is the Perseus Digital Library's text (Gilbert Murray's Oxford text, 1902), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0006-017`). Every one of its 7,581 words has an analysis. GLAUx writes one of Dionysus' cues unaccented, which `SPEAKERS` in [build.ts](build.ts) corrects.

[build.ts](build.ts) maps six GLAUx lemmas to the dictionaries' headwords, among them εὐοἵς to εὐοῖ (141), γέλων to γέλως (250, 1081) and κατακτ́ω to κατακτείνω (1289). Two rare words go in `NO_ENTRY`: πρόβακχε (413) and θηραγρευτᾶς (1020).

The English in [bacchae.en.md](bacchae.en.md) is a new AI-assisted prose draft. It has 70 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Eight translators drafted it, four reviewers checked every line against the Greek, and three auditors read it again. The review fixed, for example:

- 545–546 (Pentheus will bind "me, the follower of Bromius");
- 759 (the villagers, plundered by the bacchants);
- 1262 (you will seem not to be unfortunate);
- 1323–1324 (the adjectives for Pentheus and his mother);
- 1358–1359 (Harmonia as the serpent).

## Conventions

- Dionysus in disguise is still cued as Dionysus.
- The cult cries (εὐοῖ) and the ode refrains are rendered the same way each time.
- Murray prints 848 before 847, and the English follows his order with a note.
- The lacuna after 1329 is marked with a note.
- GLAUx labels the messenger at 1024 as a second messenger and later as "Messenger". The cues follow GLAUx, and a note says they are the same man.

## Check first

1. **395–396** τὸ σοφὸν δʼ οὐ σοφία: the famous line and its second half.
2. **606–607** and **1002–1010**: corrupt passages, each rendered one way.
3. **877–881, 897–901**: the refrain "what is wisdom".
4. **1365** the swan and the drone.
5. **1371–1380**: the broken farewell after the lacuna.

## Recommendations

- The *Hippolytus* and *Trojan Women* are now in the reader too: see [REVIEW-hippolytus.md](REVIEW-hippolytus.md) and [REVIEW-trojan-women.md](REVIEW-trojan-women.md).
- Dodds's commentary (Oxford, 1960) would settle most of the doubts above.
