# Kālidāsa, *Meghadūta*: review notes

The Sanskrit is the Digital Corpus of Sanskrit's text: 67 verses of the Pūrvamegha and 55 of the Uttaramegha, each in two half-verses. Every word is annotated by hand, with compounds and sandhi divided. DCS leaves three compound members without a written form (1.51 *-muṣām*, 2.21 *-bhāsam*, 2.41 *-vipadām*). The build supplies those forms from the written token ([build.ts](../build.ts) `FORM_REPAIRS`).

DCS does not name its edition. Its verse count (122) is close to Mallinātha's vulgate, but verses may differ from the edition you know.

The English in `meghaduta-1.en.md` and `meghaduta-2.en.md` is a new AI-assisted prose draft, one paragraph per verse. Four translators drafted it, and a second pass checked every verse against the Sanskrit. **No reader of Sanskrit has reviewed it yet.**

The second pass fixed many construals. For example, at 1.6 "who takes what shape he wills" was moved from Indra to the cloud, and 1.23 now has the Siddhas counting the cranes. At 2.37 the neck in the dream is the yakṣa's.

## Check first

1. **1.44**: DCS's second half-verse lacks its last pāda. The draft translates what is printed and notes the gap. Collate with a printed edition.
2. **1.16**: DCS prints *abhijñaiḥ*, "skilled in" the play of brows, for the village women. The common reading is *anabhijñaiḥ*, "unskilled". The draft follows DCS.
3. **1.38**: *apy anyasmin* is read with Mallinātha as "at another time" (*kāle*), though DCS's lemmas divide it oddly.
4. **1.3**: *kautukādhānahetoḥ* is taken as the cloud's being the cause that stirs the yakṣa's longing. It is a construal call.
5. **2.13**: *pratidaśamukham* is read as "facing Rāvaṇa", and Candrahāsa as Rāvaṇa's sword.
6. **2.22**: *śyāmā* ("dark", or a type of woman) and *śikharidaśanā* ("sharp-toothed", or "teeth like pomegranate seeds") are both disputed. The draft takes the first sense of each.
7. **2.41**: *ātmanaḥ* is "of your own accord". "For your own benefit" is also defended.
8. **2.46**: DCS's *tvanmukhasyāsya bāle* is odd, and the construal is doubtful.
9. **2.54**: The note identifies the mountain as Kailāsa, the traditional reading, though the text names none.

## Recommendations

- Name the edition DCS follows, or collate the text against Hultzsch (1911) or Mallinātha's vulgate, before citing verse numbers.
- The same reader takes more DCS texts with no new code. Each needs an entry in `sources.ts` `DCS_FILES`, a work in `site.ts`, and its English. Candidates are the other cantos of the *Kumārasaṃbhava*, Aśvaghoṣa's *Buddhacarita* and the *Hitopadeśa*. DCS's *Yogasūtra* is not ready: its files skip sūtras (1.41–43, 1.45) and number book 4 differently from the standard text.

The fifth canto of the *Kumārasaṃbhava* has its own notes: [REVIEW-kumarasambhava-5.md](REVIEW-kumarasambhava-5.md).
