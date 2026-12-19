import { describe, expect, test } from "bun:test";
import { hasArabicVowels, joinVocalizedArabic, vocalizedArabicToLatin } from "./script";

describe("Arabic script helpers", () => {
  test("hasArabicVowels detects ḥarakāt, tanwīn, shadda, sukūn, and dagger alif", () => {
    expect(hasArabicVowels("كُتُب")).toBe(true);
    expect(hasArabicVowels("كِتَابًا")).toBe(true);
    expect(hasArabicVowels("بْ")).toBe(true);
    expect(hasArabicVowels("الطبّ")).toBe(true);
    expect(hasArabicVowels("رَحْمٰن")).toBe(true);
    expect(hasArabicVowels("كتب")).toBe(false);
    expect(hasArabicVowels("123")).toBe(false);
  });

  test("joinVocalizedArabic reconstructs clitics, assimilations, and suffix shifts", () => {
    expect(joinVocalizedArabic("بسم", ["بِ", "سْمِ"])).toBe("بِسْمِ");
    expect(joinVocalizedArabic("بلطفه", ["بِ", "لُطْفِ", "هِ"])).toBe("بِلُطْفِهِ");
    expect(joinVocalizedArabic("والحضر", ["وَ", "الحَضَرِ"])).toBe("وَالحَضَرِ");
    // Preposition لِ before ال drops alif, and drops ال before another lām.
    expect(joinVocalizedArabic("للعبادة", ["لِ", "العِبادَةِ"])).toBe("لِلعِبادَةِ");
    expect(joinVocalizedArabic("لله", ["لِ", "اللّٰهِ"])).toBe("لِلّٰهِ");
    expect(joinVocalizedArabic("ولله", ["وَ", "لِ", "اللّٰهِ"])).toBe("وَلِلّٰهِ");
    expect(joinVocalizedArabic("لليل", ["لِ", "اللَّيْلِ"])).toBe("لِلَّيْلِ");
    // Nūn assimilations and interrogative عَمَّ.
    expect(joinVocalizedArabic("مما", ["مِن", "ما"])).toBe("مِمَّا");
    expect(joinVocalizedArabic("ومما", ["وَ", "مِن", "ما"])).toBe("وَمِمَّا");
    expect(joinVocalizedArabic("ممن", ["مِن", "مَنْ"])).toBe("مِمَّنْ");
    expect(joinVocalizedArabic("منا", ["مِن", "نّا"])).toBe("مِنَّا");
    expect(joinVocalizedArabic("عما", ["عَن", "ما"])).toBe("عَمَّا");
    expect(joinVocalizedArabic("عمن", ["عَن", "مَنْ"])).toBe("عَمَّنْ");
    expect(joinVocalizedArabic("عم", ["عَ", "مَّا"])).toBe("عَمَّ");
    expect(joinVocalizedArabic("ألا", ["أَنْ", "لَا"])).toBe("أَلَّا");
    expect(joinVocalizedArabic("إلا", ["إِنْ", "لَا"])).toBe("إِلَّا");
    expect(joinVocalizedArabic("فيما", ["فِي", "مَا"])).toBe("فِيمَا");
    // Suffix-boundary mutations (ة→ت, ى→ا, alif al-wiqāya drop, hamza seat shift).
    expect(joinVocalizedArabic("مقالتك", ["مَقالَةَ", "كَ"])).toBe("مَقالَتَكَ");
    expect(joinVocalizedArabic("أراه", ["أَرَى", "هُ"])).toBe("أَرَاهُ");
    expect(joinVocalizedArabic("قراهم", ["قُرَى", "هُم"])).toBe("قُرَاهُم");
    expect(joinVocalizedArabic("فملكوها", ["فَ", "مَلَّكُوا", "ها"])).toBe("فَمَلَّكُوها");
    expect(joinVocalizedArabic("فألفوه", ["فَ", "أَلْفَوْا", "هُ"])).toBe("فَأَلْفَوْهُ");
    expect(joinVocalizedArabic("وقواه", ["وَ", "قُوا", "هُ"])).toBe("وَقُواهُ");
    expect(joinVocalizedArabic("أخواك", ["أَخَوا", "كَ"])).toBe("أَخَواكَ");
    expect(joinVocalizedArabic("أمعاؤهم", ["أَمْعاءُ", "هُم"])).toBe("أَمْعاؤُهُم");
    expect(joinVocalizedArabic("آبائهم", ["آباءِ", "هِم"])).toBe("آبائِهِم");
    // Prosthetic alif on ابن and hamza-seat differences.
    expect(joinVocalizedArabic("ابن", ["بْنُ"])).toBe("اِبْنُ");
    expect(joinVocalizedArabic("وابن", ["وَ", "بْنِ"])).toBe("وَاِبْنِ");
    expect(joinVocalizedArabic("مبدء", ["مَبْدَإِ"])).toBe("مَبْدَإِ");
    expect(joinVocalizedArabic("يشاءون", ["يَشاؤُونَ"])).toBe("يَشاؤُونَ");
    // Empty, unvocalized, or mismatched segments return surface unchanged.
    expect(joinVocalizedArabic("مقدمة", [])).toBe("مقدمة");
    expect(joinVocalizedArabic("ما", ["ما"])).toBe("ما");
    expect(joinVocalizedArabic("ليس", ["لَبِسَ"])).toBe("ليس");
    expect(joinVocalizedArabic("يبذر", ["يُبَذْرِقُونَ"])).toBe("يبذر");
  });

  test("vocalizedArabicToLatin transliterates in IJMES/ALA-LC style", () => {
    // Opening of Ibn Khaldūn's Muqaddimah.
    expect(vocalizedArabicToLatin("مُقَدِّمَةُ المُؤَلِّفِ")).toBe("muqaddimatu al-muʾallifi");
    expect(vocalizedArabicToLatin("بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ")).toBe("bismi Allāhi al-raḥmāni al-raḥīmi");
    expect(vocalizedArabicToLatin("يَقُولُ العَبْدُ الفَقِيرُ إِلَى اللّٰهِ تَعالَى الغَنِيُّ بِلُطْفِهِ"))
      .toBe("yaqūlu al-ʿabdu al-faqīru ilā Allāhi taʿālā al-ghaniyyu biluṭfihi");
    expect(vocalizedArabicToLatin("الحَمْدُ لِلّٰهِ الَّذِي لَهُ العِزَّةُ وَالجَبَرُوتُ"))
      .toBe("al-ḥamdu lillāhi alladhī lahu al-ʿizzatu wa-l-jabarūtu");
    // Sun letters keep al- without doubling; proclitics attach to al-.
    expect(vocalizedArabicToLatin("اَلْكِتَابُ")).toBe("al-kitābu");
    expect(vocalizedArabicToLatin("وَاَلْكِتَابُ")).toBe("wa-l-kitābu");
    expect(vocalizedArabicToLatin("اَلشَّمْسُ")).toBe("al-shamsu");
    expect(vocalizedArabicToLatin("بِالقِياسِ")).toBe("bi-l-qiyāsi");
    expect(vocalizedArabicToLatin("وَكَالبَيْضَةِ")).toBe("wa-ka-l-bayḍati");
    expect(vocalizedArabicToLatin("وَكَالْقَمَرِ")).toBe("wa-ka-l-qamari");
    expect(vocalizedArabicToLatin("فَكَالْقَمَرِ")).toBe("fa-ka-l-qamari");
    expect(vocalizedArabicToLatin("وَكَالَّذِي")).toBe("wa-ka-lladhī");
    expect(vocalizedArabicToLatin("لِلمُسْلِمِينَ")).toBe("lil-muslimīna");
    expect(vocalizedArabicToLatin("لِلْإِنْسانِ")).toBe("lil-insāni");
    expect(vocalizedArabicToLatin("وَالأَرْضِ")).toBe("wa-l-arḍi");
    expect(vocalizedArabicToLatin("اللَّيْلِ")).toBe("al-layli");
    expect(vocalizedArabicToLatin("وَاللَّيْلِ")).toBe("wa-l-layli");
    expect(vocalizedArabicToLatin("لِلَّيْلِ")).toBe("lil-layli");
    expect(vocalizedArabicToLatin("وَلِلَّيْلِ")).toBe("wa-lil-layli");
    expect(vocalizedArabicToLatin("لِلَّتِي")).toBe("lillatī");
    expect(vocalizedArabicToLatin("لِلَّذِينَ")).toBe("lilladhīna");
    // Allāh variants and non-Allāh homograph اللَّهاةِ.
    expect(vocalizedArabicToLatin("اللّٰه")).toBe("Allāh");
    expect(vocalizedArabicToLatin("اللَّهُ")).toBe("Allāhu");
    expect(vocalizedArabicToLatin("اللهُ")).toBe("Allāhu");
    expect(vocalizedArabicToLatin("وَاللّٰهِ")).toBe("wa-llāhi");
    expect(vocalizedArabicToLatin("بِاللّٰهِ")).toBe("bi-llāhi");
    expect(vocalizedArabicToLatin("وَلِلّٰهِ")).toBe("wa-lillāhi");
    expect(vocalizedArabicToLatin("اللّٰهُمَّ")).toBe("Allāhumma");
    expect(vocalizedArabicToLatin("اللَّهاةِ")).toBe("al-lahāti");
    // Shadda in both combining orders, digraphs, diphthongs, and glides before ā.
    expect(vocalizedArabicToLatin("شَدَّ")).toBe("shadda");
    expect(vocalizedArabicToLatin("شَدَّ")).toBe("shadda");
    expect(vocalizedArabicToLatin("مُتَشَدِّدٌ")).toBe("mutashaddidun");
    expect(vocalizedArabicToLatin("عَدُوٌّ")).toBe("ʿaduwwun");
    expect(vocalizedArabicToLatin("شَيْءٌ")).toBe("shayʾun");
    expect(vocalizedArabicToLatin("أَوْ")).toBe("aw");
    expect(vocalizedArabicToLatin("الأَنْبِياءِ")).toBe("al-anbiyāʾi");
    expect(vocalizedArabicToLatin("وَقُواهُ")).toBe("waquwāhu");
    // Tanwīn (both ًا and اً), alif maqṣūra, tāʾ marbūṭa, alif al-wiqāya, madda, waṣla, مِائَة.
    expect(vocalizedArabicToLatin("كِتَابًا")).toBe("kitāban");
    expect(vocalizedArabicToLatin("نَسَماً")).toBe("nasaman");
    expect(vocalizedArabicToLatin("هُدًى")).toBe("hudan");
    expect(vocalizedArabicToLatin("مُسَمًّى")).toBe("musamman");
    expect(vocalizedArabicToLatin("رَحْمَةً")).toBe("raḥmatan");
    expect(vocalizedArabicToLatin("مُقَدِّمَة")).toBe("muqaddima");
    expect(vocalizedArabicToLatin("حَياة")).toBe("ḥayāh");
    expect(vocalizedArabicToLatin("كَتَبُوا")).toBe("katabū");
    expect(vocalizedArabicToLatin("أَلْفَوْا")).toBe("alfaw");
    expect(vocalizedArabicToLatin("سِوا")).toBe("siwā");
    expect(vocalizedArabicToLatin("آخِرَ")).toBe("ākhira");
    expect(vocalizedArabicToLatin("قُرْآنٌ")).toBe("qurʾānun");
    expect(vocalizedArabicToLatin("وَاِسْتَعْمَرْنا")).toBe("wa-staʿmarnā");
    expect(vocalizedArabicToLatin("وَبِاِنْحِرافٍ")).toBe("wabi-nḥirāfin");
    expect(vocalizedArabicToLatin("بِٱسْمِ")).toBe("bi-smi");
    expect(vocalizedArabicToLatin("ٱلْحَمْدُ")).toBe("al-ḥamdu");
    expect(vocalizedArabicToLatin("مِائَةِ")).toBe("miʾati");
    expect(vocalizedArabicToLatin("باباً")).toBe("bāban");
    expect(vocalizedArabicToLatin("ماءً")).toBe("māʾan");
    // Punctuation preservation, joiners inside words, and unambiguous unmarked particles.
    expect(vocalizedArabicToLatin("بِسْمِ اللّٰهِ، وَالحَمْدُ لِلّٰهِ.")).toBe("bismi Allāhi، wa-l-ḥamdu lillāhi.");
    expect(vocalizedArabicToLatin("مِ\u200Cن")).toBe("min");
    expect(vocalizedArabicToLatin("ما")).toBe("mā");
    expect(vocalizedArabicToLatin("لا")).toBe("lā");
    expect(vocalizedArabicToLatin("في")).toBe("fī");
    // Unvocalized words, bare alifs, and non-Arabic strings return "".
    expect(vocalizedArabicToLatin("")).toBe("");
    expect(vocalizedArabicToLatin("، ... 123")).toBe("");
    expect(vocalizedArabicToLatin("\u200F")).toBe("");
    expect(vocalizedArabicToLatin("اا")).toBe("");
    expect(vocalizedArabicToLatin("الا")).toBe("");
    expect(vocalizedArabicToLatin("كتب")).toBe("");
    expect(vocalizedArabicToLatin("الله")).toBe("");
    expect(vocalizedArabicToLatin("الطبّ")).toBe("");
    expect(vocalizedArabicToLatin("كتاباً")).toBe("");
    expect(vocalizedArabicToLatin("قليلاً")).toBe("");
    expect(vocalizedArabicToLatin("بِسْمِ الله")).toBe("");
  });
});
