# Tacitus, *Agricola*: review notes

The Latin is Henry Furneaux's text (*Cornelii Taciti Opera Minora*, Oxford, 1900), as Perseus transcribes it (`phi1351.phi001.perseus-lat2`): 46 chapters in 213 sections. LASLA's annotation (`TacAgric`) is aligned a chapter at a time, as for the *Germania*. Of the 6,731 words, 98.3% are annotated. [build.ts](build.ts) now builds both works from the sources in [sources.ts](sources.ts), by slug.

The English in [agricola.en.md](agricola.en.md) is a new AI-assisted translation, one row per chapter and one paragraph per section. **No reader of Latin has reviewed it yet.**

Five translators drafted it, two reviewers checked every sentence against the Latin, and two auditors read it again.

The review fixed, for example, 7.5 (the Twentieth Legion was too powerful, not its commander), 8.2 (Cerialis gave Agricola part of the army), 10.3 *scutulae* (a dish, not a shield), 30.4 (remoteness protects the Britons), 39.1 (Domitian's habit of a joyful face and an anxious heart) and 45.5 (Agricola was lost to them four years before).

## Conventions

- *libertas* is "liberty", *imperium* "rule", *modestia* "restraint". A provincial *legatus* is "governor", and a *legatus legionis* "commander of a legion".
- The speeches of Calgacus (30–32) and Agricola (33–34) are in quotation marks, reopened at each chapter. Calgacus's *ubi solitudinem faciunt, pacem appellant* (30.5) is "where they make a desert, they call it peace".
- Furneaux's cruxes are translated with the usual emendation and a note: 28.2 *uno remige*, 31.5 *bellaturi*, 36.3 *aegre diu stantes*. His bracketed *aciem* (34.3) is in square brackets.
- 45.4 shifts from "you" to "his daughter" as the Latin does.

## Check first

1. **19.4** *emere ultro frumenta ac ludere pretio*: the abuse in the grain levy is obscure.
2. **36.3**: *aegre diu stantes* is one of several emendations.
3. **45.1** *nos Mauricum Rusticumque divisimus*: rendered "we ourselves parted Mauricus and Rusticus".
4. **33.5**: the sense of the fugitives' "most favourable" and "most perilous".
5. **13.4**: the sentence on Gaius Caesar's plans against Britain.

## Recommendations

- LASLA also has the *Dialogus* (`TacDialo`), Perseus `phi1351.phi003`. It needs only a `FILES` entry, a work in [site.ts](site.ts) and its English.
- The *Histories* and *Annals* are in LASLA by book. They would suit the per-book approach of Ovid's [build](../ovid/build.ts).
