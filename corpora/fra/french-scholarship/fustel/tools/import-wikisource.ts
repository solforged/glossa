// Extracts the 100%-validated 1864 Durand edition of Fustel de Coulanges's La Cité antique from French Wikisource
// into data/fr/<slug>.tsv (scripts/core/source-tsv.ts) and stages French footnotes + anchor contexts for translation.
// Usage: bun corpora/fustel/tools/import-wikisource.ts [slug ...]
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { load } from "cheerio";
import { sha256 } from "../../../../../scripts/core/pins";

interface ChapterSpec {
  slug: string;
  page: string;
  headFr: string;
  headEn: string;
  subheads?: Readonly<Record<string, readonly [fr: string, en: string]>>;
}

const CHAPTERS: readonly ChapterSpec[] = [
  {
    slug: "introduction",
    page: "La Cité antique, 1864/Introduction",
    headFr: "Introduction — De la nécessité d’étudier les plus vieilles croyances des anciens pour connaître leurs institutions",
    headEn: "Introduction — On the Necessity of Studying the Earliest Beliefs of the Ancients in Order to Understand Their Institutions",
  },
  {
    slug: "book1-ch1",
    page: "La Cité antique, 1864/Livre I/Chapitre I",
    headFr: "Chapitre I — Croyances sur l’âme et sur la mort",
    headEn: "Chapter I — Beliefs Concerning the Soul and Death",
  },
  {
    slug: "book1-ch2",
    page: "La Cité antique, 1864/Livre I/Chapitre II",
    headFr: "Chapitre II — Le culte des morts",
    headEn: "Chapter II — The Worship of the Dead",
  },
  {
    slug: "book1-ch3",
    page: "La Cité antique, 1864/Livre I/Chapitre III",
    headFr: "Chapitre III — Le feu sacré",
    headEn: "Chapter III — The Sacred Fire",
  },
  {
    slug: "book1-ch4",
    page: "La Cité antique, 1864/Livre I/Chapitre IV",
    headFr: "Chapitre IV — La religion domestique",
    headEn: "Chapter IV — The Domestic Religion",
  },
  {
    slug: "book2-ch1",
    page: "La Cité antique, 1864/Livre II/Chapitre I",
    headFr: "Chapitre I — La religion a été le principe constitutif de la famille ancienne",
    headEn: "Chapter I — Religion Was the Constituent Principle of the Ancient Family",
  },
  {
    slug: "book2-ch2",
    page: "La Cité antique, 1864/Livre II/Chapitre II",
    headFr: "Chapitre II — Le mariage",
    headEn: "Chapter II — Marriage",
  },
  {
    slug: "book2-ch3",
    page: "La Cité antique, 1864/Livre II/Chapitre III",
    headFr: "Chapitre III — De la continuité de la famille ; célibat interdit ; divorce en cas de stérilité ; inégalité entre le fils et la fille",
    headEn: "Chapter III — Continuity of the Family; Celibacy Forbidden; Divorce for Sterility; Inequality Between Son and Daughter",
  },
  {
    slug: "book2-ch4",
    page: "La Cité antique, 1864/Livre II/Chapitre IV",
    headFr: "Chapitre IV — De l’adoption et de l’émancipation",
    headEn: "Chapter IV — Adoption and Emancipation",
  },
  {
    slug: "book2-ch5",
    page: "La Cité antique, 1864/Livre II/Chapitre V",
    headFr: "Chapitre V — De la parenté. De ce que les Romains appelaient agnation",
    headEn: "Chapter V — Kinship: What the Romans Called Agnation",
  },
  {
    slug: "book2-ch6",
    page: "La Cité antique, 1864/Livre II/Chapitre VI",
    headFr: "Chapitre VI — Le droit de propriété",
    headEn: "Chapter VI — The Right of Property",
  },
  {
    slug: "book2-ch7",
    page: "La Cité antique, 1864/Livre II/Chapitre VII",
    headFr: "Chapitre VII — Le droit de succession",
    headEn: "Chapter VII — The Right of Succession",
    subheads: {
      "1": ["1° Nature et principe du droit de succession chez les anciens", "1. Nature and Principle of the Right of Succession Among the Ancients"],
      "2": ["2° Le fils hérite, non la fille", "2. The Son Inherits, Not the Daughter"],
      "3": ["3° De la succession collatérale", "3. On Collateral Succession"],
      "4": ["4° Effets de l’émancipation et de l’adoption", "4. Effects of Emancipation and Adoption"],
      "5": ["5° Le testament n’était pas connu à l’origine", "5. The Will Was Originally Unknown"],
      "6": ["6° Le droit d’aînesse", "6. Primogeniture"],
    },
  },
  {
    slug: "book2-ch8",
    page: "La Cité antique, 1864/Livre II/Chapitre VIII",
    headFr: "Chapitre VIII — L’autorité dans la famille",
    headEn: "Chapter VIII — Authority in the Family",
    subheads: {
      "1": ["1° Principe et nature de la puissance paternelle chez les anciens", "1. Principle and Nature of Paternal Power Among the Ancients"],
      "2": ["2° Énumération des droits qui composaient la puissance paternelle", "2. Enumeration of the Rights Comprising Paternal Power"],
    },
  },
  {
    slug: "book2-ch9",
    page: "La Cité antique, 1864/Livre II/Chapitre IX",
    headFr: "Chapitre IX — La morale de la famille",
    headEn: "Chapter IX — Family Morality",
  },
  {
    slug: "book2-ch10",
    page: "La Cité antique, 1864/Livre II/Chapitre X",
    headFr: "Chapitre X — La gens à Rome et en Grèce",
    headEn: "Chapter X — The Gens at Rome and in Greece",
    subheads: {
      "1": ["1° Ce que les écrivains anciens nous font connaître de la gens", "1. What the Ancient Writers Tell Us About the Gens"],
      "2": ["2° Examen de quelques opinions qui ont été émises pour expliquer la gens romaine", "2. Examination of Some Opinions Put Forward to Explain the Roman Gens"],
      "3": ["3° La gens est la famille ayant encore son organisation primitive et son unité", "3. The Gens Is the Family Still Retaining Its Primitive Organization and Unity"],
      "4": ["4° La famille (gens) a été d’abord la seule forme de société", "4. The Family (Gens) Was at First the Only Form of Society"],
    },
  },
  {
    slug: "book3-ch1",
    page: "La Cité antique, 1864/Livre III/Chapitre I",
    headFr: "Chapitre I — La phratrie et la curie ; la tribu",
    headEn: "Chapter I — The Phratry and the Curia; the Tribe",
  },
  {
    slug: "book3-ch2",
    page: "La Cité antique, 1864/Livre III/Chapitre II",
    headFr: "Chapitre II — Nouvelles croyances religieuses",
    headEn: "Chapter II — New Religious Beliefs",
    subheads: {
      "1": ["1° Les dieux de la nature physique", "1. The Gods of Physical Nature"],
      "2": ["2° Rapport de cette religion avec le développement de la société humaine", "2. Relation of This Religion to the Development of Human Society"],
    },
  },
  {
    slug: "book3-ch3",
    page: "La Cité antique, 1864/Livre III/Chapitre III",
    headFr: "Chapitre III — La cité se forme",
    headEn: "Chapter III — The City Is Formed",
  },
  {
    slug: "book3-ch4",
    page: "La Cité antique, 1864/Livre III/Chapitre IV",
    headFr: "Chapitre IV — La ville",
    headEn: "Chapter IV — The Town",
  },
  {
    slug: "book3-ch5",
    page: "La Cité antique, 1864/Livre III/Chapitre V",
    headFr: "Chapitre V — Le culte du fondateur ; la légende d’Énée",
    headEn: "Chapter V — Worship of the Founder; the Legend of Aeneas",
  },
  {
    slug: "book3-ch6",
    page: "La Cité antique, 1864/Livre III/Chapitre VI",
    headFr: "Chapitre VI — Les dieux de la cité",
    headEn: "Chapter VI — The Gods of the City",
  },
  {
    slug: "book3-ch7",
    page: "La Cité antique, 1864/Livre III/Chapitre VII",
    headFr: "Chapitre VII — La religion de la cité",
    headEn: "Chapter VII — The Religion of the City",
    subheads: {
      "1": ["1° Les repas publics", "1. The Public Meals"],
      "2": ["2° Les fêtes et le calendrier", "2. The Festivals and the Calendar"],
      "3": ["3° Le cens", "3. The Census"],
      "4": ["4° La religion dans l’assemblée, au Sénat, au tribunal, à l’armée ; le triomphe", "4. Religion in the Assembly, the Senate, the Tribunal, and the Army; the Triumph"],
    },
  },
  {
    slug: "book3-ch8",
    page: "La Cité antique, 1864/Livre III/Chapitre VIII",
    headFr: "Chapitre VIII — Les rituels et les annales",
    headEn: "Chapter VIII — The Rituals and the Annals",
  },
  {
    slug: "book3-ch9",
    page: "La Cité antique, 1864/Livre III/Chapitre IX",
    headFr: "Chapitre IX — Gouvernement de la cité. Le roi",
    headEn: "Chapter IX — Government of the City: The King",
    subheads: {
      "1": ["1° Autorité religieuse du roi", "1. Religious Authority of the King"],
      "2": ["2° Autorité politique du roi", "2. Political Authority of the King"],
    },
  },
  {
    slug: "book3-ch10",
    page: "La Cité antique, 1864/Livre III/Chapitre X",
    headFr: "Chapitre X — Le magistrat",
    headEn: "Chapter X — The Magistrate",
  },
  {
    slug: "book3-ch11",
    page: "La Cité antique, 1864/Livre III/Chapitre XI",
    headFr: "Chapitre XI — La loi",
    headEn: "Chapter XI — The Law",
  },
  {
    slug: "book3-ch12",
    page: "La Cité antique, 1864/Livre III/Chapitre XII",
    headFr: "Chapitre XII — Le citoyen et l’étranger",
    headEn: "Chapter XII — The Citizen and the Stranger",
  },
  {
    slug: "book3-ch13",
    page: "La Cité antique, 1864/Livre III/Chapitre XIII",
    headFr: "Chapitre XIII — Le patriotisme. L’exil",
    headEn: "Chapter XIII — Patriotism and Exile",
  },
  {
    slug: "book3-ch14",
    page: "La Cité antique, 1864/Livre III/Chapitre XIV",
    headFr: "Chapitre XIV — De l’esprit municipal",
    headEn: "Chapter XIV — The Municipal Spirit",
  },
  {
    slug: "book3-ch15",
    page: "La Cité antique, 1864/Livre III/Chapitre XV",
    headFr: "Chapitre XV — Le droit des gens ; la guerre ; le traité de paix ; l’alliance des dieux",
    headEn: "Chapter XV — Relations Between Cities; War; the Treaty of Peace; the Alliance of the Gods",
  },
  {
    slug: "book3-ch16",
    page: "La Cité antique, 1864/Livre III/Chapitre XVI",
    headFr: "Chapitre XVI — Le Romain ; l’Athénien",
    headEn: "Chapter XVI — The Roman and the Athenian",
  },
  {
    slug: "book3-ch17",
    page: "La Cité antique, 1864/Livre III/Chapitre XVII",
    headFr: "Chapitre XVII — Les anciens ignoraient la liberté",
    headEn: "Chapter XVII — The Ancients Knew Nothing of Individual Liberty",
  },
  {
    slug: "book4-ch1",
    page: "La Cité antique, 1864/Livre IV/Chapitre I",
    headFr: "Chapitre I — Patriciens et clients",
    headEn: "Chapter I — Patricians and Clients",
  },
  {
    slug: "book4-ch2",
    page: "La Cité antique, 1864/Livre IV/Chapitre II",
    headFr: "Chapitre II — Les plébéiens",
    headEn: "Chapter II — The Plebeians",
  },
  {
    slug: "book4-ch3",
    page: "La Cité antique, 1864/Livre IV/Chapitre III",
    headFr: "Chapitre III — Première révolution",
    headEn: "Chapter III — First Revolution",
    subheads: {
      "1": ["1° L’autorité politique est enlevée aux rois", "1. Political Authority Is Taken Away from the Kings"],
      "2": ["2° Histoire de cette révolution à Sparte", "2. History of This Revolution at Sparta"],
      "3": ["3° Même révolution à Athènes", "3. The Same Revolution at Athens"],
      "4": ["4° Même révolution à Rome", "4. The Same Revolution at Rome"],
    },
  },
  {
    slug: "book4-ch4",
    page: "La Cité antique, 1864/Livre IV/Chapitre IV",
    headFr: "Chapitre IV — L’aristocratie gouverne les cités",
    headEn: "Chapter IV — The Aristocracy Governs the Cities",
  },
  {
    slug: "book4-ch5",
    page: "La Cité antique, 1864/Livre IV/Chapitre V",
    headFr: "Chapitre V — Changements dans la constitution de la famille ; le droit d’aînesse disparaît ; la gens se démembre",
    headEn: "Chapter V — Changes in the Constitution of the Family; Primogeniture Disappears; the Gens Breaks Up",
  },
  {
    slug: "book4-ch6",
    page: "La Cité antique, 1864/Livre IV/Chapitre VI",
    headFr: "Chapitre VI — Les clients s’affranchissent",
    headEn: "Chapter VI — The Clients Free Themselves",
    subheads: {
      "1": ["1° Ce que c’était d’abord que la clientèle et comment elle s’est transformée", "1. What Clientage Originally Was and How It Changed"],
      "2": ["2° La clientèle disparaît à Athènes : œuvre de Solon", "2. Clientage Disappears at Athens: The Work of Solon"],
      "3": ["3° Transformation de la clientèle à Rome", "3. Transformation of Clientage at Rome"],
    },
  },
  {
    slug: "book4-ch7",
    page: "La Cité antique, 1864/Livre IV/Chapitre VII",
    headFr: "Chapitre VII — La plèbe entre dans la cité",
    headEn: "Chapter VII — The Plebs Enters the City",
    subheads: {
      "1": ["1° Histoire générale de cette révolution", "1. General History of This Revolution"],
      "2": ["2° Histoire de cette révolution à Athènes", "2. History of This Revolution at Athens"],
      "3": ["3° Histoire de cette révolution à Rome", "3. History of This Revolution at Rome"],
    },
  },
  {
    slug: "book4-ch8",
    page: "La Cité antique, 1864/Livre IV/Chapitre VIII",
    headFr: "Chapitre VIII — Changements dans le droit privé ; le code des Douze-Tables ; le code de Solon",
    headEn: "Chapter VIII — Changes in Private Law; the Code of the Twelve Tables; the Code of Solon",
  },
  {
    slug: "book4-ch9",
    page: "La Cité antique, 1864/Livre IV/Chapitre IX",
    headFr: "Chapitre IX — Nouveau principe de gouvernement ; l’intérêt public et le suffrage",
    headEn: "Chapter IX — A New Principle of Government: Public Interest and Suffrage",
  },
  {
    slug: "book4-ch10",
    page: "La Cité antique, 1864/Livre IV/Chapitre X",
    headFr: "Chapitre X — Une aristocratie de richesse essaie de se constituer ; établissement de la démocratie",
    headEn: "Chapter X — An Aristocracy of Wealth Tries to Establish Itself; Rise of Democracy",
  },
  {
    slug: "book4-ch11",
    page: "La Cité antique, 1864/Livre IV/Chapitre XI",
    headFr: "Chapitre XI — Règles du gouvernement démocratique ; exemple de la démocratie athénienne",
    headEn: "Chapter XI — Rules of Democratic Government: The Example of Athenian Democracy",
  },
  {
    slug: "book4-ch12",
    page: "La Cité antique, 1864/Livre IV/Chapitre XII",
    headFr: "Chapitre XII — Riches et pauvres ; la démocratie périt ; les tyrans populaires",
    headEn: "Chapter XII — Rich and Poor; Democracy Perishes; Popular Tyrants",
  },
  {
    slug: "book4-ch13",
    page: "La Cité antique, 1864/Livre IV/Chapitre XIII",
    headFr: "Chapitre XIII — Révolutions de Sparte",
    headEn: "Chapter XIII — Revolutions of Sparta",
  },
  {
    slug: "book5-ch1",
    page: "La Cité antique, 1864/Livre V/Chapitre I",
    headFr: "Chapitre I — Nouvelles croyances ; la philosophie change les règles de la politique",
    headEn: "Chapter I — New Beliefs: Philosophy Changes the Rules of Politics",
  },
  {
    slug: "book5-ch2",
    page: "La Cité antique, 1864/Livre V/Chapitre II",
    headFr: "Chapitre II — La conquête romaine",
    headEn: "Chapter II — The Roman Conquest",
    subheads: {
      "1": ["1° Quelques mots sur les origines et la population de Rome", "1. A Few Words on the Origins and Population of Rome"],
      "2": ["2° Premiers agrandissements de Rome (753–350 avant Jésus-Christ)", "2. First Expansions of Rome (753–350 BCE)"],
      "3": ["3° Comment Rome a acquis l’empire (350–140 avant Jésus-Christ)", "3. How Rome Acquired Empire (350–140 BCE)"],
      "4": ["4° Rome détruit partout le régime municipal", "4. Rome Destroys the Municipal Regime Everywhere"],
      "5": ["5° Les peuples soumis entrent successivement dans la cité romaine", "5. The Conquered Peoples Successively Enter the Roman City"],
    },
  },
  {
    slug: "book5-ch3",
    page: "La Cité antique, 1864/Livre V/Chapitre III",
    headFr: "Chapitre III — Le christianisme change les conditions du gouvernement",
    headEn: "Chapter III — Christianity Changes the Conditions of Government",
  },
];

const DATA = join(import.meta.dir, "..", "data");
const CACHE = join(import.meta.dir, "..", "..", "..", "..", "..", ".cache", "sources", "fustel");
const cleanSpaces = (text: string): string =>
  text.replace(/[\u00a0\u2007\u2009\u202f]/gu, " ").replace(/\s+/gu, " ").trim();

await mkdir(join(DATA, "fr"), { recursive: true });
await mkdir(join(DATA, "notes"), { recursive: true });
await mkdir(CACHE, { recursive: true });

const filter = new Set(process.argv.slice(2));
const selected = filter.size ? CHAPTERS.filter((c) => filter.has(c.slug)) : CHAPTERS;

for (const ch of selected) {
  const cachePath = join(CACHE, `${ch.slug}.json`);
  let rawJson: string;
  if (existsSync(cachePath)) {
    rawJson = await Bun.file(cachePath).text();
  } else {
    const url = `https://fr.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(ch.page)}&prop=text|revid&disablelimitreport=1&format=json`;
    let resp: Response;
    for (let attempt = 1; ; attempt++) {
      await Bun.sleep(500);
      resp = await fetch(url, { headers: { "User-Agent": "ClassicsReader/1.0 (fustel; build-time import)" } });
      if (resp.ok) break;
      if (attempt >= 5) throw new Error(`${ch.page}: HTTP ${resp.status}`);
      await Bun.sleep(attempt * 2000);
    }
    rawJson = await resp.text();
    await Bun.write(cachePath, rawJson);
  }
  const json = JSON.parse(rawJson) as { parse: { revid: number; text: { "*": string } } };
  const html = json.parse.text["*"];
  const $ = load(html);

  const pageNums = [...$(".prp-pages-output .pagenum")].map((e) => $(e).attr("id")).filter(Boolean);
  const pageSpan = pageNums.length ? `${pageNums[0]}–${pageNums.at(-1)}` : $("#ws-data .ws-pages").text().trim();

  const rawNotes = new Map<string, string>();
  $("ol.references li").each((i, el) => {
    const id = String(i + 1);
    const noteText = cleanSpaces($(el).find(".reference-text").text());
    rawNotes.set(id, noteText);
  });

  const out = $(".prp-pages-output");
  out.find(".ws-noexport, style, .pagenum, hr").remove();
  const lines: string[] = [`H\th-1\t${ch.headFr}\t${ch.headEn}`];
  const seenRefs: string[] = [];
  const anchors: string[] = [];
  let par = 0;
  let sub = 0;

  const pushParagraph = ($el: ReturnType<typeof $>, isPoem = false) => {
    if (isPoem) $el.find("br").replaceWith(" / ");
    const rawWithRefs = cleanSpaces($el.text());
    const refs: string[] = [];
    $el.find("sup.reference").each((__, sup) => {
      const m = /\[(\d+)\]/u.exec($(sup).text());
      if (!m) throw new Error(`${ch.slug}: unexpected sup.reference ${$(sup).text()}`);
      refs.push(m[1]!);
      seenRefs.push(m[1]!);
      $(sup).remove();
    });
    let text = cleanSpaces($el.text());
    // Wikisource level-3 proofread dropped "ruine" across the p. 472/473 page break of V.1.24.
    if (ch.slug === "book5-ch1") {
      text = text.replace("tendaient comme elles à la du vieux régime municipal", "tendaient comme elles à la ruine du vieux régime municipal");
    }
    if (!text) return;
    par++;
    lines.push(refs.length ? `P\t${par}\t${text}\t${refs.join(",")}` : `P\t${par}\t${text}`);
    for (const m of rawWithRefs.matchAll(/\[(\d+)\]/gu)) {
      const idx = m.index!;
      const before = rawWithRefs.slice(Math.max(0, idx - 60), idx);
      const after = rawWithRefs.slice(idx + m[0].length, idx + m[0].length + 25);
      anchors.push(`p${par} [${m[1]}]: …${before}<<${m[1]}>>${after}…`);
    }
  };

  out.children().each((_, el) => {
    const tag = el.tagName;
    if (tag === "h5") {
      const txt = cleanSpaces($(el).text());
      const m = /^(\d+)/u.exec(txt);
      const spec = m && ch.subheads?.[m[1]!];
      if (!spec) throw new Error(`${ch.slug}: unmapped <h5> ${JSON.stringify(txt)}`);
      sub++;
      lines.push(`H\th-${sub + 1}\t${spec[0]}\t${spec[1]}`);
      return;
    }
    if (tag === "table") {
      const rows = $(el).find("tr").toArray()
        .map((tr) => $(tr).find("td").toArray().map((td) => cleanSpaces($(td).text())).filter(Boolean).join(" ; "))
        .filter(Boolean);
      if (rows.length) {
        par++;
        lines.push(`P\t${par}\t${rows.join(" — ")}`);
      }
      return;
    }
    if (tag === "div") {
      if ($(el).hasClass("alinea")) {
        pushParagraph($(el).clone(), false);
      } else if ($(el).find(".poem").length) {
        pushParagraph($(el).find(".poem").first().clone(), true);
      }
      return;
    }
    if (tag !== "p") return;
    pushParagraph($(el).clone(), false);
  });

  if (seenRefs.length !== rawNotes.size) {
    throw new Error(`${ch.slug}: found ${seenRefs.length} inline refs vs ${rawNotes.size} footnotes`);
  }
  for (let i = 1; i <= rawNotes.size; i++) {
    if (seenRefs[i - 1] !== String(i)) {
      throw new Error(`${ch.slug}: footnote order mismatch at ${i} (got ${seenRefs[i - 1]})`);
    }
  }

  const frTsv = lines.join("\n") + "\n";
  const frPath = join(DATA, "fr", `${ch.slug}.tsv`);
  await Bun.write(frPath, frTsv);

  if (rawNotes.size > 0) {
    const noteLines = [...rawNotes.entries()].map(([id, fr]) => `${id}\t${fr}`);
    await Bun.write(join(CACHE, `${ch.slug}.notes-fr.tsv`), noteLines.join("\n") + "\n");
    await Bun.write(join(CACHE, `${ch.slug}.anchors.txt`), anchors.join("\n") + "\n");
  }

  console.log(`${ch.slug}: revid=${json.parse.revid}, pp. ${pageSpan}, ${par} pars, ${sub} subheads, ${rawNotes.size} notes, SHA=${sha256(frTsv)}`);
}
