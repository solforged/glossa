// Concise Ancient Greek verb formation and prose-use notes for the on-demand Form card.
// Pure over UD morphology, lemma, and (when available) the verb's paradigm cells so rules self-verify against real
// forms instead of over-claiming on irregulars.
import type { FormExplanation } from "../../src/lang/types";
import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";
import { EPIC, morphCells, sameForm } from "./paradigm";
import { fold, searchKey } from "./spelling";

type Tense = "pres" | "impf" | "fut" | "aor" | "perf" | "plup" | "futp";
type Voice = "act" | "mid" | "pass" | "mp";
type Mood = "ind" | "sub" | "opt" | "imp";
type PresentClass = "thematic" | "contract-a" | "contract-e" | "contract-o" | "athematic" | "deponent" | "defective-perf";
type AoristClass = "first" | "liquid" | "second" | "root" | "kappa" | "unknown";

interface IrregularNote {
  wordType: string;
  /** Override for a specific tense/mood/voice/verbform; return undefined to fall back to general rules. */
  note?: (ctx: { tense?: Tense; mood?: Mood; voice?: Voice; verbForm?: string; form?: string }) => string | undefined;
}

const TENSE_LABELS: Readonly<Record<Tense, string>> = {
  pres: "present",
  impf: "imperfect",
  fut: "future",
  aor: "aorist",
  perf: "perfect",
  plup: "pluperfect",
  futp: "future perfect",
};

const MOOD_USE: Readonly<Record<Mood, string>> = {
  opt: "Expresses wishes, potential (‘would / might’ with ἄν), or indirect speech after a past verb.",
  sub: "Used in exhortations (‘let us…’), prohibitions (μή + aorist), purpose clauses (ἵνα), and general conditions (ἐάν).",
  imp: "Direct command or entreaty (present = ongoing/general; aorist = single/definite action).",
  ind: "",
};

const TENSE_IND_USE: Readonly<Record<Tense, string>> = {
  pres: "Ongoing, repeated, or general action in present time (‘does / is doing’).",
  impf: "Ongoing, repeated, or attempted action in past time (‘was doing / used to do’).",
  fut: "Action expected or intended in future time (‘will do’).",
  aor: "Simple, completed event in past time (‘did’); outside the indicative, aorist marks whole/single aspect rather than past time.",
  perf: "Present state resulting from a completed act (‘has done / stands done’).",
  plup: "Past state resulting from an earlier completed act (‘had done’).",
  futp: "Future state resulting from a completed act (‘will have been done’).",
};

const NONFINITE_USE = {
  Inf: "Verbal noun completing verbs of saying, thinking, wanting, or ability (present = ongoing; aorist = single event).",
  Part: "Verbal adjective modifying a noun or standing for a clause (circumstantial ‘while/after/although’, attributive, or supplementary).",
  Gdv: "Verbal adjective expressing obligation (‘must be done’, -τέος) or possibility (‘able to be done’, -τός).",
} as const;

const IRREGULARS: Readonly<Record<string, IrregularNote>> = Object.fromEntries(
  (
    [
      ["εἰμί", {
        wordType: "irregular athematic verb (‘be’)",
        note: ({ tense, mood, verbForm }) => {
          if (verbForm === "Inf" && tense === "pres") return "Present infinitive εἶναι (athematic ending -ναι; future ἔσεσθαι).";
          if (verbForm === "Part" && tense === "pres") return "Present participle ὤν, οὖσα, ὄν (gen. ὄντος; stem ὀντ-).";
          if (tense === "pres" && mood === "opt") return "Athematic optative on stem ἐσ- + -ιη-/-ι-: εἴην, εἴης, εἴη (pl. εἶμεν/εἴημεν, εἶεν/εἴησαν).";
          if (tense === "pres" && mood === "sub") return "Present subjunctive ὦ, ᾖς, ᾖ, ὦμεν, ἦτε, ὦσι(ν) — identical to the thematic subjunctive endings alone.";
          if (tense === "impf") return "Imperfect ἦ / ἦν, ἦσθα, ἦν, ἦμεν, ἦτε, ἦσαν (memorize as a set).";
          if (tense === "fut") return "Deponent future ἔσομαι, ἔσῃ, ἔσται (3sg syncopated from *ἔσεται).";
          if (tense === "pres" && mood === "ind") return "Enclitic present indicative εἰμί, εἶ, ἐστί(ν), ἐσμέν, ἐστέ, εἰσί(ν) (2sg εἶ is not enclitic).";
          return undefined;
        },
      }],
      ["εἶμι", {
        wordType: "irregular athematic verb (‘go’; present has future sense in Attic)",
        note: ({ tense, mood, verbForm }) => {
          if (tense === "pres" && mood === "ind") return "Present indicative εἶμι, εἶ, εἶσι(ν), ἴμεν, ἴτε, ἴασι(ν) — singular uses strong stem εἰ-, plural weak stem ἰ-.";
          if (tense === "pres" && mood === "opt") return "Optative ἴοιμι, ἴοις, ἴοι (or ἰοίην) — thematic -οι- endings on weak stem ἰ-.";
          if (tense === "impf") return "Imperfect ᾖα / ᾔειν, ᾔεισθα, ᾔει(ν), ᾖμεν, ᾖτε, ᾖσαν.";
          if (verbForm === "Inf") return "Infinitive ἰέναι (weak stem ἰ- + -έναι); participle ἰών, ἰοῦσα, ἰόν (accented like a 2nd aorist).";
          return undefined;
        },
      }],
      ["οἶδα", {
        wordType: "defective 2nd perfect (present sense ‘know’)",
        note: ({ tense, mood, verbForm }) => {
          if (tense === "perf" && mood === "ind") return "2nd perfect with present meaning: οἶδα, οἶσθα, οἶδε(ν), ἴσμεν, ἴστε, ἴσασι(ν) (sg. stem οἰδ-, pl. stem ἰδ-/ἰσ-).";
          if (tense === "perf" && mood === "opt") return "Optative εἰδείην, εἰδείης, εἰδείη (stem εἰδ- + athematic -ειη-/-ει-).";
          if (tense === "perf" && mood === "sub") return "Subjunctive εἰδῶ, εἰδῇς, εἰδῇ (contracted-looking endings on stem εἰδ-).";
          if (tense === "plup") return "Pluperfect ᾔδη / ᾔδειν, ᾔδησθα, ᾔδει(ν) — used as the simple past (‘knew’).";
          if (verbForm === "Part") return "Participle εἰδώς, εἰδυῖα, εἰδός (gen. εἰδότος).";
          if (verbForm === "Inf") return "Infinitive εἰδέναι (stem εἰδ- + -έναι).";
          return undefined;
        },
      }],
      ["ἔοικα", {
        wordType: "defective 2nd perfect (present sense ‘be like, seem’)",
        note: ({ tense, mood, verbForm }) => {
          if (tense === "perf" && mood === "ind") return "2nd perfect (no -κ-) used with present meaning: ἔοικα, ἔοικας, ἔοικε(ν) (‘it seems’); impersonal ὡς ἔοικε is idiomatic in Plato.";
          if (tense === "plup") return "Pluperfect ἐῴκη / ἐῴκειν (augmented οἰκ- → ᾠκ-), used as past tense (‘seemed’).";
          if (verbForm === "Part") return "Participle ἐοικώς / εἰκώς, ἐοικυῖα / εἰκυῖα, ἐοικός / εἰκός (‘fitting, likely’).";
          if (verbForm === "Inf") return "Infinitive ἐοικέναι / εἰκέναι (perfect infinitive ending -έναι).";
          return undefined;
        },
      }],
      ["φημί", {
        wordType: "enclitic athematic -μι verb (‘say’)",
        note: ({ tense, mood }) => {
          if (tense === "pres" && mood === "ind") return "Enclitic present indicative φημί, φῄς, φησί(ν), φαμέν, φατέ, φασί(ν) (sg. stem φη-, pl. stem φα-).";
          if (tense === "pres" && mood === "opt") return "Athematic optative φαίην, φαίης, φαίη (pl. φαῖμεν, φαῖτε, φαῖεν) — weak stem φα- + -ιη-/-ι-.";
          if (tense === "impf") return "Imperfect ἔφην, ἔφησθα / ἔφης, ἔφη, ἔφαμεν, ἔφατε, ἔφασαν — routinely functions as an aorist (‘said’).";
          return undefined;
        },
      }],
      ["τίθημι", {
        wordType: "athematic -μι verb (reduplicated present, κ-aorist)",
        note: ({ tense, mood, voice }) => {
          if (tense === "aor" && mood === "ind" && voice === "act") return "Irregular κ-aorist in singular (ἔθηκα, ἔθηκας, ἔθηκε), athematic in plural (ἔθεμεν, ἔθετε, ἔθεσαν).";
          if (tense === "aor" && mood === "opt" && voice === "act") return "Athematic aorist optative on short stem θε- + -ιη-/-ι-: θείην, θείης, θείη (pl. θεῖμεν/θείημεν).";
          if (tense === "pres" && mood === "opt" && voice === "act") return "Athematic present optative on stem τιθε- + -ιη-/-ι-: τιθείην, τιθείης, τιθείη (pl. τιθεῖμεν).";
          return undefined;
        },
      }],
      ["δίδωμι", {
        wordType: "athematic -μι verb (reduplicated present, κ-aorist)",
        note: ({ tense, mood, voice }) => {
          if (tense === "aor" && mood === "ind" && voice === "act") return "Irregular κ-aorist in singular (ἔδωκα, ἔδωκας, ἔδωκε), athematic in plural (ἔδομεν, ἔδοτε, ἔδοσαν).";
          if (tense === "aor" && mood === "opt" && voice === "act") return "Athematic aorist optative on short stem δο- + -ιη-/-ι-: δοίην, δοίης, δοίη (pl. δοῖμεν/δοίημεν).";
          if (tense === "pres" && mood === "opt" && voice === "act") return "Athematic present optative on stem διδο- + -ιη-/-ι-: διδοίην, διδοίης, διδοίη (pl. διδοῖμεν).";
          return undefined;
        },
      }],
      ["ἵημι", {
        wordType: "athematic -μι verb (reduplicated present, κ-aorist)",
        note: ({ tense, mood, voice }) => {
          if (tense === "aor" && mood === "ind" && voice === "act") return "Irregular κ-aorist in singular (ἧκα, ἧκας, ἧκε), athematic in plural (εἷμεν, εἷτε, εἷσαν).";
          if (tense === "aor" && mood === "opt" && voice === "act") return "Athematic aorist optative εἵην, εἵης, εἵη (pl. εἷμεν) on short stem ἑ- + -ιη-/-ι-.";
          return undefined;
        },
      }],
      ["ἵστημι", {
        wordType: "athematic -μι verb (transitive 1st aor. ἔστησα; intransitive root aor. ἔστην)",
        note: ({ tense, mood, voice, form }) => {
          const clean = form ? searchKey(form) : "";
          if (tense === "aor" && voice === "act") {
            if (mood === "opt") {
              if (clean.includes("σται")) return "Intransitive root-aorist optative σταίην, σταίης, σταίη (pl. σταῖμεν) — stem στα- + -ιη-/-ι- (‘stand’).";
              if (clean.includes("στησ")) return "Transitive 1st-aorist optative στήσαιμι, στήσειας/στήσαις, στήσειε/στήσαι (‘set up’).";
            }
            if (mood === "ind" && clean.endsWith("στην")) return "Intransitive root aorist ἔστην, ἔστης, ἔστη, ἔστημεν (‘stood’).";
          }
          if (tense === "perf" && voice === "act") return "Intransitive perfect ἕστηκα (‘stand’, present sense); plural often syncopated (ἕσταμεν, ἕστατε, ἑστᾶσι).";
          return undefined;
        },
      }],
      ["ἔρχομαι", { wordType: "suppletive verb (pres. ἔρχομαι, fut. εἶμι/ἐλεύσομαι, 2nd aor. ἦλθον)" }],
      ["φέρω", { wordType: "suppletive verb (pres. φέρω, fut. οἴσω, aor. ἤνεγκον/ἤνεγκα, perf. ἐνήνοχα)" }],
      ["ὁράω", { wordType: "suppletive -άω contract verb (fut. ὄψομαι, 2nd aor. εἶδον, perf. ἑώρακα)" }],
      ["λέγω", { wordType: "thematic verb (often suppletive: fut. ἐρῶ, 2nd aor. εἶπον, perf. εἴρηκα)" }],
      ["γίγνομαι", { wordType: "deponent verb (reduplicated pres., fut. γενήσομαι, 2nd aor. ἐγενόμην, 2nd perf. γέγονα)" }],
      ["λαμβάνω", { wordType: "nasal-infix thematic verb (fut. λήψομαι, 2nd aor. ἔλαβον, perf. εἴληφα)" }],
      ["τυγχάνω", { wordType: "nasal-infix thematic verb (fut. τεύξομαι, 2nd aor. ἔτυχον)" }],
      ["μανθάνω", { wordType: "nasal-infix thematic verb (fut. μαθήσομαι, 2nd aor. ἔμαθον)" }],
      ["πάσχω", { wordType: "irregular thematic verb (fut. πείσομαι, 2nd aor. ἔπαθον, 2nd perf. πέπονθα)" }],
      ["γιγνώσκω", { wordType: "-σκω thematic verb with root aorist (fut. γνώσομαι, root aor. ἔγνων, opt. γνοίην)" }],
      ["βαίνω", { wordType: "thematic verb with root aorist (fut. βήσομαι, root aor. ἔβην, opt. βαίην)" }],
      ["ἔχω", { wordType: "thematic verb (impf. εἶχον, fut. ἕξω/σχήσω, 2nd aor. ἔσχον, opt. σχοίην/σχοῖμι)" }],
      ["οἴομαι", { wordType: "deponent verb (1sg pres. οἴομαι / οἶμαι, impf. ᾠόμην / ᾤμην, aor. ᾠήθην)" }],
      ["δύναμαι", { wordType: "athematic deponent verb (impf. ἐδυνάμην, opt. δυναίμην, aor. ἐδυνήθην)" }],
      ["ἐπίσταμαι", { wordType: "athematic deponent verb (impf. ἠπιστάμην, opt. ἐπισταίμην, aor. ἠπιστήθην)" }],
      ["κεῖμαι", { wordType: "athematic deponent verb (perfect in sense: ‘lie, be laid’)" }],
    ] as [string, IrregularNote][]
  ).map(([k, v]) => [fold(k), v]),
);

function tenseOf(feats: Readonly<Record<string, string[]>>): Tense | undefined {
  const t = feats.Tense?.[0] ?? "";
  const a = feats.Aspect?.[0] ?? "";
  if (t === "Pres") return "pres";
  if (t === "Pqp") return "plup";
  if (t === "Fut") return a === "Perf" ? "futp" : "fut";
  if (t === "Past") return a === "Imp" ? "impf" : a === "Perf" ? "perf" : "aor";
  return undefined;
}

function voiceOf(feats: Readonly<Record<string, string[]>>): Voice | undefined {
  const vs = feats.Voice ?? [];
  if (vs.length > 1 && vs.includes("Mid") && vs.includes("Pass")) return "mp";
  if (vs[0] === "Act") return "act";
  if (vs[0] === "Mid") return "mid";
  if (vs[0] === "Pass") return "pass";
  return undefined;
}

function moodOf(feats: Readonly<Record<string, string[]>>): Mood | undefined {
  const m = feats.Mood?.[0];
  if (m === "Ind") return "ind";
  if (m === "Sub") return "sub";
  if (m === "Opt") return "opt";
  if (m === "Imp") return "imp";
  return undefined;
}

/** Reads forms for a bare cell key from a paradigm, preferring Attic or Epic according to `dialect`. */
function formsFor(paradigm: Paradigm | undefined, bareKey: string, dialect?: string): string[] {
  if (!paradigm) return [];
  const order = dialect === "epic" ? [EPIC + bareKey, bareKey] : [bareKey, EPIC + bareKey];
  for (const k of order) {
    const list = paradigm.cells[k];
    if (list?.length) return list;
  }
  const attested = Object.keys(paradigm.attested[bareKey] ?? {});
  return attested;
}

/** Picks up to five principal parts (present, future, aorist, perfect, aorist passive) from a verb's paradigm. */
function extractPrincipalParts(paradigm: Paradigm | undefined, dialect?: string): [string, string][] | undefined {
  if (!paradigm || paradigm.kind !== "verb") return undefined;
  const slots: [string, readonly string[]][] = [
    ["pres.", ["act|pres_ind_1sg", "mp|pres_ind_1sg", "mid|pres_ind_1sg"]],
    ["fut.", ["act|fut_ind_1sg", "mid|fut_ind_1sg", "mp|fut_ind_1sg"]],
    ["aor.", ["act|aor_ind_1sg", "mid|aor_ind_1sg", "mp|aor_ind_1sg"]],
    ["perf.", ["act|perf_ind_1sg", "mp|perf_ind_1sg", "mid|perf_ind_1sg"]],
    ["aor. pass.", ["pass|aor_ind_1sg"]],
  ];
  const parts: [string, string][] = [];
  for (const [label, keys] of slots) {
    for (const k of keys) {
      const forms = formsFor(paradigm, k, dialect);
      if (forms.length) {
        parts.push([label, forms[0]!]);
        break;
      }
    }
  }
  return parts.length >= 2 ? parts : undefined;
}

/** Classifies a Greek verb's present/lexical class from its lemma and paradigm cells. */
function classifyPresent(lemma: string, paradigm: Paradigm | undefined, dialect?: string): PresentClass {
  const clean = searchKey(lemma);
  if (clean.endsWith("μι")) return "athematic";
  if (clean.endsWith("αμαι") && !clean.endsWith("αομαι")) return "athematic";
  if (clean.endsWith("α") && !clean.endsWith("ομαι") && !formsFor(paradigm, "act|pres_ind_1sg", dialect).length && !formsFor(paradigm, "mp|pres_ind_1sg", dialect).length) {
    return "defective-perf";
  }
  const isContractConfirmed = (keys: readonly string[]) => {
    const forms = keys.flatMap((k) => formsFor(paradigm, k, dialect));
    if (!forms.length) return true; // Without a table, trust standard -άω/-έω/-όω spelling.
    return forms.some((f) => /[\u0342]/u.test(f.normalize("NFD")) || /ῶ|ῶμαι|οῦμαι$/u.test(f));
  };
  if (clean.endsWith("αω") || clean.endsWith("αομαι")) {
    if (isContractConfirmed(["act|pres_ind_1sg", "mp|pres_ind_1sg"])) return "contract-a";
  }
  if (clean.endsWith("εω") || clean.endsWith("εομαι")) {
    if (isContractConfirmed(["act|pres_ind_1sg", "mp|pres_ind_1sg"])) return "contract-e";
  }
  if (clean.endsWith("οω") || clean.endsWith("οομαι")) {
    if (isContractConfirmed(["act|pres_ind_1sg", "mp|pres_ind_1sg"])) return "contract-o";
  }
  if (clean.endsWith("ομαι") && !formsFor(paradigm, "act|pres_ind_1sg", dialect).length) return "deponent";
  return "thematic";
}

function presentClassLabel(cls: PresentClass, lemma: string): string {
  const clean = searchKey(lemma);
  if (cls === "athematic") return clean.endsWith("νυμι") ? "athematic -νυμι verb" : "athematic -μι verb";
  if (cls === "contract-a") return "contract verb (-άω)";
  if (cls === "contract-e") return "contract verb (-έω)";
  if (cls === "contract-o") return "contract verb (-όω)";
  if (cls === "deponent") return "deponent verb (-ομαι)";
  if (cls === "defective-perf") return "defective perfect (present sense)";
  return "thematic -ω verb";
}

/** Classifies a verb's aorist (active/middle) from the clicked surface form first, then its 1sg aorist indicative. */
function classifyAorist(
  paradigm: Paradigm | undefined,
  voice: Voice | undefined,
  mood: Mood | undefined,
  form: string | undefined,
  dialect?: string,
): AoristClass {
  const surface = form ? searchKey(form) : "";
  // When a verb has both a 1st and 2nd/root aorist (e.g. ἵστημι), check the clicked form itself first for optative.
  if (mood === "opt" && surface) {
    if (/(?:σ|ψ|ξ)(?:αι|ειε|εια)/u.test(surface)) return "first";
    if (/(?:αιη|ειη|οιη)(?:ν|σ|μεν|τε|σαν)?$/u.test(surface)) return "root";
  }
  const indKeys = voice === "mid" || voice === "mp" ? ["mid|aor_ind_1sg", "act|aor_ind_1sg"] : ["act|aor_ind_1sg", "mid|aor_ind_1sg"];
  const indForms = indKeys.flatMap((k) => formsFor(paradigm, k, dialect)).map(searchKey);
  if (indForms.some((f) => /(?:κα|καμην)$/u.test(f) && /(?:θηκα|δωκα|ηκα)$/u.test(f))) return "kappa";
  if (indForms.some((f) => /(?:σα|ψα|ξα|σαμην|ψαμην|ξαμην)$/u.test(f))) return "first";
  if (indForms.some((f) => /(?:ον|ομην)$/u.test(f))) return "second";
  if (indForms.some((f) => /(?:ην|ων|αν)$/u.test(f))) return "root";
  if (indForms.some((f) => /[λμνρ]α(?:μην)?$/u.test(f))) return "liquid";
  // Without a paradigm, inspect the clicked surface form directly if it's indicative.
  if (mood === "ind" && surface) {
    if (/(?:σ|ψ|ξ)(?:α|ασ|ε|εν|αμεν|ατε|αν|αμην|ω|ατο|αμεθα|ασθε|αντο)$/u.test(surface)) return "first";
    if (/(?:ον|εσ|ε|εν|ομεν|ετε|ομην|ου|ετο|ομεθα|εσθε|οντο)$/u.test(surface)) return "second";
  }
  return "unknown";
}

/** Collects candidate forms (the clicked form plus matching paradigm cells) to self-verify formation markers. */
function targetFormsForCheck(
  morph: string,
  lemma: string,
  paradigm: Paradigm | undefined,
  form: string | undefined,
  dialect?: string,
): string[] {
  const out: string[] = [];
  if (form?.trim()) out.push(form.trim());
  if (paradigm) {
    for (const key of morphCells(morph, lemma)) {
      for (const f of formsFor(paradigm, key, dialect)) {
        if (!out.some((x) => sameForm(x, f))) out.push(f);
      }
    }
  }
  return out;
}

const hasDiphthong = (forms: readonly string[], pattern: RegExp): boolean =>
  !forms.length || forms.some((f) => pattern.test(searchKey(f)) || (pattern.source.includes("ῳ") && /[\u0345]/u.test(f.normalize("NFD"))));

function describeOptative(
  tense: Tense,
  voice: Voice | undefined,
  presClass: PresentClass,
  aorClass: AoristClass,
  targets: readonly string[],
): string {
  const isMp = voice === "mid" || voice === "pass" || voice === "mp";
  if (tense === "aor" && voice === "pass") {
    if (!hasDiphthong(targets, /(?:θειη|θει|ειη|ει)/u)) {
      return "Irregular aorist passive optative — compare against the table below.";
    }
    return "Aorist passive stem (-θη- / -η-, no augment) + athematic optative -ιη-/-ι- + secondary endings (-είην, -είης, -είη; pl. -εῖμεν, -εῖτε, -εῖεν).";
  }
  if (tense === "aor") {
    if (aorClass === "first" || aorClass === "liquid") {
      if (!hasDiphthong(targets, /(?:αι|ει)/u)) return "Irregular aorist optative — compare against the table below.";
      return isMp
        ? "1st aorist stem (no augment) + optative -αι- + secondary middle endings (-αίμην, -αιο, -αιτο, -αίμεθα, -αισθε, -αιντο)."
        : "1st aorist stem (no augment) + optative -αι- + secondary endings (-αιμι, -αις/-ειας, -αι/-ειε(ν), -αιμεν, -αιτε, -αιεν/-ειαν). Cue: -αι- or Attic -ει- without augment.";
    }
    if (aorClass === "second") {
      if (!hasDiphthong(targets, /οι/u)) return "Irregular 2nd aorist optative — compare against the table below.";
      return isMp
        ? "2nd aorist stem (no augment) + thematic optative -οι- + secondary middle endings (-οίμην, -οιο, -οιτο, -οίμεθα, -οισθε, -οιντο)."
        : "2nd aorist stem (no augment) + thematic optative -οι- + secondary active endings (-οιμι, -οις, -οι, -οιμεν, -οιτε, -οιεν) — same endings as present optative, on the aorist stem.";
    }
    if (aorClass === "root" || aorClass === "kappa") {
      return isMp
        ? "Athematic aorist stem (no augment) + optative -ι- + secondary middle endings (-ίμην, -ῖο, -ῖτο)."
        : "Athematic aorist stem (no augment) + optative -ιη- (sg.) / -ι- (pl.) + secondary active endings (-είην/-αίην/-οίην; pl. -εῖμεν/-αῖμεν/-οῖμεν).";
    }
    return "Aorist stem (no augment) + optative vowel (-αι-/-ει- for 1st aorist, -οι- for 2nd aorist, -ιη-/-ι- for root/passive) + secondary endings.";
  }
  if (tense === "pres") {
    if (presClass === "athematic") {
      return isMp
        ? "Athematic present stem + optative -ι- + secondary middle endings (-ίμην, -ῖο, -ῖτο)."
        : "Athematic present stem + optative -ιη- (sg.) / -ι- (pl.) + secondary endings (-είην/-αίην/-οίην; pl. -εῖμεν/-αῖμεν/-οῖμεν).";
    }
    if (presClass === "contract-a" || presClass === "contract-e" || presClass === "contract-o") {
      const marker = presClass === "contract-a" ? "-ῴην / -ῷμεν" : "-οίην / -οῖμεν";
      const mpMarker = presClass === "contract-a" ? "-ῴμην, -ῷο, -ῷτο" : "-οίμην, -οῖο, -οῖτο";
      return isMp
        ? `Contract present stem + optative -οι- contracting to ${mpMarker} with secondary middle endings.`
        : `Contract present stem + optative marker contracting in Attic to ${marker} (sg. -η- endings, pl. shorter -μεν/-τε/-εν).`;
    }
    if (!hasDiphthong(targets, /οι/u)) return "Irregular present optative — compare against the table below.";
    return isMp
      ? "Present stem + thematic optative -οι- + secondary middle–passive endings (-οίμην, -οιο, -οιτο, -οίμεθα, -οισθε, -οιντο)."
      : "Present stem + thematic optative -οι- + secondary active endings (-οιμι, -οις, -οι, -οιμεν, -οιτε, -οιεν). Cue: -οι- before secondary endings.";
  }
  if (tense === "fut") {
    return isMp
      ? "Future stem (-σ-) + thematic optative -οι- + secondary middle/passive endings (-σοίμην, -σοιο, -σοιτο); used mainly in indirect speech after a past verb."
      : "Future stem (-σ-) + thematic optative -οι- + secondary active endings (-σοιμι, -σοις, -σοι); used mainly in indirect speech after a past verb.";
  }
  if (tense === "perf") {
    return isMp
      ? "Perfect middle–passive optative is usually periphrastic (perfect participle + εἴην) or stem + -ι- + secondary middle endings."
      : "Perfect stem + optative -οι- (or athematic -οίην) + secondary endings (often periphrastic: perfect participle + εἴην).";
  }
  return "Optative stem + optative diphthong (-οι-, -αι-, or -ιη-/-ι-) + secondary personal endings.";
}

function describeSubjunctive(tense: Tense, voice: Voice | undefined, presClass: PresentClass): string {
  const isMp = voice === "mid" || voice === "pass" || voice === "mp";
  if (tense === "aor" && voice === "pass") {
    return "Aorist passive stem (-θ- / -, no augment) + lengthened subjunctive vowels contracting to -ῶ, -ῇς, -ῇ, -ῶμεν, -ῆτε, -ῶσι(ν).";
  }
  if (tense === "aor") {
    return isMp
      ? "Aorist stem (no augment) + lengthened thematic vowel (-ω-/-η-) + primary middle endings (-ωμαι, -ῃ, -ηται, -ώμεθα, -ησθε, -ωνται)."
      : "Aorist stem (no augment) + lengthened thematic vowel (-ω-/-η-) + primary active endings (-ω, -ῃς, -ῃ, -ωμεν, -ητε, -ωσι(ν)). Cue: long ω/η instead of ο/ε.";
  }
  if (presClass === "contract-a" || presClass === "contract-e" || presClass === "contract-o") {
    return "Contract present stem + lengthened subjunctive vowel (-ω-/-η-); in Attic, contract present subjunctive looks identical to the contracted indicative.";
  }
  return isMp
    ? `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} stem + lengthened thematic vowel (-ω-/-η-) + primary middle–passive endings (-ωμαι, -ῃ, -ηται, -ώμεθα, -ησθε, -ωνται).`
    : `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} stem + lengthened thematic vowel (-ω-/-η-) + primary active endings (-ω, -ῃς, -ῃ, -ωμεν, -ητε, -ωσι(ν)). Cue: long ω/η.`;
}

function describeImperative(tense: Tense, voice: Voice | undefined, aorClass: AoristClass): string {
  const isMp = voice === "mid" || voice === "pass" || voice === "mp";
  if (tense === "aor" && voice === "pass") {
    return "Aorist passive stem (no augment) + imperative endings -θητι/-ηθι (2sg), -θήτω (3sg), -θητε (2pl), -θέντων (3pl).";
  }
  if (tense === "aor") {
    if (aorClass === "first" || aorClass === "liquid") {
      return isMp
        ? "1st aorist stem (no augment) + middle imperative endings -αι (2sg), -άσθω (3sg), -ασθε (2pl), -άσθων (3pl)."
        : "1st aorist stem (no augment) + active imperative endings -ον (2sg), -άτω (3sg), -ατε (2pl), -άντων (3pl).";
    }
    return isMp
      ? "2nd aorist stem (no augment) + middle imperative endings -οῦ (2sg), -έσθω (3sg), -εσθε (2pl), -έσθων (3pl)."
      : "2nd aorist stem (no augment) + active imperative endings -ε (2sg), -έτω (3sg), -ετε (2pl), -όντων (3pl).";
  }
  return isMp
    ? `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} stem + middle–passive imperative endings -ου (2sg), -έσθω (3sg), -εσθε (2pl), -έσθων (3pl).`
    : `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} stem + active imperative endings -ε (2sg), -έτω (3sg), -ετε (2pl), -όντων (3pl).`;
}

function describeIndicative(
  tense: Tense,
  voice: Voice | undefined,
  presClass: PresentClass,
  aorClass: AoristClass,
  targets: readonly string[],
): string {
  const isMp = voice === "mid" || voice === "pass" || voice === "mp";
  if (tense === "pres") {
    if (presClass === "athematic") {
      return isMp
        ? "Athematic present stem + primary middle–passive endings directly on the stem (-μαι, -σαι, -ται, -μεθα, -σθε, -νται)."
        : "Athematic present stem + primary active endings (-μι, -ς, -σι(ν), -μεν, -τε, -ᾶσι(ν)); singular stem vowel is long, plural short.";
    }
    if (presClass === "contract-a" || presClass === "contract-e" || presClass === "contract-o") {
      const v = presClass === "contract-a" ? "-α-" : presClass === "contract-e" ? "-ε-" : "-ο-";
      return `Stem-final ${v} contracts with thematic endings (look for circumflexes like -ῶ, -εῖς/-ᾷς/-οῖς, -εῖ/-ᾷ/-οῖ, -οῦμεν/-ῶμεν).`;
    }
    return isMp
      ? "Present stem + thematic vowel (-ο-/-ε-) + primary middle–passive endings (-ομαι, -ῃ/-ει, -εται, -όμεθα, -εσθε, -ονται)."
      : "Present stem + thematic vowel (-ο-/-ε-) + primary active endings (-ω, -εις, -ει, -ομεν, -ετε, -ουσι(ν)).";
  }
  if (tense === "impf") {
    return isMp
      ? "Augment (ἐ- / lengthened initial vowel) + present stem + secondary middle–passive endings (-όμην, -ου, -ετο, -όμεθα, -εσθε, -οντο)."
      : "Augment (ἐ- / lengthened initial vowel) + present stem + secondary active endings (-ον, -ες, -ε(ν), -ομεν, -ετε, -ον).";
  }
  if (tense === "fut") {
    if (voice === "pass") return "Aorist passive stem + -(θ)ησ- + middle endings (-θήσομαι, -θήσῃ, -θήσεται).";
    return isMp
      ? "Future stem (typically -σ-, or contracted -ε- on liquid/nasal stems) + primary middle endings (-σομαι, -σῃ, -σεται)."
      : "Future stem (typically -σ-, or contracted -ῶ/-εῖς on liquid/nasal stems) + primary active endings (-σω, -σεις, -σει).";
  }
  if (tense === "aor") {
    if (voice === "pass") {
      const hasTheta = targets.some((f) => searchKey(f).includes("θ"));
      return hasTheta
        ? "1st aorist passive: augment + stem + -θη- + active secondary endings (-θην, -θης, -θη, -θημεν, -θητε, -θησαν)."
        : "2nd aorist passive: augment + stem + -η- (no θ) + active secondary endings (-ην, -ης, -η, -ημεν, -ητε, -ησαν).";
    }
    if (aorClass === "first") {
      return isMp
        ? "1st (sigmatic) aorist: augment + stem + -σα- (-ψα-/-ξα-) + secondary middle endings (-σάμην, -σω, -σατο, -σάμεθα, -σασθε, -σαντο)."
        : "1st (sigmatic) aorist: augment + stem + -σα- (-ψα-/-ξα-) + endings (-σα, -σας, -σε(ν), -σαμεν, -σατε, -σαν).";
    }
    if (aorClass === "liquid") {
      return "Liquid/nasal 1st aorist: augment + lengthened stem + -α- (no σ) + 1st aorist endings (-α, -ας, -ε(ν), -αμεν, -ατε, -αν).";
    }
    if (aorClass === "second") {
      return isMp
        ? "2nd (thematic) aorist: augment + changed aorist stem + secondary middle endings (-όμην, -ου, -ετο) — same endings as the imperfect."
        : "2nd (thematic) aorist: augment + changed aorist stem + secondary active endings (-ον, -ες, -ε(ν), -ομεν, -ετε, -ον) — same endings as the imperfect.";
    }
    if (aorClass === "root") {
      return "Root (athematic) aorist: augment + bare root stem + active secondary endings directly on the stem (-ην/-ων, -ης/-ως, -η/-ω, -μεν, -τε, -σαν).";
    }
    return "Augment + aorist stem + secondary endings (-σα/-σας/-σε for 1st aorist; -ον/-ες/-ε for 2nd aorist).";
  }
  if (tense === "perf") {
    if (isMp) {
      return "Reduplication + perfect stem + primary middle–passive endings directly without thematic vowel (-μαι, -σαι, -ται, -μεθα, -σθε, -νται).";
    }
    const hasKappa = targets.some((f) => /κ(?:α|ασ|ε|εν|αμεν|ατε|ασι|ασιν)$/u.test(searchKey(f)));
    return hasKappa
      ? "1st (κ-) perfect: reduplication + perfect stem + -κα- + endings (-κα, -κας, -κε(ν), -καμεν, -κατε, -κᾶσι(ν))."
      : "2nd perfect (no -κ-): reduplication + perfect stem (often with vowel/aspirate shift) + endings (-α, -ας, -ε(ν), -αμεν, -ατε, -ᾶσι(ν)).";
  }
  if (tense === "plup") {
    return isMp
      ? "Augment + reduplication + perfect stem + secondary middle–passive endings (-μην, -σο, -το, -μεθα, -σθε, -ντο)."
      : "Augment + reduplication + perfect stem + -ει-/-η- endings (-η/-ειν, -ης/-εις, -ει(ν), -εμεν, -ετε, -εσαν).";
  }
  return "Reduplicated perfect stem + future -σ- + middle–passive endings (-σομαι, -σῃ, -σεται).";
}

function describeNonFinite(tense: Tense, voice: Voice | undefined, verbForm: string, presClass: PresentClass, aorClass: AoristClass): string {
  const isMp = voice === "mid" || voice === "pass" || voice === "mp";
  if (verbForm === "Inf") {
    if (tense === "aor" && voice === "pass") return "Aorist passive infinitive: aorist passive stem (no augment) + -(θ)ῆναι (always accented on the penult).";
    if (tense === "aor") {
      if (aorClass === "first" || aorClass === "liquid") {
        return isMp ? "1st aorist middle infinitive: aorist stem (no augment) + -σασθαι." : "1st aorist active infinitive: aorist stem (no augment) + -σαι (accented on the penult).";
      }
      if (aorClass === "second") {
        return isMp ? "2nd aorist middle infinitive: aorist stem (no augment) + -έσθαι (accented on -έ-)." : "2nd aorist active infinitive: aorist stem (no augment) + -εῖν (circumflex on the ultima).";
      }
      if (aorClass === "root" || aorClass === "kappa") return "Athematic aorist active infinitive: stem (no augment) + -ναι (accented on the penult).";
    }
    if (tense === "perf") {
      return isMp ? "Perfect middle–passive infinitive: reduplicated stem + -σθαι (accented on the penult)." : "Perfect active infinitive: reduplicated stem + -(κ)έναι (accented on -έ-).";
    }
    if (tense === "pres" && presClass === "athematic") {
      return isMp ? "Athematic present middle–passive infinitive: weak stem + -σθαι." : "Athematic present active infinitive: weak stem + -ναι (accented on the penult).";
    }
    return isMp
      ? `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} middle–passive infinitive: stem + -εσθαι.`
      : `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} active infinitive: stem + -ειν.`;
  }
  if (verbForm === "Part") {
    if (tense === "aor" && voice === "pass") {
      return "Aorist passive participle: stem (no augment) + -(θ)είς, -(θ)εῖσα, -(θ)έν (3-1-3 declension, gen. -(θ)έντος).";
    }
    if (tense === "perf") {
      return isMp
        ? "Perfect middle–passive participle: reduplicated stem + -μένος, -μένη, -μένον (2-1-2 declension, accented on -μέ-)."
        : "Perfect active participle: reduplicated stem + -(κ)ώς, -(κ)υῖα, -(κ)ός (3-1-3 declension, gen. -(κ)ότος).";
    }
    if (isMp) {
      return `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} middle–passive participle: stem + -όμενος / -άμενος, -η, -ον (regular 2-1-2 adjective endings).`;
    }
    if (tense === "aor" && (aorClass === "first" || aorClass === "liquid")) {
      return "1st aorist active participle: stem (no augment) + -σας, -σασα, -σαν (3-1-3 declension, gen. -σαντος).";
    }
    if (tense === "aor" && aorClass === "second") {
      return "2nd aorist active participle: stem (no augment) + -ών, -οῦσα, -όν (3-1-3 declension, accented on the suffix).";
    }
    if (tense === "pres" && presClass === "athematic") {
      return "Athematic present active participle: weak stem + -ς, -σα, -ν (e.g. διδούς, τιθείς, ἱστάς; 3-1-3 declension).";
    }
    return `${TENSE_LABELS[tense][0]!.toUpperCase()}${TENSE_LABELS[tense].slice(1)} active participle: stem + -ων, -ουσα, -ον (3-1-3 declension, gen. -οντος).`;
  }
  return "Verbal adjective built on the verbal stem with -τός (possible/completed) or -τέος (necessity).";
}

/** Concise Greek verb construction & prose-use explanation, self-verified against `paradigm` when supplied. */
export function explainGreekForm(
  morph: string,
  lemma: string,
  options: { paradigm?: Paradigm; form?: string; dialect?: string } = {},
): FormExplanation | null {
  const { upos, feats } = parseMorph(morph);
  if (upos !== "VERB" && upos !== "AUX") return null;
  const verbForm = feats.VerbForm?.[0];
  const tense = tenseOf(feats);
  const voice = voiceOf(feats);
  const mood = moodOf(feats);
  if (!tense && verbForm !== "Gdv" && verbForm !== "Ger") return null;

  const { paradigm, form, dialect } = options;
  const irregular = IRREGULARS[fold(lemma)];
  const presClass = classifyPresent(lemma, paradigm, dialect);
  const aorClass = tense === "aor" ? classifyAorist(paradigm, voice, mood, form, dialect) : "unknown";
  const targets = targetFormsForCheck(morph, lemma, paradigm, form, dialect);
  const principalParts = extractPrincipalParts(paradigm, dialect);

  let wordType = irregular?.wordType ?? presentClassLabel(presClass, lemma);
  if (!irregular && tense === "aor" && voice !== "pass") {
    if (aorClass === "first") wordType += " · 1st aorist";
    else if (aorClass === "liquid") wordType += " · liquid aorist";
    else if (aorClass === "second") wordType += " · 2nd aorist";
    else if (aorClass === "root") wordType += " · root aorist";
  }

  let construction = irregular?.note?.({ tense, mood, voice, verbForm, form });
  if (!construction) {
    if (verbForm === "Inf" || verbForm === "Part" || verbForm === "Gdv" || verbForm === "Ger") {
      construction = describeNonFinite(tense ?? "pres", voice, verbForm, presClass, aorClass);
    } else if (mood === "opt" && tense) {
      construction = describeOptative(tense, voice, presClass, aorClass, targets);
    } else if (mood === "sub" && tense) {
      construction = describeSubjunctive(tense, voice, presClass);
    } else if (mood === "imp" && tense) {
      construction = describeImperative(tense, voice, aorClass);
    } else if (tense) {
      construction = describeIndicative(tense, voice, presClass, aorClass, targets);
    } else {
      return null;
    }
  }

  let use: string | undefined;
  if (verbForm === "Inf" || verbForm === "Part" || verbForm === "Gdv") {
    use = NONFINITE_USE[verbForm];
  } else if (mood && mood !== "ind") {
    use = MOOD_USE[mood];
  } else if (tense) {
    use = TENSE_IND_USE[tense];
  }

  return {
    wordType,
    ...(principalParts ? { principalParts } : {}),
    construction,
    ...(use ? { use } : {}),
  };
}
