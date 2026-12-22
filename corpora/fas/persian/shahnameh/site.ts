// Shahnameh: the story of Rostam and Sohrab from Ferdowsi's Shāhnāma in Ganjoor's Persian, with the lemma and
// grammar of every word, beside Arthur George and Edmond Warner's verse translation (1906). A work per Ganjoor section
// (its Persian title is Ganjoor's, and the build checks it), a row per run of couplets that a run of Warner's paragraphs
// translates (data/alignment.tsv). The Persian reads right to left (LanguagePack.dir), with the English in the left column.
//
// Citations. A couplet is cited by its Ganjoor section and its place in it, as ganjoor.net numbers it: Soh. 5.12 is the
// twelfth couplet of section 5. The Persian of a row is a stanza of numbered couplets, so the go-to box and the
// concordance reach a couplet inside its row. A row of English alone, where Warner translates couplets Ganjoor's text
// does not have, is cited after the couplet before it: Soh. 5.30a.
import type { ReaderSite, WorkInfo } from "../../../../src/sites/types";

const GROUPS = ["Rostam in Samangan", "Sohrab’s March on Iran", "Father and Son"] as const;
const LEVELS = [{ name: "Section" }, { name: "Couplet" }] as const;
const SOURCES = {
  fa: "Ganjoor’s text, vocalized; lemmas and grammar drafted by Stanza and corrected by a language model",
  en: "Arthur George and Edmond Warner (1906)",
};

/** Ganjoor's sections: its title, this reader's English title, the group, and what happens. */
const SECTIONS: readonly (readonly [string, string, number, string])[] = [
  ["اندیشه در مرگ و سرنوشت", "Prelude: On Death and Fate", 0,
    "The poet asks why death takes the young before their time, and answers that it is God’s justice, beyond our " +
    "knowing; then he begins the tale of Sohrab and Rostam as an old dehqan told it."],
  ["شکار رستم در مرز توران، دزدیده شدن رخش و رفتن او به سمنگان", "Rostam’s Hunt and the Theft of Rakhsh", 0,
    "Rostam hunts on the border of Turan and sleeps; a band of Turks catch his horse Rakhsh and lead him away, and " +
    "Rostam follows the tracks on foot to the city of Samangan."],
  ["ورود رستم به سمنگان، پذیرایی شاه و وعدهٔ یافتن رخش", "Rostam in Samangan", 0,
    "The king of Samangan welcomes Rostam, promises that Rakhsh will be found, and feasts him."],
  ["شب دیدار رستم و تهمینه، پیمان ازدواج و سپردن مهره", "Rostam and Tahmineh", 0,
    "At night the king’s daughter Tahmineh comes to Rostam’s chamber and asks for his child and the return of Rakhsh. " +
    "They are married, and Rostam leaves her the token he wore on his arm for the child she will bear."],
  ["زادن سهراب، پرسش از تهمینه دربارهٔ پدر و عزم لشکرکشی به ایران و توران", "The Birth of Sohrab", 1,
    "Sohrab is born and grows to a warrior at ten. He makes his mother tell him who his father is and resolves to " +
    "overthrow Kavus, set Rostam on the throne of Iran, and then take Afrasiyab’s."],
  ["شادمانی افراسیاب از سهراب، فرستادن هومان و بارمان با نامه، و اسارت هجیر در دژ سپید", "Afrasiyab’s Envoys and the Capture of Hajir", 1,
    "Afrasiyab rejoices and sends Human and Barman to Sohrab with an army and a letter, bidding them keep father and " +
    "son from knowing each other. At White Castle, on the border of Iran, Sohrab overthrows its champion Hajir and " +
    "takes him prisoner."],
  ["نبرد گردآفرید با سهراب، آشکار شدن روی و موی و رهایی به فریب در دژ", "Sohrab and Gordafarid", 1,
    "Gordafarid rides out of the castle in armour to fight Sohrab. When he unhelms her and sees she is a woman, she " +
    "tricks him with a promise, escapes into the castle and mocks him from the wall."],
  ["نامهٔ گژدهم به کاووس از زور سهراب، ترک دژ و رای بر خواندن رستم", "Gazhdaham’s Letter to Kavus", 1,
    "Gazhdaham, the castle’s lord, writes to Kavus of Sohrab’s strength, and the garrison leave the castle by night. " +
    "Kavus and his nobles resolve to send for Rostam."],
  ["نامهٔ کاووس به رستم، شتاب گیو به زابل و درنگ سه روزهٔ تهمتن", "Kavus Summons Rostam", 1,
    "Giv carries the king’s letter to Rostam in Zabol. Rostam marvels that such a warrior should come from the Turks: " +
    "his own son in Samangan, he thinks, is still a child. He feasts for three days before he rides."],
  ["خشم کاووس و فرمان بردار کردن رستم، زدن طوس، میانجیگری گودرز و بزم آشتی", "The Wrath of Kavus", 1,
    "Kavus, angry at the delay, orders Tus to hang Rostam on the gallows. Rostam strikes Tus down and leaves the court " +
    "in a rage; Goudarz persuades him to return, and the king and his champion are reconciled at a feast."],
  ["رسیدن سپاه کاووس به در دژ، بیم هومان و بی‌پروایی سهراب و می نوشیدن او", "The Army of Kavus at White Castle", 1,
    "The army of Iran comes before the castle. Human is afraid; Sohrab is unconcerned and drinks his wine."],
  ["شب رفتن رستم با جامهٔ ترکان به بزم سهراب، کشتن ژنده‌رزم و گزارش برز او به کاووس", "Rostam in Sohrab’s Camp", 2,
    "Rostam goes by night in Turkish dress to see Sohrab at his feast. He kills Zhendeh Razm, Tahmineh’s brother, who " +
    "alone could have known him, and tells Kavus of Sohrab’s stature."],
  ["دیدن لشکرگاه ایران از بلندی، پرسش درفش‌ها از هجیر و نهفتن نشان رستم", "Sohrab Questions Hajir", 2,
    "From a height Sohrab surveys the camp of Iran and asks the captive Hajir whose each pavilion and banner is. " +
    "Hajir names the others but hides Rostam’s, for fear that Sohrab would seek him out and kill him."],
  ["خروش سهراب بر کاووس، برکندن سراپرده، دیدار نخست با رستم و انکار نام", "Sohrab’s Challenge and the First Meeting", 2,
    "Sohrab rides to the king’s pavilion, challenges Kavus and tears up its tent-pegs. Rostam comes out to meet him; " +
    "Sohrab asks whether he is Rostam, and Rostam denies it."],
  ["نبرد روز نخست رستم و سهراب، خستگی دو پهلوان، یورش بر سپاه‌ها و پیمان جنگ بامداد", "The First Day’s Combat", 2,
    "Rostam and Sohrab fight with spear, sword, mace and bow until both are spent. Sohrab falls on the army of Iran " +
    "and Rostam on the Turks, and they agree to fight again at dawn."],
  ["شب پیش از نبرد فردا: گزارش رستم از زور سهراب و وصیت به زواره", "The Night before the Second Combat", 2,
    "Rostam tells Kavus of the youth’s strength, and gives his brother Zavareh his last wishes for his mother and Zal."],
  ["گفت‌وگوی سهراب با هومان، پیشنهاد آشتی، و رهایی رستم در کشتی نخست به فریب", "The Second Combat", 2,
    "Sohrab, drawn to his opponent, offers peace and asks his name again; Rostam refuses. They wrestle, Sohrab throws " +
    "Rostam, and Rostam saves himself by a lie: a warrior, he says, is only killed when thrown a second time."],
  ["کشته شدن سهراب بر دست رستم، شناختن پسر از مهره و بازداشتن پدر از خودکشی", "The Death of Sohrab", 2,
    "When they wrestle again Rostam throws Sohrab and stabs him. Dying, Sohrab names his father; Rostam sees the token on " +
    "his arm and knows his son, and the nobles stop him from killing himself."],
  ["درخواست نوشداروی رستم از کاووس و امتناع شاه از درمان سهراب", "The Elixir Refused", 2,
    "Rostam sends Goudarz to beg Kavus for the elixir that could heal Sohrab. The king, fearing Rostam with such a son " +
    "beside him, refuses, and Sohrab dies."],
  ["زاری رستم بر مرگ سهراب، سوختن خیمه و گذشتن کاووس از کین توران", "Rostam’s Lament", 2,
    "Rostam mourns his son and burns his pavilion and its treasures. Kavus consoles him, and at Rostam’s plea lets the " +
    "army of Turan go home unpursued."],
  ["بازگشت رستم با تابوت سهراب به زابل، سوگواری زال و مهان و ساختن دخمه", "Rostam’s Return to Zabol", 2,
    "Rostam brings Sohrab’s coffin home to Zabol, where Zal and the nobles mourn him, and he builds his tomb. Warner’s " +
    "edition goes on with Tahmineh’s grief, which Ganjoor’s text does not have; it shows here in English alone."],
];

const works: WorkInfo[] = SECTIONS.map(([title, english, group, summary], i) => ({
  slug: `section-${i + 1}`, abbr: `Soh. ${i + 1}`, title, english, summary,
  collection: "rostam-and-sohrab", group: GROUPS[group]!, levels: LEVELS, sources: SOURCES,
}));

export const site: ReaderSite = {
  id: "shahnameh",
  name: "Shahnameh",
  shortName: "Shahnameh",
  eyebrow: "Ferdowsi · Shāhnāma",
  lede: "The tragedy of Rostam and Sohrab from Ferdowsi’s <i>Shahnameh</i> (completed 1010): the champion of Iran " +
    "fathers a son in Samangan, and meets him years later as an enemy in single combat. Ganjoor’s Persian, with its " +
    "short vowels and ezafes written in, stands beside Arthur George and Edmond Warner’s blank verse (1906), a run of " +
    "couplets to each row. Warner translated a longer edition than Ganjoor’s, so a row’s English " +
    "sometimes has lines the Persian lacks. Click any Persian word for its lemma and grammar and the entries of Steingass’s dictionary " +
    "and Wiktionary. The vowels and the grammar are a language model’s, checked by machine (the vowels against the " +
    "metre) but not by a person.",
  credits: "Persian text: <a href=\"https://ganjoor.net/ferdousi/shahname/sohrab\">Ganjoor</a>, from its open data " +
    "(<a href=\"https://github.com/ganjoor/ganjoor-data\">ganjoor-data</a>), which states no licence for its texts. " +
    "Vowel signs: added by a language model and scanned against the metre, not checked by a person. Lemmas and " +
    "grammar: drafted by Stanza’s Persian model and corrected by a language model by written rules, two " +
    "passes, not checked by a person. English: Arthur George and Edmond Warner, <i>The Sháhnáma of Firdausí</i>, vol. II " +
    "(1906), public domain, transcribed for this reader from the Internet Archive’s scan. Dictionaries: Francis Joseph " +
    "Steingass, <i>A Comprehensive Persian-English Dictionary</i> (1892), public domain, as the Digital Dictionaries " +
    "of South Asia publish it, and Wiktionary’s Persian entries, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> and the GNU Free Documentation License.',
  corpus: "Rostam and Sohrab",
  searchHint: "Vowel marks, hamza and madda, the tatweel and the zero-width non-joiner are ignored, and the Arabic " +
    "letter forms match the Persian ones: <span lang=\"fa\" dir=\"rtl\">امد</span> finds " +
    "<span lang=\"fa\" dir=\"rtl\">آمد</span>, <span lang=\"fa\" dir=\"rtl\">میرفت</span> finds " +
    "<span lang=\"fa\" dir=\"rtl\">می‌رفت</span>. A query matches inside a written word, so " +
    "<span lang=\"fa\" dir=\"rtl\">خاک</span> also finds <span lang=\"fa\" dir=\"rtl\">بخاک</span>.",
  searchPlaceholder: "e.g. سهراب, مهره, armlet",
  countNote: "Counts use the annotation’s lemmas: a verb under its infinitive, a poetic short form under the full word " +
    "(<span lang=\"fa\" dir=\"rtl\">ز</span> under <span lang=\"fa\" dir=\"rtl\">از</span>). A written word that joins " +
    "words (<span lang=\"fa\" dir=\"rtl\">بخاک</span> = <span lang=\"fa\" dir=\"rtl\">به</span> + " +
    "<span lang=\"fa\" dir=\"rtl\">خاک</span>) counts once for each, so the prepositions and the pronoun " +
    "<span lang=\"fa\" dir=\"rtl\">او</span> are among the most frequent. Glosses come from Wiktionary or Steingass.",
  sides: [{ id: "fa", role: "source", label: "Persian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "rostam-and-sohrab", title: "Rostam and Sohrab", subtitle: "Dāstān-e Rostam o Sohrāb · Ferdowsi" }],
  groups: GROUPS,
  works,
  sourceNotes: {
    e: '<span class="badge" title="Lemma and grammar drafted by a tagger (Stanza) and corrected by a language model; not checked by a person">machine-annotated</span>',
  },
  notes: { credit: "Warner’s note", introLabel: "Warner’s Argument and Note" },
};
