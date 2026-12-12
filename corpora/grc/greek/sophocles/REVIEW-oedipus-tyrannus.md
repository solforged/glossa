# Sophocles, *Oedipus the King*: review notes

The Greek is the Perseus Digital Library's text, Francis Storr's Loeb (1912), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0011-004`). Every one of its 9,280 words has an analysis. As in the *Antigone*, GLAUx keeps only the line numbers Perseus prints in the lyrics, so a numbered "line" there can hold more than one verse.

[build.ts](build.ts) maps three GLAUx lemmas to the dictionaries' headwords: the Doric ἁδυεπής (151) to ἡδυεπής, and τοιγαροῦν (1519) to τοιγάρ. The compound διαπωτάομαι (1310) goes in `NO_ENTRY`.

The English in [oedipus-tyrannus.en.md](oedipus-tyrannus.en.md) is a new AI-assisted prose draft. It has 74 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Eight translators drafted it, four reviewers checked every line against the Greek, and three auditors read it again. The review fixed, for example:

- 852–854 (the prophecy will not come out rightly);
- 873–878 (the hybris ode);
- 1155 (the herdsman pities himself);
- 1235 (θεῖον κάρα, "queenly Jocasta");
- 1481 (his daughters' brother's hands).

## Conventions

- Τύραννος is "tyrant" only in the ode at 873, and "king" elsewhere.
- The double meanings Oedipus speaks without knowing them are kept literal where English allows (the "sowing" at 260 and 460).
- Idioms that mislead in literal English are rendered by sense, with a note: 987 "a great comfort" for "a great eye".

## Check first

1. **1087** οὐ τὸν Ὄλυμπον ἀπείρων: "by Olympus".
2. **1276** ἤρασσʼ ἐπαίρων βλέφαρα: "raised his hand and struck his eyes", with a note giving "lifting his eyelids".
3. **1349–1350** μονάδʼ: "the single shackle". Some editors print νομάδος.
4. **685–686** and **589–593**: corrupt or obscure lyrics, each rendered one way.
5. **130–131**: what the Thebans let go and what they attended to.

## Recommendations

- The *Oedipus at Colonus* is now in the reader too: see [REVIEW-oedipus-at-colonus.md](REVIEW-oedipus-at-colonus.md). GLAUx also has the *Electra* (`0011-005`), *Ajax* (`0011-003`), *Philoctetes* (`0011-006`) and *Women of Trachis* (`0011-001`). Each needs only a `WORKS` entry and its English.
- Jebb's commentary, or Finglass's (Cambridge, 2018), would settle most of the doubts above.
