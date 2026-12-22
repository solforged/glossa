// Pinned sources of the Sanskrit reader and its classical collections: each work's DCS file (text and annotation) and the
// DCS dictionary, from one commit of the Digital Corpus of Sanskrit (Oliver Hellwig, CC BY 4.0), which the Ṛgveda, the
// Upaniṣads and the Bhagavadgītā pin too (<collection>/sources.ts). The English of every classical work is the reader's own
// (<collection>/<work>.en.md). The CDSL dictionaries are kept with the language pack (packs/san/build/sources.ts).
import { join } from "node:path";
import { ROOT } from "../../../scripts/core/outputs";

export const DCS_COMMIT = "8aeed5a1343d0e48b64eb32af8c00e8c6eb29359";
export const CACHE = join(ROOT, ".cache", "sources", "sanskrit");

const DCS = `https://raw.githubusercontent.com/OliverHellwig/sanskrit/${DCS_COMMIT}`;

/**
 * Each work's DCS file, by work slug, and the number its rows are cited under ("1" of "Megh. 1.5"), if any: DCS
 * numbers the verses of each file from 1.
 */
export const DCS_FILES: Readonly<Record<string, { file: string; part?: string }>> = {
  "meghaduta-1": { file: "Meghadūta/Meghadūta-0000-Megh, Pūrvameghaḥ-2848.conllu", part: "1" },
  "meghaduta-2": { file: "Meghadūta/Meghadūta-0001-Megh, Uttarameghaḥ-7334.conllu", part: "2" },
  "kumarasambhava-1": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0000-KumSaṃ, 1-7305.conllu", part: "1" },
  "kumarasambhava-2": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0001-KumSaṃ, 2-7312.conllu", part: "2" },
  "kumarasambhava-3": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0002-KumSaṃ, 3-7315.conllu", part: "3" },
  "kumarasambhava-4": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0003-KumSaṃ, 4-7328.conllu", part: "4" },
  "kumarasambhava-5": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0004-KumSaṃ, 5-7332.conllu", part: "5" },
  "kumarasambhava-6": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0005-KumSaṃ, 6-7343.conllu", part: "6" },
  "kumarasambhava-7": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0006-KumSaṃ, 7-8650.conllu", part: "7" },
  "kumarasambhava-8": { file: "Kumārasaṃbhava/Kumārasaṃbhava-0007-KumSaṃ, 8-8657.conllu", part: "8" },
  "nitisataka": { file: "Śatakatraya/Śatakatraya-0000-ŚTr, 1-9676.conllu" },
  "buddhacarita-3": { file: "Buddhacarita/Buddhacarita-0002-BCar, 3-6776.conllu", part: "3" },
  "buddhacarita-13": { file: "Buddhacarita/Buddhacarita-0012-BCar, 13-6967.conllu", part: "13" },
  "saundarananda-4": { file: "Saundarānanda/Saundarānanda-0003-SaundĀ, 4-10435.conllu", part: "4" },
  "saundarananda-5": { file: "Saundarānanda/Saundarānanda-0004-SaundĀ, 5-10460.conllu", part: "5" },
  "saundarananda-6": { file: "Saundarānanda/Saundarānanda-0005-SaundĀ, 6-10488.conllu", part: "6" },
  "mulamadhyamakakarika-24": { file: "Mūlamadhyamakārikāḥ/Mūlamadhyamakārikāḥ-0023-MMadhKār, 24-3676.conllu", part: "24" },
  "mulamadhyamakakarika-25": { file: "Mūlamadhyamakārikāḥ/Mūlamadhyamakārikāḥ-0024-MMadhKār, 25-3677.conllu", part: "25" },
  "kiratarjuniya-1": { file: "Kirātārjunīya/Kirātārjunīya-0000-Kir, 1-2265.conllu", part: "1" },
  "kiratarjuniya-2": { file: "Kirātārjunīya/Kirātārjunīya-0001-Kir, 2-9080.conllu", part: "2" },
  "amarusataka": { file: "Amaruśataka/Amaruśataka-0000-AmaruŚ, 1-950.conllu" },
  "ramayana-1-1": { file: "Rāmāyaṇa/Rāmāyaṇa-0000-Rām, Bā, 1-1067.conllu", part: "1.1" },
  "ramayana-1-2": { file: "Rāmāyaṇa/Rāmāyaṇa-0001-Rām, Bā, 2-1070.conllu", part: "1.2" },
  "ramayana-3-40": { file: "Rāmāyaṇa/Rāmāyaṇa-0226-Rām, Ār, 40-1718.conllu", part: "3.40" },
  "ramayana-3-41": { file: "Rāmāyaṇa/Rāmāyaṇa-0227-Rām, Ār, 41-1720.conllu", part: "3.41" },
  "ramayana-3-42": { file: "Rāmāyaṇa/Rāmāyaṇa-0228-Rām, Ār, 42-1721.conllu", part: "3.42" },
  "ramayana-3-43": { file: "Rāmāyaṇa/Rāmāyaṇa-0229-Rām, Ār, 43-1725.conllu", part: "3.43" },
  "ramayana-3-44": { file: "Rāmāyaṇa/Rāmāyaṇa-0230-Rām, Ār, 44-1727.conllu", part: "3.44" },
  "ramayana-3-45": { file: "Rāmāyaṇa/Rāmāyaṇa-0231-Rām, Ār, 45-1731.conllu", part: "3.45" },
  "ramayana-3-46": { file: "Rāmāyaṇa/Rāmāyaṇa-0232-Rām, Ār, 46-1732.conllu", part: "3.46" },
  "ramayana-3-47": { file: "Rāmāyaṇa/Rāmāyaṇa-0233-Rām, Ār, 47-1736.conllu", part: "3.47" },
  "ramayana-3-48": { file: "Rāmāyaṇa/Rāmāyaṇa-0234-Rām, Ār, 48-1737.conllu", part: "3.48" },
  "ramayana-3-49": { file: "Rāmāyaṇa/Rāmāyaṇa-0235-Rām, Ār, 49-1739.conllu", part: "3.49" },
  "ramayana-3-50": { file: "Rāmāyaṇa/Rāmāyaṇa-0236-Rām, Ār, 50-1744.conllu", part: "3.50" },
  "ramayana-3-51": { file: "Rāmāyaṇa/Rāmāyaṇa-0237-Rām, Ār, 51-1745.conllu", part: "3.51" },
  "ramayana-3-52": { file: "Rāmāyaṇa/Rāmāyaṇa-0238-Rām, Ār, 52-1746.conllu", part: "3.52" },
  "ramayana-3-53": { file: "Rāmāyaṇa/Rāmāyaṇa-0239-Rām, Ār, 53-1747.conllu", part: "3.53" },
  "ramayana-3-54": { file: "Rāmāyaṇa/Rāmāyaṇa-0240-Rām, Ār, 54-1749.conllu", part: "3.54" },
  "gitagovinda-1": { file: "Gītagovinda/Gītagovinda-0000-GītGov, 1-2479.conllu", part: "1" },
  "mahabharata-2-56": { file: "Mahābhārata/Mahābhārata-0281-MBh, 2, 56-9316.conllu", part: "2.56" },
  "mahabharata-2-57": { file: "Mahābhārata/Mahābhārata-0282-MBh, 2, 57-9317.conllu", part: "2.57" },
  "mahabharata-2-58": { file: "Mahābhārata/Mahābhārata-0283-MBh, 2, 58-9318.conllu", part: "2.58" },
  "mahabharata-2-59": { file: "Mahābhārata/Mahābhārata-0284-MBh, 2, 59-9319.conllu", part: "2.59" },
  "mahabharata-2-60": { file: "Mahābhārata/Mahābhārata-0285-MBh, 2, 60-9320.conllu", part: "2.60" },
  "mahabharata-2-61": { file: "Mahābhārata/Mahābhārata-0286-MBh, 2, 61-9321.conllu", part: "2.61" },
  "mahabharata-2-62": { file: "Mahābhārata/Mahābhārata-0287-MBh, 2, 62-9322.conllu", part: "2.62" },
  "mahabharata-2-63": { file: "Mahābhārata/Mahābhārata-0288-MBh, 2, 63-9323.conllu", part: "2.63" },
  "mahabharata-2-64": { file: "Mahābhārata/Mahābhārata-0289-MBh, 2, 64-9324.conllu", part: "2.64" },
  "mahabharata-2-65": { file: "Mahābhārata/Mahābhārata-0290-MBh, 2, 65-9325.conllu", part: "2.65" },
  "mahabharata-3-50": { file: "Mahābhārata/Mahābhārata-0347-MBh, 3, 50-1276.conllu", part: "3.50" },
  "mahabharata-3-51": { file: "Mahābhārata/Mahābhārata-0348-MBh, 3, 51-1278.conllu", part: "3.51" },
  "mahabharata-3-52": { file: "Mahābhārata/Mahābhārata-0349-MBh, 3, 52-1279.conllu", part: "3.52" },
  "mahabharata-3-53": { file: "Mahābhārata/Mahābhārata-0350-MBh, 3, 53-1284.conllu", part: "3.53" },
  "mahabharata-3-54": { file: "Mahābhārata/Mahābhārata-0351-MBh, 3, 54-1285.conllu", part: "3.54" },
  "mahabharata-3-55": { file: "Mahābhārata/Mahābhārata-0352-MBh, 3, 55-2532.conllu", part: "3.55" },
  "mahabharata-3-56": { file: "Mahābhārata/Mahābhārata-0353-MBh, 3, 56-2534.conllu", part: "3.56" },
  "mahabharata-3-57": { file: "Mahābhārata/Mahābhārata-0354-MBh, 3, 57-2535.conllu", part: "3.57" },
  "mahabharata-3-58": { file: "Mahābhārata/Mahābhārata-0355-MBh, 3, 58-2536.conllu", part: "3.58" },
  "mahabharata-3-59": { file: "Mahābhārata/Mahābhārata-0356-MBh, 3, 59-2537.conllu", part: "3.59" },
  "mahabharata-3-60": { file: "Mahābhārata/Mahābhārata-0357-MBh, 3, 60-2538.conllu", part: "3.60" },
  "mahabharata-3-61": { file: "Mahābhārata/Mahābhārata-0358-MBh, 3, 61-2539.conllu", part: "3.61" },
  "mahabharata-3-62": { file: "Mahābhārata/Mahābhārata-0359-MBh, 3, 62-2540.conllu", part: "3.62" },
  "mahabharata-3-63": { file: "Mahābhārata/Mahābhārata-0360-MBh, 3, 63-2542.conllu", part: "3.63" },
  "mahabharata-3-64": { file: "Mahābhārata/Mahābhārata-0361-MBh, 3, 64-2548.conllu", part: "3.64" },
  "mahabharata-3-65": { file: "Mahābhārata/Mahābhārata-0362-MBh, 3, 65-2549.conllu", part: "3.65" },
  "mahabharata-3-66": { file: "Mahābhārata/Mahābhārata-0363-MBh, 3, 66-2551.conllu", part: "3.66" },
  "mahabharata-3-67": { file: "Mahābhārata/Mahābhārata-0364-MBh, 3, 67-2552.conllu", part: "3.67" },
  "mahabharata-3-68": { file: "Mahābhārata/Mahābhārata-0365-MBh, 3, 68-2553.conllu", part: "3.68" },
  "mahabharata-3-69": { file: "Mahābhārata/Mahābhārata-0366-MBh, 3, 69-2554.conllu", part: "3.69" },
  "mahabharata-3-70": { file: "Mahābhārata/Mahābhārata-0367-MBh, 3, 70-2555.conllu", part: "3.70" },
  "mahabharata-3-71": { file: "Mahābhārata/Mahābhārata-0368-MBh, 3, 71-2556.conllu", part: "3.71" },
  "mahabharata-3-72": { file: "Mahābhārata/Mahābhārata-0369-MBh, 3, 72-2557.conllu", part: "3.72" },
  "mahabharata-3-73": { file: "Mahābhārata/Mahābhārata-0370-MBh, 3, 73-2558.conllu", part: "3.73" },
  "mahabharata-3-74": { file: "Mahābhārata/Mahābhārata-0371-MBh, 3, 74-2559.conllu", part: "3.74" },
  "mahabharata-3-75": { file: "Mahābhārata/Mahābhārata-0372-MBh, 3, 75-2560.conllu", part: "3.75" },
  "mahabharata-3-76": { file: "Mahābhārata/Mahābhārata-0373-MBh, 3, 76-2561.conllu", part: "3.76" },
  "mahabharata-3-77": { file: "Mahābhārata/Mahābhārata-0374-MBh, 3, 77-2562.conllu", part: "3.77" },
  "mahabharata-3-78": { file: "Mahābhārata/Mahābhārata-0375-MBh, 3, 78-2563.conllu", part: "3.78" },
  "mahabharata-3-277": { file: "Mahābhārata/Mahābhārata-0574-MBh, 3, 277-2855.conllu", part: "3.277" },
  "mahabharata-3-278": { file: "Mahābhārata/Mahābhārata-0575-MBh, 3, 278-2856.conllu", part: "3.278" },
  "mahabharata-3-279": { file: "Mahābhārata/Mahābhārata-0576-MBh, 3, 279-2858.conllu", part: "3.279" },
  "mahabharata-3-280": { file: "Mahābhārata/Mahābhārata-0577-MBh, 3, 280-2859.conllu", part: "3.280" },
  "mahabharata-3-281": { file: "Mahābhārata/Mahābhārata-0578-MBh, 3, 281-2860.conllu", part: "3.281" },
  "mahabharata-3-282": { file: "Mahābhārata/Mahābhārata-0579-MBh, 3, 282-2861.conllu", part: "3.282" },
  "mahabharata-3-283": { file: "Mahābhārata/Mahābhārata-0580-MBh, 3, 283-2862.conllu", part: "3.283" },
  "mahabharata-3-295": { file: "Mahābhārata/Mahābhārata-0592-MBh, 3, 295-2874.conllu", part: "3.295" },
  "mahabharata-3-296": { file: "Mahābhārata/Mahābhārata-0593-MBh, 3, 296-2875.conllu", part: "3.296" },
  "mahabharata-3-297": { file: "Mahābhārata/Mahābhārata-0594-MBh, 3, 297-2876.conllu", part: "3.297" },
  "mahabharata-3-298": { file: "Mahābhārata/Mahābhārata-0595-MBh, 3, 298-2877.conllu", part: "3.298" },
  "mahabharata-5-138": { file: "Mahābhārata/Mahābhārata-0801-MBh, 5, 138-8093.conllu", part: "5.138" },
  "mahabharata-5-139": { file: "Mahābhārata/Mahābhārata-0802-MBh, 5, 139-8094.conllu", part: "5.139" },
  "mahabharata-5-140": { file: "Mahābhārata/Mahābhārata-0803-MBh, 5, 140-8095.conllu", part: "5.140" },
  "mahabharata-5-141": { file: "Mahābhārata/Mahābhārata-0804-MBh, 5, 141-8096.conllu", part: "5.141" },
  "hitopadesa-0": { file: "Hitopadeśa/Hitopadeśa-0000-Hitop, 0-2243.conllu", part: "0" },
  "kathasaritsagara-1-1": { file: "Kathāsaritsāgara/Kathāsaritsāgara-0000-KSS, 1, 1-9907.conllu", part: "1.1" },
  "rtusamhara-1": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0000-ṚtuS, Prathamaḥ sargaḥ-2259.conllu", part: "1" },
  "rtusamhara-2": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0001-ṚtuS, Dvitīyaḥ sargaḥ-2260.conllu", part: "2" },
  "rtusamhara-3": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0002-ṚtuS, Tṛtīyaḥ sargaḥ-2261.conllu", part: "3" },
  "rtusamhara-4": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0003-ṚtuS, Caturthaḥ sargaḥ-2262.conllu", part: "4" },
  "rtusamhara-5": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0004-ṚtuS, Pañcamaḥ sargaḥ-2263.conllu", part: "5" },
  "rtusamhara-6": { file: "Ṛtusaṃhāra/Ṛtusaṃhāra-0005-ṚtuS, Ṣaṣṭhaḥ sargaḥ-2264.conllu", part: "6" },
  "caurapancasika": { file: "Caurapañcaśikā/Caurapañcaśikā-0000-CauP, 1-9077.conllu" },
};

/** A work's DCS file under the cache. */
export const dcsFile = (slug: string): string => `dcs/${slug}.conllu`;

/** Cache path → URL. */
export const SOURCES: Readonly<Record<string, string>> = {
  "dictionary.csv": `${DCS}/dcs/data/conllu/lookup/dictionary.csv`,
  ...Object.fromEntries(Object.entries(DCS_FILES).map(([slug, { file }]) =>
    [dcsFile(slug), `${DCS}/dcs/data/conllu/files/${file.split("/").map(encodeURIComponent).join("/")}`])),
};
