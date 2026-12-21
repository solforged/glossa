import { expect, test } from "bun:test";
import { isMeaning, italicGloss, withoutItalicLabels } from "./gloss";

const plain = (html: string): string => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

test("grammar notes, cross-references, page numbers and citations are not meanings", () => {
  for (const note of [
    "voc. sing", "init.", "tempp. perff.", "praes. DEICO, Inscr. Orell. 4848", "first pers.", "2d pers. sing.", "ao", "i",
    "= ἐριδαίνω, θ 225, Il. 5.172", "=ὄλλυμι", "see Πηλείδης", "v. facio init.", "Akan. Compare", "54.", "54", "(Il.)", "ἀσταφίς 1 (q.v.), LXX Nu. 6.3, al.",
  ]) expect(isMeaning(note)).toBe(false);
});

test("a translation stays one among its qualifiers and citations", () => {
  for (const gloss of [
    "a god, a deity", "a god, deity, 1.9, et al.", "to rejoice, w. abl., gen., infin., or absolute, 1.393", "adv. (aequus), equally; alike",
    "a Roman cognomen, Tac. Or. 2", "to paint green, N. G. L. i. 104", "; w. acc., into, unto, to, toward, 1.587", "(prob.) darkness",
    "sing", "wind.", "ram.", "I", "or", "6th", "supine", "see clearly", "St. Gallen (a canton of Switzerland)", "(Agni)", "mighty. powerful",
  ]) expect(isMeaning(gloss)).toBe(true);
});

test("a number is a meaning only for a numeral, and a dictionary's own abbreviations are labels", () => {
  expect(isMeaning("1,000")).toBe(false);
  expect(isMeaning("1,000", { numeral: true })).toBe(true);
  expect(isMeaning("av.")).toBe(true);
  expect(isMeaning("av.", { abbreviations: { "av.": "adverb" } })).toBe(false);
  expect(isMeaning("av. away", { abbreviations: { "av.": "adverb" } })).toBe(true);
});

test("italicGloss takes the first italic phrase that is a translation, with the italics that continue it", () => {
  // Lewis & Short, fero: the italics open with the forms of the perfect.
  expect(italicGloss("<i>tempp. perff.</i>: tetuli, Plaut. Am. 2, 2, 84; <i>Supine</i>, <i>to bear</i>, <i>carry</i>, <i>bring.</i>", plain))
    .toBe("to bear, carry, bring.");
  // audācia: a Latin word between two italic phrases.
  expect(italicGloss("<i>the quality of being</i> audax, <i>boldness</i>, in a good sense", plain)).toBe("the quality of being audax, boldness");
  // Labels in parentheses and a sense of notes only.
  expect(italicGloss("<i>(transitive)</i> <i>to have</i>", plain)).toBe("to have");
  expect(italicGloss("v. facio <i>init.</i>", plain)).toBe("");
  // Autenrieth ends the translation's italics with the full stop.
  expect(italicGloss("<i>hill.</i> (Il.)", plain)).toBe("hill.");
});

test("a dictionary that italicizes its own words too takes none from a list of spellings", () => {
  const foreign = { foreign: true };
  // Lewis & Short, ab: the first sense lists the forms and goes on about them; the translation is in the second.
  const forms = "<i>ap</i>, <i>af</i>, <i>ab</i> (av), <i>au-</i>, ā, <i>ă; aps</i>, <i>abs</i>, <i>as-</i>. The oldest form, <i>ap</i>, is proved by the MSS.";
  expect(italicGloss(forms, plain, foreign)).toBe("");
  expect(italicGloss(`${forms} AF CAPVA, ib. 3308 (<i>afuolunt</i>=avolant, Paul. ex Fest. p. 26)`, plain, foreign)).toBe("");
  expect(italicGloss("<i>ap</i>, <i>au-</i>, <i>-met</i>", plain, foreign)).toBe("");
  expect(italicGloss("Engl. <i>from</i>, <i>away from</i>, <i>out of; down from; since</i>", plain, foreign)).toBe("from, away from, out of; down from; since");
  // Without the flag the same italics are translations.
  expect(italicGloss("<i>ab</i>, <i>cum</i>, <i>from</i>", plain)).toBe("ab, cum, from");
});

test("a dictionary that italicizes its own words too takes none that a citation quotes", () => {
  const foreign = { foreign: true };
  for (const html of [
    // after "=", or in the head's parenthesis that the sense ends or that is still open
    "<i>afuolunt</i>=avolant, Paul. ex Fest.",
    "<i>spissa</i> instead of <i>aspra</i>: aspris = asperis, Verg. A. 2, 379) [etym. dub.]",
    "<i>dumeta</i>, Paul. ex Fest. p. 67, 10 Müll.), i, n. id.",
    "(Lachm. here reads <i>adficit</i>): adlicere ad misericordiam, Cic. Imp. Pom.",
    // quoted by a plain word or a grammar term, and so is what a comma or "or" lists with it
    "Ter. Eun. 3, 3, 4 Bentl., where Fleck. reads <i>arcessier</i>: obstetricem arcesse",
    "With the interrogative part. <i>ne</i>: illicine, etc.",
    "With <i>ut</i> or <i>ne</i>: consulem edicere, ut senatus",
    // abbreviations and fragments
    "<i>pluperf.</i> avellerat, Curt. 5, 6, 5; <i>perf.</i> avellit",
    "<i>or</i> curri (cf.: decucurrit, Caes.)",
    "<i>Cho</i>mmoda dicebat",
    "<i>pron. demonstr.</i> [compounded of two stems]",
    "<i>pron. possess</i>. [from the stem me]",
  ]) expect(italicGloss(html, plain, foreign)).toBe("");
  expect(italicGloss("<i>pron. possess</i>. [me], <i>my, mine, belonging to me</i>: haec ero dicam meo", plain, foreign)).toBe("my, mine, belonging to me");
  // A bracket that closes the parenthesis before the translation ends it, whichever kind it is.
  expect(italicGloss("(cf. the Lacon. αὖς = οὗς; Gr. ἀΐω, to hear; v. ausculto <i>init.</i>], <i>to hear</i>", plain, foreign)).toBe("to hear");
});

test("a dictionary that italicizes its own words too takes a short translation and a phrase italicized in pieces", () => {
  const foreign = { foreign: true };
  expect(italicGloss("f. gaudeo, <i>joy</i>, Cic. Fin. 1, 2", plain, foreign)).toBe("joy");
  expect(italicGloss("<i>an</i> (artistic) <i>copy</i>, <i>imitation</i> of an object", plain, foreign)).toBe("an (artistic) copy, imitation");
  expect(italicGloss("<i>one</i>'<i>s own handwriting</i>, <i>autograph;</i> pure Latin", plain, foreign)).toBe("one's own handwriting, autograph;");
  expect(italicGloss("<i>to carry</i>, <i>bring</i>, <i>put</i> or <i>lay under</i>, etc. (class.)", plain, foreign)).toBe("to carry, bring, put or lay under");
  // A word class labels the translation that follows it.
  expect(italicGloss("<i>adv., worthily</i>, <i>fitly</i>", plain, foreign)).toBe("worthily, fitly");
  expect(italicGloss("<i>num. adj., ninety</i>", plain, foreign)).toBe("ninety");
});

test("italic labels are dropped from a plain gloss", () => {
  const wright = { abbreviations: { "cj.": "conjunction" } };
  expect(plain(withoutItalicLabels("and <i>cj.</i> again, once more, but", plain, wright))).toBe("and again, once more, but");
  expect(plain(withoutItalicLabels("<i>(transitive)</i> to put a hoop around", plain))).toBe("(transitive) to put a hoop around");
});
