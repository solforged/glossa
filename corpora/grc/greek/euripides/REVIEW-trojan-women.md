# Euripides, *Trojan Women*: review notes

The Greek is the Perseus Digital Library's text (Gilbert Murray's Oxford text, 1902), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0006-011`). Every one of its 7,143 words has an analysis.

[build.ts](build.ts) maps fourteen GLAUx lemmas to the dictionaries' headwords. Among them are two crasis forms (χἁτέρων 362, χἄτερα 620), the cries εὐἅν (326) and ὀττοτοτοτοτοῖ (1287, 1294), and Πέργαμα (598), which GLAUx parses as a verb. Two rare words go in `NO_ENTRY`: εὐρείτᾳ (810) and κατέκναψε (1253).

The English in [trojan-women.en.md](trojan-women.en.md) is a new AI-assisted prose draft. It has 47 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Seven translators drafted it, four reviewers checked every line against the Greek, and three auditors read it again. The review fixed, for example:

- 552–567 (νεανίδων, young women, not young men);
- 600 (Paris has brought the yoke of slavery);
- 990 (Aphrodite's name and ἀφροσύνη, folly);
- 1166 (the fear of one who has not reasoned it through);
- 1284–1286 (Talthybius' order to his men).

## Conventions

- GLAUx gives three lines to two speakers each (190, 240, 620), under one number. No row starts at them.
- Murray omits some lines (13–14, 111, 959–960, 962, 1068), and prints two verses as one line at 950 and 965. The notes say so.
- Murray marks several passages as corrupt (†). Each is translated as printed, with a short note.

## Check first

1. **634–644**: Andromache on the dead and the living, with two cruxes (634, 638).
2. **914–965**: Helen's defence, and the obscure 963–965.
3. **570** παρὰ δʼ εἰρεσίᾳ μαστῶν: "beside the rowing of her breasts".
4. **1075–1076** σελᾶναι συνδώδεκα: "twelve moons".
5. **1100–1106**: whether Menelaus or the ship drives her from her homeland.

## Recommendations

- The *Alcestis* (`0006-002`) is a good next choice, also in GLAUx. It needs only a `WORKS` entry and its English.
- Barlow's commentary (Aris and Phillips, 1986) would settle most of the doubts above.
