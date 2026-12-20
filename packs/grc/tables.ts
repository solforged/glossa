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
const bare = (key: string): string => (key.startsWith(EPIC) ? key.slice(EPIC.length) : key);

export interface GreekTableOptions extends TableOptions {
  /** Preferred dialect tab when both Attic and Epic exist (defaults to Attic, unless a form or epic: highlight selects Epic). */
  dialect?: "attic" | "epic" | string;
}

function createBuilder(paradigm: Paradigm, options: GreekTableOptions) {
  const highlighted = new Set(options.highlight ?? []);
  const written = options.form?.trim();
  let noted = !written;
  let firstCurrent = "";
  const tableForms = (key: string): string[] => paradigm.cells[key] ?? [];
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

  function cell(cellKeys: string | readonly string[], tag = "td", allowHighlight = true): string {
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
    const current = allowHighlight && names.some((key) => highlighted.has(key) || highlighted.has(bare(key)));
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

  const list = (items: readonly (readonly [string, string])[], allowHighlight = true) => `<div class="para-extra"><dl>${items
    .map(([key, label]) => `<div><dt>${label}</dt>${cell(key, "dd", allowHighlight)}</div>`).join("")}</dl></div>`;

  const applyHereNote = (html: string): string => {
    if (noted || !firstCurrent) return html;
    const here = `<small class="para-here">here: <span lang="grc">${esc(written!)}</span></small>`;
    return html.replace(firstCurrent, () => firstCurrent + here);
  };

  const dialects = DIALECTS.filter(([prefix]) => hasDialect(prefix));
  const preferredPrefix = options.dialect === "epic" ? EPIC : options.dialect === "attic" ? "" : undefined;
  const orderedDialects = preferredPrefix === undefined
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
  const selectedDialect = orderedDialects.find(([prefix]) => inDialect(prefix))?.[0]
    ?? (explicitEpic ? dialects.find(([prefix]) => prefix === EPIC)?.[0] : undefined)
    ?? orderedDialects.find(([prefix]) => hasHighlightedCell(prefix))?.[0]
    ?? orderedDialects[0]?.[0]
    ?? "";

  return {
    highlighted,
    tableForms,
    has,
    hasPrefix,
    holds,
    cell,
    table,
    list,
    applyHereNote,
    dialects,
    orderedDialects,
    inDialect,
    selectedDialect,
  };
}

export function paradigmHtml(paradigm: Paradigm, options: GreekTableOptions): string {
  const b = createBuilder(paradigm, options);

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
  /** Numbers a nominal table shows: the dual only where it has forms. */
  const numbers = (filled: (number: string) => boolean) => {
    const shown = NUMBERS.filter(([number]) => filled(number));
    return shown.length ? shown : NUMBERS.filter(([number]) => number !== "d");
  };

  function noun(prefix: string): string {
    const shown = numbers((number) => CASES.some(([code]) => b.has(`${prefix}|${code}${number}`)));
    return b.table(shown.map(([, label]) => label), CASES.map(([code, label]) =>
      `<tr><th scope="row">${label}</th>${shown.map(([number]) => b.cell(`${prefix}|${code}${number}`)).join("")}</tr>`).join(""));
  }

  function genderTables(mode: string): string {
    const shown = numbers((number) => CASES.some(([code]) => GENDERS.some(([gender]) => b.has(`${mode}|${code}${number}${gender}`))));
    return shown.map(([number, label]) => b.table(
      GENDERS.map(([code, name]) => `<abbr title="${name}">${code}</abbr>`),
      CASES.map(([code, name]) => `<tr><th scope="row">${name}</th>`
        + GENDERS.map(([gender]) => b.cell(`${mode}|${code}${number}${gender}`)).join("") + "</tr>").join(""),
      capital(label))).join("");
  }

  function adjective(prefix: string): string {
    const degrees = DEGREES.filter(([mode]) => b.hasPrefix(`${prefix}${mode}|`));
    const selected = degrees.find(([mode]) => b.holds(`${mode}|`))?.[0] ?? degrees[0]?.[0] ?? "pos";
    return tabs("Degree", `degree${prefix ? "-epic" : ""}`, degrees.length ? degrees : [DEGREES[0]], selected,
      (mode) => genderTables(prefix + mode), (mode) => b.holds(`${mode}|`));
  }

  function voice(prefix: string, mode: string): string {
    const focus = TENSES.find(([tense]) => b.holds(`${mode}|${tense}_`))?.[0] ?? (b.holds(/^p_/u) ? "" : "pres");
    const tenses = TENSES.filter(([tense]) => b.hasPrefix(`${prefix}${mode}|${tense}_`)).map(([tense, label]) => {
      const moods = MOODS.filter(([mood]) => mood === "ind" || b.hasPrefix(`${prefix}${mode}|${tense}_${mood}_`));
      const persons = PERSONS.filter(([person]) => !person.endsWith("du")
        || moods.some(([mood]) => b.has(`${prefix}${mode}|${tense}_${mood}_${person}`)));
      const finite = moods.some(([mood]) => b.hasPrefix(`${prefix}${mode}|${tense}_${mood}_`))
        ? b.table(moods.map(([, name]) => name), persons.map(([person, name]) => `<tr><th scope="row">${name}</th>`
          + moods.map(([mood]) => b.cell(`${prefix}${mode}|${tense}_${mood}_${person}`)).join("") + "</tr>").join(""))
        : "";
      const nonfinite: [string, string][] = [[`${prefix}${mode}|${tense}_inf`, "infinitive"],
        ...GENDERS.map(([gender, name]): [string, string] => [`${prefix}${mode}|${tense}_part_${gender}`, `participle, ${name}`])];
      const declension = b.hasPrefix(`${prefix}p_${mode}_${tense}|`)
        ? `<details class="para-participle"${b.holds(`p_${mode}_${tense}|`) ? " open" : ""}><summary>Participle declined`
          + `</summary>${genderTables(`${prefix}p_${mode}_${tense}`)}</details>` : "";
      const extra = nonfinite.filter(([key]) => b.has(key));
      return block(capital(label), focus === tense || b.holds(`p_${mode}_${tense}|`),
        finite + (extra.length ? b.list(extra) : "") + declension);
    }).join("");
    return tenses;
  }

  function verb(prefix: string): string {
    const voices = VOICES.filter(([mode]) => b.hasPrefix(`${prefix}${mode}|`) || b.hasPrefix(`${prefix}p_${mode}_`));
    const first = (tense: string) => voices.map(([mode]) => `${prefix}${mode}|${tense}_ind_1sg`).find(b.has);
    const principal = (["pres", "fut", "aor", "perf"] as const).flatMap((tense): [string, string][] => {
      const key = first(tense);
      return key ? [[key, TENSES.find(([t]) => t === tense)![1]]] : [];
    });
    const parts = principal.length ? `<dl class="para-principal">${principal.map(([key, label]) =>
      `<div><dt>${label}</dt>${b.cell(key, "dd")}</div>`).join("")}</dl>` : "";
    const holdsVoice = (mode: string) => b.holds(`${mode}|`) || b.holds(`p_${mode}_`);
    const selected = voices.find(([mode]) => holdsVoice(mode))?.[0] ?? voices[0]?.[0] ?? "act";
    return parts + (voices.length
      ? tabs("Verb voice", `voice${prefix ? "-epic" : ""}`, voices, selected, (mode) => voice(prefix, mode), holdsVoice) : "");
  }

  const body = (prefix: string): string =>
    paradigm.kind === "noun" ? noun(prefix) : paradigm.kind === "adj" ? adjective(prefix) : verb(prefix);
  const html = b.applyHereNote(tabs("Dialect", "dialect", b.dialects, b.selectedDialect, body, b.inDialect));
  const source = paradigm.source === "edition"
    ? `Forms attested in ${TEXT}; Wiktionary has no table for this word.`
    : `Table: Wiktionary. ${attestationLegend(options.counts)} attested in ${TEXT}; forms in italics are the text’s, not in the table.`;
  return `<div class="paradigm" data-kind="${paradigm.kind}">${html}<p class="para-source">${source}</p></div>`;
}

/**
 * Compact contrastive slice focused on the clicked verb reading: Indicative beside Optative/Subjunctive/Imperative
 * (or a single Indicative column), infinitive beside its indicative anchor, or participle stems + clicked number table.
 * Returns "" when no cells in the slice are populated.
 */
export function paradigmSliceHtml(paradigm: Paradigm, options: GreekTableOptions): string {
  if (paradigm.kind !== "verb") return "";
  const b = createBuilder(paradigm, options);
  if (!b.highlighted.size) return "";

  const prefix = b.selectedDialect;
  const dialectTag = prefix === EPIC && options.dialect !== "epic" ? " · Epic table" : "";
  const bareHighlighted = [...b.highlighted].map(bare);
  const voiceLabelOf = (mode: string) => VOICES.find(([v]) => v === mode)?.[1] ?? mode;
  const tenseLabelOf = (tense: string) => TENSES.find(([t]) => t === tense)?.[1] ?? tense;
  const moodLabelOf = (mood: string) => MOODS.find(([m]) => m === mood)?.[1] ?? mood;

  // 1. Finite verb: `${voice}|${tense}_${mood}_${person}`
  const finiteMatches = bareHighlighted
    .map((k) => /^(act|mp|mid|pass)\|([a-z]+)_(ind|sub|opt|imp)_(?:[123](?:sg|du|pl))$/u.exec(k))
    .filter((m): m is RegExpExecArray => Boolean(m));
  if (finiteMatches.length) {
    const pick = finiteMatches.find((m) => b.tableForms(`${prefix}${m[0]}`).length > 0)
      ?? finiteMatches.find((m) => b.has(`${prefix}${m[0]}`))
      ?? finiteMatches.find((m) => b.hasPrefix(`${prefix}${m[1]}|${m[2]}_${m[3]}_`))
      ?? finiteMatches[0]!;
    const [, mode, tense, mood] = pick as unknown as [string, string, string, string];
    const hasInd = mood !== "ind" && b.hasPrefix(`${prefix}${mode}|${tense}_ind_`);
    const cols: [string, string][] = hasInd
      ? [["ind", "indicative"], [mood, moodLabelOf(mood)]]
      : [[mood, moodLabelOf(mood)]];
    const hasAny = cols.some(([m]) => b.hasPrefix(`${prefix}${mode}|${tense}_${m}_`));
    if (!hasAny) return "";
    const persons = PERSONS.filter(([person]) => !person.endsWith("du")
      || cols.some(([m]) => b.has(`${prefix}${mode}|${tense}_${m}_${person}`)));
    const rows = persons.map(([person, name]) => `<tr><th scope="row">${name}</th>`
      + cols.map(([m]) => b.cell(`${prefix}${mode}|${tense}_${m}_${person}`)).join("") + "</tr>").join("");
    const caption = hasInd
      ? `${capital(tenseLabelOf(tense))} ${voiceLabelOf(mode)} · Indicative vs. ${capital(moodLabelOf(mood))}${dialectTag}`
      : `${capital(tenseLabelOf(tense))} ${moodLabelOf(mood)} ${voiceLabelOf(mode)}${dialectTag}`;
    return `<div class="paradigm para-slice" data-kind="verb">${b.applyHereNote(b.table(cols.map(([, l]) => l), rows, caption))}</div>`;
  }

  // 2. Infinitive: `${voice}|${tense}_inf`
  const infMatches = bareHighlighted
    .map((k) => /^(act|mp|mid|pass)\|([a-z]+)_inf$/u.exec(k))
    .filter((m): m is RegExpExecArray => Boolean(m));
  if (infMatches.length) {
    const pick = infMatches.find((m) => b.has(`${prefix}${m[0]}`)) ?? infMatches[0]!;
    const [, mode, tense] = pick as unknown as [string, string, string];
    const infKey = `${prefix}${mode}|${tense}_inf`;
    if (!b.has(infKey)) return "";
    const items: [string, string][] = [[infKey, `${tenseLabelOf(tense)} ${voiceLabelOf(mode)} infinitive`]];
    const anchor = [`${prefix}${mode}|${tense}_ind_1sg`, `${prefix}${mode}|${tense}_ind_3sg`].find(b.has);
    if (anchor) items.push([anchor, anchor.endsWith("1sg") ? "1st sg indicative" : "3rd sg indicative"]);
    return `<div class="paradigm para-slice" data-kind="verb">${b.applyHereNote(b.list(items))}</div>`;
  }

  // 3. Participle: `p_${voice}_${tense}|${case}${number}${gender}` or `${voice}|${tense}_part_${gender}`
  const partDeclMatches = bareHighlighted
    .map((k) => /^p_(act|mp|mid|pass)_([a-z]+)\|([ngdav])([sdp])([mfn])$/u.exec(k))
    .filter((m): m is RegExpExecArray => Boolean(m));
  const partCiteMatches = bareHighlighted
    .map((k) => /^(act|mp|mid|pass)\|([a-z]+)_part_([mfn])$/u.exec(k))
    .filter((m): m is RegExpExecArray => Boolean(m));
  if (partDeclMatches.length || partCiteMatches.length) {
    const pickDecl = partDeclMatches.find((m) => b.has(`${prefix}${m[0]}`)) ?? partDeclMatches[0];
    const pickCite = partCiteMatches.find((m) => b.has(`${prefix}${m[0]}`)) ?? partCiteMatches[0];
    const mode = pickDecl?.[1] ?? pickCite![1]!;
    const tense = pickDecl?.[2] ?? pickCite![2]!;
    const number = pickDecl?.[4] ?? "s";
    const numberLabel = NUMBERS.find(([n]) => n === number)?.[1] ?? "singular";
    const stems = GENDERS
      .map(([g, label]): [string, string] => [`${prefix}${mode}|${tense}_part_${g}`, label])
      .filter(([key]) => b.has(key));
    const declPrefix = `${prefix}p_${mode}_${tense}`;
    const hasDecl = CASES.some(([c]) => GENDERS.some(([g]) => b.has(`${declPrefix}|${c}${number}${g}`)));
    if (!stems.length && !hasDecl) return "";
    const stemHtml = stems.length ? b.list(stems, !hasDecl) : "";
    const declHtml = hasDecl
      ? b.table(
        GENDERS.map(([code, name]) => `<abbr title="${name}">${code}</abbr>`),
        CASES.map(([code, name]) => `<tr><th scope="row">${name}</th>`
          + GENDERS.map(([g]) => b.cell(`${declPrefix}|${code}${number}${g}`)).join("") + "</tr>").join(""),
        `${capital(tenseLabelOf(tense))} ${voiceLabelOf(mode)} participle · ${capital(numberLabel)}${dialectTag}`,
      )
      : "";
    return `<div class="paradigm para-slice" data-kind="verb">${b.applyHereNote(stemHtml + declHtml)}</div>`;
  }

  return "";
}
