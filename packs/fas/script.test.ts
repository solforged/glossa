import { describe, expect, test } from "bun:test";
import { extractSteingassReading, hasPersianVowels, vocalizedPersianToLatin } from "./script";

describe("Persian script helpers", () => {
  test("hasPersianVowels detects diacritics and leaves unmarked words false", () => {
    expect(hasPersianVowels("اَگَر")).toBe(true);
    expect(hasPersianVowels("سِپَهْ")).toBe(true);
    expect(hasPersianVowels("زَرّین")).toBe(true);
    expect(hasPersianVowels("داد")).toBe(false);
    expect(hasPersianVowels("آگاه")).toBe(false);
    expect(hasPersianVowels("کتاب")).toBe(false);
  });

  test("vocalizedPersianToLatin reads Shahnameh openings in IJMES classical Persian", () => {
    expect(vocalizedPersianToLatin("اَگَر تُندبادی بَرایَد زِ کُنج"))
      .toBe("agar tundbādī barāyad zi kunj");
    expect(vocalizedPersianToLatin("بِخاک اَفگَنَد نارَسیدَه تُرَنج"))
      .toBe("bikhāk afganad nārasīda turanj");
    expect(vocalizedPersianToLatin("سِتَمکارَه خوانیمَش اَر دادگَر"))
      .toBe("sitamkāra khwānīmash ar dādgar");
    expect(vocalizedPersianToLatin("هُنَرمَند دانیمَش اَر بی‌هُنَر"))
      .toBe("hunarmand dānīmash ar bī-hunar");
    expect(vocalizedPersianToLatin("اَگَر مَرگ دادَست بیداد چیست"))
      .toBe("agar marg dādast bīdād chīst");
    expect(vocalizedPersianToLatin("زِ داد این هَمَه بانگ و فَریاد چیست"))
      .toBe("zi dād īn hama bāng u faryād chīst");
    expect(vocalizedPersianToLatin("اَزین راز جانِ تو آگاه نیست"))
      .toBe("azīn rāz jān-i tū āgāh nīst");
    expect(vocalizedPersianToLatin("بِدین پَردَه اَندَر تُرا راه نیست"))
      .toBe("bidīn parda andar turā rāh nīst");
  });

  test("vocalizedPersianToLatin handles classical Persian rules and ZWNJ", () => {
    // Silent final ه vs pronounced final هْ and ه after long vowel; eżāfe -i and -yi.
    expect(vocalizedPersianToLatin("هَمَه")).toBe("hama");
    expect(vocalizedPersianToLatin("بِه")).toBe("bi");
    expect(vocalizedPersianToLatin("سِپَهْ")).toBe("sipah");
    expect(vocalizedPersianToLatin("نُهْ")).toBe("nuh");
    expect(vocalizedPersianToLatin("شاه")).toBe("shāh");
    expect(vocalizedPersianToLatin("شاهِ")).toBe("shāh-i");
    expect(vocalizedPersianToLatin("بارَهٔ")).toBe("bāra-yi");
    expect(vocalizedPersianToLatin("بارَۀ")).toBe("bāra-yi");
    expect(vocalizedPersianToLatin("بارَهِٔ")).toBe("bāra-yi");
    // خو vāv-i maʿdūla, diphthongs, glides, short u written with و, contractions, and shadda.
    expect(vocalizedPersianToLatin("خوَد")).toBe("khwad");
    expect(vocalizedPersianToLatin("خوَرشید")).toBe("khwarshīd");
    expect(vocalizedPersianToLatin("خَورد")).toBe("khward");
    expect(vocalizedPersianToLatin("خواب")).toBe("khwāb");
    expect(vocalizedPersianToLatin("خویش")).toBe("khwīsh");
    expect(vocalizedPersianToLatin("نَو")).toBe("naw");
    expect(vocalizedPersianToLatin("مَی")).toBe("may");
    expect(vocalizedPersianToLatin("بِیامَد")).toBe("biyāmad");
    expect(vocalizedPersianToLatin("بُوَد")).toBe("buvad");
    expect(vocalizedPersianToLatin("سُویِ")).toBe("suy-i");
    expect(vocalizedPersianToLatin("سویِ")).toBe("sūy-i");
    expect(vocalizedPersianToLatin("نُوی")).toBe("nuvī");
    expect(vocalizedPersianToLatin("تُویی")).toBe("tuyī");
    expect(vocalizedPersianToLatin("کاووس")).toBe("kāvūs");
    expect(vocalizedPersianToLatin("کْاین")).toBe("kīn");
    expect(vocalizedPersianToLatin("کْاو")).toBe("kū");
    expect(vocalizedPersianToLatin("بْآفَرین")).toBe("bāfarīn");
    expect(vocalizedPersianToLatin("شِگِفتیْ")).toBe("shigiftī");
    expect(vocalizedPersianToLatin("ثُرَیّا")).toBe("s̱urayyā");
    expect(vocalizedPersianToLatin("نااُمید")).toBe("nā-umīd");
    expect(vocalizedPersianToLatin("بِآوَرد")).toBe("bi-āvard");
    // ZWNJ compounds, copulative و, and enclitic -ī vs standalone vocative ای.
    expect(vocalizedPersianToLatin("می‌رَفت")).toBe("mī-raft");
    expect(vocalizedPersianToLatin("بی‌هُنَر")).toBe("bī-hunar");
    expect(vocalizedPersianToLatin("پَردَه‌سَرای")).toBe("parda-sarāy");
    expect(vocalizedPersianToLatin("گُفت‌وگوی")).toBe("guft-u-gūy");
    expect(vocalizedPersianToLatin("کُشتَه‌اَم")).toBe("kushta-am");
    expect(vocalizedPersianToLatin("نَه‌ای")).toBe("na-ī");
    expect(vocalizedPersianToLatin("ای")).toBe("ay");
    expect(vocalizedPersianToLatin("وَ")).toBe("va");
    expect(vocalizedPersianToLatin("و")).toBe("u");
    expect(vocalizedPersianToLatin("وْ")).toBe("v");
    expect(vocalizedPersianToLatin("دو")).toBe("du");
    // Punctuation preserved.
    expect(vocalizedPersianToLatin("اَگَر، داد ...")).toBe("agar، dād ...");
    // Unvocalized words, decomposed هٔ, bare fatḥatan, ambiguous prose shapes, and non-Persian strings return "".
    expect(vocalizedPersianToLatin("")).toBe("");
    expect(vocalizedPersianToLatin("، ... 123")).toBe("");
    expect(vocalizedPersianToLatin("\u200F")).toBe("");
    expect(vocalizedPersianToLatin("\u200C")).toBe("");
    expect(vocalizedPersianToLatin("کتاب")).toBe("");
    expect(vocalizedPersianToLatin("می‌رفت")).toBe("");
    expect(vocalizedPersianToLatin("قصّه")).toBe("");
    expect(vocalizedPersianToLatin("همهٔ")).toBe("");
    expect(vocalizedPersianToLatin("همۀ")).toBe("");
    expect(vocalizedPersianToLatin("بخشایندهٔ")).toBe("");
    expect(vocalizedPersianToLatin("مثلاً")).toBe("");
    expect(vocalizedPersianToLatin("اصلاً")).toBe("");
    expect(vocalizedPersianToLatin("کاملاً")).toBe("");
    expect(vocalizedPersianToLatin("ابداً")).toBe("");
    expect(vocalizedPersianToLatin("امیر")).toBe("");
    expect(vocalizedPersianToLatin("آمد")).toBe("");
    expect(vocalizedPersianToLatin("دیگر")).toBe("");
    expect(vocalizedPersianToLatin("خود")).toBe("");
    expect(vocalizedPersianToLatin("شود")).toBe("");
    expect(vocalizedPersianToLatin("خوش")).toBe("");
    expect(vocalizedPersianToLatin("خورد")).toBe("");
    expect(vocalizedPersianToLatin("بیت")).toBe("");
    expect(vocalizedPersianToLatin("دوم")).toBe("");
    expect(vocalizedPersianToLatin("سوم")).toBe("");
    expect(vocalizedPersianToLatin("مولی")).toBe("");
    expect(vocalizedPersianToLatin("مولى")).toBe("");
    expect(vocalizedPersianToLatin("پیک")).toBe("");
    expect(vocalizedPersianToLatin("حیوان")).toBe("");
    expect(vocalizedPersianToLatin("میان")).toBe("");
    expect(vocalizedPersianToLatin("خواجه")).toBe("");
  });

  test("extractSteingassReading extracts headword italics and skips parenthetical/compound glosses", () => {
    expect(extractSteingassReading("<i>agar</i>")).toBe("agar");
    expect(extractSteingassReading("(Arabic) <i>kitāb</i>")).toBe("kitāb");
    expect(extractSteingassReading("(Arabic and Persian) <i>āb-rū</i>")).toBe("āb-rū");
    expect(extractSteingassReading('<i>āgar, āgir</i>, <span lang="fa">اگر</span> <i>agar</i>')).toBe("āgar, āgir");
    expect(extractSteingassReading("<i>bar*</i>")).toBe("bar");
    expect(extractSteingassReading("<i>a &amp; b&#39;s &#x101;b &#99999999;</i>")).toBe("a & b's āb &#99999999;");
    expect(extractSteingassReading("(imp. of <i>būdan</i>")).toBeUndefined();
    expect(extractSteingassReading('(<span lang="fa">افروز</span>) <span lang="fa">بستان اپروز</span> <i>bustān-aproz</i>'))
      .toBeUndefined();
    expect(extractSteingassReading("")).toBeUndefined();
  });
});
