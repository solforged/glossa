import { macronize } from "../../../../packs/ang/build/bt";
import { otherMorph } from "./beowulf-grammar";
import { nominalMorph } from "./beowulf-nominals";

/** Grammatical evidence from one Electronic Beowulf entry, before lemma normalization. */
export interface GlossGrammar {
  line?: string;
  lemma: string;
  surface: string;
  head: string;
  form: string;
  usage: string;
}

type GlossReading = { lemma: string; morph: string };
export type BeowulfGlossary = Map<string, GlossReading[]>;

/** Alignment key for Slade's spellings and the glossary's occurrence identifiers. Not a lemma. */
export const normalizeBeowulf = (word: string): string => word.toLowerCase().normalize("NFC")
  .replace(/aé/g, "æ").replace(/ð/g, "þ").replace(/7/g, "ond").normalize("NFD").replace(/[^a-zæþ]/g, "");

const plain = (fragment: string): string => fragment.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const WORD = /^\p{L}[\p{L}\p{M}]*(?:['’]\p{L}[\p{L}\p{M}]*)*$/u;

// Dictionary alternatives, paradigm lists and typographical contractions in the pinned source.
// Preserve dictionary plural headwords for collective names and plurale tantum, but keep
// Scylding and Scylfing with their attested singulars, as in the reviewed funeral passage.
const HEADWORDS: Readonly<Partial<Record<string, string>>> = {
  "Ar-Scyldingas": "Ārscyldingas",
  "Beowulf, Biowulf": "Bēowulf",
  "Fresan, Frysan": "Frēsan",
  "Geat-mæcgas": "Gēatmæcgas",
  "Guð-Geatas": "Gūþgēatas",
  "Guð-Scylfingas": "Gūþscylfingas",
  "Heaðo-Beardan": "Heaþobeardan",
  "Heaðo-Scilfing": "Heaþoscilfing",
  "Heaðo-Scilfingas": "Heaþoscilfingas",
  "Heaþo-Ræmas": "Heaþorǣmas",
  "Here-Scyldingas": "Herescyldingas",
  "Higelac, Hygelac": "Hygelāc",
  "Hreþel, Hrædla": "Hrēþel",
  "Hreosna-Beorh": "Hrēosnabeorh",
  "Sæ-Geatas": "Sǣgēatas",
  "Sige-Scyldingas": "Sigescyldingas",
  "Weder-Geatas": "Wedergēatas",
  "Þeod-Scyldingas": "Þēodscyldingas",
  "be, bi": "be",
  "bealo, bealu": "bealu",
  "beorg, beorh": "beorg",
  "deore dyre": "dēore",
  "eofer, eofor": "eofor",
  "feor(r)": "feorr",
  "forðam, forðon": "forþām",
  "fram, from": "fram",
  "fyrwyt, fyrwet": "fyrwyt",
  "gedryht, gedriht": "gedryht",
  "geteogan, geteon": "geteogan",
  "gewin(n)": "gewinn",
  "gewif, gewife": "gewif",
  "ginfæst, gimfæst": "ginfæst",
  "gyrn, grynn": "gyrn",
  "he, heo, hit": "hē",
  "heal(l)": "heall",
  "healsittend(e)": "healsittend",
  "ic, wit, we": "ic",
  "libban, lifgan": "libban",
  "mað(ð)um": "māþum",
  "mon, man": "mann",
  "nefne, nemne": "nefne",
  "ongitan, ongytan": "ongitan",
  "regnian, renian": "regnian",
  "sceat(t)": "scēat",
  "se, seo, þæt; þa": "se",
  "singala, singales": "singala",
  "teogan, teon": "teogan",
  "ufera, ufara": "ufera",
  "ungemete, unigmetes": "ungemete",
  "weg, wæg": "wēg",
  "wutun, uton": "uton",
  "ymb(e)sittend": "ymbsittend",
  "ymb, ymbe": "ymb",
  "þes, þeos, þis; þas": "þes",
  "þu, git, ge": "þū",
  "þywan, þeon": "þȳwan",
  Abel: "Ābel",
  Ælmihtiga: "ælmihtig",
  Beanstan: "Bēanstān",
  Beowulf: "Bēowulf",
  Brosingas: "Brōsingas",
  Eadgils: "Ēadgils",
  Eanmund: "Ēanmund",
  Ecglaf: "Ecglāf",
  Ecgþeow: "Ecgþēow",
  Eormenric: "Eormenrīc",
  Freawaru: "Frēawaru",
  Frescyning: "Frēscyning",
  Freslond: "Frēslond",
  Freswæl: "Frēswæl",
  Froda: "Frōda",
  Garmund: "Gārmund",
  Geat: "Gēat",
  Geatas: "Gēatas",
  Geatisc: "Gēatisc",
  Guðlaf: "Gūþlāf",
  Halga: "Hālga",
  Hama: "Hāma",
  Heardred: "Heardrēd",
  Heaþolaf: "Heaþolāf",
  Heorogar: "Heorogār",
  Heremod: "Heremōd",
  Hereric: "Hererīc",
  Hoc: "Hōc",
  Hreðric: "Hrēþrīc",
  Hreþling: "Hrēþling",
  Hroðgar: "Hrōþgār",
  Hroðmund: "Hrōþmund",
  Hroþulf: "Hrōþulf",
  Hugas: "Hūgas",
  Hunlafing: "Hūnlāfing",
  Incgelaf: "Incgelāf",
  Liffrea: "Līffrēa",
  Ohthere: "Ōhthere",
  Ongenþeow: "Ongenþēow",
  Oslaf: "Ōslāf",
  Rædend: "Rǣdend",
  Scefing: "Scēfing",
  Scyldingas: "Scylding",
  Scylfingas: "Scylfing",
  Soðcyning: "Sōþcyning",
  Sweon: "Swēon",
  Sweoðeod: "Swēoþēod",
  Swiorice: "Swīorīce",
  Weland: "Wēland",
  Weohstan: "Wēohstān",
  Wiglaf: "Wīglāf",
  Wihstan: "Wēohstān",
  Wonred: "Wonrēd",
  Wonreðing: "Wonrēþing",
  Wulfgar: "Wulfgār",
  Wægmundingas: "Wǣgmundingas",
  Yrmenlaf: "Yrmenlāf",
  geardagas: "gēardagas",
  ond: "and",
};

const DANE_NAMES: Readonly<Partial<Record<string, string>>> = {
  beorht: "Beorhtdene",
  east: "Ēastdene",
  gar: "Gārdene",
  hring: "Hringdene",
  norþ: "Norþdene",
  suþ: "Sūþdene",
  west: "Westdene",
};

function lemmaFor({ lemma, surface, head }: GlossGrammar, word: string, morph: string): string | undefined {
  const hyphen = surface.indexOf("-");
  if (lemma === "Dene" && hyphen !== -1) {
    const prefix = normalizeBeowulf(surface.slice(0, hyphen));
    return Object.hasOwn(DANE_NAMES, prefix) ? DANE_NAMES[prefix] : undefined;
  }
  if (lemma === "Healf-Dene") return lemma; // Distinguish the ethnic group from the king Healfdene.
  if (lemma === "beon / wesan") return word.startsWith("b") ? "bēon" : "wesan";
  if (lemma === "hwa, hwæt") return word === "hwæt" || morph.includes("Gender=Neut") ? "hwæt" : "hwā";
  if (lemma === "æghwa, æghwæt") return morph.includes("Gender=Neut") ? "ǣghwæt" : "ǣghwā";
  if (lemma === "fæhð(o)") return word.endsWith("o") ? "fǣhþo" : "fǣhþ";
  if (lemma === "gewitan") return head.includes("pret-pres.") ? "gewitan" : "gewītan";
  if (lemma === "ofer" && morph.startsWith("NOUN")) return "ōfer";
  // singales (also syngales) and unigmetes have distinct adverbial endings, not inflections.
  if (lemma === "singala, singales" && word.endsWith("les")) return "singales";
  if (lemma === "ungemete, unigmetes" && word.endsWith("metes")) return "ungemetes";
  const spelling = Object.hasOwn(HEADWORDS, lemma) ? HEADWORDS[lemma]! : lemma;
  const canonical = macronize(spelling.replace(/^\*/, "").replace(/-/g, "").replace(/ð/g, "þ"));
  return WORD.test(canonical) ? canonical : undefined;
}

/**
 * Parse the decoded, pinned Electronic Beowulf glossary. Its entries contain HTML, not well-formed
 * XML (e.g. the unquoted color attribute on 409:ongunnen), but their record and field delimiters are
 * stable. Neither definitions, usage notes nor manuscript footnotes become reader data.
 *
 * An unavailable analysis invalidates its key, even if another glossary occurrence has the same
 * key: that must not turn an ambiguous alignment into a falsely unique one. The Slade-side review
 * can adjudicate these keys, or ignore unused editorial spellings. Report source failures for audit.
 */
export function readGlossary(
  xml: string,
  reportUnmapped?: (id: string, entry?: GlossGrammar) => void,
): BeowulfGlossary {
  const readings: BeowulfGlossary = new Map();
  const unavailable = new Set<string>();
  for (const [, id, line, surface, markup] of xml.matchAll(/<w id="((\d+):([^"]+))">([\s\S]*?)<\/w>/g)) {
    const word = normalizeBeowulf(surface!);
    const key = `${line}:${word}`;
    const fields = /<b>(.*?)<\/b>([\s\S]*?)<i class="def">[\s\S]*?<\/i>([\s\S]*?)<a class="query"[\s>]/.exec(markup!);
    if (fields) {
      const [, lemma, head, occurrence] = fields;
      const notes: string[] = [];
      // The standalone bracketed paragraph before the form is the source's general note on beon/wesan.
      const evidence = lemma === "beon / wesan" ? occurrence!.replace(/\[[\s\S]*?\]/, " ") : occurrence!;
      const form = evidence.replace(/<usg\b[^>]*>([\s\S]*?)<\/usg>/g, (_, usage: string) => {
        notes.push(plain(usage));
        return " ";
      }).replace(/<b>[\s\S]*?<\/b>/g, " ");
      const entry = { line: line!, lemma: plain(lemma!), surface: surface!, head: plain(head!), form: plain(form), usage: notes.join("; ") };
      const morph = nominalMorph(entry) ?? otherMorph(entry);
      const canonical = morph && lemmaFor(entry, word, morph);
      if (morph && canonical) {
        if (unavailable.has(key)) continue;
        const reading = { lemma: canonical, morph };
        const list = readings.get(key);
        if (list) list.push(reading);
        else readings.set(key, [reading]);
        continue;
      }
      reportUnmapped?.(id!, entry);
    } else {
      reportUnmapped?.(id!);
    }
    unavailable.add(key);
    readings.delete(key);
  }
  return readings;
}
