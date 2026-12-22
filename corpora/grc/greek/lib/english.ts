// The punctuation habits of the English editions' files, normalized alike by every reader of one.

/**
 * Stands where an edition's markup (a line milestone, a note left out) may be all that parts two words: a space, if it
 * stood between words or sentences.
 */
export const BREAK = "\uE007";

/**
 * After a word or the mark that closes it, before the next word or the mark that opens it (\uE000–\uE003: quotation
 * marks to be), inside markup or not.
 */
const BROKEN = /(?<=[\p{L}\p{N},;:.?!)”’\uE001\uE003](?:<\/[a-z]+>)*)\uE007+(?=(?:<[a-z][^<>]*>)*[\p{L}\p{N}(“‘\uE000\uE002])/gu;

/** A mark the file sets both before a note and after it, or twice ("idleness,,"); a note's mark (\uE004) may stand between. */
const DOUBLED = /(?<!\.\s*)([,.;])([\s\uE004\uE007]*)\1(?!\s*\.)/gu;

/** A space before a mark, inside markup or not; an ellipsis (". . .") keeps its spaces. */
const SPACED = /\s+(?=(?:<\/[a-z]+>)*[,;:!?])|(?<![.\s])\s+(?=(?:<\/[a-z]+>)*\.(?![\s.]*\.))/gu;

/** A space just inside a bracket or a quotation mark ("( Anacleteria)", "“ We"), inside markup or not. */
const PADDED = /(?<=[(“](?:<[a-z][^<>]*>)*)\s+|\s+(?=(?:<\/[a-z]+>)*[)”])/gu;

/**
 * No space between two words where one is due: after a comma or semicolon ("number,but"; not the end of an entity,
 * "&amp;c."), after the point or colon that ends a sentence ("them.And", "say:“"), after an item's number ("(2)Again"),
 * beside a parenthesis ("poet(maker)to"), between a title cut short and its number ("Rep.401").
 */
const GLUED = new RegExp([
  "(?<=(?<!&[a-z]*)[a-zà-öø-ÿ][,;])(?=\\p{L})",
  "(?<=[a-zà-öø-ÿ](?:</[a-z]+>)*[.?!:])(?=(?:<[a-z][^<>]*>)*[“‘]?[A-Z][a-z])",
  "(?<=[a-zà-öø-ÿ]:)(?=[“‘])",
  "(?<=\\((?:\\d{1,2}|[a-z]|[ivx]+)\\))(?=\\p{L})",
  "(?<=\\p{L}{2})(?=\\((?:\\p{L}{2,}[\\s.]|\\p{L}{3,}\\)))",
  "(?<=\\p{L}\\.?(?:</[a-z]+>)*\\))(?=\\p{L}{2})",
  "(?<=[A-Z][a-z]{2,}\\.)(?=\\d{2})",
].join("|"), "gu");

/** The scans' capital I for an l inside a word ("trembIing"). */
const CAPITAL_I = /(?<=[a-z])I(?=[a-z])/gu;

/** Straight double quotation marks made curly: by the side they stand against, and by turns where they stand alone. */
function curlQuotes(text: string): string {
  if (!text.includes('"')) return text;
  let open = false;
  return text.replace(/<[^<>]*>|( ?)"( ?)/gu, (match: string, lead: string | undefined, trail: string | undefined, at: number) => {
    if (match.startsWith("<")) return match;
    const before = lead ? " " : text[at - 1] ?? " ";
    const after = trail ? " " : text[at + match.length] ?? " ";
    const left = /[\s([—–‘“]/u.test(before);
    const right = /[\s)\]—.,;:!?’”]/u.test(after);
    open = left === right ? !open : left;
    return open ? `${lead}“` : `”${trail}`;
  });
}

/** A paragraph or note of English, its spaces collapsed, none before punctuation and one between words. */
export const tidyEnglish = (text: string): string =>
  curlQuotes(text.replace(DOUBLED, "$1$2").replace(BROKEN, " ").replaceAll(BREAK, "").replace(/\s+/gu, " ").trim())
    .replace(PADDED, "").replace(SPACED, "").replace(GLUED, " ").replace(CAPITAL_I, "l");
