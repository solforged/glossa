// Joins Greenough's printed words (Perseus) to LASLA's annotated tokens, line by line (packs/lat/build/align.ts).
// LASLA follows another edition: on some lines a word is spelled differently (ruont for ruunt, omnis for omnes) or is
// another word altogether (adorat for adoret). Spellings keep LASLA's annotation; different words are listed in
// READINGS and get candidate analyses instead. Lines where the editions order words differently (1.610, 1.701) pair
// them by spelling.
import { alignWords, type AlignedWord, type PrintedWord } from "../../../../packs/lat/build/align";
import type { LaslaToken } from "../../../../packs/lat/build/lasla";
import type { LatinLine } from "./lib/perseus";

/**
 * Greenough's reading where LASLA's edition has another word or form ("book.line word": LASLA's word). LASLA's
 * annotation describes its own reading, so these words take analyses LASLA gives the printed form elsewhere in the
 * Latin texts.
 */
export const READINGS: Readonly<Record<string, string>> = {
  "1.48 adoret": "adorat", // subjunctive, not indicative
  "1.211 deripiunt": "diripiunt", // dēripiō, not dīripiō
  "1.236 omni": "omnis", // ablative singular with dicione, not accusative plural
  "1.281 mecumque": "mecum", // with -que
  "1.365 cernis": "cernes", // present, not future
  "1.374 componat": "componet", // subjunctive, not future
  "1.441 umbra": "umbrae", // ablative, not genitive
  "1.513 perculsus": "percussus", // percellō, not percutiō
  "1.550 arvaque": "armaque",
  "1.604 iustitia": "iustitiae", // nominative, not genitive
  "1.642 antiqua": "antiquae", // ablative with origine, not genitive
  "1.656 ita": "iter",
  "1.668 iniquae": "acerbae",
  "1.670 Hunc": "nunc",
  "2.56 stares": "staret", // second person, not third
  "2.89 consiliis": "conciliis",
  "2.114 scitantem": "scitatum", // participle, not supine
  "2.187 possit": "posset", // present, not imperfect
  "2.223 quales": "qualis", // plural, not singular
  "2.317 praecipitant": "praecipitat", // plural, not singular
  "2.333 oppositi": "oppositis", // nominative, not ablative
  "2.349 audentem": "audendi", // participle, not gerund
  "2.388 quoque": "quaque", // the adverb, not qua with -que
  "2.462 Achaia": "Achaica",
  "2.491 neque": "nec",
  "2.546 e": "et",
  "2.572 poenas": "poenam", // plural, not singular
  "2.584 nec": "haec",
  "2.741 animumque": "animumue", // with -que, not -ve
  "2.778 asportare": "portare",
  "3.82 adgnovit": "agnoscit", // perfect, not present
  "3.123 domos": "domum", // plural, not singular
  "3.210 accipiunt": "excipiunt",
  "3.319 Andromachen": "Andromache", // accusative, not nominative
  "3.330 inflammatus": "flammatus",
  "3.484 honore": "honori", // ablative, not dative
  "3.499 fuerit": "fuerint", // singular, not plural
  "3.503 Hesperia": "Hesperiam", // ablative, not accusative
  "3.535 demittunt": "dimittunt",
  "3.558 haec": "hic",
  "3.632 immensus": "immensum", // nominative, not accusative
  "3.659 manu": "manum", // ablative, not accusative
  "3.673 contremuere": "intremuere",
  "3.708 actis": "actus", // ablative plural, not nominative singular
  "4.26 Erebi": "Erebo", // genitive, not ablative
  "4.54 incensum": "impenso",
  "4.217 subnexus": "subnixus",
  "4.269 ac": "et",
  "4.276 debentur": "debetur", // plural, not singular
  "4.295 ac": "et",
  "4.312 sed": "et",
  "4.428 neget": "negat", // subjunctive, not indicative
  "4.446 radice": "radicem", // ablative, not accusative
  "4.497 superimponas": "imponant", // superimpōnō, for LASLA's super imponant
  "4.529 nec": "neque",
  "4.533 secumque": "secum", // with -que
  "4.559 iuventa": "iuuentae", // ablative, not genitive
  "4.564 varioque": "uariosque", // ablative singular, not accusative plural
  "4.564 fluctuat": "concitat",
  "4.564 aestu": "aestus", // ablative singular, not accusative plural
  "4.586 primum": "primam", // the adverb, not the adjective
  "4.593 deripientque": "diripientque", // dēripiō, not dīripiō
  "4.594 vela": "tela",
  "4.651 sinebant": "sinebat", // plural, not singular
  "5.29 demittere": "dimittere",
  "5.163 laevas": "laeua", // the adjective, not the adverb
  "5.238 porriciam": "proiciam",
  "5.279 nexantem": "nixantem",
  "5.350 misereri": "miserari",
  "5.359 artem": "artis", // singular, not plural
  "5.486 ponit": "dicit",
  "5.503 volucres": "uolucris", // accusative plural, not nominative singular
  "5.512 alta": "atra",
  "5.522 subito": "subitum", // the adverb, not the adjective
  "5.573 Trinacrii": "Trinacriae", // the adjective, not the name
  "5.591 falleret": "frangeret",
  "5.604 Hic": "hinc",
  "5.649 qui": "quis",
  "5.680 flammae": "flamma", // plural, not singular
  "5.781 nec": "neque",
  "5.858 incumbens": "superincumbens", // incumbō, for LASLA's superincumbens
  "6.11 magnum": "magnam", // masculine or neuter, not feminine
  "6.96 qua": "quam",
  "6.141 quis": "qui",
  "6.144 simili": "similis", // ablative, not nominative
  "6.186 voce": "forte",
  "6.193 agnoscit": "agnouit", // present, not perfect
  "6.254 superque": "super", // with -que
  "6.254 infundens": "fundens",
  "6.255 lumina": "limina",
  "6.433 conciliumque": "consiliumque",
  "6.475 concussus": "percussus",
  "6.495 videt": "uidit", // present, not perfect
  "6.498 et": "ac",
  "6.539 flendo": "fando",
  "6.602 quos": "quo", // accusative plural, not ablative singular
  "6.609 et": "aut",
  "6.664 alios": "aliquos",
  "6.684 videt": "uidit", // present, not perfect
  "6.704 silvis": "siluae", // ablative plural, not genitive singular
  "6.754 possit": "posset", // present, not imperfect
  "6.806 virtute": "uirtutem", // ablative, not accusative
  "6.806 vires": "factis",
  "6.810 primus": "primam", // nominative, not accusative
  "6.865 Quis": "qui",
  "6.897 ubi": "ibi",
  "7.66 ex": "et",
  "7.129 exiliis": "exitiis",
  "7.264 sociusque": "sociusue", // with -que, not -ve
  "7.266 illi": "mihi",
  "7.307 Calydona": "Calydone", // accusative, not ablative
  "7.307 merentem": "merente", // accusative, not ablative
  "7.358 nata": "natae", // nominative, not genitive
  "7.363 An": "at",
  "7.543 convexa": "conuersa",
  "7.551 veniunt": "ueniant", // indicative, not subjunctive
  "7.638 frementis": "trementis",
  "8.108 tacitis": "tacitos", // ablative, not accusative
  "8.236 in": "ad",
  "8.323 tutis": "tutus", // ablative plural, not nominative singular
  "8.431 horrificos": "terrificos",
  "8.512 indulgent": "indulget", // plural, not singular
  "8.544 mactant": "mactat", // plural, not singular
  "8.704 tendebat": "intendebat",
  "9.54 Clamore": "clamorem", // ablative, not accusative
  "9.91 ne": "neu",
  "9.123 animis": "animi", // ablative, not nominative
  "9.123 Rutuli": "Rutulis", // nominative, not dative
  "9.130 exspectans": "exspectant", // participle, not indicative
  "9.151 summae": "late",
  "9.179 it": "et",
  "9.371 murosque": "muroque", // accusative plural, not dative singular
  "9.380 abitum": "aditum",
  "9.400 enses": "hostis",
  "9.412 aversi": "aduersi",
  "9.432 transabiit": "transadigit",
  "9.456 plenos": "pleno", // accusative plural, not ablative singular
  "9.456 spumanti": "spumantis", // ablative singular, not accusative plural
  "9.464 suas": "suos", // feminine, not masculine
  "9.481 illa": "ille", // feminine, not masculine
  "9.584 Matris": "Martis",
  "9.635 His": "bis",
  "9.645 misit": "mittit", // perfect, not present
  "9.676 animis": "armis",
  "9.686 at": "aut",
  "9.724 magna": "multa",
  "9.770 desectum": "deiectum",
  "10.24 fossas": "fossae", // accusative, not nominative
  "10.83 tu": "et",
  "10.159 secumque": "secum", // with -que
  "10.214 aera": "aere",
  "10.238 tenent": "tenet", // plural, not singular
  "10.251 super": "supera",
  "10.256 rubebat": "ruebat",
  "10.291 sperat": "spirant",
  "10.293 proram": "proras", // singular, not plural
  "10.322 Pharo": "Pharon", // dative of Pharus, not the nominative Pharon
  "10.363 impulerat": "intulerat",
  "10.371 Opemque": "spemque",
  "10.378 petemus": "petamus", // future, not subjunctive
  "10.390 agris": "aruis",
  "10.522 ac": "at",
  "10.539 armis": "albis",
  "10.585 hostem": "hostis", // singular, not plural
  "10.588 aptet": "aptat", // subjunctive, not indicative
  "10.673 Quosne": "quosque",
  "10.704 genitori": "genitore", // dative, not ablative
  "10.705 creat": "Paris",
  "10.709 multosve": "multosque", // with -ve, not -que
  "10.712 propiusque": "propiusue", // with -que, not -ve
  "10.727 accumbens": "incumbens",
  "10.742 quae": "quem",
  "10.796 prorupit": "proripuit",
  "10.850 exitium": "exilium",
  "10.857 quamvis": "quamquam",
  "10.857 dolor": "uis",
  "10.857 tardet": "tardat", // subjunctive, not indicative
  "10.908 arva": "arma",
  "11.82 sparsuros": "sparsurus", // plural, not singular
  "11.149 Pallanta": "Pallante", // accusative, not ablative
  "11.151 vocis": "uoci", // genitive, not dative
  "11.418 semel": "simul",
  "11.425 variisque": "uariique", // ablative plural, not genitive singular
  "11.463 maniplos": "maniplis", // accusative, not dative
  "11.466 firmet": "firment", // singular, not plural
  "11.466 capessat": "capessant", // singular, not plural
  "11.469 Consilium": "concilium",
  "11.613 ruina": "ruinam", // ablative, not accusative
  "11.614 sonitum": "sonitu", // accusative, not ablative
  "11.653 siquando": "quando", // with the si LASLA's edition writes apart
  "11.671 suffosso": "suffuso",
  "11.688 redarguerit": "redargueret", // perfect subjunctive, not imperfect
  "11.728 incitat": "inicit",
  "11.821 fidam": "fida", // accusative, not nominative
  "11.826 urbe": "urbi", // ablative, not dative
  "11.830 relinquunt": "relinquens", // indicative, not participle
  "11.839 multatam": "mulcatam",
  "11.844 sagittas": "pharetras",
  "11.854 laetantem": "fulgentem",
  "11.854 animis": "armis",
  "11.875 quadrupedumque": "quadripedoque", // quadrupēs, genitive plural, not the adjective
  "11.901 pellunt": "poscunt",
  "12.104 atque": "aut",
  "12.120 limo": "lino",
  "12.130 tellure": "telluri", // ablative, not dative
  "12.135 nec": "neque",
  "12.221 tabentesque": "pubentesque",
  "12.232 fatalesque": "fatalisque", // plural, not singular
  "12.470 relinquit": "reliquit", // present, not perfect
  "12.541 aerei": "aeris",
  "12.630 nec": "neque",
  "12.648 nescia": "inscia",
  "12.662 aciem": "acies", // singular, not plural
  "12.793 Qua": "quae",
  "12.801 ni": "ne",
  "12.825 vestem": "uestes", // singular, not plural
  "12.883 dehiscet": "dehiscat", // future, not subjunctive
  "12.884 demittet": "demittat", // future, not subjunctive
  "12.893 clausumve": "clausumque", // with -ve, not -que
  "12.899 illud": "illum", // neuter, not masculine
  "12.904 tollentemve": "tollentemque", // with -ve, not -que
  "12.904 manus": "manu", // accusative plural, not ablative singular
  "12.904 saxumve": "saxumque", // with -ve, not -que
  "12.916 letumque": "telumque",
  "12.930 supplexque": "supplex", // with -que
};

/**
 * Lines LASLA's edition leaves out: those Greenough brackets, and two he prints that repeat other lines (3.230 is
 * 1.311, 9.121 is 10.223). Their words get candidate analyses.
 */
export const OMITTED: ReadonlySet<string> = new Set([
  "2.76", "3.230", "4.273", "4.528", "6.242", "8.46", "9.29", "9.121", "9.529", "10.278", "10.872",
]);

/**
 * Lines where one edition has a word the other lacks ("book.line": +word Greenough prints, -word of LASLA's edition,
 * the last of that spelling on the line). Greenough's own words get candidate analyses; LASLA's are left out. A word
 * where the other edition has a word of its own is in READINGS too.
 */
export const UNEVEN: Readonly<Record<string, readonly string[]>> = {
  "4.257": ["-ad"], // ad Libyae
  "4.497": ["-super"], // super imponant
  "5.858": ["+super"], // super incumbens for superincumbens
  "6.495": ["+et"], // videt et for uidit
  "6.505": ["-in"], // in litore
  "7.266": ["-pars"], // illi for pars mihi
  "8.528": ["-in"], // in regione
  "9.226": ["+et"],
  "9.287": ["+est"],
  "9.403": ["-et"],
  "11.151": ["+est"], // LASLA's dolorest has no est
  "11.653": ["-si"], // siquando for si quando, after in tergum
  "12.773": ["+in"],
  "12.879": ["-ademptast"], // LASLA writes ademptast for both its words, with no token joining them; est is left out
};

/** Lines LASLA divides from the next differently, citing a word at the other line; the two are aligned together. */
export const SHIFTED: ReadonlySet<string> = new Set(["2.12", "2.218", "3.634", "6.517"]);

/** A line's citation, its printed words, and LASLA's tokens for it. */
interface LineWords {
  cite: string;
  words: readonly string[];
  tokens: readonly LaslaToken[];
}

/** The printed words of one or two lines paired with LASLA's tokens for them, after the lines' UNEVEN and OMITTED. */
function alignLines(lines: readonly LineWords[], used: Set<string>): AlignedWord[] {
  const printed: (PrintedWord & { own: boolean })[] = [];
  const tokens: LaslaToken[] = [];
  for (const { cite, words, tokens: lineTokens } of lines) {
    const edits = UNEVEN[cite] ?? [];
    const own = edits.filter((edit) => edit.startsWith("+")).map((edit) => edit.slice(1));
    const kept = [...lineTokens];
    for (const edit of edits.filter((e) => e.startsWith("-"))) {
      const at = kept.findLastIndex((token) => token.form === edit.slice(1));
      if (at < 0) throw new Error(`Aeneid ${cite}: LASLA has no ${edit.slice(1)}`);
      kept.splice(at, 1);
    }
    const omitted = OMITTED.has(cite);
    if (omitted === kept.length > 0) throw new Error(`Aeneid ${cite}: LASLA has ${kept.length} tokens; update OMITTED`);
    if (omitted || edits.length) used.add(cite);
    tokens.push(...kept);
    for (const surface of words) {
      const at = own.indexOf(surface);
      if (at >= 0) own.splice(at, 1);
      printed.push({ surface, cite, own: omitted || at >= 0 });
    }
    if (own.length) throw new Error(`Aeneid ${cite}: the text has no ${own.join(", ")}`);
  }
  const aligned = alignWords(`Aeneid ${lines[0]!.cite}`, printed.filter((word) => !word.own), tokens, READINGS, used);
  let next = 0;
  return printed.map(({ surface, own }) => (own ? { surface, match: "reading" } : aligned[next++]!));
}

/**
 * Each of a book's printed lines (in text order) as its words paired with LASLA's tokens (by line number). Both parts
 * of a line divided between paragraphs are aligned together, and so is a SHIFTED line with the next. Every key of
 * READINGS, OMITTED, UNEVEN and SHIFTED found is added to `used`.
 */
export function alignBook(
  book: number,
  lines: readonly LatinLine[],
  lasla: ReadonlyMap<string, readonly LaslaToken[]>,
  used: Set<string>,
): AlignedWord[][] {
  const words = (line: LatinLine) => line.text.match(/\p{L}+/gu) ?? [];
  const parts = new Map<number, LatinLine[]>();
  for (const line of lines) parts.set(line.n, [...parts.get(line.n) ?? [], line]);
  const numbers = [...parts.keys()];
  const aligned = new Map<LatinLine, AlignedWord[]>();
  for (let k = 0; k < numbers.length; k++) {
    const passage = [numbers[k]!];
    if (SHIFTED.has(`${book}.${passage[0]}`)) {
      if (numbers[k + 1] !== passage[0]! + 1) throw new Error(`Aeneid ${book}.${passage[0]} is not followed by the next line`);
      used.add(`${book}.${passage[0]}`);
      passage.push(numbers[++k]!);
    }
    const paired = alignLines(passage.map((n) => ({
      cite: `${book}.${n}`,
      words: parts.get(n)!.flatMap(words),
      tokens: lasla.get(String(n)) ?? [],
    })), used);
    let next = 0;
    for (const n of passage) for (const line of parts.get(n)!) aligned.set(line, paired.slice(next, next += words(line).length));
  }
  return lines.map((line) => aligned.get(line)!);
}
