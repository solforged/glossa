# Aeschylus, *Libation Bearers*: review notes

The Greek is the Perseus Digital Library's text (Herbert Weir Smyth's Loeb, 1926), as GLAUx 2.1 tokenizes and annotates it, with its lines and speakers (`0085-006`). Every one of its 5,434 words has an analysis.

Nine GLAUx lemmas are not in the dictionaries, and [build.ts](build.ts) handles them. Three are mapped in `LEMMA_FIXES`: προσείδομαι to προσέοικα, πυρδαῆτις to πυρδαής, and κυπτός to κρυπτός. The last is Perseus's misprint at 773, which the Greek column still shows. Six rare compounds go in `NO_ENTRY`, among them θετοσκυθρωπός (738) and ἀνεπίμομφος (830).

The English in [libation-bearers.en.md](libation-bearers.en.md) is a new AI-assisted prose draft. It has 53 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Six translators drafted it, three reviewers checked every line against the Greek, and three auditors read it again. The review fixed, for example, 599–601 (love that masters the female overpowers unions), 641–645 (the unlawful trampled underfoot), 770 (δεσπότου, the master), 762 (Orestes taken in charge for his father) and 985–986 (the Father, the Sun).

## Conventions

- The kommos (306–478) is divided by strophe and antistrophe, with each singer named.
- Smyth prints lines 225–230 in the order 225, 226, 228, 227, 230, 229. The English follows the sense, and a note says so.
- Smyth's daggers (957–958 and others) are translated for their best sense, with a note.
- At 32 Smyth prints Φοῖβος, and the note gives the usual reading φόβος, "terror".

## Check first

1. **66–83** and especially **70** παναρκέτας νόσου: the sickness that is "all-sufficient".
2. **589–593**: the torches between earth and sky.
3. **665–666** οὐκ ἐπαργέμους: whether modesty clouds the words or not.
4. **783–799**: the prayer of the second stasimon, with its colt and its rhythm.
5. **1014** αὐτόν, and **938** "twofold lion, twofold Ares": the referents.

## Recommendations

- The *Eumenides* (`0085-007`) would complete the *Oresteia*. It needs only a `WORKS` entry and its English.
- Garvie's commentary (Oxford, 1986) would settle most of the doubts above, against West's or Page's text.
