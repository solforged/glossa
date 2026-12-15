import type { Tome } from "./sources";

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const lines = (text: string) => escape(text).replaceAll("\n", "<br>");

interface Cell { text: string; colspan?: number; rowspan?: number }
interface Table { caption?: string; rows: Cell[][] }

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const maxRows = 32;
const maxColumns = 16;

// The extractor emits strings, or objects with text and HTML span strings. No other markup or metadata.
function parseTable(block: string, context: string): Table {
  const invalid = (what: string) => new Error(`${context}: invalid ${what}`);
  if (block.length > 16_384) throw invalid("table size");
  let value: unknown;
  try { value = JSON.parse(block); } catch { throw invalid("table JSON"); }
  if (!record(value) || Object.keys(value).some(key => key !== "rows" && key !== "caption")
    || (value.caption !== undefined && typeof value.caption !== "string")
    || !Array.isArray(value.rows) || !value.rows.length || value.rows.length > maxRows) {
    throw invalid("table structure");
  }
  function span(raw: unknown, max: number): number | undefined {
    if (raw === undefined) return;
    if (typeof raw !== "string" || !/^[1-9]\d?$/u.test(raw) || Number(raw) > max) throw invalid("cell span");
    return Number(raw);
  }
  const rowCount = value.rows.length;
  const rows = value.rows.map((row: unknown, r) => {
    if (!Array.isArray(row) || !row.length || row.length > maxColumns) throw invalid("table row");
    return row.map((cell: unknown): Cell => {
      if (typeof cell === "string") return { text: cell.trim() ? cell : "" };
      if (!record(cell) || typeof cell.text !== "string" || (cell.colspan === undefined && cell.rowspan === undefined)
        || Object.keys(cell).some(key => key !== "text" && key !== "colspan" && key !== "rowspan")) {
        throw invalid("table cell");
      }
      return { text: cell.text.trim() ? cell.text : "", colspan: span(cell.colspan, maxColumns), rowspan: span(cell.rowspan, rowCount - r) };
    });
  });
  // Both printed grids are rectangular; track the first free row of each column to check spans.
  const width = rows[0]!.reduce((sum, cell) => sum + (cell.colspan ?? 1), 0);
  if (width > maxColumns) throw invalid("table width");
  const free = Array<number>(width).fill(0);
  for (const [r, row] of rows.entries()) {
    let c = 0;
    for (const cell of row) {
      while (c < width && free[c]! > r) c++;
      const end = c + (cell.colspan ?? 1);
      if (end > width || free.slice(c, end).some(next => next > r)) throw invalid("table grid");
      free.fill(r + (cell.rowspan ?? 1), c, end);
      c = end;
    }
    if (free.some(next => next <= r)) throw invalid("table grid");
  }
  return { caption: value.caption, rows };
}

function tableHtml(tome: Tome, n: string, { caption, rows }: Table, lang: "fr" | "en"): string {
  const body = rows.map((row, r) => `<tr>${row.map(({ text, colspan, rowspan }, c) => {
    // The source uses <td> throughout, but tome I has language headings in 113 and row labels in both its tables.
    const scope = !text || tome !== 1 ? "" : n === "113" && r === 0 ? "col"
      : c === 0 && (n === "113" || r === 1 || r === 2) ? "row" : "";
    const tag = scope ? "th" : "td";
    return `<${tag}${scope ? ` scope="${scope}"` : ""}${colspan ? ` colspan="${colspan}"` : ""}${rowspan ? ` rowspan="${rowspan}"` : ""}>${lines(text)}</${tag}>`;
  }).join("")}</tr>`).join("");
  const label = lang === "fr" ? "Tableau de la note" : "Note table";
  return `<div style="overflow-x:auto" tabindex="0" role="region" aria-label="${label}">`
    + `<table style="border-spacing:.5rem .2rem;text-align:left">${caption === undefined ? "" : `<caption>${lines(caption)}</caption>`}`
    + `<tbody>${body}</tbody></table></div>`;
}

/** Render a paired endnote from a complete Michelet tome, not the prose-only pilot. */
export function renderNote(tome: Tome, n: string, fr: string[], en: string[]): string {
  const context = `Tome ${tome}, endnote ${n}`;
  // Only these notes carry a table, as their second block: tome I's languages and tome X's song beside its translation.
  const hasTable = (tome === 1 && (n === "111" || n === "113")) || (tome === 10 && n === "24");
  if (!fr.length || fr.length !== en.length) throw new Error(`${context}: mismatched or empty block count`);
  if (hasTable && fr.length < 2) throw new Error(`${context}: missing table block`);
  const original: string[] = [];
  const translation: string[] = [];
  for (let i = 0; i < fr.length; i++) {
    const french = fr[i];
    const english = en[i];
    if (typeof french !== "string" || typeof english !== "string" || !french.trim() || !english.trim()) {
      throw new Error(`${context}: missing text in block ${i + 1}`);
    }
    // The initial colon belongs to the printed note number, which has its own heading here.
    if (i === 0 && french === ":") {
      if (english !== ":") throw new Error(`${context}: expected ':' for the label-only block`);
      continue;
    }
    if (i === 1 && hasTable) {
      const a = parseTable(french, `${context} French table`);
      const b = parseTable(english, `${context} English table`);
      if ((a.caption === undefined) !== (b.caption === undefined) || !!a.caption?.trim() !== !!b.caption?.trim()
        || a.rows.length !== b.rows.length) throw new Error(`${context}: table shape differs`);
      for (const [r, row] of a.rows.entries()) {
        const other = b.rows[r]!;
        if (row.length !== other.length) throw new Error(`${context}: table row ${r + 1} shape differs`);
        for (const [c, cell] of row.entries()) {
          const paired = other[c]!;
          if (cell.colspan !== paired.colspan || cell.rowspan !== paired.rowspan || !!cell.text !== !!paired.text) {
            throw new Error(`${context}: table cell ${r + 1}:${c + 1} differs in span or blankness`);
          }
        }
      }
      original.push(tableHtml(tome, n, a, "fr"));
      translation.push(tableHtml(tome, n, b, "en"));
    } else {
      if (french.trim() === ":" || english.trim() === ":") throw new Error(`${context}: unexpected label-only block`);
      original.push(`<p>${lines(i === 0 ? french.replace(/^:[ \t]*/u, "") : french)}</p>`);
      translation.push(`<p>${lines(english)}</p>`);
    }
  }
  if (!original.length) throw new Error(`${context}: missing body`);
  return `<section lang="fr"><p lang="en"><b>Michelet’s note ${escape(n)} · French</b></p>${original.join("")}</section>`
    + `<section lang="en"><p><b>Draft translation</b></p>${translation.join("")}</section>`;
}
