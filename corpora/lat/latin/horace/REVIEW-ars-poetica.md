# Horace, *Ars Poetica*: review notes

The Latin is the Perseus Digital Library's transcription (`phi0893.phi006.perseus-lat2`): 476 lines. LASLA's annotation (`HorArsPo`) is aligned to the poem as one passage, as in the reader's other own translations ([lib/translated.ts](../lib/translated.ts)). Of the 3,090 words, 99.8% are annotated.

[build.ts](build.ts) makes three changes to the sources:

- Perseus prints the poem without a division, so the build wraps it in one.
- LASLA cites it by line alone, so the build reads the lines as book 1.
- Perseus's misprint *mulius* (439) is corrected to *melius* in `ARS_FIXES`.

Rows and citations are the line number alone (`333`).

The English in [ars-poetica.en.md](ars-poetica.en.md) is a new AI-assisted prose draft with 36 rows, each a paragraph of the argument. **No reader of Latin has reviewed it yet.**

Five translators drafted it, two reviewers checked every line against the Latin, and an auditor read it again. The review fixed, for example:

- 18 (the purple patch, described);
- 40 *lecta potenter*, "chosen within his powers";
- 251–254 (the iambus itself gave its name to the trimeter);
- 258–262 (the spondee burdens the verses, not the poet);
- 359 *bonus … Homerus*, "even good Homer";
- 453–456 (the mad poet's simile).

## Conventions

- The famous tags are rendered so they can be recognized, with a note giving the Latin: *in medias res* (148), *ut pictura poesis* (361), *utile dulci* (343).
- Imagined objectors and Quintilius's advice are in quotation marks. The Empedocles story (464–476) keeps the quotation marks the Latin text gives it.
- Perseus prints 46 before 45. The English keeps that order, with a note.

## Check first

1. **251–262**: the iambic trimeter and the spondee. Which foot does *hic* mean, and what charge does *premit* bring?
2. **234** *dominantia*: "proper" nouns and verbs.
3. **301** *laevus*, and the barber Licinus.
4. **372–373** *columnae*, the booksellers' pillars, and Messalla.
5. **417** *occupet extremum scabies*.

## Recommendations

- LASLA also annotates Horace's *Satires*, *Epistles*, *Epodes* and *Carmen Saeculare*, and Perseus has their Latin. *Epistles* 1 is the natural companion to the *Ars*. The other Horace works can be added with the same code as this one.
- Brink's commentary (Cambridge, 1971) or Rudd's (Cambridge, 1989) would settle most of the doubts above.
