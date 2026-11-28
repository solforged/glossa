// Latin inflection tables for the word panel and the lemma pages (cell keys: paradigm.ts). A cell shows Wiktionary's
// forms (the first two, and any the text uses), then, in italics, forms the text uses that the table lacks (superum
// beside superōrum). Switches use native radios and <details>; no client script is needed.
import type { Paradigm } from "../../src/lib/paradigm";
import type { TableOptions } from "../../src/lang/types";
import { CASES, GENDERS, PARTICIPLES, TENSES } from "./paradigm";
import { fold } from "./spelling";

const DEGREES = [["pos", "positive"], ["cmp", "comparative"], ["sup", "superlative"]] as const;
const VOICES = [["act", "active"], ["pass", "passive"]] as const;
const PERSONS = [["1sg", "1st sg"], ["2sg", "2nd sg"], ["3sg", "3rd sg"], ["1pl", "1st pl"], ["2pl", "2nd pl"],
  ["3pl", "3rd pl"]] as const;
const MOODS = [["ind", "indicative"], ["sub", "subjunctive"], ["imp", "imperative"]] as const;
const NONFINITE = /^(?:part|ppres|pperf|pfut|gdv|ger|sup)\|/u;
// The Latin pack serves the Aeneid and the Horace Readers, so the tables name neither.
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
  const holds = (prefix: string | RegExp): boolean =>
    [...highlighted].some((key) => (typeof prefix === "string" ? key.startsWith(prefix) : prefix.test(key)));

  function cell(cellKeys: string | readonly string[], tag = "td"): string {
    const names = typeof cellKeys === "string" ? [cellKeys] : cellKeys;
    const forms = [...new Set(names.flatMap((key) => paradigm.cells[key] ?? []))];
    const attested: Record<string, number> = {};
    for (const key of names) {
      for (const [form, count] of Object.entries(paradigm.attested[key] ?? {})) attested[form] = (attested[form] ?? 0) + count;
    }
    const used = new Set(Object.keys(attested).map(fold));
    const shown = forms.filter((form, i) => i < 2 || used.has(fold(form)));
    const known = new Set(forms.map(fold));
    // Without a table, the attested forms are the cell; with one, those it lacks are the text's variants.
    const variants = Object.keys(attested).filter((form) => !known.has(fold(form)));
    const count = Object.values(attested).reduce((sum, value) => sum + value, 0);
    const note = count ? `attested ${count}× in ${TEXT}: ${Object.keys(attested).join(", ")}` : "";
    const title = [forms.join(" / "), forms.length && variants.length ? `not in the table: ${variants.join(", ")}` : "", note]
      .filter(Boolean).join("\n");
    const current = names.some((key) => highlighted.has(key));
    const empty = !shown.length && !variants.length;
    const classes = ["para-cell", current ? "is-current" : "", empty ? "is-empty" : ""].filter(Boolean).join(" ");
    const marker = count ? `<span class="para-attested" aria-label="${esc(note)}">·</span>` : "";
    const text = empty ? "—" : [
      ...shown.map(esc),
      ...variants.map((form) => (forms.length ? `<i class="para-alt">${esc(form)}</i>` : esc(form))),
    ].join(" / ");
    const content = `<${tag} class="${classes}" data-cell="${esc(names.join(" "))}" title="${esc(title)}">`
      + `${current ? '<span class="para-sr">Clicked reading: </span>' : ""}<span lang="la">${text}</span>${marker}`;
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

  const block = (label: string, open: boolean, content: string) =>
    `<details class="para-block"${open ? " open" : ""}><summary>${label}</summary>${content}</details>`;
  const list = (items: readonly (readonly [string, string])[]) => `<div class="para-extra"><dl>${items
    .map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl></div>`;
  /** Cases a nominal table shows: the locative only where it has forms. */
  const cases = (prefix: string) => CASES.filter(([code]) => code !== "l" || hasPrefix(`${prefix}l`));

  function noun(): string {
    const numbers = (["s", "p"] as const).filter((number) => CASES.some(([code]) => has(`|${code}${number}`)));
    const shown = numbers.length ? numbers : (["s", "p"] as const);
    return table(shown.map((number) => (number === "s" ? "singular" : "plural")), cases("|").map(([code, label]) =>
      `<tr><th scope="row">${label}</th>${shown.map((number) => cell(`|${code}${number}`)).join("")}</tr>`).join(""));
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

  function voice(mode: string): string {
    const focus = TENSES.find(([tense]) => holds(`${mode}|${tense}_`))?.[0] ?? (holds(NONFINITE) || holds(`${mode}|inf_`) ? "" : "pres");
    const tenses = TENSES.filter(([tense]) => hasPrefix(`${mode}|${tense}_`)).map(([tense, label]) => {
      const moods = MOODS.filter(([mood]) => mood !== "imp" ? mood === "ind" || hasPrefix(`${mode}|${tense}_${mood}_`)
        : hasPrefix(`${mode}|${tense}_imp_`));
      return block(label[0]!.toUpperCase() + label.slice(1), focus === tense, table(moods.map(([, name]) => name),
        PERSONS.map(([person, label]) => `<tr><th scope="row">${label}</th>`
          + moods.map(([mood]) => cell(`${mode}|${tense}_${mood}_${person}`)).join("") + "</tr>").join("")));
    }).join("");
    const infinitives = (["pres", "perf", "fut"] as const).filter((tense) => has(`${mode}|inf_${tense}`))
      .map((tense): [string, string] => [`${mode}|inf_${tense}`, { pres: "present", perf: "perfect", fut: "future" }[tense]]);
    return tenses + (infinitives.length ? block("Infinitives", holds(`${mode}|inf_`), list(infinitives)) : "");
  }

  function verb(): string {
    const principal: [string, string][] = [
      ["act|pres_ind_1sg", "present"], ["act|inf_pres", "infinitive"], ["act|perf_ind_1sg", "perfect"],
      has("sup|a") ? ["sup|a", "supine"] : ["part|pperf", "perfect participle"],
    ];
    const parts = `<dl class="para-principal">${principal.filter(([key]) => has(key)).map(([key, label]) =>
      `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl>`;
    const voices = VOICES.filter(([mode]) => hasPrefix(`${mode}|`));
    const selected = voices.find(([mode]) => holds(`${mode}|`))?.[0] ?? voices[0]?.[0] ?? "act";
    const finite = voices.length ? tabs("Verb voice", voices, selected, voice, (mode) => holds(`${mode}|`)) : "";
    // A deponent's perfect participle is active in meaning (locūtus): its verb has no passive forms.
    const participles = PARTICIPLES.filter(([mode]) => has(`part|${mode}`) || hasPrefix(`${mode}|`))
      .map(([mode, label]) => [mode, mode === "pperf" && !hasPrefix("pass|") ? "perfect" : label] as const);
    const declined = participles.filter(([mode]) => hasPrefix(`${mode}|`)).map(([mode, label]) =>
      `<details class="para-participle"${holds(`${mode}|`) ? " open" : ""}><summary>${label === "gerundive" ? "Gerundive"
        : `${label[0]!.toUpperCase()}${label.slice(1)} participle`}</summary>${genderTables(mode)}</details>`).join("");
    const nonfinite = participles.length ? block("Participles", holds(/^(?:part|ppres|pperf|pfut|gdv)\|/u),
      list(participles.map(([mode, label]) => [`part|${mode}`, label])) + declined) : "";
    const gerund = (["g", "d", "a", "b"] as const).filter((c) => has(`ger|${c}`))
      .map((c): [string, string] => [`ger|${c}`, `gerund, ${CASES.find(([code]) => code === c)![1]}`]);
    const supine = (["a", "b"] as const).filter((c) => has(`sup|${c}`))
      .map((c): [string, string] => [`sup|${c}`, `supine, ${c === "a" ? "accusative" : "ablative"}`]);
    const verbal = gerund.length || supine.length
      ? block("Gerund and supine", holds(/^(?:ger|sup)\|/u), list([...gerund, ...supine])) : "";
    return parts + finite + nonfinite + verbal;
  }

  let html: string;
  if (paradigm.kind === "noun") html = noun();
  else if (paradigm.kind === "adj") {
    const degrees = DEGREES.filter(([mode]) => hasPrefix(`${mode}|`));
    const selected = degrees.find(([mode]) => holds(`${mode}|`))?.[0] ?? degrees[0]?.[0] ?? "pos";
    html = tabs("Degree", degrees.length ? degrees : [DEGREES[0]], selected, genderTables, (mode) => holds(`${mode}|`));
  } else html = verb();
  if (!noted && firstCurrent) {
    const here = `<small class="para-here">here: <span lang="la">${esc(written!)}</span></small>`;
    html = html.replace(firstCurrent, firstCurrent + here);
  }
  const source = paradigm.source === "edition"
    ? `Forms attested in ${TEXT}; Wiktionary has no table for this word.`
    : `Table: Wiktionary. A dot marks forms attested in ${TEXT}; forms in italics are the text’s, not in the table.`;
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">${source}</p></div>`;
}
