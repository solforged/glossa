// Ancient Greek inflection tables for the word panel and the lemma pages (cell keys: paradigm.ts). Where Wiktionary
// gives an Epic table and an Attic one, they are tabs, opening on the one that has the clicked form. A cell shows the
// table's forms (the first two, and any the text uses), then, in italics, forms the text uses that the table lacks
// (Ὀδυσῆος beside Ὀδυσσέως). Switches use native radios and <details>; no client script is needed.
import type { TableOptions } from "../../src/lang/types";
import { attestationLegend, attestationMarker, type Paradigm } from "../../src/lib/paradigm";
import { CASES, EPIC, GENDERS, sameForm, TENSES } from "./paradigm";

const DIALECTS = [["", "Attic"], [EPIC, "Epic"]] as const;
const DEGREES = [["pos", "positive"], ["cmp", "comparative"], ["sup", "superlative"]] as const;
const VOICES = [["act", "active"], ["mp", "middle–passive"], ["mid", "middle"], ["pass", "passive"]] as const;
const NUMBERS = [["s", "singular"], ["d", "dual"], ["p", "plural"]] as const;
const PERSONS = [["1sg", "1st sg"], ["2sg", "2nd sg"], ["3sg", "3rd sg"], ["2du", "2nd du"], ["3du", "3rd du"],
  ["1pl", "1st pl"], ["2pl", "2nd pl"], ["3pl", "3rd pl"]] as const;
const MOODS = [["ind", "indicative"], ["sub", "subjunctive"], ["opt", "optative"], ["imp", "imperative"]] as const;
// The Greek pack serves every Greek collection, so the tables name no author.
const TEXT = "these texts";
const esc = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const capital = (label: string): string => label[0]!.toUpperCase() + label.slice(1);

export interface GreekTableOptions extends TableOptions {
  /** Preferred dialect tab when both Attic and Epic exist (defaults to Attic, unless a form or epic: highlight selects Epic). */
  dialect?: "attic" | "epic";
}

export function paradigmHtml(paradigm: Paradigm, options: GreekTableOptions): string {
  const highlighted = new Set(options.highlight ?? []);
  const written = options.form?.trim();
  let noted = !written;
  let firstCurrent = "";
  const tableForms = (key: string): string[] => paradigm.cells[key] ?? [];
  /** A cell key without its dialect: the text's forms are attested in the bare cells. */
  const bare = (key: string): string => (key.startsWith(EPIC) ? key.slice(EPIC.length) : key);
  const has = (key: string): boolean => Boolean(tableForms(key).length)
    || Object.values(paradigm.attested[bare(key)] ?? {}).some((count) => count > 0);
  const attestedKeys = Object.keys(paradigm.attested);
  const keys = [...new Set([...Object.keys(paradigm.cells), ...attestedKeys, ...attestedKeys.map((key) => EPIC + key)])];
  const hasPrefix = (prefix: string): boolean => keys.some((key) => key.startsWith(prefix) && has(key));
  /** A dialect has a table when any cell carries its prefix; a table of attested forms only is bare. */
  const hasDialect = (prefix: string): boolean => {
    const cells = Object.keys(paradigm.cells);
    return prefix === EPIC ? cells.some((key) => key.startsWith(EPIC)) : !cells.length || cells.some((key) => !key.startsWith(EPIC));
  };
  const holds = (prefix: string | RegExp): boolean => [...highlighted].some((key) => {
    const clean = bare(key);
    return typeof prefix === "string" ? clean.startsWith(prefix) : prefix.test(clean);
  });

  function cell(cellKeys: string | readonly string[], tag = "td"): string {
    const names = typeof cellKeys === "string" ? [cellKeys] : cellKeys;
    const forms = [...new Set(names.flatMap(tableForms))];
    const attested: Record<string, number> = {};
    for (const key of names) {
      for (const [form, count] of Object.entries(paradigm.attested[bare(key)] ?? {})) attested[form] = (attested[form] ?? 0) + count;
    }
    const used = Object.keys(attested);
    const shown = forms.filter((form, i) => i < 2 || used.some((u) => sameForm(form, u)));
    // Without a table, the attested forms are the cell; with one, those it lacks are the text's variants.
    const variants = used.filter((form) => !forms.some((f) => sameForm(f, form)));
    const count = Object.values(attested).reduce((sum, value) => sum + value, 0);
    const note = count ? `attested ${count}× in ${TEXT}: ${used.join(", ")}` : "";
    const title = [forms.join(" / "), forms.length && variants.length ? `not in the table: ${variants.join(", ")}` : "", note]
      .filter(Boolean).join("\n");
    const current = names.some((key) => highlighted.has(key) || highlighted.has(bare(key)));
    const empty = !shown.length && !variants.length;
    const classes = ["para-cell", current ? "is-current" : "", empty ? "is-empty" : ""].filter(Boolean).join(" ");
    const marker = attestationMarker(count, note, options.counts);
    const text = empty ? "—" : [
      ...shown.map(esc),
      ...variants.map((form) => (forms.length ? `<i class="para-alt">${esc(form)}</i>` : esc(form))),
    ].join(" / ");
    const content = `<${tag} class="${classes}" data-cell="${esc(names.join(" "))}" title="${esc(title)}">`
      + `${current ? '<span class="para-sr">Clicked reading: </span>' : ""}<span lang="grc">${text}</span>${marker}`;
    if (current) {
      noted ||= [...shown, ...variants].some((form) => sameForm(form, written!));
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

  /** Radio tabs; `group` keeps nested switches (dialect, then voice) apart. */
  function tabs(name: string, group: string, choices: readonly (readonly [string, string])[], selected: string,
    content: (value: string) => string, holdsReading: (value: string) => boolean): string {
    if (choices.length === 1) return content(choices[0]![0]);
    const radio = `${options.id}-${group}`;
    return `<div class="para-tabs" role="group" aria-label="${esc(name)}">`
      + choices.map(([value, label]) => {
        const id = `${radio}-${value.replace(/\W/gu, "") || "attic"}`;
        const marker = holdsReading(value) ? '<span class="para-tab-reading"><span aria-hidden="true">·</span>'
          + '<span class="para-sr"> has the clicked reading</span></span>' : "";
        return `<label class="para-tab" for="${esc(id)}"><input type="radio" id="${esc(id)}" `
          + `name="${esc(radio)}" value="${esc(value)}"${value === selected ? " checked" : ""}>`
          + `<span class="para-tab-chip">${esc(label)}${marker}</span></label><div class="para-variant">${content(value)}</div>`;
      }).join("") + "</div>";
  }

  const block = (label: string, open: boolean, content: string) =>
    `<details class="para-block"${open ? " open" : ""}><summary>${label}</summary>${content}</details>`;
  const list = (items: readonly (readonly [string, string])[]) => `<div class="para-extra"><dl>${items
    .map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl></div>`;
  /** Numbers a nominal table shows: the dual only where it has forms. */
  const numbers = (filled: (number: string) => boolean) => {
    const shown = NUMBERS.filter(([number]) => filled(number));
    return shown.length ? shown : NUMBERS.filter(([number]) => number !== "d");
  };

  function noun(prefix: string): string {
    const shown = numbers((number) => CASES.some(([code]) => has(`${prefix}|${code}${number}`)));
    return table(shown.map(([, label]) => label), CASES.map(([code, label]) =>
      `<tr><th scope="row">${label}</th>${shown.map(([number]) => cell(`${prefix}|${code}${number}`)).join("")}</tr>`).join(""));
  }

  function genderTables(mode: string): string {
    const shown = numbers((number) => CASES.some(([code]) => GENDERS.some(([gender]) => has(`${mode}|${code}${number}${gender}`))));
    return shown.map(([number, label]) => table(
      GENDERS.map(([code, name]) => `<abbr title="${name}">${code}</abbr>`),
      CASES.map(([code, name]) => `<tr><th scope="row">${name}</th>`
        + GENDERS.map(([gender]) => cell(`${mode}|${code}${number}${gender}`)).join("") + "</tr>").join(""),
      capital(label))).join("");
  }

  function adjective(prefix: string): string {
    const degrees = DEGREES.filter(([mode]) => hasPrefix(`${prefix}${mode}|`));
    const selected = degrees.find(([mode]) => holds(`${mode}|`))?.[0] ?? degrees[0]?.[0] ?? "pos";
    return tabs("Degree", `degree${prefix ? "-epic" : ""}`, degrees.length ? degrees : [DEGREES[0]], selected,
      (mode) => genderTables(prefix + mode), (mode) => holds(`${mode}|`));
  }

  function voice(prefix: string, mode: string): string {
    const focus = TENSES.find(([tense]) => holds(`${mode}|${tense}_`))?.[0] ?? (holds(/^p_/u) ? "" : "pres");
    const tenses = TENSES.filter(([tense]) => hasPrefix(`${prefix}${mode}|${tense}_`)).map(([tense, label]) => {
      const moods = MOODS.filter(([mood]) => mood === "ind" || hasPrefix(`${prefix}${mode}|${tense}_${mood}_`));
      const persons = PERSONS.filter(([person]) => !person.endsWith("du")
        || moods.some(([mood]) => has(`${prefix}${mode}|${tense}_${mood}_${person}`)));
      const finite = moods.some(([mood]) => hasPrefix(`${prefix}${mode}|${tense}_${mood}_`))
        ? table(moods.map(([, name]) => name), persons.map(([person, name]) => `<tr><th scope="row">${name}</th>`
          + moods.map(([mood]) => cell(`${prefix}${mode}|${tense}_${mood}_${person}`)).join("") + "</tr>").join(""))
        : "";
      const nonfinite: [string, string][] = [[`${prefix}${mode}|${tense}_inf`, "infinitive"],
        ...GENDERS.map(([gender, name]): [string, string] => [`${prefix}${mode}|${tense}_part_${gender}`, `participle, ${name}`])];
      const declension = hasPrefix(`${prefix}p_${mode}_${tense}|`)
        ? `<details class="para-participle"${holds(`p_${mode}_${tense}|`) ? " open" : ""}><summary>Participle declined`
          + `</summary>${genderTables(`${prefix}p_${mode}_${tense}`)}</details>` : "";
      const extra = nonfinite.filter(([key]) => has(key));
      return block(capital(label), focus === tense || holds(`p_${mode}_${tense}|`),
        finite + (extra.length ? list(extra) : "") + declension);
    }).join("");
    return tenses;
  }

  function verb(prefix: string): string {
    const voices = VOICES.filter(([mode]) => hasPrefix(`${prefix}${mode}|`) || hasPrefix(`${prefix}p_${mode}_`));
    const first = (tense: string) => voices.map(([mode]) => `${prefix}${mode}|${tense}_ind_1sg`).find(has);
    const principal = (["pres", "fut", "aor", "perf"] as const).flatMap((tense): [string, string][] => {
      const key = first(tense);
      return key ? [[key, TENSES.find(([t]) => t === tense)![1]]] : [];
    });
    const parts = principal.length ? `<dl class="para-principal">${principal.map(([key, label]) =>
      `<div><dt>${label}</dt>${cell(key, "dd")}</div>`).join("")}</dl>` : "";
    const holdsVoice = (mode: string) => holds(`${mode}|`) || holds(`p_${mode}_`);
    const selected = voices.find(([mode]) => holdsVoice(mode))?.[0] ?? voices[0]?.[0] ?? "act";
    return parts + (voices.length
      ? tabs("Verb voice", `voice${prefix ? "-epic" : ""}`, voices, selected, (mode) => voice(prefix, mode), holdsVoice) : "");
  }

  const body = (prefix: string): string =>
    paradigm.kind === "noun" ? noun(prefix) : paradigm.kind === "adj" ? adjective(prefix) : verb(prefix);
  const dialects = DIALECTS.filter(([prefix]) => hasDialect(prefix));
  const preferredPrefix = options.dialect === "epic" ? EPIC : options.dialect === "attic" ? "" : undefined;
  const ordered = preferredPrefix === undefined
    ? dialects
    : [...dialects.filter(([prefix]) => prefix === preferredPrefix), ...dialects.filter(([prefix]) => prefix !== preferredPrefix)];
  /** The dialect whose table has the clicked form; when `form` is omitted, honor an explicit `epic:` highlight, else the preferred dialect (Attic by default). */
  const inDialect = (prefix: string): boolean => written !== undefined && [...highlighted].some((key) =>
    (!key.startsWith(EPIC) || prefix === EPIC)
    && tableForms(prefix + bare(key)).some((form) => sameForm(form, written)));
  const explicitEpic = [...highlighted].some((key) => key.startsWith(EPIC));
  const hasHighlightedCell = (prefix: string): boolean => [...highlighted].some((key) =>
    (!key.startsWith(EPIC) || prefix === EPIC)
    && (tableForms(prefix + bare(key)).length > 0 || (prefix === "" && !key.startsWith(EPIC) && has(key))));
  const selected = ordered.find(([prefix]) => inDialect(prefix))?.[0]
    ?? (explicitEpic ? dialects.find(([prefix]) => prefix === EPIC)?.[0] : undefined)
    ?? ordered.find(([prefix]) => hasHighlightedCell(prefix))?.[0]
    ?? ordered[0]?.[0]
    ?? "";
  let html = tabs("Dialect", "dialect", dialects, selected, body, inDialect);
  if (!noted && firstCurrent) {
    const here = `<small class="para-here">here: <span lang="grc">${esc(written!)}</span></small>`;
    html = html.replace(firstCurrent, firstCurrent + here);
  }
  const source = paradigm.source === "edition"
    ? `Forms attested in ${TEXT}; Wiktionary has no table for this word.`
    : `Table: Wiktionary. ${attestationLegend(options.counts)} attested in ${TEXT}; forms in italics are the text’s, not in the table.`;
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">${source}</p></div>`;
}
