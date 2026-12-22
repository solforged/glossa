// The decorative incipit atop the reader's pages: the opening words of the text the page is about.
import { PACK_CODES, READERS, type PackId, type ReaderId } from "../../src/sites/registry";
import { esc } from "./render";

interface Incipit { readonly word: string; readonly source: string }

/** As the edition sets it, in the pack's stored script; applyDisplayScript shows it in the reader's chosen one. */
const LANGUAGE_INCIPITS: Readonly<Record<PackId, Incipit>> = {
  akk: { word: "Sîn-aḫḫē-erība", source: "Sennacherib 1" },
  ang: { word: "Hwæt", source: "Beowulf 1" },
  ara: { word: "بسم", source: "Muqaddimah, preface" },
  chu: { word: "Зачѧло", source: "Mark 1.1" },
  cop: { word: "ⲛⲁⲉⲓ", source: "Thomas, prologue" },
  deu: { word: "Ihr", source: "Faust, Zueignung" },
  egy: { word: "ḏd.jn", source: "Shipwrecked Sailor 1" },
  fas: { word: "اَگَر", source: "Rostam and Sohrab 1" },
  fra: { word: "Cette", source: "Michelet, Préface de 1869" },
  fro: { word: "Carles", source: "Chanson de Roland 1" },
  gmh: { word: "Uns", source: "Nibelungenlied 1" },
  got: { word: "Anastodeins", source: "Mark 1.1" },
  grc: { word: "μῆνιν", source: "Iliad 1.1" },
  hbo: { word: "בְּרֵאשִׁית", source: "Genesis 1.1" },
  ita: { word: "Nel", source: "Inferno 1.1" },
  lat: { word: "Arma", source: "Aeneid 1.1" },
  lzh: { word: "子", source: "Analects 1.1" },
  non: { word: "Hljóðs", source: "Völuspá 1" },
  osp: { word: "De", source: "Cantar de mio Cid 1" },
  pli: { word: "Manopubbaṅgamā", source: "Dhammapada 1" },
  rus: { word: "Научная", source: "Klyuchevsky, Lecture 1" },
  san: { word: "agnim", source: "Ṛgveda 1.1.1" },
};

/**
 * The opening of the first work of a reader (`reader`) or of one of its collections (`reader/collection`), as the
 * edition sets it, or of the work the page is known by where that is not the first (Vergil: the Aeneid, not the
 * Eclogues). A page with no entry here (front matter, a title, a fragment that begins mid-text) shows no incipit
 * rather than another work's.
 */
const INCIPITS: Readonly<Record<string, Incipit>> = {
  "greek/homer": { word: "μῆνιν", source: "Iliad 1.1" },
  "greek/hesiod": { word: "μοῦσαι", source: "Works and Days 1" },
  "greek/pindar": { word: "ἄριστον", source: "Olympian 1.1" },
  "greek/aeschylus": { word: "τάδε", source: "Persians 1" },
  "greek/sophocles": { word: "λόγος", source: "Women of Trachis 1" },
  "greek/aristophanes": { word: "ὅσα", source: "Acharnians 1" },
  "greek/herodotus": { word: "Ἡροδότου", source: "Histories, proem" },
  "greek/thucydides": { word: "Θουκυδίδης", source: "History 1.1.1" },
  "greek/xenophon": { word: "μετὰ", source: "Hellenica 1.1.1" },
  "greek/lysias": { word: "περὶ", source: "On the Murder of Eratosthenes 1" },
  "greek/plato": { word: "τί", source: "Euthyphro 2a" },
  "greek/aristotle": { word: "ἐπειδὴ", source: "Politics 1.1252a" },
  "greek/theocritus": { word: "ἁδύ", source: "Idyll 1.1" },
  "greek/plutarch": { word: "ὥσπερ", source: "Theseus 1.1" },
  "greek/marcus": { word: "Παρὰ", source: "Meditations 1.1" },
  "greek/lucian": { word: "ὥσπερ", source: "True Histories 1.1" },
  "greek/anna": { word: "Ῥέων", source: "Alexiad, Prologue 1" },
  "latin-prose/augustine": { word: "Magnus", source: "Confessions 1.1" },
  "latin-prose/livy": { word: "Facturusne", source: "Livy, preface" },
  "latin-prose/gregory": { word: "Prosequentes", source: "Gregory of Tours, Histories 2, preface" },
  "latin/vergil": { word: "Arma", source: "Aeneid 1.1" },
  "latin/horace": { word: "Maecenas", source: "Odes 1.1" },
  "latin/tibullus": { word: "Divitias", source: "Elegies 1.1" },
  "latin/propertius": { word: "Cynthia", source: "Elegies 1.1" },
  "latin/lucretius": { word: "Aeneadum", source: "De rerum natura 1.1" },
  "latin/catullus": { word: "Cui", source: "Carmina 1.1" },
  "latin/cicero": { word: "quo", source: "In Catilinam 1" },
  "latin/caesar": { word: "Gallia", source: "De bello Gallico 1.1" },
  "latin/sallust": { word: "Omnis", source: "Bellum Catilinae 1.1" },
  "latin/seneca": { word: "Ita", source: "Epistle 1" },
  "latin/tacitus": { word: "Clarorum", source: "Agricola 1.1" },
  "latin/boethius": { word: "Carmina", source: "Consolation 1, meter 1" },
  "edda/poetic-edda": { word: "Hljóðs", source: "Völuspá 1" },
  "oldenglish/old-english-poetry": { word: "Hwæt", source: "Beowulf 1" },
  nibelungen: { word: "Uns", source: "Nibelungenlied 1" },
  german: { word: "Ihr", source: "Faust, Zueignung" },
  egyptian: { word: "ḏd.jn", source: "Shipwrecked Sailor 1" },
  akkadian: { word: "Sîn-aḫḫē-erība", source: "Sennacherib 1" },
  oldfrench: { word: "Carles", source: "Chanson de Roland 1" },
  spanish: { word: "De", source: "Cantar de mio Cid 1" },
  "italian/dante": { word: "Nel", source: "Inferno 1.1" },
  "sanskrit/rigveda": { word: "agnim", source: "Ṛgveda 1.1.1" },
  "sanskrit/upanishads": { word: "keneṣitaṃ", source: "Kena Upaniṣad 1.1" },
  "sanskrit/gita": { word: "dharmakṣetre", source: "Bhagavadgītā 1.1" },
  "sanskrit/kalidasa": { word: "kaścit", source: "Meghadūta 1.1" },
  "sanskrit/bharavi": { word: "śriyaḥ", source: "Kirātārjunīya 1.1" },
  "sanskrit/bilhana": { word: "adyāpi", source: "Caurapañcāśikā 1" },
  "sanskrit/jayadeva": { word: "meghaiḥ", source: "Gītagovinda 1.1" },
  "sanskrit/narayana": { word: "siddhiḥ", source: "Hitopadeśa, introduction 1" },
  "sanskrit/somadeva": { word: "śriyaṃ", source: "Kathāsaritsāgara 1.1.1" },
  "chinese/analects": { word: "子", source: "Analects 1.1" },
  "chinese/daxue": { word: "大學", source: "Daxue 1" },
  "chinese/zhongyong": { word: "天命", source: "Zhongyong 1" },
  "chinese/mencius": { word: "孟子", source: "Mencius 1A" },
  "chinese/daodejing": { word: "道", source: "Daodejing 1" },
  "chinese/zhuangzi": { word: "北冥", source: "Zhuangzi 1" },
  "chinese/hanfeizi": { word: "道", source: "Han Feizi 1" },
  "persian/rostam-and-sohrab": { word: "اَگَر", source: "Rostam and Sohrab 1" },
  "arabic/muqaddimah": { word: "بسم", source: "Muqaddimah, preface" },
  "tanakh/torah": { word: "בְּרֵאשִׁית", source: "Genesis 1.1" },
  "tanakh/neviim": { word: "וַיְהִי", source: "Joshua 1.1" },
  "tanakh/ketuvim": { word: "אַשְֽׁרֵי", source: "Psalms 1.1" },
  "greek-bible/septuagint": { word: "Ἐν ἀρχῇ", source: "Genesis 1.1" },
  "greek-bible/new-testament": { word: "Βίβλος γενέσεως", source: "Matthew 1.1" },
  "vulgate/old-testament": { word: "In principio", source: "Genesis 1.1" },
  "vulgate/new-testament": { word: "liber generationis", source: "Matthew 1.1" },
  "french-history": { word: "Cette", source: "Michelet, Préface de 1869" },
  klyuchevsky: { word: "Научная", source: "Klyuchevsky, Lecture 1" },
  marx: { word: "Ein Gespenst", source: "Communist Manifesto, preamble" },
};

function incipitHtml({ word, source }: Incipit, packId: PackId): string {
  // A cite's number stays with its work's name, so the caption wraps between works and never inside one.
  const caption = source.replace(/ (?=\d\S*$)/, "\u00a0");
  return `<p class="first-word" aria-hidden="true"><span lang="${PACK_CODES[packId]}">${esc(word)}</span><small>${esc(caption)}</small></p>`;
}

/** The founding text of a language's library, atop the language's page. */
export function languageFirstWordHtml(packId: string): string {
  return Object.hasOwn(LANGUAGE_INCIPITS, packId) ? incipitHtml(LANGUAGE_INCIPITS[packId as PackId], packId as PackId) : "";
}

/**
 * The opening of the first work of the collection a page shows (the reader's first when it opens on an index of
 * them), else of a reader without collections. Empty when none is known.
 */
export function firstWordHtml(readerId: string, collectionId?: string): string {
  if (!Object.hasOwn(READERS, readerId)) return "";
  const incipit = (collectionId && INCIPITS[`${readerId}/${collectionId}`]) || INCIPITS[readerId];
  return incipit ? incipitHtml(incipit, READERS[readerId as ReaderId].pack) : "";
}
