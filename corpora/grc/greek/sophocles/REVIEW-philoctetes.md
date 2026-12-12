# Sophocles, *Philoctetes*: review notes

The Greek is Francis Storr's text (Loeb, 1912), as Perseus and GLAUx 2.1 give it (`0011-006`, pinned in [sources.ts](sources.ts)), with GLAUx's hand-checked annotation and its speakers. It has 1,471 numbered lines. In the lyrics and the split lines GLAUx gives some lines a letter (754a, 1296a), and the reader keeps its numbering. The build reports 100.0% of its 8,823 words annotated.

GLAUx garbles a dozen lemmas in this play. [build.ts](build.ts) repairs them:

- `LEMMA_FIXES` covers crasis (οὑκείνου 625, ἐμοὔστι 812), contracted and Doric forms (προύχει, προὐφάνη, τοσῷδ', πέρσοιεν, ταύταν) and the drawn-out cry at 746, which maps to παπαῖ.
- `NO_ENTRY` glosses the cry ἀᾶ (732, 737).
- `TAG_FIXES` makes εἰσοπίσω (1103) an adverb and πέργαμα (1334) a noun; GLAUx had tagged both as verbs.

The English in [philoctetes.en.md](philoctetes.en.md) is a new AI-assisted prose draft in 76 rows, each a speech, an exchange or a stanza, with each turn under its speaker. **No reader of Greek has reviewed it yet.** Eight translators drafted it, and eight reviewers checked every line against the Greek. The reviewers fixed:

- 3–4 (Neoptolemus "reared by the mightiest father");
- 391–402 (the chorus' false oath to Earth);
- 607–621 (the Merchant's tale);
- 1028;
- 1221–1222.

## Conventions

- Speakers are named as GLAUx assigns the lines. Ἔμπορος is "Merchant", one of Odysseus' sailors in disguise.
- Philoctetes' cries of pain are kept as cries ("Papai!", "Ah, ah!").
- Speeches over about 40 lines are split at a sentence, with the speaker named again at the head of the new row.

## Check first

1. **391–402 and 507–518**: the chorus' lyrics supporting the deception.
2. **730–826**: the attack of pain, a broken exchange with many cries.
3. **827–864**: the sleep ode and the kommos, where the Greek is obscure (833–838, 852–854).
4. **1081–1217**: Philoctetes' lyric lament and the chorus' replies.
5. **1409–1444**: Heracles' speech, and 1461, the "Lycian" water.

## Recommendations

- *Trachiniae* (`0011-001`) is the only one of Sophocles' seven plays not yet in the reader. It needs one line in [sources.ts](sources.ts), an entry in [site.ts](site.ts) and its English.
- To check the draft, compare it with Schein's commentary (Cambridge, 2013) and Jebb's (1898).
