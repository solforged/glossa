# Kālidāsa, *Kumārasaṃbhava* 2 and 6: review notes

The Sanskrit and its annotation come from the Digital Corpus of Sanskrit's files of the second and sixth cantos (`KumSaṃ, 2` and `KumSaṃ, 6`), pinned in [sources.ts](../sources.ts). They have 64 and 95 verses, one row each, cited by canto and verse (`Kum. 6.84`). With cantos 1 and 3–5 already in the reader, the first six cantos are now complete: from Pārvatī's birth to the agreement on her marriage.

Two adjustments in [build.ts](../build.ts) were needed:

- DCS has only the second half of 6.38. The build used to require every verse to start at its first half. It now accepts a verse that starts at a later half, but it still rejects a skipped half in the middle of a verse.
- DCS analyses four words without giving their forms: *śriyām* (2.2), *bhājaḥ* (2.7), *tviṣā* (2.23) and *bhujām* (6.72). `FORM_REPAIRS` supplies them.

A few other verses lack words in DCS (among them 6.2, 6.40, 6.41, 6.49 and 6.68). The English translates what is there.

The English in `kumarasambhava-2.en.md` and `kumarasambhava-6.en.md` is a new AI-assisted prose draft. **No reader of Sanskrit has reviewed it yet.** Five translators drafted it, and five reviewers checked every verse against the Sanskrit and DCS's lemmas.

## Conventions

- Names and epithets are kept as each verse gives them, and a note explains each epithet the first time.
- Speeches are in quotation marks, opened and closed in each verse: the gods' hymn, Bṛhaspati and Brahmā in canto 2, and Śiva, the sages and Aṅgiras in canto 6.

## Check first

1. **2.4–2.15**: the gods' hymn to Brahmā, especially 2.12 (*nyāyais tribhiḥ*, here the three Vedic accents), 2.17 (his fourfold speech) and 2.18 (*yugabāhubhyaḥ*, rendered literally).
2. **2.60**: "she can bear Śambhu's seed, and his watery form mine". This follows Mallinātha, where Śiva's watery form is one of his eight forms.
3. **6.18**: whether *brahmayoni* refers to Śiva.
4. **6.40–6.41**: the music and the "house-mechanisms" (*gṛhayantra*) of Oṣadhiprastha.
5. **6.70 and 6.76**: Aṅgiras' praise of the Ganges and of the elements that uphold the universe in Śiva.

## Recommendations

- Cantos 7 (the wedding) and 8 (the love of Śiva and Pārvatī) would finish what is usually read as Kālidāsa's poem. They are in DCS as `KumSaṃ, 7` and `KumSaṃ, 8`.
- To check the draft, compare it with David Smith's translation in the Clay Sanskrit Library (2005) and with Mallinātha's commentary.
