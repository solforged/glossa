// Steingass's entries for lemmas that do not find their own by spelling. The annotation spells a lemma in the standard
// way (data/ANNOTATION.md), and the scrape of Steingass spells some headwords otherwise: as he prints them (خرشید for
// خورشید, پلنک for پلنگ, هزبر for هژبر, a compound in two words), under another form of the word (گیس for گیسو, مژگان
// for مژه, نیرم for نریمان), or with a typing error of the scrape's (دلبر for dilīr, یاقتن for yāftan, شاهنشا for
// shāhanshāh), which only the transliteration beside it shows. Some words he gives only inside another entry (bāz
// āmadan under باز), and a verb with a preverb or a participle he often gives only under its simple verb (بردریدن
// under دریدن, تابنده under تابیدن): those name that entry. Each lemma here names the entries, by their id in the
// pinned SQLite file, that are its own; the build stops on an alias that no lemma uses.
export const STEINGASS_ALIASES: Readonly<Record<string, readonly number[]>> = {
  "آفریننده": [3862], // آفریدن, āfrīdan
  "آوردخواه": [63012], // ناورد خواه, nāward-ḵẖẉāh
  "آهرمن": [6101], // اهریمن, āhrīman
  "اندرآمدن": [24611], // در آمدن, dar-āmadan (andar-āmadan)
  "بازآمدن": [7037], // باز, bāz āmadan
  "بازآوردن": [5795], // اوردن, bāz āwardan
  "بازجستن": [18288], // جستن, justan
  "بازشناختن": [36449], // شناختن, shināḵẖtan
  "بدخواه": [8043], // بداخواه, bad-ḵẖẉāh
  "بدسگال": [8109], // بد سکال, bad-sikāl
  "برآراستن": [1413], // آراستن, ārāstan
  "برآویختن": [8385], // برآویخستن, bar-āweḵẖtan
  "برافشاندن": [3956], // افشاندن, afshāndan
  "برخروشیدن": [22511], // خروشیدن, bar-ḵẖuroshīdan
  "بردریدن": [25102], // دریدن, darīdan
  "برفروزیدن": [42777], // فروزیدن, furozīdan
  "برفشاندن": [43076], // فشاندن, fishāndan
  "برگذشتن": [49247], // گذشتن, bar-guẕashtan
  "برگستوان": [49830], // گستوان, gustuwān
  "برگشادن": [49866], // گشادن, bar-gushādan
  "پادشاه": [11660], // پاد شا, pād-shā
  "پلنگ": [13065], // پلنک, palank
  "پویان": [13414], // پوییدن, pūyīdan
  "تابنده": [13952], // تابیدن, tābīdan
  "جهانجو": [19120], // جهانجه, jahān-jo
  "چندگونه": [50573], // گونه, chand-gūna
  "حسرت": [20850], // حسرة, ḥasrat
  "خلعت": [23099], // خلعة, ḵẖil‘at
  "خورشید": [22402], // خرشید, ḵẖur-shed
  "درست": [24835], // درصت, durust
  "دگرگونه": [25635], // دگر گون, digar-gūna
  "دلیر": [25800], // دلبر, dilīr
  "رخشان": [27640], // رخشیدن, raḵẖshīdan
  "رخشنده": [27640], // رخشیدن, raḵẖshīdan
  "ژوپین": [30159, 30634], // زوپین, zūpīn; ژوبین, zhobīn
  "سالخورده": [30895], // سال خورد, sāl-ḵẖẉurd
  "ستاننده": [31490], // ستاندن, satāndan
  "سرآمدن": [9301], // بسر, ba-sar āmadan
  "سربه‌سر": [32074], // سر بسر, sar ba-sar
  "سیاووش": [34159], // سیاوش, siyāwush
  "شاهنشاه": [34902], // شاهنشا, shāhanshāh
  "شبگیر": [35077], // سبگیر, shab-gīr
  "شکیبیدن": [36187], // شکیبندن, shikebīdan
  "شیراوژن": [37028], // شیر اوزن, sher-avzan
  "طلایه": [16178], // تلایه, tilāya
  "کاویان": [46287], // کاویانی درفش, kāwiyānī-dirafsh
  "کینه‌خواه": [48985], // کینه جو, kīna-jo
  "گراینده": [49319], // گرائیدن, girā’īdan
  "گردش": [49393], // کردش, gardish
  "گسارنده": [47114], // کسارنده, gusāranda
  "گفت‌وگو": [49928], // گفتگو, guftgū
  "گونه‌گونه": [50575], // گونه گون, gūna-gūna
  "گیسو": [50731], // گیس, gīs
  "مژه": [56017], // مژگان, muzhagān
  "ناگهان": [62832], // نا گاه, nā-gāh
  "نخچیرجو": [63400], // نخچیر جوی, naḵẖchīr-joy
  "نخستین": [63427], // نخستن, nuḵẖustin
  "نریمان": [65372], // نیرم, nairam
  "نگریستن": [64602], // نگرستن, nigaristan
  "هاماوران": [67327], // هاماور, hāmāwar
  "هرآنکس": [47103], // کس, har kas
  "هرآنگاه": [67762], // هر گاه, har gāh
  "هرکس": [47103], // کس, har kas
  "هژبر": [67880], // هزبر, hizabr
  "یادگار": [69124], // یاد کار, yād-kār
  "یافتن": [69220], // یاقتن, yāftan
};
