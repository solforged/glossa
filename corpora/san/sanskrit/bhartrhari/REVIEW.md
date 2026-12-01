# Bhartṛhari, *Nītiśataka*: review notes

The Sanskrit is the Digital Corpus of Sanskrit's text of the first century of the *Śatakatraya* (`Śatakatraya-0000-ŚTr, 1`): 109 verses of two halves each, every word lemmatised and tagged. DCS's file does not name its edition. The recensions of the *Śatakatraya* differ widely in order and content, so verse numbers will not match every printed text. One word without a written form, in verse 46, is supplied in `FORM_REPAIRS` ([../build.ts](../build.ts)).

The English in [nitisataka.en.md](nitisataka.en.md) is a new AI-assisted translation, one verse to a row. **No reader of Sanskrit has reviewed it yet.** Four translators drafted it, two reviewers checked every verse against the Sanskrit and DCS's parse, and one editor read the whole for consistency.

The review pass fixed, for example, verse 15 (the poets are the gems, and the bad appraisers are to blame), verse 28 (the vow of the good, clause by clause), verse 64 (silence after doing a kindness, not kind speech) and verse 85 (it is the snake that leaves, by the very hole the mouse gnawed).

## Conventions

- Prose, one paragraph a verse, keeping the images in order and the point where the verse puts it.
- *sajjana* is "the good", *khala* and *durjana* "the wicked" or "villain", *mūrkha* "fool", and *vidhi* and *daiva* "fate".
- Names keep their diacritics. Notes explain myths (Rāhu, Maināka, the churning of the ocean) and puns (*rasa* in verse 24) that the English cannot carry.

## Check first

1. **Verse 10**: the descent of the Gaṅgā (*gaṅgeyam … padam upagatā stokam*), and how far the verse's irony extends.
2. **Verse 59**: a long genitive chain on *nīcasya*. The draft's *prāgjāta* ("long since formed") could instead mean "of earlier births".
3. **Verse 85**: DCS reads *yātaḥ yathā*, which does not scan and is probably corrupt. *yathā* is left untranslated.
4. **Verse 98** *satkriyā*: the draft personifies it as Good Action. "Hospitality" or "honour" are alternatives.
5. **Verse 100**: *carati* has no object, and other recensions may supply one.
6. **Verses 26, 48 and 109**: the construal of *pareṣām*, of *yeṣām … teṣām*, and of *lajjāguṇaugha*.

## Recommendations

- The *Śṛṅgāraśataka* and *Vairāgyaśataka* are the next two DCS files (`ŚTr, 2` and `ŚTr, 3`). They can follow with no new code: add them to `DCS_FILES` and the collection, with a translation file each.
- A concordance to Kosambi's critical edition (1948) would help readers who cite it. It needs a source table that is not yet in the repository.
