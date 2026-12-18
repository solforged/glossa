// Old English inflection tables for the word panel and the lemma pages (cell keys: paradigm.ts). A cell shows
// Wiktionary's forms (the first two, and any the texts use), then, in italics, the texts' spellings the table lacks
// (hi beside hīe). Switches use native radios; no client script is needed.
import { attestationLegend, attestationMarker, type Paradigm } from "../../src/lib/paradigm";
import type { TableOptions } from "../../src/lang/types";
import { CASES, GENDERS } from "./paradigm";
import { fold } from "./spelling";

const MODES = [["str", "strong"], ["wk", "weak"], ["cmp", "comparative"], ["sup_str", "superlative, strong"],
  ["sup_wk", "superlative, weak"]] as const;
const NUMBERS = [["s", "singular"], ["d", "dual"], ["p", "plural"]] as const;
const TEXT = "these texts";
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
  const holds = (prefix: string): boolean => [...highlighted].some((key) => key.startsWith(prefix));

  function cell(key: string, tag = "td"): string {
    const forms = paradigm.cells[key] ?? [];
    const attested = paradigm.attested[key] ?? {};
    const used = new Set(Object.keys(attested).map(fold));
    const shown = forms.filter((form, i) => i < 2 || used.has(fold(form)));
    const known = new Set(forms.map(fold));
    // Without a table, the attested forms are the cell; with one, those it lacks are the texts' spellings.
    const variants = Object.keys(attested).filter((form) => !known.has(fold(form)));
    const count = Object.values(attested).reduce((sum, value) => sum + value, 0);
    const note = count ? `attested ${count}× in ${TEXT}: ${Object.keys(attested).join(", ")}` : "";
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
      + `${current ? '<span class="para-sr">Clicked reading: </span>' : ""}<span lang="ang">${text}</span>${marker}`;
    if (current) {
      noted ||= [...shown, ...variants].some((form) => fold(form) === fold(written!));
      firstCurrent ||= content;
    }
    return `${content}</${tag}>`;
  }

  function table(columns: readonly string[], rows: string, caption = ""): string {
    return `<table class="para-table">${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>`
      + `<th scope="col"><span class="para-sr">Case or person</span></th>`
      + columns.map((column) => `<th scope="col">${column}</th>`).join("")
      + `</tr></thead><tbody>${rows}</tbody></table>`;
  }

  function tabs(name: string, choices: readonly (readonly [string, string])[], selected: string,
    content: (value: string) => string, holdsReading: (value: string) => boolean): string {
    if (choices.length === 1) return content(choices[0]![0]);
    return `<div class="para-tabs" role="group" aria-label="${esc(name)}">`
      + choices.map(([value, label]) => {
        const id = `${options.id}-${value}`;
        const marker = holdsReading(value) ? '<span class="para-tab-reading"><span aria-hidden="true">·</span>'
          + '<span class="para-sr"> has the clicked reading</span></span>' : "";
        return `<label class="para-tab" for="${esc(id)}"><input type="radio" id="${esc(id)}" `
          + `name="${esc(options.id)}" value="${esc(value)}"${value === selected ? " checked" : ""}>`
          + `<span class="para-tab-chip">${esc(label)}${marker}</span></label><div class="para-variant">${content(value)}</div>`;
      }).join("") + "</div>";
  }

  const list = (items: readonly (readonly [string, string])[]) => `<div class="para-extra"><dl>${items
    .filter(([key]) => has(key)).map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl></div>`;
  /** Cases a table shows: the instrumental only where it has forms. */
  const cases = (prefix: string) => CASES.filter(([code]) => code !== "i" || hasPrefix(`${prefix}i`));

  function noun(): string {
    const numbers = (["s", "p"] as const).filter((number) => CASES.some(([code]) => has(`|${code}${number}`)));
    const shown = numbers.length ? numbers : (["s", "p"] as const);
    return table(shown.map((number) => (number === "s" ? "singular" : "plural")), cases("|").map(([code, label]) =>
      `<tr><th scope="row">${label}</th>${shown.map((number) => cell(`|${code}${number}`)).join("")}</tr>`).join(""));
  }

  function personal(): string {
    const columns: Record<string, [string, string][]> = {
      s: [["1", "1st"], ["2", "2nd"], ["3m", "3rd m"], ["3f", "3rd f"], ["3n", "3rd n"]],
      d: [["1", "1st"], ["2", "2nd"]],
      p: [["1", "1st"], ["2", "2nd"], ["3", "3rd"]],
    };
    const key = (number: string, column: string, c: string) => `|${column[0]}${c}${number}${column.slice(1)}`;
    const numbers = NUMBERS.filter(([number]) => columns[number]!.some(([column]) =>
      CASES.some(([c]) => has(key(number, column, c)))));
    // A personal key is `|${person}${case}${number}…`.
    const holdsNumber = (number: string) => [...highlighted].some((k) => k.slice(3, 4) === number);
    const selected = numbers.find(([number]) => holdsNumber(number))?.[0] ?? numbers[0]?.[0] ?? "s";
    return tabs("Number", numbers, selected, (number) => table(columns[number]!.map(([, label]) => label),
      CASES.filter(([c]) => c !== "i").map(([c, label]) => `<tr><th scope="row">${label}</th>`
        + columns[number]!.map(([column]) => cell(key(number, column, c))).join("") + "</tr>").join("")), holdsNumber);
  }

  function genderTables(mode: string): string {
    const filled = (["s", "p"] as const).filter((number) =>
      CASES.some(([code]) => GENDERS.some(([gender]) => has(`${mode}|${code}${number}${gender}`))));
    return (filled.length ? filled : (["s", "p"] as const)).map((number) => table(
      GENDERS.map(([code, label]) => `<abbr title="${label}">${code}</abbr>`),
      cases(`${mode}|`).map(([code, label]) => `<tr><th scope="row">${label}</th>`
        + GENDERS.map(([gender]) => cell(`${mode}|${code}${number}${gender}`)).join("") + "</tr>").join(""),
      number === "s" ? "Singular" : "Plural")).join("");
  }

  function verb(): string {
    const principal = `<dl class="para-principal">${([["|inf", "infinitive"], ["|past_ind_1sg", "past"],
      ["|past_ind_pl", "past plural"], ["|part_past", "past participle"]] as const).filter(([key]) => has(key))
      .map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl>`;
    const tenses = (rows: readonly (readonly [string, string])[], mood: string, caption: string) =>
      table(["present", "past"], rows.map(([code, label]) => `<tr><th scope="row">${label}</th>`
        + ["pres", "past"].map((tense) => cell(`|${tense}_${mood}_${code}`)).join("") + "</tr>").join(""), caption);
    return principal
      + tenses([["1sg", "1st sg"], ["2sg", "2nd sg"], ["3sg", "3rd sg"], ["pl", "plural"]], "ind", "Indicative")
      + (hasPrefix("|pres_sub_") || hasPrefix("|past_sub_") ? tenses([["sg", "singular"], ["pl", "plural"]], "sub", "Subjunctive") : "")
      + list([["|imp_sg", "imperative singular"], ["|imp_pl", "imperative plural"], ["|part_pres", "present participle"],
        ["|part_past", "past participle"]]);
  }

  let html: string;
  if (paradigm.kind === "noun") html = noun();
  else if (paradigm.kind === "personal") html = personal();
  else if (paradigm.kind === "adj") {
    const modes = MODES.filter(([mode]) => hasPrefix(`${mode}|`));
    const selected = modes.find(([mode]) => holds(`${mode}|`))?.[0] ?? modes[0]?.[0] ?? "str";
    html = tabs("Declension", modes.length ? modes : [MODES[0]], selected, genderTables, (mode) => holds(`${mode}|`));
  } else html = verb();
  if (!noted && firstCurrent) {
    const here = `<small class="para-here">here: <span lang="ang">${esc(written!)}</span></small>`;
    html = html.replace(firstCurrent, () => firstCurrent + here);
  }
  const source = paradigm.source === "edition"
    ? `Forms attested in ${TEXT}; Wiktionary has no table for this word.`
    : `Table: Wiktionary. ${attestationLegend(options.counts)} attested in ${TEXT}; forms in italics are the texts’ spellings, not in the table.`;
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">${source}</p></div>`;
}
