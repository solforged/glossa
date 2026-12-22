// Print faults of the mirror's text of Aquinas: scanning slips in the Contra Gentiles' English, braced transliterations
// of the Greek in the Summa's, and doubled stops. Each listed fault must be found, so that a repair is dropped once the
// source is corrected.
import type { Passage } from "./edition";

/** The Greek the Summa's translators quote, which the mirror writes in Latin letters between braces. */
const GREEK: Readonly<Record<string, string>> = {
  "chaire": "χαῖρε", "peri hamartias": "περὶ ἁμαρτίας", "theein": "θέειν", "aithein": "αἴθειν", "theasthai": "θεᾶσθαι",
  "Idea": "ἰδέα", "ousia": "οὐσία", "ousiosis": "οὐσίωσις", "prosopa": "πρόσωπα", "homoousion": "ὁμοούσιον",
  "thelesis": "θέλησις", "boulesis": "βούλησις", "Boulesis": "Βούλησις", "aorasia": "ἀορασία",
};

/** Faults of the English by work and passage: [as the mirror has it, as it should read]. */
const ENGLISH: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "summa-theologiae-i 13.8.1": [["God {Theos}", "God (Θεός)"]],
  "summa-theologiae-i 23.6.7": [["supposed. that", "supposed that"]],
  "summa-theologiae-i 66.1.8": [["passage. primary", "passage, primary"]],
  "summa-theologiae-i 76.7.7": [["is fictious and", "is fictitious and"]],
  "summa-theologiae-law 100.11.6": [["19%3A32", "19:32"]],
  "summa-theologiae-law 102.6.5": [["19%3A23", "19:23"]],
  "summa-theologiae-law 103.2.4": [["3%3A21", "3:21"]],
  "summa-theologiae-i 103.2.8": [["this. however", "this, however"]],
  "summa-contra-gentiles-1 1.20.33": [["ages. immortal", "ages, immortal"]],
  "summa-contra-gentiles-1 1.42.24": [["forces e to", "forces us to"]],
  "summa-contra-gentiles-1 1.48.1": [["primarily. and", "primarily and"]],
  "summa-contra-gentiles-1 1.61.2": [["whitness excludes", "whiteness excludes"]],
  "summa-contra-gentiles-1 1.61.5": [["properly,and", "properly, and"]],
  "summa-contra-gentiles-1 1.98.5": [["He.. Thus", "He. Thus"]],
  "summa-contra-gentiles-2 2.3.4": [["Wis..12: 17", "Wis. 12:17"]],
  "summa-contra-gentiles-2 2.9.2": [["Book P with", "Book I with"]],
  "summa-contra-gentiles-2 2.19.6": [["movement~ because", "movement, because"]],
  "summa-contra-gentiles-2 2.56.10": [["substance n an", "substance in an"]],
  "summa-contra-gentiles-2 2.59.13": [["phantasms. just so", "phantasms, just so"]],
  "summa-contra-gentiles-2 2.73.26": [["to.powers", "to powers"]],
  "summa-contra-gentiles-2 2.76.7": [["understand m similar", "understand in similar"]],
  "summa-contra-gentiles-2 2.81.6": [["bodily~ organs", "bodily organs"]],
  "summa-contra-gentiles-2 2.88.7": [["a a result", "a result"]],
  "summa-contra-gentiles-2 2.95.4": [["terminate d by", "terminated by"]],
  "summa-contra-gentiles-2 2.98.10": [["to,that", "to that"]],
  "summa-contra-gentiles-3 3.2.2": [["makes n difference", "makes no difference"]],
  "summa-contra-gentiles-3 3.2.7": [["action. just as", "action, just as"]],
  "summa-contra-gentiles-3 3.2.10": [["the.humors", "the humors"]],
  "summa-contra-gentiles-3 3.8.2": [["order. just as", "order, just as"]],
  "summa-contra-gentiles-3 3.10.18": [["it is,car, both", "it is clear, both"]],
  "summa-contra-gentiles-3 3.24.4": [["archer. just as", "archer, just as"]],
  "summa-contra-gentiles-3 3.25.10": [["appetite. that is", "appetite, that is"]],
  "summa-contra-gentiles-3 3.26.8": [["~For things", "For things"]],
  "summa-contra-gentiles-3 3.27.6": [["certain. sensible", "certain sensible"]],
  "summa-contra-gentiles-3 3.35.4": [["operation,of", "operation of"]],
  "summa-contra-gentiles-3 3.41.7": [["rational chasracter", "rational character"], ["that hte species", "that the species"]],
  "summa-contra-gentiles-3 3.41.9": [["grasp intellectuallly", "grasp intellectually"], ["power surpases", "power surpasses"]],
  "summa-contra-gentiles-3 3.41.10": [["science whihc", "science which"]],
  "summa-contra-gentiles-3 3.43.8": [["our,capacity", "our capacity"]],
  "summa-contra-gentiles-3 3.47.9": [["13:l2", "13:12"]],
  "summa-contra-gentiles-3 3.78.2": [["is clone by", "is done by"]],
  "summa-contra-gentiles-3 3.64.2": [["of t he commander", "of the commander"]],
  "summa-contra-gentiles-3 3.65.6": [["nothing. corporeal", "nothing corporeal"]],
  "summa-contra-gentiles-3 3.69.26": [["from. acting", "from acting"]],
  "summa-contra-gentiles-3 3.71.3": [["unless. there", "unless there"]],
  "summa-contra-gentiles-3 3.85.7": [["choose. naturally", "choose naturally"]],
  "summa-contra-gentiles-3 3.110.3": [["ordered. just as", "ordered, just as"]],
  "summa-contra-gentiles-3 3.116.4": [["object. intended", "object intended"]],
  "summa-contra-gentiles-3 3.154.11": [["health,from", "health, from"]],
  "summa-contra-gentiles-3 3.154.14": [["of,the", "of the"]],
  "summa-contra-gentiles-3 3.155.10": [["good. just as", "good, just as"]],
  "summa-contra-gentiles-4 4.2.3": [["also. given", "also given"]],
  "summa-contra-gentiles-4 4.7.17": [["(Col. 1:16).,", "(Col. 1:16)."]],
  "summa-contra-gentiles-4 4.8.15": [["He s ere and died", "He suffered and died"]],
  "summa-contra-gentiles-4 4.14.2": [["kind ?of", "kind of"]],
  "summa-contra-gentiles-4 4.15.1": [["Mat. 2.8:1g", "Mat. 28:19"]],
  "summa-contra-gentiles-4 4.14.10": [["other. things", "other things"]],
  "summa-contra-gentiles-4 4.14.12": [["consists. just so", "consists, just so"]],
  "summa-contra-gentiles-4 4.19.4": [["principle. just so", "principle, just so"]],
  "summa-contra-gentiles-4 4.23.4": [["appearances Of this", "appearances of this"], ["He also.in", "He also, in"]],
  "summa-contra-gentiles-4 4.24.8": [["negation. for such", "negation, for such"]],
  "summa-contra-gentiles-4 4.26.6": [["that~ these", "that, these"]],
  "summa-contra-gentiles-4 4.26.8": [["fashion. just as", "fashion, just as"]],
  "summa-contra-gentiles-4 4.34.31": [["more. just as", "more, just as"]],
  "summa-contra-gentiles-4 4.35.8": [["cannot~ indeed", "cannot, indeed"]],
  "summa-contra-gentiles-4 4.36.6": [["Christ~ it", "Christ, it"]],
  "summa-contra-gentiles-4 4.62.12": [["cannot he individuated", "cannot be individuated"]],
  "summa-contra-gentiles-4 4.44.4": [["thing. not formed", "thing not formed"]],
  "summa-contra-gentiles-4 4.52.1": [["Greatest~ of", "Greatest, of"]],
  "summa-contra-gentiles-4 4.55.28": [["there. fore", "therefore"]],
  "summa-contra-gentiles-4 4.55.34": [["which,the", "which the"]],
  "summa-contra-gentiles-4 4.58.5": [["an! order", "and order"], ["and t is refers", "and this refers"]],
  "summa-contra-gentiles-4 4.72.14": [["dismisses. something", "dismisses something"]],
  "summa-contra-gentiles-4 4.74.7": [["perfection. just so", "perfection, just so"]],
  "summa-contra-gentiles-4 4.81.10": [["the,matter", "the matter"], ["from.its", "from its"]],
  "summa-contra-gentiles-4 4.81.15": [["from)death", "from death"]],
  "summa-contra-gentiles-4 4.85.7": [["now,, will", "now, will"]],
  "summa-contra-gentiles-4 4.86.3": [["when. power", "when power"]],
  "summa-contra-gentiles-4 4.86.5": [["spirit. just so", "spirit, just so"]],
  "summa-contra-gentiles-4 4.88.1": [["bodies,of", "bodies of"]],
  "summa-contra-gentiles-4 4.91.8": [["man,died", "man died"]],
};

/** Latin the mirror sets in the English column, leaving its own empty: the passage, and the passage that lacks it. */
const STRAYED: readonly (readonly [slug: string, from: string, to: string, latin: string])[] = [
  ["summa-contra-gentiles-2", "2.11.6", "2.11.7", "Patet igitur quod multa de Deo relative dicuntur."],
  ["summa-theologiae-i", "22.0.2", "22.0.2", "Primo, utrum Deo conveniat providentia."],
];

/**
 * Passages whose English the mirror's table cuts a sentence off the Latin, by work and passage: the words that open
 * the passage, standing either in the passage before or within the passage's own cell.
 */
const OPENS: readonly (readonly [slug: string, id: string, opening: string])[] = [
  ["summa-theologiae-i", "13.5.8", "Therefore it must be said that these names"],
  ["summa-theologiae-i", "14.4.6", "Hence as His essence itself"],
  ["summa-theologiae-i", "32.2.7", "Hence also we signify divine things"],
  ["summa-theologiae-i", "86.2.7", "Therefore infinity is potentially"],
  ["summa-theologiae-i", "104.1.9", "Thus whenever a natural effect"],
  ["summa-theologiae-i", "109.1.6", "But if we consider them in relation to imperfect grace"],
  ["summa-theologiae-i", "117.1.10", "Wherefore anyone who teaches"],
  ["summa-contra-gentiles-4", "4.62.13", "Wherefore, with the subject removed"],
];

/** Repairs the edition's passages in place. */
export function mend(edition: ReadonlyMap<string, readonly Passage[]>): void {
  for (const [slug, id, opening] of OPENS) {
    const passages = edition.get(slug);
    if (!passages) continue;
    const at = passages.findIndex((passage) => passage.id === id);
    const own = passages[at];
    const before = passages[at - 1];
    if (!own || !before) throw new Error(`${slug}: no passage ${id} with one before it`);
    const early = before.en.indexOf(opening);
    if (early >= 0) {
      own.en = `${before.en.slice(early)} ${own.en}`;
      before.en = before.en.slice(0, early).trimEnd();
    } else {
      const cut = own.en.indexOf(opening);
      if (cut <= 0) throw new Error(`${slug} ${id}: "${opening}" does not stand in its English or the one before`);
      before.en = `${before.en} ${own.en.slice(0, cut).trimEnd()}`;
      own.en = own.en.slice(cut);
    }
  }
  for (const [slug, from, to, latin] of STRAYED) {
    const source = edition.get(slug)?.find(({ id }) => id === from);
    const target = edition.get(slug)?.find(({ id }) => id === to);
    if (!source?.en.includes(latin) || target?.la !== "") throw new Error(`${slug} ${from}: the Latin no longer stands in the English`);
    source.en = source.en.replace(latin, "").trimEnd();
    target.la = latin;
  }
  const found = new Set<string>();
  for (const [slug, passages] of edition) {
    for (const passage of passages) {
      const where = `${slug} ${passage.id}`;
      let { en } = passage;
      for (const [printed, meant] of ENGLISH[where] ?? []) {
        if (!en.includes(printed)) throw new Error(`${where}: no "${printed}"`);
        en = en.replace(printed, meant);
        found.add(where);
      }
      passage.en = en
        .replace(/\{([^}]*)\}/gu, (_, key: string) => {
          const greek = GREEK[key];
          if (!greek) throw new Error(`${where}: no Greek for "{${key}}"`);
          return greek;
        })
        .replace(/\[ /gu, "[").replace(/ \]/gu, "]").replace(/::/gu, ":").replace(/--/gu, "—");
      passage.la = passage.la.replace(/(?<!\.)\.\.(?!\.)/gu, ".").replace(/(?<=\p{Ll}{2}\.)(?=\p{Lu})/gu, " ");
    }
  }
  const missing = Object.keys(ENGLISH).filter((where) => !found.has(where));
  if (missing.length) throw new Error(`Aquinas: faults listed for passages the edition lacks: ${missing.join(", ")}`);
}
