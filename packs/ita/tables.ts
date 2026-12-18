// Italian inflection tables for the word panel and the lemma pages (cell keys: paradigm.ts). A cell shows Wiktionary's
// forms (the first two, and any the texts use), then, in italics, the texts' spellings the table lacks (avea beside
// aveva). A form cut short before another word (esser, quel) is the table's own and is not repeated. Switches use
// native radios and <details>; no client script is needed.
import { attestationLegend, attestationMarker, type Paradigm } from "../../src/lib/paradigm";
import type { TableOptions } from "../../src/lang/types";
import { PERSONS, sameForm } from "./paradigm";

const DEGREES = [["", "positive"], ["sup", "superlative"]] as const;
const GENDERS = [["m", "masculine"], ["f", "feminine"]] as const;
const NUMBERS = [["s", "singular"], ["p", "plural"]] as const;
/** The verb's blocks of finite forms, by tense: a label and its columns (tense codes, paradigm.ts). */
const TENSES = [
  ["Present", [["pres", "indicative"], ["subpres", "subjunctive"], ["imp", "imperative"]]],
  ["Imperfect", [["impf", "indicative"], ["subimpf", "subjunctive"]]],
  ["Past historic", [["hist", "indicative"]]],
  ["Future and conditional", [["fut", "future"], ["cnd", "conditional"]]],
] as const;
const TEXT = "the texts";
const esc = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function paradigmHtml(paradigm: Paradigm, options: TableOptions): string {
  const highlighted = new Set(options.highlight ?? []);
  const written = options.form?.trim();
  let noted = !written;
  let firstCurrent = "";
  const keys = [...new Set([...Object.keys(paradigm.cells), ...Object.keys(paradigm.attested)])];
  const has = (key: string): boolean => Boolean(paradigm.cells[key]?.length)
    || Object.values(paradigm.attested[key] ?? {}).some((count) => count > 0);
  const hasPrefix = (prefix: string): boolean => keys.some((key) => key.startsWith(prefix) && has(key));
  const holds = (test: (key: string) => boolean): boolean => [...highlighted].some(test);

  function cell(key: string, tag = "td"): string {
    const forms = paradigm.cells[key] ?? [];
    const attested = paradigm.attested[key] ?? {};
    const used = Object.keys(attested);
    const shown = forms.filter((form, i) => i < 2 || used.some((u) => sameForm(u, form)));
    // Without a table, the attested forms are the cell; with one, those it lacks are the texts' spellings.
    const variants = used.filter((u) => !forms.some((form) => sameForm(u, form)));
    const count = Object.values(attested).reduce((sum, value) => sum + value, 0);
    const note = count ? `attested ${count}× in ${TEXT}: ${used.join(", ")}` : "";
    const title = [forms.join(" / "), forms.length && variants.length ? `not in the table: ${variants.join(", ")}` : "", note]
      .filter(Boolean).join("\n");
    const current = highlighted.has(key);
    const empty = !shown.length && !variants.length;
    const classes = ["para-cell", current ? "is-current" : "", empty ? "is-empty" : ""].filter(Boolean).join(" ");
    const marker = attestationMarker(count, note, options.counts);
    const text = empty ? "—" : [
      ...shown.map(esc),
      ...variants.map((form) => (forms.length ? `<i class="para-alt">${esc(form)}</i>` : esc(form))),
    ].join(" / ");
    const content = `<${tag} class="${classes}" data-cell="${esc(key)}" title="${esc(title)}">`
      + `${current ? '<span class="para-sr">Clicked reading: </span>' : ""}<span lang="it">${text}</span>${marker}`;
    if (current) {
      // A form cut short (quel) is noted beside the table's (quello), which the cell shows instead.
      noted ||= [...shown, ...variants].some((form) => form.toLowerCase() === written!.toLowerCase());
      firstCurrent ||= content;
    }
    return `${content}</${tag}>`;
  }

  function table(columns: readonly string[], rows: string, caption = ""): string {
    return `<table class="para-table">${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>`
      + `<th scope="col"><span class="para-sr">Number or person</span></th>`
      + columns.map((column) => `<th scope="col">${column}</th>`).join("")
      + `</tr></thead><tbody>${rows}</tbody></table>`;
  }

  function tabs(name: string, choices: readonly (readonly [string, string])[], selected: string,
    content: (value: string) => string, holdsReading: (value: string) => boolean): string {
    if (choices.length === 1) return content(choices[0]![0]);
    return `<div class="para-tabs" role="group" aria-label="${esc(name)}">`
      + choices.map(([value, text]) => {
        const id = `${options.id}-${value || "pos"}`;
        const marker = holdsReading(value) ? '<span class="para-tab-reading"><span aria-hidden="true">·</span>'
          + '<span class="para-sr"> has the clicked reading</span></span>' : "";
        return `<label class="para-tab" for="${esc(id)}"><input type="radio" id="${esc(id)}" `
          + `name="${esc(options.id)}" value="${esc(value)}"${value === selected ? " checked" : ""}>`
          + `<span class="para-tab-chip">${esc(text)}${marker}</span></label><div class="para-variant">${content(value)}</div>`;
      }).join("") + "</div>";
  }

  const block = (summary: string, open: boolean, content: string) =>
    `<details class="para-block"${open ? " open" : ""}><summary>${summary}</summary>${content}</details>`;

  /** A masculine and feminine table by number: an adjective's, or the past participle's (prefix "|pp"). */
  const genderTable = (prefix: string) => table(GENDERS.map(([, text]) => text), NUMBERS.map(([number, text]) =>
    `<tr><th scope="row">${text}</th>${GENDERS.map(([gender]) => cell(`${prefix}${gender}${number}`)).join("")}</tr>`).join(""));

  function noun(): string {
    return table(NUMBERS.map(([, text]) => text), `<tr><th scope="row"><span class="para-sr">form</span></th>`
      + NUMBERS.map(([number]) => cell(`|${number}`)).join("") + "</tr>");
  }

  function verb(): string {
    const principal = `<dl class="para-principal">${([["|inf", "infinitive"], ["|ger", "gerund"],
      ["|ppres", "present participle"], ["|ppms", "past participle"], ["|aux", "auxiliary"]] as const)
      .filter(([key]) => has(key)).map(([key, text]) => `<div><dt>${text}</dt>${cell(key, "dd")}</div>`).join("")}</dl>`;
    // The present opens unless the clicked reading is in another block: a finite form or a declined past participle.
    const elsewhere = holds((key) => !key.startsWith("|") || (key.startsWith("|pp") && key !== "|ppres"));
    const blocks = TENSES.map(([summary, columns]) => {
      const shown = columns.filter(([tense]) => hasPrefix(`${tense}|`));
      if (!shown.length) return "";
      const open = holds((key) => shown.some(([tense]) => key.startsWith(`${tense}|`))) || (!elsewhere && summary === "Present");
      const persons = PERSONS.filter(([person]) => shown.some(([tense]) => has(`${tense}|${person}`)));
      return block(summary, open, table(shown.map(([, text]) => text), persons.map(([person, text]) => `<tr><th scope="row">${text}</th>`
        + shown.map(([tense]) => cell(`${tense}|${person}`)).join("") + "</tr>").join("")));
    }).join("");
    const participle = hasPrefix("|pp") && ["|ppfs", "|ppmp", "|ppfp"].some(has)
      ? block("Past participle", holds((key) => key.startsWith("|pp") && key !== "|ppres"), genderTable("|pp")) : "";
    return principal + blocks + participle;
  }

  let html: string;
  if (paradigm.kind === "noun") html = noun();
  else if (paradigm.kind === "adj") {
    const degrees = DEGREES.filter(([mode]) => hasPrefix(`${mode}|`));
    const selected = degrees.find(([mode]) => holds((key) => key.startsWith(`${mode}|`)))?.[0] ?? degrees[0]?.[0] ?? "";
    html = tabs("Degree", degrees.length ? degrees : [DEGREES[0]], selected, (mode) => genderTable(`${mode}|`),
      (mode) => holds((key) => key.startsWith(`${mode}|`)));
  } else html = verb();
  if (!noted && firstCurrent) {
    const here = `<small class="para-here">here: <span lang="it">${esc(written!)}</span></small>`;
    html = html.replace(firstCurrent, firstCurrent + here);
  }
  const source = paradigm.source === "edition"
    ? `Forms attested in ${TEXT}; Wiktionary has no table for this word.`
    : `Table: Wiktionary. ${attestationLegend(options.counts)} attested in ${TEXT}; forms in italics are the texts’ spellings, not in the table.`;
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">${source}</p></div>`;
}
