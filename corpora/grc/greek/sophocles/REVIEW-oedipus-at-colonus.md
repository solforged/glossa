# Sophocles, *Oedipus at Colonus*: review notes

The Greek is the Perseus Digital Library's text, Francis Storr's Loeb (1912), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0011-007`). Every one of its 10,390 words has an analysis.

[build.ts](build.ts) maps GLAUx's garbled lemmas of crasis, elided and Doric forms to the dictionaries' headwords in `LEMMA_FIXES`. It also maps two Perseus misprints: τείθων (797) for πείθων, and διάζετον (1619) for διάξετον. The Greek shows the misprints as printed. αὐτόπετρος (192) and ἡλιοστεγής (313) go in `NO_ENTRY`.

The English in [oedipus-at-colonus.en.md](oedipus-at-colonus.en.md) is a new AI-assisted prose draft. It has 82 rows, each a speech, an exchange or a stanza, with the speaker named at each turn. **No reader of Greek has reviewed it yet.**

Several translators drafted it, reviewers checked every line against the Greek, and three auditors read it again. The audit fixed, for example:

- 263–264 (the Athenians raise him from his seat, not he himself);
- 441–442 (Oedipus speaks of "the sons", in the first person);
- 924–928 (a double negative);
- 1536 (the gods see *well*, though late);
- 1595 (where Oedipus stands before he sits).

## Conventions

- The English follows the speakers GLAUx gives. Where they are evidently wrong, a note says so and names the usual speaker. This happens at 887–892 (Theseus' arrival), 1163–1165 and 1249–1253.
- The choral odes are divided by strophe and antistrophe.

## Check first

1. **887–892, 1163–1165, 1249–1253**: the speaker cues. The English follows GLAUx, so a fix belongs in the build's speaker overrides, followed by an update to the English.
2. **1028** κοὐκ ἄλλον ἕξεις εἰς τάδε: "Nor will you have any other helper in this".
3. **1594** ἀεὶ ξυνθήματα: "lasting pledges".
4. **1380** θάκημα: "seat", or the suppliant's suit.
5. **188–189** εὐσεβίας ἐπιβαίνοντες: "where we may tread on holy ground".

## Recommendations

- The *Electra* (`0011-005`), *Ajax* (`0011-003`), *Philoctetes* (`0011-006`) and *Women of Trachis* (`0011-001`) remain in GLAUx. Each needs only a `WORKS` entry and its English.
- Jebb's commentary on the *Oedipus Coloneus* would settle most of the doubts above.
