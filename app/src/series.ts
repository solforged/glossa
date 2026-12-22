import { MOVED } from "../../src/sites/registry";

// Only known divisions. A contents heading can equally well be a genre or a tetralogy,
// and a pair of numbered titles (Alcibiades I and II) need not be one work.
const numbered: Record<string, [title: string, unit?: string]> = {
  "greek/iliad": ["Iliad"],
  "greek/odyssey": ["Odyssey"],
  "greek/olympian": ["Olympian Odes", "ode"],
  "greek/pythian": ["Pythian Odes", "ode"],
  "greek/nemean": ["Nemean Odes", "ode"],
  "greek/isthmian": ["Isthmian Odes", "ode"],
  "greek/herodotus": ["Histories"],
  "greek/polybius": ["Histories"],
  "greek/library": ["Library of History"],
  "greek/alexander": ["Anabasis of Alexander"],
  "greek/thucydides": ["History of the Peloponnesian War"],
  "greek/anabasis": ["Anabasis"],
  "greek/hellenica": ["Hellenica"],
  "greek/republic": ["Republic"],
  "greek/laws": ["Laws"],
  "greek/economics": ["Economics"],
  "greek/eudemian-ethics": ["Eudemian Ethics"],
  "greek/metaphysics": ["Metaphysics"],
  "greek/nicomachean-ethics": ["Nicomachean Ethics"],
  "greek/politics": ["Politics"],
  "greek/rhetoric": ["Rhetoric"],
  "greek/discourses": ["Discourses"],
  "greek/meditations": ["Meditations"],
  "greek/true-histories": ["True Histories"],
  "greek/alexiad": ["Alexiad"],
  "latin-prose/confessions": ["Confessions"],
  "latin-prose/livy": ["Livy"],
  "latin-prose/histories": ["Histories"],
  "latin/aeneid": ["Aeneid"],
  "latin/tibullus": ["Elegies"],
  "latin/metamorphoses": ["Metamorphoses"],
  "latin/epistula": ["Epistulae Morales ad Lucilium", "letter"],
  "latin/consolation": ["Consolation"],
  "latin/summa-contra-gentiles": ["Summa contra Gentiles"],
  "italian/inferno": ["Inferno", "canto"],
  "italian/purgatorio": ["Purgatorio", "canto"],
  "italian/paradiso": ["Paradiso", "canto"],
  "italian/discorsi": ["Discorsi"],
  "spanish/cantar": ["Cantar de mio Cid", "part"],
  "nibelungen/adventure": ["Nibelungenlied", "adventure"],
  "nibelungen/parzival": ["Parzival"],
  "chinese/analects": ["Analects"],
  "sanskrit/bhagavad-gita": ["Bhagavadgītā", "chapter"],
  "sanskrit/mandala": ["Ṛgveda", "maṇḍala"],
  "sanskrit/chandogya": ["Chāndogya Upaniṣad", "chapter"],
  "sanskrit/meghaduta": ["Meghadūta", "part"],
  "sanskrit/kumarasambhava": ["Kumārasaṃbhava", "canto"],
  "sanskrit/rtusamhara": ["Ṛtusaṃhāra", "canto"],
  "sanskrit/buddhacarita": ["Buddhacarita", "canto"],
  "sanskrit/saundarananda": ["Saundarananda", "canto"],
  "sanskrit/kiratarjuniya": ["Kirātārjunīya", "canto"],
  "sanskrit/mulamadhyamakakarika": ["Mūlamadhyamakakārikā", "chapter"],
  "persian/section": ["Rostam and Sohrab", "section"],
  "arabic/discussion": ["Muqaddimah", "discussion"],
  "arabic/futuh": ["Futūḥ Miṣr", "section"],
  "klyuchevsky/lecture": ["A Course of Russian History", "lecture"],
  "french-scholarship/ruine": ["La Ruine du monde antique", "chapter"],
  "gcr/preussischer-stil": ["Der preußische Stil", "chapter"],
  "gcr/drittes-reich": ["Das dritte Reich", "chapter"],
  "gcr/abenteuerliches-herz": ["Das abenteuerliche Herz (2. Fassung)", "part"],
  "gcr/abenteuerliches-herz-1f": ["Das abenteuerliche Herz (1. Fassung)", "part"],
  "russian-radicals/geroi-i-tolpa": ["Герои и толпа", "part"],
  "russian-radicals/tektology": ["Tektology", "chapter"],
};

const institutions = ["gaule-romaine", "invasion", "monarchie", "alleu", "feodal", "royaute"];

/** Labels a division, never infers which divisions are available. Several chapters can share one volume. */
export function seriesFor(readerId: string, slug: string): { title: string; part: string; unit: string } | undefined {
  const reader = MOVED[readerId]?.reader ?? readerId;
  if (reader === "french-history") {
    const tome = /^michelet-t(\d+)-/.exec(slug);
    if (tome) return { title: "Histoire de France", part: tome[1]!, unit: "volume" };
  }
  if (reader === "french-scholarship") {
    const volume = institutions.findIndex(prefix => slug.startsWith(`${prefix}-`));
    if (volume >= 0) return { title: "Histoire des institutions politiques de l’ancienne France", part: String(volume + 1), unit: "volume" };
    const chapter = /^book(\d+)-ch(\d+)$/.exec(slug);
    if (chapter) return { title: "La Cité antique", part: `${chapter[1]}.${chapter[2]}`, unit: "chapter" };
  }
  if (reader === "chinese" && /^mencius-\d+[ab]$/.test(slug)) {
    return { title: "Mencius", part: slug.slice(8).toUpperCase(), unit: "part" };
  }
  const compound = /^(odes|ramayana|mahabharata|ifada|meyer)-(\d+)-(\d+)$/.exec(slug);
  if (compound) {
    const part = `${compound[2]}.${compound[3]}`;
    switch (`${reader}/${compound[1]}`) {
      case "latin/odes": return { title: "Odes", part, unit: "ode" };
      case "sanskrit/ramayana": return { title: "Rāmāyaṇa", part, unit: "canto" };
      case "sanskrit/mahabharata": return { title: "Mahābhārata", part, unit: "chapter" };
      case "arabic/ifada": return { title: "Kitāb al-Ifāda wa-l-iʿtibār", part, unit: "chapter" };
      case "altertum/meyer": return { title: "Geschichte des alten Aegyptens", part, unit: "chapter" };
    }
  }
  const match = /^(.+)-(\d+)$/.exec(slug);
  if (!match) return undefined;
  const work = numbered[`${reader}/${match[1]}`];
  if (work) return { title: work[0], part: match[2]!, unit: work[1] ?? "book" };
}
