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
type AoristClass = "first" | "liquid" | "second" | "root" | "kappa" | "passive" | "unknown";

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
  // -μαι without a thematic or contract vowel: κεῖμαι, κάθημαι, δύναμαι.
  if (/(?<!ο|ω|ου)μαι$/u.test(clean)) return "athematic";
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
  if (cls === "athematic") {
    if (clean.endsWith("μαι")) return "athematic deponent verb";
    return clean.endsWith("νυμι") ? "athematic -νυμι verb" : "athematic -μι verb";
  }
  if (cls === "contract-a") return "contract verb (-άω)";
  if (cls === "contract-e") return "contract verb (-έω)";
  if (cls === "contract-o") return "contract verb (-όω)";
  if (cls === "deponent") return "deponent verb (-ομαι)";
  if (cls === "defective-perf") return "defective perfect (present sense)";
  return "thematic -ω verb";
}

/** The classes a first person aorist indicative shows by its ending; the first that fits names it. */
const FIRST_PERSON: readonly (readonly [Exclude<AoristClass, "unknown">, RegExp])[] = [
  // The athematic middles of the same verbs: ἐθέμην, ἀπεδόμην, εἵμην (not εἰδόμην, πεφραδόμην).
  ["kappa", /(?:θηκ|δωκ|ηκ)α$|(?:[ει]θε|[εο]δο|ει)μην$/u],
  ["first", /(?<=[σψξ])(?:α|αμην)$/u],
  ["second", /(?:(?<!σκ)ον|ομην)$/u], // στάσκον is an iterative, not a 2nd aorist
  ["passive", /(?<!φ)θην$/u], // ἔφθην is a root aorist
  ["root", /(?<!μ)ην$|(?:ων|υν|αν)$/u],
  ["liquid", /(?<=[λμνρ])(?:α|αμην)$/u],
];

/** Which class to name when neither the form nor its stem chooses among a paradigm's aorists. */
const AORIST_PREFERENCE = ["kappa", "first", "second", "root", "liquid", "passive"] as const;

/** An aorist the paradigm's first person shows, with the end of the stem it is built on. */
interface ListedAorist {
  cls: Exclude<AoristClass, "unknown">;
  form: string;
  tail: string;
}

function listedAorists(paradigm: Paradigm | undefined, voice: Voice | undefined): ListedAorist[] {
  if (!paradigm) return [];
  const keys = voice === "mid" || voice === "mp" ? ["mid|aor_ind_1sg", "act|aor_ind_1sg"] : ["act|aor_ind_1sg", "mid|aor_ind_1sg"];
  return keys.flatMap((key) => {
    const forms = [...(paradigm.cells[key] ?? []), ...(paradigm.cells[EPIC + key] ?? [])];
    return (forms.length ? forms : Object.keys(paradigm.attested[key] ?? {})).flatMap((listed): ListedAorist[] => {
      const form = searchKey(listed);
      for (const [cls, ending] of FIRST_PERSON) {
        const at = ending.exec(form)?.index;
        if (at === undefined) continue;
        const stem = form.slice(0, at);
        // A root aorist keeps only its consonant (ἔβην, βάς); a κ-aorist's plural drops the κ (ἔθεσαν).
        const length = cls === "kappa" ? 0 : cls === "root" || stem.length < 3 ? 1 : 2;
        return [{ cls, form, tail: stem.slice(stem.length - length) }];
      }
      return [];
    });
  });
}

const preferredAorist = (listed: readonly ListedAorist[]): AoristClass =>
  AORIST_PREFERENCE.find((cls) => listed.some((l) => l.cls === cls)) ?? "unknown";

interface AoristEndings {
  /** 1st aorist endings in -α-: sigmatic after σ, ψ, ξ and liquid after λ, μ, ν, ρ. */
  alpha?: RegExp;
  /** Endings with the thematic vowel, as in a 2nd aorist. */
  thematic?: RegExp;
  /** Endings the 1st and 2nd aorist share. */
  shared?: RegExp;
  /** Endings of the athematic root aorists. */
  root?: RegExp;
}

/** Aorist endings (searchKey spelling) by mood or verb form; the subjunctive's are the same for every class. */
const AORIST_ENDINGS: Readonly<Record<Mood | "Inf" | "Part", AoristEndings>> = {
  ind: {
    alpha: /(?:ασκ(?:ον|εν|εσ|ε|ετο|οντο)|αμεθα|αμεσθα|ασθε|αντο|αμην|αμαν|αμεν|ατον|ατην|ατε|ατο|ασ|(?<!ομ)αν|αο|α)$/u,
    root: /(?:ημεν|ητε|(?<![αε]τ)ην|ησ|η|ωμεν|ωτε|ων|ωσ|ω|(?<!ο)(?:υμεν|υτε|υν|υσ|υ))$/u,
    thematic: /(?:ομεθα|ομεσθα|εσθε|οντο|ομην|ομαν|ομεν|ετον|ετην|ετε|ετο|ον|ου)$/u,
    shared: /(?:εν|εσ|ε)$/u,
  },
  sub: {},
  opt: {
    alpha: /(?:αιμεθα|αισθε|αιντο|αιμην|αιμεν|αιμι|αιτε|αιτο|αιεν|αιο|αισ|αι|ειασ|ειαν|ειεν|ειε)$/u,
    root: /(?:αιη|ειη|οιη|ωη)(?:ν|σ|μεν|τε|σαν)?$/u,
    thematic: /(?:οιμεθα|οισθε|οιντο|οιμην|οιμεν|οιμι|οιτε|οιτο|οιεν|οιο|οισ|οι)$/u,
  },
  imp: {
    alpha: /(?:ασθωσαν|ασθων|ασθω|ασθε|ατωσαν|αντων|ατω|ατε|ον|αι)$/u,
    root: /(?:θι|[ηωυ]τω|[ηωυ]τε|[ηωυ]τωσαν)$/u,
    thematic: /(?:εσθωσαν|εσθων|εσθω|εσθε|ετωσαν|οντων|ετω|ετε|ου|ε)$/u,
  },
  // -ναι ends liquid (μεῖναι) and athematic (στῆναι) infinitives alike.
  Inf: { alpha: /(?:ασθαι|(?<!ν)αι)$/u, root: /(?:ω|ου)ναι$/u, thematic: /(?:εσθαι|εμεναι|εμεν|εειν|ειν)$/u },
  Part: {
    alpha: /(?<!μεν)(?:ασ(?:α[α-ω]{0,3}|η[α-ω]{0,2}|ιν?)?|αν(?:τ[α-ω]{0,4})?|αμεν[α-ω]{1,4})$/u,
    thematic: /(?:(?<![αε]ντ|μεν)ων|(?<!μεν)ον(?:τ[α-ω]{0,4})?|ουσ[α-ω]{0,4}|ομεν[α-ω]{1,4})$/u,
  },
};

const SUBJUNCTIVE_ENDING = /(?:ωμεθα|ομεθα|ωνται|ονται|ησθε|εσθε|ωμαι|ομαι|ηται|εται|ωμεν|ομεν|ητε|ετε|ωσιν|ωσι|ησιν|ησι|εαι|ηαι|εισ|ει|ησ|η|ω)$/u;

/** Endings of a passive aorist (-θη-, -η-), where a deponent's is tagged middle. */
const PASSIVE_ENDINGS: Readonly<Partial<Record<Mood | "Inf" | "Part", RegExp>>> = {
  ind: /(?:(?<!μ)ην|ησ|η|ημεν|ητε|ησαν)$/u,
  sub: /θ(?:ω|ησ|η|ωμεν|ητε|ωσιν?)$/u,
  imp: /(?:ηθι|ητι|ητω|ητε|ητωσαν)$/u,
  Inf: /ηναι$/u,
  Part: /θ(?:εισ|εντ[α-ω]{0,3}|εισα[α-ω]{0,3})$/u,
};

/**
 * Classifies a verb's aorist from the clicked form, and where its ending leaves the class open from the first persons
 * of the paradigm: εἶπεν is not sigmatic although λέγω also has ἔλεξα.
 */
function classifyAorist(
  paradigm: Paradigm | undefined,
  voice: Voice | undefined,
  shape: Mood | "Inf" | "Part" | undefined,
  dual: boolean,
  form: string | undefined,
): AoristClass {
  const surface = form ? searchKey(form) : "";
  // A passive aorist is possible only where its θ follows the stem: δέγμενος is not ἐδέχθην.
  const listed = listedAorists(paradigm, voice).filter((l) => l.cls !== "passive" || surface.includes(`${l.tail}θ`));
  if (!surface || !shape) return preferredAorist(listed);
  // An elided form has lost its ending: the paradigm decides.
  if (/[\u02bc\u2019\u1fbd\u1fbf']$/u.test(form!)) {
    const possible = /[σψξ][αεηιοω]*[θμντ]{0,3}$/u.test(surface) ? listed : listed.filter((l) => l.cls !== "first");
    return preferredAorist(possible.filter((l) => surface.includes(l.tail)));
  }
  const endings = AORIST_ENDINGS[shape];
  const stemBefore = (ending: RegExp | undefined): string | undefined => {
    const at = ending?.exec(surface)?.index;
    return at === undefined ? undefined : surface.slice(0, at);
  };

  // The subjunctive with its endings off, the long vowel or (in Epic) the short one.
  const subStem = shape === "sub" ? surface.replace(SUBJUNCTIVE_ENDING, "") : undefined;
  // θ may be the verb's own (ἔλθῃ, πύθηται, προσθῇ), and dual -σθην is a true middle (ἐγενέσθην).
  if (voice && voice !== "act" && !listed.some((l) => (l.cls === "second" || l.cls === "kappa") && subStem?.endsWith(l.tail))) {
    const stem = dual && surface.endsWith("σθην") ? undefined : stemBefore(PASSIVE_ENDINGS[shape]);
    // ἀπέστη is a root aorist in the same endings.
    if (stem !== undefined) return listed.some((l) => l.cls === "root" && stem.endsWith(l.tail)) ? "root" : "passive";
  }

  let alpha = stemBefore(endings.alpha) ?? (shape === "ind" && voice !== "act" ? stemBefore(/ω$/u) : undefined);
  if (shape === "Part" && alpha !== undefined) {
    // -ας or -άσας: σπάσ-ας and διαπεράσ-ας are sigmatic, μείν-ασας is liquid.
    const sigma = stemBefore(new RegExp(`(?<=[σψξ])${endings.alpha!.source}`, "u"));
    const liquid = stemBefore(new RegExp(`(?<=[λμνρ])${endings.alpha!.source}`, "u"));
    const isListed = liquid !== undefined && listed.some((l) => l.cls === "liquid" && liquid.endsWith(l.tail));
    alpha = isListed ? liquid : sigma ?? liquid ?? alpha;
  }
  if (alpha !== undefined && /[σψξ]$/u.test(alpha)) {
    // Not every σα is sigmatic: -σαν ends the third plural of athematic (ἔβησαν, ἔθεσαν) and late thematic aorists
    // (ἤλθοσαν), and -οῦσα a feminine participle (λαβοῦσαν, ἁλοῦσαν).
    const match = listed.find((l) => {
      const ousa = shape === "Part" && surface.includes(`${l.tail}ουσ`);
      if (l.cls === "first") return alpha.endsWith(l.tail);
      if (l.cls === "second") return alpha.endsWith(l.tail) || surface.endsWith(`${l.tail}οσαν`) || ousa;
      // βᾶσα, στᾶσα.
      if (l.cls === "root") return surface.endsWith(`${l.form.slice(-3, -1)}σαν`) || ousa || (shape === "Part" && alpha.endsWith(`${l.tail}ασ`));
      return l.cls === "kappa";
    });
    if (match) return match.cls;
    return shape === "Part" && /ουσα[νσ]?$/u.test(surface) ? "unknown" : "first";
  }
  // A liquid aorist has a vowel before its liquid: ἔδραμεν is ἔδραμ-εν, not ἔδρ-αμεν.
  if (alpha !== undefined && /[αεηιουω][λμνρ]$/u.test(alpha)) {
    return listed.find((l) => (l.cls === "second" && (alpha.endsWith(l.tail) || surface.endsWith(`${l.tail}εν`)))
      || (l.cls === "root" && alpha.endsWith(l.tail)))?.cls ?? "liquid";
  }

  if ((shape !== "ind" || voice === "act") && stemBefore(endings.root) !== undefined) {
    return listed.some((l) => l.cls === "kappa") ? "kappa" : "root";
  }

  const thematic = stemBefore(endings.thematic);
  if (thematic !== undefined) {
    const agreeing = listed.filter((l) => thematic.endsWith(l.tail));
    // σ before a thematic ending is the stem's (ἔπεσον); otherwise it is a mixed aorist (ἐβήσετο).
    if (/[σψξ]$/u.test(thematic)) return !listed.length || agreeing.some((l) => l.cls === "second") ? "second" : "unknown";
    return agreeing.find((l) => l.cls === "kappa" || l.cls === "root")?.cls ?? "second";
  }

  const shared = stemBefore(endings.shared);
  if (shared !== undefined) {
    const agreeing = listed.filter((l) => shared.endsWith(l.tail));
    // The σ of ἔπεσε is its 2nd aorist stem's; a verb that also has a 1st aorist on that stem is sigmatic.
    if (/[σψξ]$/u.test(shared)) {
      return agreeing.some((l) => l.cls === "second") && !agreeing.some((l) => l.cls === "first") ? "second" : "first";
    }
    const match = preferredAorist(agreeing.filter((l) => l.cls !== "first"));
    if (match !== "unknown") return match;
    // A stop or aspirate before -ε is thematic (εἶπε), as is ι (ἔπιε); after a liquid, κ or a vowel it may not be.
    return /[λμνρκαεηουω]$/u.test(shared) ? "unknown" : "second";
  }

  // The ending leaves it open: the paradigm decides, but a form without σ, ψ or ξ before its ending is not sigmatic.
  // A final ς is an ending's.
  const stem = alpha
    ?? subStem
    ?? (shape === "Inf" ? surface.replace(/αι$/u, "") : form!.endsWith("ς") ? surface.slice(0, -1) : surface);
  let possible = /[σψξ]$/u.test(stem) ? listed : listed.filter((l) => l.cls !== "first");
  // A 2nd aorist's infinitive is -εῖν or -έσθαι, and only its own stem takes -α- endings (ἦλθαν, not ἔνεικαν),
  // never -ατο (ἔπτατο is athematic).
  if (shape === "Inf" || alpha !== undefined) {
    possible = possible.filter((l) =>
      l.cls !== "second" || (shape !== "Inf" && stem.endsWith(l.tail) && !/(?:αμην|ατο)$/u.test(surface)));
  }
  // στ-ῆναι: a root infinitive's vowel and -ναι follow the consonant the paradigm's root aorist keeps.
  return preferredAorist(possible.filter((l) =>
    (l.cls === "root" && surface.endsWith("ναι") ? surface.slice(0, -4) : stem).endsWith(l.tail)));
}

/**
 * The preverbs that open a compound, each in the shapes it takes before what may follow it. The augment stands after
 * them, so they are set aside before a form is compared with its lemma.
 */
const PREVERBS: readonly RegExp[] = [
  "αμφι|αμφ(?=V)",
  "ανα|αν(?=V)|αγ(?=[γκχ])|αμ(?=[βμπφψ])|αλ(?=λ)",
  "αντι|αντ(?=V)|ανθ(?=V)",
  "απο|απ(?=V)|αφ(?=V)",
  "δια|δι(?=V)",
  "εισ|εσ",
  "εκ|εξ",
  "εν|εγ(?=[γκξχ])|εμ(?=[βμπφψ])|ελ(?=λ)|ερ(?=ρ)",
  "επι|επ(?=V)|εφ(?=V)",
  "κατα|κατ(?=V)|καθ(?=V)|καβ(?=β)|καγ(?=γ)|καδ(?=δ)|κακ(?=κ)|καλ(?=λ)|καμ(?=μ)|καπ(?=[πφ])|καρ(?=ρ)",
  "μετα|μετ(?=V)|μεθ(?=V)",
  "παρα|παρ",
  "περι",
  "ποτι|προτι",
  "προσ",
  "προ",
  "(?:σ|ξ)(?:υν|υ(?=[σζ])|υμ(?=[βμπφψ])|υγ(?=[γκξχ])|υλ(?=λ)|υρ(?=ρ))",
  "υπερ|υπειρ",
  "υπο|υπ(?=V)|υφ(?=V)",
].map((shapes) => new RegExp(`^(?:${shapes.replaceAll("V", "[αεηιουω]")})`, "u"));

/** The ways to set the same preverbs aside from a lemma and a form: what is left of each. */
function splitPreverbs(lemma: string, form: string): [string, string][] {
  return PREVERBS.flatMap((preverb): [string, string][] => {
    const inLemma = preverb.exec(lemma)?.[0];
    const inForm = preverb.exec(form)?.[0];
    if (!inLemma || !inForm) return [];
    const rest: [string, string] = [lemma.slice(inLemma.length), form.slice(inForm.length)];
    const deeper = splitPreverbs(...rest);
    return deeper.length ? deeper : [rest];
  });
}

/**
 * Whether the written form plainly lacks an augment. False when it has one and when spelling cannot tell: η, ω, ι, υ,
 * ει, ευ and ου at the start of a stem look the same either way.
 */
function isUnaugmented(form: string, lemma: string): boolean {
  // An apostrophe may stand for the augment itself (’δωκε), and crasis can hide it in another word (κἄλεγε).
  if (/^[\u02bc\u2019\u1fbd\u1fbf']/u.test(form) || /^[^αεηιουωρ].*\u0313/u.test(form.normalize("NFD").toLowerCase())) return false;
  const written = searchKey(form);
  const verb = searchKey(lemma);
  let splits = splitPreverbs(verb, written);
  if (!splits.length) {
    // A compound whose preverb took a shape not listed here: its first consonant is not the stem's.
    if (written[0] === verb[0] && /^[^αεηιουω]/u.test(verb) && PREVERBS.some((preverb) => preverb.test(verb))) return false;
    splits = [[verb, written]];
  }
  // Every reading of the preverbs must agree: προσ-ετίθει is not προ- before an unaugmented σ.
  return splits.every(([stem, rest]) => {
    if (/^[^αεηιουω]/u.test(rest)) return true;
    const opening = /^(?:αι|αυ|οι|[αεο](?![ιυ]))./u.exec(stem)?.[0];
    return opening !== undefined && rest.startsWith(opening);
  });
}

/** A past-tense formula without its augment, for a form that has none. */
const withoutAugment = (formula: string): string =>
  formula.replace(/augment(?: \([^)]*\))? \+ (.)/iu, (match, next: string) => (match.startsWith("A") ? next.toUpperCase() : next));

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
    return isMp
      ? "Athematic aorist stem (no augment) + optative -ι- + secondary middle endings (-ίμην, -ῖο, -ῖτο)."
      : "Athematic aorist stem (no augment) + optative -ιη- (sg.) / -ι- (pl.) + secondary active endings (-είην/-αίην/-οίην; pl. -εῖμεν/-αῖμεν/-οῖμεν).";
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
    if (aorClass === "second") {
      return isMp
        ? "2nd aorist stem (no augment) + middle imperative endings -οῦ (2sg), -έσθω (3sg), -εσθε (2pl), -έσθων (3pl)."
        : "2nd aorist stem (no augment) + active imperative endings -ε (2sg), -έτω (3sg), -ετε (2pl), -όντων (3pl).";
    }
    return isMp
      ? "Athematic aorist stem (no augment) + middle imperative endings -σο/-ου (2sg), -σθω (3sg), -σθε (2pl), -σθων (3pl)."
      : "Athematic aorist stem (no augment) + active imperative endings -θι or -ς (2sg), -τω (3sg), -τε (2pl), -ντων (3pl).";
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
    // -νυμι verbs also inflect thematically (ἐδείκνυον), and then take the thematic endings.
    if (presClass === "athematic" && !/νυ(?:ον|ε|εσ|εν|ομεν|ετε|ομην|ου|ετο|ομεθα|εσθε|οντο)$/u.test(searchKey(targets[0] ?? ""))) {
      return isMp
        ? "Augment + present stem + secondary middle–passive endings directly on the stem, with no thematic vowel (-μην, -σο, -το, -μεθα, -σθε, -ντο)."
        : "Augment + present stem + athematic secondary active endings (-ν, -ς, no ending in the 3sg, -μεν, -τε, -σαν); some verbs form the singular like a contract verb (ἐδίδου, ἐτίθει).";
    }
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
    if (aorClass === "kappa") {
      return isMp
        ? "Athematic aorist: augment + stem + secondary middle endings directly on the stem (-μην, -σο/-ου, -το, -μεθα, -σθε, -ντο)."
        : "κ-aorist: augment + stem + -κα, -κας, -κε(ν) in the singular; the plural mostly adds -μεν, -τε, -σαν directly to the stem.";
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
        const sigma = aorClass === "first" ? "σ" : "";
        return isMp
          ? `1st aorist middle infinitive: aorist stem (no augment) + -${sigma}ασθαι.`
          : `1st aorist active infinitive: aorist stem (no augment) + -${sigma}αι (accented on the penult).`;
      }
      if (aorClass === "second") {
        return isMp ? "2nd aorist middle infinitive: aorist stem (no augment) + -έσθαι (accented on -έ-)." : "2nd aorist active infinitive: aorist stem (no augment) + -εῖν (circumflex on the ultima).";
      }
      return isMp
        ? "Athematic aorist middle infinitive: stem (no augment) + -σθαι."
        : "Athematic aorist active infinitive: stem (no augment) + -ναι (accented on the penult).";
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
    if (tense === "aor") {
      if (aorClass === "first" || aorClass === "liquid") {
        const sigma = aorClass === "first" ? "σ" : "";
        return `1st aorist active participle: stem (no augment) + -${sigma}ας, -${sigma}ασα, -${sigma}αν (3-1-3 declension, gen. -${sigma}αντος).`;
      }
      if (aorClass === "second") {
        return "2nd aorist active participle: stem (no augment) + -ών, -οῦσα, -όν (3-1-3 declension, accented on the suffix).";
      }
      return "Athematic aorist active participle: stem (no augment) + -ς, -σα, -ν (e.g. στάς, γνούς, δούς; 3-1-3 declension).";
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
  const shape = verbForm === "Inf" || verbForm === "Part" ? verbForm : mood;
  const aorClass = tense === "aor" ? classifyAorist(paradigm, voice, shape, feats.Number?.[0] === "Dual", form) : "unknown";
  // A passive aorist is built as one whatever voice it is tagged.
  const builtVoice = aorClass === "passive" ? "pass" : voice;
  const targets = targetFormsForCheck(morph, lemma, paradigm, form, dialect);
  const principalParts = extractPrincipalParts(paradigm, dialect);

  let wordType = irregular?.wordType ?? presentClassLabel(presClass, lemma);
  if (!irregular && tense === "aor" && builtVoice !== "pass") {
    if (aorClass === "first") wordType += " · 1st aorist";
    else if (aorClass === "liquid") wordType += " · liquid aorist";
    else if (aorClass === "second") wordType += " · 2nd aorist";
    else if (aorClass === "root") wordType += " · root aorist";
  }

  let construction = irregular?.note?.({ tense, mood, voice, verbForm, form });
  if (!construction) {
    // Beside the indicative's, only the subjunctive and passive formulas hold for every aorist.
    if (tense === "aor" && aorClass === "unknown" && builtVoice !== "pass" && shape && shape !== "sub" && shape !== "ind") {
      construction = "Aorist stem (no augment); the ending does not settle whether the aorist is 1st, 2nd or athematic.";
    } else if (verbForm === "Inf" || verbForm === "Part" || verbForm === "Gdv" || verbForm === "Ger") {
      construction = describeNonFinite(tense ?? "pres", builtVoice, verbForm, presClass, aorClass);
    } else if (mood === "opt" && tense) {
      construction = describeOptative(tense, builtVoice, presClass, aorClass, targets);
    } else if (mood === "sub" && tense) {
      construction = describeSubjunctive(tense, builtVoice, presClass);
    } else if (mood === "imp" && tense) {
      construction = describeImperative(tense, builtVoice, aorClass);
    } else if (tense) {
      construction = describeIndicative(tense, builtVoice, presClass, aorClass, targets);
      // Epic and lyric poets often leave the augment off a past tense.
      if ((tense === "impf" || tense === "aor" || tense === "plup") && form && isUnaugmented(form, lemma)) {
        construction = withoutAugment(construction);
        if (dialect === "epic") construction += " No augment, as often in epic.";
      }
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
