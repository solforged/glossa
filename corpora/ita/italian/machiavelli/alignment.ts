// Exception tables for the Prince and the Arte della guerra. The build throws when an entry is unused, as the other
// readers do, so a fix that a reviewed annotation or a replaced alignment has made unnecessary cannot linger.
//
// Lemma corrections belong in the CoNLL-U (the review edits the file, and a fix here would become unused the
// moment it did). Alignment corrections belong in the alignment files (same columns, no code change). An entry
// here is only for a difference the files cannot express.
import type { TextFix } from "./lib/liberliber";

/**
 * Annotation lemma → the lemma shown and looked up. Keyed by the lemma as the CoNLL-U writes it, so one entry
 * changes every token of that lemma. Both works.
 */
export const LEMMA_FIXES: Readonly<Record<string, string>> = {};

// ---- Il Principe ------------------------------------------------------------------------------------------------

/**
 * A bead the alignment file states and the reading must show otherwise: "<unit> <n>" → the English sentence ids
 * (comma-separated, as the file writes en_ids; empty for a sentence left untranslated). Applied before the bead
 * is placed, and only when the file still has the bead.
 */
export const PRINCE_BEAD_OVERRIDES: Readonly<Record<string, string>> = {};

/**
 * A chapter Ricci's 1909 translation does not finish. The note is shown on the first paragraph that has an
 * Italian sentence with no English. Chapter 13's omission is now supplied in data/en/13.txt (tracked in
 * PRINCE_GUTENBERG_ERRATA and noted in PRINCE_NOTES).
 */
export const PRINCE_OMISSIONS: Readonly<Record<string, string>> = {};

export interface GutenbergErratum {
  /** Exact substrings changed from PG #57037: [vendored, upstreamPg]. */
  readonly replace?: readonly (readonly [vendored: string, upstream: string])[];
  /** Exact suffix supplied beyond PG #57037 (stripped when checking verbatim against ricci.txt). */
  readonly suppliedSuffix?: string;
}

/**
 * Documented departures from Project Gutenberg #57037 (Ricci 1909) in data/en/<unit>.txt.
 * Both buildPrince (assertFromGutenberg) and scripts/audit-translations.ts (auditPrince) reverse these exact
 * errata before verifying the remaining text verbatim against ricci.txt.
 */
export const PRINCE_GUTENBERG_ERRATA: Readonly<Record<string, GutenbergErratum>> = {
  "13": {
    replace: [["Charles VII., father of King Louis XI.,", "Charles VIII., father of King Louis XL,"]],
    suppliedSuffix:
      " And let the example given suffice, for the kingdom of France would be unconquerable if the system of Charles had been enlarged or preserved. " +
      "But the little prudence of men begins a thing which, having a good savour at the time, does not reveal the poison that lies beneath, as I said above of hectic fevers. " +
      "Therefore, if he who is in a principality does not recognise evils until they arise, he is not truly wise; and this is given to few. " +
      "And if one considers the first ruin of the Roman Empire, it will be found to have been solely beginning to hire the Goths; for from that beginning the forces of the Roman Empire began to be enervated, and all that virtue which was taken from it was given to them. " +
      "I conclude, therefore, that without having forces of its own, no principality is secure; on the contrary, it is wholly dependent on fortune, having no virtue to defend it in adversity. " +
      "And it has always been the opinion and judgment of wise men that nothing is so infirm and unstable as the reputation of power not founded upon its own forces. " +
      "And your own forces are those which are composed of subjects, or of citizens, or of your dependants; all the rest are either mercenary or auxiliary. " +
      "And the method of organising your own forces will be easy to find if the rules above named by me are considered, and if it be seen how Philip, father of Alexander the Great, and how many republics and princes have armed and organised themselves; to which regulations I wholly refer myself.",
  },
};

/**
 * Editorial notes on Il Principe, keyed by row id ("<chapter>.<paragraph>"). Attached to the last English
 * block of that row; an unused entry stops the build.
 */
export const PRINCE_NOTES: Readonly<Record<string, string>> = {
  "13.5": "Ricci’s 1909 edition omits the final eight sentences of this chapter (from “And let the example given suffice”); they are supplied here from the Italian. In paragraph 4, the Project Gutenberg OCR errors “Charles VIII.” and “Louis XL” are corrected to Charles VII and Louis XI.",
  "15.2": "Ricci omits Machiavelli’s parenthetical gloss on Tuscan usage after “miserly”: “using a Tuscan term (for in our tongue ‘avaro’ also means one who desires to acquire by rapine, whereas we call ‘misero’ one who refrains too much from using what is his own).”",
};

// ---- Dell'arte della guerra -------------------------------------------------------------------------------------

/**
 * Slips of Liber Liber's keying that are not Martelli's text, corrected before the paragraphs are read. "<line>:<col>"
 * → the fix; the line is the download's own, counted from 1, and the column from 0. Each was checked in context
 * (line 74 reads "pianta" where the keying has "planta", and so on): a word that is not Italian, or a word the
 * sentence cannot bear, with the right word attested elsewhere in the file. Readings that are only doubtful
 * (a numeral, "scudi" for "scudati") are left as the file has them. Each fix is applied exactly once or the build stops.
 */
export const ARTE_TEXT_FIXES: Readonly<Record<string, TextFix>> = {
  "74:531": { line: 74, col: 531, from: "planta", to: "pianta", before: "a quale cosa chi ordina, ", after: " arbori sotto l'ombra de'" },
  "142:984": { line: 142, col: 984, from: "punga", to: "pugna", before: "o; e il vincere la prima ", after: " e passare le prime punte" },
  "149:14": { line: 149, col: 14, from: "occororno", to: "occorrono", before: "COSIMO  E' mi ", after: " due dubitazioni; l'una, " },
  "150:2220": { line: 150, col: 2220, from: "rattissimo", to: "rarissimo", before: "lo impeto manchi; il che ", after: " fanno i fanti. Occorre, " },
  "160:167": { line: 160, col: 167, from: "cavalio", to: "cavallo", before: "h'egli avesse mulo e non ", after: ". Permettere'gli bene due" },
  "212:1447": { line: 212, col: 1447, from: "pripinqui", to: "propinqui", before: " i Franciosi, sendo loro ", after: ", come i Viniziani disall" },
  "218:9234": { line: 218, col: 9234, from: "maschino", to: "mastino", before: "ani botoli intorno a uno ", after: ". Annibale, quando venne " },
  "240:5270": { line: 240, col: 5270, from: "aloggiamento", to: "alloggiamento", before: "raccia ne occuperebbe lo ", after: " del capitano) e chiamass" },
};

// ---- The English of the Arte and the Discorsi -------------------------------------------------------------------

/** Misprints of the English transcriptions, as their readers have them: [printed there, meant]. */
const ENGLISH_SLIPS: readonly (readonly [string, string])[] = [
  ["whether is is possible", "whether is possible"],
  ["prevent thofe evils", "prevent those evils"],
  ["shut yoursels close", "shut yourselves close"],
  ["the disgracesul defeats", "the disgraceful defeats"],
  ["course raisa a great", "course raise a great"],
  ["the thirth the fourth", "the third the fourth"],
  ["used to folfow their", "used to follow their"],
  ["you would imform me", "you would inform me"],
  ["been uterly impossible", "been utterly impossible"],
  ["front, exept your", "front, except your"],
  ["a General shoud take", "a General should take"],
  ["every guard shoud do", "every guard should do"],
  ["drum or a tumpet", "drum or a trumpet"],
  ["to say someting of", "to say something of"],
  ["still another ojection", "still another objection"],
  ["to have recouse to", "to have recourse to"],
  ["when it appened that", "when it happened that"],
  ["If you suspest any", "If you suspect any"],
  ["such discorderly people", "such disorderly people"],
  ["of the sprightless of his Genius", "of the sprightliness of his Genius"],
  ["begin the engagment", "begin the engagement"],
  ["to an engagment with", "to an engagement with"],
  ["punishing deliquents", "punishing delinquents"],
  ["favourable and propicious", "favourable and propitious"],
  ["I have hithereto described", "I have hitherto described"],
  ["who presendly got", "who presently got"],
  ["being desirious to", "being desirous to"],
  ["the charge alligned us", "the charge assigned us"],
];

export const mendEnglish = (text: string): string => ENGLISH_SLIPS.reduce((out, [printed, meant]) => out.replace(printed, meant), text);

/**
 * The Italian sentences Farneworth's translation has no English for (the 1-0 beads of the alignment): sentence id →
 * why, from the alignment's notes. The reader shows each in its paragraph with a note on the English side. A 1-0 bead
 * that is not listed, or a listed sentence that has English, stops the build.
 */
export const ARTE_OMISSIONS: Readonly<Record<string, string>> = {
  "1-3-64-3": "the horses and their keep are already covered by the English for the sentence before",
  "2-2-15-17": "the infantry's rare failure to keep order is only implied by “so easily”",
  "2-3-19-23": "Fabrizio's definition of head, back and flanks is left out",
  "2-3-19-24": "Fabrizio's definition of head, back and flanks is left out",
  "3-1-8-27": "the gloss on the ancient officer called the tergiduttore is left out",
  "3-2-13-2": "the sentence introducing the doubt is left out",
  "4-2-7-27": "the sentence that the false-rumour stratagem brought victory is left out",
  "5-1-1-50": "the sentence that the second Colonel acts as rear-guard leader is left out",
  "5-2-9-1": "Fabrizio's opening words of the paragraph are left out",
  "5-2-9-25": "the clause that this made the soldiers thrifty and strong is left out",
  "5-2-15-1": "Fabrizio's answer “Sì, abbiamo.” is left out",
  "6-1-3-104": "a repetition of the sentence at 3-94, which Farneworth's text has once",
  "6-2-7-1": "the introductory sentence is left out",
  "6-2-11-7": "the recapitulation of the march order is left out",
  "7-2-11-7": "a restatement about straight spokes is left out",
  "7-2-11-8": "a restatement about straight spokes is left out",
  "7-2-11-44": "“e però io non ne parlerò altrimenti” is left out",
};
