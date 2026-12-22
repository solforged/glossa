// Old French inflection tables for the word panel and the lemma pages (cell keys: paradigm.ts), from Wiktionary.
import { type Paradigm } from "../../src/lib/paradigm";
import type { TableOptions } from "../../src/lang/types";
import { cellsHolding } from "./paradigm";

const esc = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const PERSONS = [["1s", "1st sg"], ["2s", "2nd sg"], ["3s", "3rd sg"], ["1p", "1st pl"], ["2p", "2nd pl"], ["3p", "3rd pl"]] as const;
/** The finite tables, two tenses to a table. */
const TENSES: readonly (readonly (readonly [string, string])[])[] = [
  [["ind_pres", "present"], ["ind_impf", "imperfect"]],
  [["ind_pret", "preterite"], ["ind_fut", "future"]],
  [["sub_pres", "present subjunctive"], ["sub_impf", "imperfect subjunctive"]],
  [["cond", "conditional"]],
];

export function paradigmHtml(paradigm: Paradigm, options: TableOptions): string {
  const written = options.form?.trim();
  const current = new Set([...options.highlight ?? [], ...written ? cellsHolding(paradigm, written) : []]);

  function cell(key: string, tag = "td"): string {
    const forms = paradigm.cells[key] ?? [];
    const here = current.has(key);
    const classes = ["para-cell", here ? "is-current" : "", forms.length ? "" : "is-empty"].filter(Boolean).join(" ");
    return `<${tag} class="${classes}" data-cell="${key}">${here ? '<span class="para-sr">Clicked word: </span>' : ""}`
      + `<span lang="fro">${forms.length ? forms.map(esc).join(" / ") : "—"}</span></${tag}>`;
  }

  function table(columns: readonly (readonly [string, string])[], rows: readonly (readonly [string, string])[],
    key: (column: string, row: string) => string): string {
    return `<table class="para-table"><thead><tr><th scope="col"><span class="para-sr">Case or person</span></th>`
      + columns.map(([, label]) => `<th scope="col">${label}</th>`).join("") + "</tr></thead><tbody>"
      + rows.map(([row, label]) => `<tr><th scope="row">${label}</th>`
        + columns.map(([column]) => cell(key(column, row))).join("") + "</tr>").join("")
      + "</tbody></table>";
  }

  const list = (name: string, items: readonly (readonly [string, string])[]) => `<dl class="${name}">${items
    .filter(([key]) => paradigm.cells[key]?.length)
    .map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl>`;

  let html: string;
  if (paradigm.kind === "noun") {
    html = table([["s", "singular"], ["p", "plural"]], [["n", "nominative"], ["o", "oblique"]],
      (number, c) => `${c}${number}`);
  } else {
    html = list("para-principal", [["inf", "infinitive"], ["part_pres", "present participle"],
      ["part_past", "past participle"], ["ger", "gerund"]]);
    for (const tenses of TENSES) {
      const filled = tenses.filter(([tense]) => PERSONS.some(([person]) => paradigm.cells[`${tense}_${person}`]?.length));
      if (filled.length) html += table(filled, PERSONS, (tense, person) => `${tense}_${person}`);
    }
    html += `<div class="para-extra">${list("", [["imp_2s", "imperative singular"], ["imp_1p", "let us"],
      ["imp_2p", "imperative plural"]])}</div>`;
  }
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">Table: Wiktionary, in its `
    + "spelling, which the text’s often differs from. Marked cells hold the clicked word.</p></div>";
}
