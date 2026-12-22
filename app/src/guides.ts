// Reading guides: paths through passages in several texts, listed in the library and followed in the reader.
import { formatCite } from "../../src/lib/cite";
import type { CatalogReader } from "../../src/lib/pack-codec";
import { esc } from "./render";
import { isWorkInstalled, readStorage, workHash, writeStorage } from "./state";

/** One passage of a guide. `why` is a sentence on what it adds to the path, shown beside the text. */
export interface GuideStop { reader: string; slug: string; cite: string; label: string; why: string }

export interface Guide { id: string; title: string; intro: string; passages: readonly GuideStop[] }

export const guides: readonly Guide[] = [
  {
    id: "house-of-wisdom",
    title: "House of Wisdom",
    intro: "Arabic and Persian prose on translation, philosophy, mathematics and history.",
    passages: [
      { reader: "arabic", slug: "hunayn", cite: "3.5", label: "Ḥunayn ibn Isḥāq on translating Galen",
        why: "Translation comes first: Ḥunayn put this book of Galen’s into Syriac at about twenty from a gappy Greek copy, then at forty corrected it from several." },
      { reader: "arabic", slug: "kindi", cite: "102.1", label: "Al-Kindī on the debt to earlier thinkers",
        why: "Why learn from other languages at all: no one lifetime reaches the truth, al-Kindī argues, so thanks are due even to those who found only part of it." },
      { reader: "persian", slug: "daneshnama", cite: "5.1", label: "Ibn Sīnā on conception and assent",
        why: "Philosophy in Persian: Ibn Sīnā opens his logic with the two ways of knowing, explaining each and then giving its Arabic name." },
      { reader: "arabic", slug: "tafhim", cite: "6", label: "Al-Bīrūnī’s definition of a line",
        why: "Mathematics by question and answer: a line is where a surface ends, and al-Bīrūnī has you see one between oil and water, or at the edge of a shadow." },
      { reader: "persian", slug: "tafhim", cite: "6", label: "Al-Bīrūnī’s definition of a line",
        why: "The book also exists in Persian: the same flask of oil and water and the same shadow return, so the two vocabularies can be set side by side." },
      { reader: "arabic", slug: "medina", cite: "2.1", label: "The Medina pact",
        why: "From science to history, beginning with a document: the pact makes the believers of Quraysh and Yathrib and those who joined them one community." },
      { reader: "arabic", slug: "tabari", cite: "352.2", label: "Al-Ṭabarī: the Kūfans’ letters to al-Ḥusayn",
        why: "How al-Ṭabarī builds history: a chain of named reporters, then the document itself, here the first letter urging al-Ḥusayn to come to Kūfa." },
      { reader: "persian", slug: "hasanak", cite: "28.2", label: "Bayhaqī: the hanging of Ḥasanak",
        why: "Persian history told close up: Bayhaqī follows Ḥasanak to the gallows, down to how he tied his trouser cord before stripping, while the crowd weeps." },
    ],
  },
  {
    id: "alchemists-bookshelf",
    title: "The Alchemist’s Bookshelf",
    intro: "Latin texts on alchemy, religion and philosophy, with commentary and parallel passages.",
    passages: [
      { reader: "latin", slug: "emerald-tablet", cite: "2", label: "The Emerald Tablet: above and below",
        why: "Begin with the tablet’s famous sentence on what is below and what is above; the next stop is a commentary on these very words." },
      { reader: "latin", slug: "hortulanus-ii", cite: "2.1", label: "Hortulanus on the Emerald Tablet",
        why: "Hortulanus reads that sentence as a matter of the workshop: above and below are the two parts of the stone, one that rises and one that stays." },
      { reader: "latin", slug: "pseudo-geber-de-fusione", cite: "93.5", label: "Pseudo-Geber on the glow of metals before melting",
        why: "From riddles to the furnace: Pseudo-Geber sorts metals by their glow before they melt, dark for soft, bright red for perfect, white for hard." },
      { reader: "latin", slug: "asclepius-23-24", cite: "24.3", label: "Asclepius: the lament for Egypt",
        why: "Hermes as prophet: Egypt is the image of heaven and the temple of the world, he says, and a day will come when the gods leave it." },
      { reader: "latin", slug: "augustine-civ-8-23", cite: "8.23.3", label: "Augustine’s reply to Hermes",
        why: "Augustine quotes that prophecy and turns it: Hermes foresaw Christianity overthrowing man-made gods, he says, and grieved over it." },
      { reader: "latin", slug: "speculum-alchemiae", cite: "6.1", label: "The Mirror of Alchemy: the colors of the stone",
        why: "Back to the work: the Mirror explains why the stone has so many names, one for each color it takes while it is cooked." },
      { reader: "latin", slug: "liber-de-causis", cite: "1.1", label: "The Book of Causes: primary and secondary causes",
        why: "A turn to philosophy: the book’s first proposition ranks causes, the first acting on an effect more strongly than the second that follows it." },
      { reader: "latin", slug: "consolation-3", cite: "3.m9.1", label: "Boethius: hymn to the creator",
        why: "The first cause addressed in verse: before seeking the highest good, Philosophy prays to a creator who shapes the world from patterns in his own mind." },
      { reader: "latin", slug: "rupescissa-quinta-essentia", cite: "1.2.27", label: "John of Rupescissa on the quintessence of wine",
        why: "The shelf ends with something you can make: a heaven-like fifth essence, drawn by human skill from wine and called burning water and water of life." },
    ],
  },
  {
    id: "egypt",
    title: "Egypt in Greek, Arabic and German",
    intro: "Accounts of the Nile flood, the pyramids at Giza and the districts of Alexandria. Meyer compares Manetho’s account of the Hyksos with Egyptian records.",
    passages: [
      { reader: "greek", slug: "herodotus-2", cite: "2.19.1", label: "Herodotus on the annual flooding of the Nile",
        why: "The puzzle that opens the path: Herodotus asks why the Nile rises for a hundred days from midsummer, and finds no one in Egypt who can tell him." },
      { reader: "arabic", slug: "futuh-35", cite: "6", label: "Ibn ʿAbd al-Ḥakam: ʿUmar’s letter to the Nile",
        why: "Another answer to the flood: the river will not rise, ʿAmr refuses a human sacrifice and throws in the caliph’s letter, and it rises overnight." },
      { reader: "greek", slug: "library-1", cite: "1.63.2", label: "Diodorus on the Great Pyramid",
        why: "From the river to the monuments: Diodorus gives the largest pyramid to a king Chemmis, and says it was raised with mounds, cranes not yet invented." },
      { reader: "arabic", slug: "ifada-1-4", cite: "5", label: "ʿAbd al-Laṭīf on the three pyramids at Giza",
        why: "An observer on the spot around 1200: ʿAbd al-Laṭīf describes the three pyramids himself, and has a climber measure a summit with his turban." },
      { reader: "greek", slug: "geography-17-1", cite: "17.1.8", label: "Strabo on the layout of Alexandria",
        why: "Down to the coast: Strabo lays out Alexandria, shaped like a military cloak between sea and lake, its two great avenues crossing at right angles." },
      { reader: "greek", slug: "against-flaccus", cite: "55", label: "Philo on the displacement of Alexandria’s Jews",
        why: "The same city a few decades later: of its five lettered districts, a mob drives the Jews from four and crams them into part of one." },
      { reader: "greek", slug: "against-apion-1", cite: "1.75", label: "Josephus quoting Manetho on the Hyksos",
        why: "An Egyptian historian at second hand: Josephus copies out Manetho’s story of invaders from the east and reads it as the early history of the Jews." },
      { reader: "altertum", slug: "meyer-2-6", cite: "m206.3", label: "Eduard Meyer: did the Hyksos rule all of Egypt?",
        why: "A modern historian tests that story: Meyer sets Manetho against Egyptian inscriptions and concludes that the Hyksos held only Lower Egypt." },
      { reader: "greek", slug: "plutarch-isis-and-osiris", cite: "14", label: "Plutarch: Isis searches for Osiris",
        why: "The path ends in myth: Isis puts on mourning and wanders, asking everyone, even children, about the chest that holds Osiris." },
    ],
  },
  {
    id: "gospel-of-mark",
    title: "Gospel of Mark",
    intro: "In Mark 1:16–20, Jesus calls two pairs of brothers to follow him by the Sea of Galilee.",
    passages: [
      { reader: "greek-bible", slug: "mark", cite: "1.16", label: "Tischendorf’s New Testament",
        why: "Start from the Greek: Simon and Andrew are casting, ἀμφιβάλλοντας, with no word for what, and are called to be ἁλεεῖς ἀνθρώπων, fishers of men." },
      { reader: "vulgate", slug: "mark", cite: "1.16", label: "Vulgate",
        why: "The Latin says what they cast, mittentes retia, nets, and keeps one word for the trade and the calling: piscatores, then piscatores hominum." },
      { reader: "gothic", slug: "mark", cite: "1.16", label: "Codex Argenteus",
        why: "Gothic changes words: the brothers are fiskjans, fishers, but become nutans manne, catchers of men, and are addressed as two with the dual igqis." },
      { reader: "oldenglish", slug: "mark", cite: "1.16", label: "West Saxon Gospels",
        why: "Old English drops the fishing at the call: the brothers are to be sawla onfonde, takers of souls. It too says ‘you two’, inc and gyt." },
      { reader: "slavonic", slug: "mark", cite: "1.16", label: "Codex Marianus",
        why: "The Slavonic keeps the pair in view with its dual: придѣта, ‘come, you two’, and they are to be ловъца, two catchers, of men." },
    ],
  },
];

/** A few works per language that a newcomer to it can start with, and why. */
export const startingPoints: Readonly<Record<string, readonly { reader: string; slug: string; why: string }[]>> = {
  akk: [{ reader: "akkadian", slug: "cyrus-cylinder", why: "A short text, told in order, of an event the Bible also knows." }],
  ang: [
    { reader: "oldenglish", slug: "apollonius-of-tyre", why: "A romance told in plain prose." },
    { reader: "oldenglish", slug: "mark", why: "A story you may already know, in simple sentences." },
  ],
  ara: [
    { reader: "arabic", slug: "futuh-35", why: "A few short narratives about the Nile." },
    { reader: "arabic", slug: "medina", why: "Short clauses that repeat their key words." },
  ],
  chu: [{ reader: "slavonic", slug: "mark", why: "The shortest Gospel, and a story you may already know." }],
  deu: [{ reader: "german", slug: "faust-1", why: "A play, in short lines of dialogue." }],
  egy: [{ reader: "egyptian", slug: "shipwrecked-sailor", why: "A short tale in short sentences that repeat their words." }],
  fas: [{ reader: "persian", slug: "section-2", why: "The story proper begins here, with Rostam’s hunt and the theft of his horse." }],
  fra: [{ reader: "french-scholarship", slug: "introduction", why: "Clear, orderly prose in a short opening chapter." }],
  fro: [{ reader: "oldfrench", slug: "roland", why: "Verse of short, plain clauses, in a story told one step at a time." }],
  gmh: [{ reader: "nibelungen", slug: "adventure-1", why: "The short opening adventure." }],
  cop: [
    { reader: "coptic", slug: "thomas", why: "Short sayings, many of them familiar from the Gospels." },
    { reader: "coptic", slug: "mark", why: "The shortest Gospel, and a story you may already know." },
  ],
  got: [{ reader: "gothic", slug: "mark", why: "The shortest Gospel, and a story you may already know." }],
  grc: [
    { reader: "greek-bible", slug: "mark", why: "Plain Koine Greek and a familiar story." },
    { reader: "greek", slug: "eratosthenes", why: "A law-court speech, a usual first taste of Attic prose." },
  ],
  hbo: [
    { reader: "tanakh", slug: "genesis", why: "The usual first Hebrew: short, repeated sentences." },
    { reader: "tanakh", slug: "ruth", why: "A whole story in four short chapters." },
  ],
  ita: [
    { reader: "italian", slug: "principe", why: "Direct prose in short chapters." },
    { reader: "italian", slug: "inferno-1", why: "The first canto of the Comedy." },
  ],
  lat: [
    { reader: "latin", slug: "gallic-war-1", why: "Straightforward narrative, a usual first author." },
    { reader: "vulgate", slug: "mark", why: "Simple sentences and a familiar story." },
    { reader: "latin-prose", slug: "livy-1", why: "The founding of Rome, in stories told one at a time." },
  ],
  lzh: [{ reader: "chinese", slug: "analects-1", why: "Short sayings, each complete in itself." }],
  non: [{ reader: "edda", slug: "gylfaginning", why: "The tales of the gods, told in prose." }],
  osp: [{ reader: "spanish", slug: "cantar-1", why: "The beginning of the poem." }],
  pli: [{ reader: "pali", slug: "dhammapada", why: "Short verses that repeat their words." }],
  rus: [{ reader: "klyuchevsky", slug: "lecture-1", why: "A lecture, written to be followed by ear." }],
  san: [
    { reader: "sanskrit", slug: "hitopadesa-0", why: "The opening of a book of fables long used to teach Sanskrit." },
    { reader: "sanskrit", slug: "ramayana-1-1", why: "Epic verse in a plain style." },
  ],
};

const stopHash = (guide: Guide, stop: GuideStop): string =>
  `${workHash(stop.reader, stop.slug, stop.cite)}&guide=${encodeURIComponent(guide.id)}`;

const stopKey = (stop: GuideStop): string => `${stop.reader}/${stop.slug}/${stop.cite}`;

/** Kept per device, like the reading place. */
function visitedStops(guide: Guide): Set<string> {
  const saved = readStorage(`guide-${guide.id}`);
  return new Set(saved ? JSON.parse(saved) as string[] : []);
}

/**
 * In the reader, a work opened from a guide (`&guide=<id>`) gets a strip in the top bar: which stop it is, why it
 * is here, the stops either side and the way back. Being there marks the stop visited.
 */
export function mountGuideStrip(root: HTMLElement, readerId: string, slug: string): () => void {
  const id = new URLSearchParams(location.hash.split("?")[1]).get("guide");
  const guide = guides.find((g) => g.id === id);
  const at = guide ? guide.passages.findIndex((p) => p.reader === readerId && p.slug === slug) : -1;
  if (!guide || at < 0) return () => {};
  const stop = guide.passages[at]!;
  writeStorage(`guide-${guide.id}`, JSON.stringify([...visitedStops(guide).add(stopKey(stop))]));

  const step = (to: number, rel: "prev" | "next", label: string) => {
    const other = guide.passages[to];
    return other
      ? `<a href="${esc(stopHash(guide, other))}" rel="${rel}" title="${esc(other.label)}">${label}</a>`
      : `<span aria-disabled="true">${label}</span>`;
  };
  const strip = document.createElement("nav");
  strip.className = "guide-strip no-print";
  strip.setAttribute("aria-label", "Reading guide");
  strip.innerHTML = `<div class="guide-strip-line">
      <a class="guide-strip-title" href="#/?view=guides&amp;guide=${esc(encodeURIComponent(guide.id))}">${esc(guide.title)}</a>
      <span class="guide-strip-steps">
        ${step(at - 1, "prev", `← <span class="guide-strip-word">Previous</span>`)}
        <span class="guide-strip-count">Stop ${at + 1} of ${guide.passages.length}</span>
        ${step(at + 1, "next", `<span class="guide-strip-word">Next</span> →`)}
      </span>
    </div>
    <p class="guide-strip-why">${esc(stop.why)}</p>`;
  root.querySelector(".topbar")!.append(strip);
  const height = new ResizeObserver(() => document.documentElement.style.setProperty("--guide-h", `${strip.offsetHeight}px`));
  height.observe(strip);
  return () => {
    height.disconnect();
    document.documentElement.style.removeProperty("--guide-h");
    strip.remove();
  };
}

/** The library's Reading guides view: each guide's stops, those visited, and where to go on. */
export function guidePageHtml(readers: readonly CatalogReader[], offline: boolean, selected: string | null): string {
  const items = guides.map((guide) => {
    const visited = visitedStops(guide);
    const stops = guide.passages.flatMap((stop, i) => {
      const reader = readers.find((r) => r.id === stop.reader);
      const work = reader?.works.find((w) => w.slug === stop.slug);
      if (!reader || !work || (offline && !isWorkInstalled(stop.reader, stop.slug))) return [];
      return [{ stop, number: i + 1, seen: visited.has(stopKey(stop)), language: reader.language, cite: formatCite(work, stop.cite) }];
    });
    if (!stops.length) return "";
    const seen = stops.filter((s) => s.seen).length;
    const next = stops.find((s) => !s.seen);
    const offer = !seen ? "Start" : next ? `Go on to stop ${next.number}` : "Start again";
    return `<details class="guide" data-guide="${esc(guide.id)}"${!selected || selected === guide.id ? " open" : ""}>
      <summary><h2>${esc(guide.title)}</h2><small>${stops.length} passage${stops.length === 1 ? "" : "s"}${seen ? ` · ${seen} visited` : ""}</small></summary>
      <p>${esc(guide.intro)}</p>
      <a class="guide-go" href="${esc(stopHash(guide, (next ?? stops[0]!).stop))}">${offer} →</a>
      <ol>${stops.map((s) => `<li value="${s.number}"${s.seen ? ' class="is-visited"' : ""}><a class="directory-link" href="${esc(stopHash(guide, s.stop))}">
        <span>${esc(s.stop.label)}</span><small>${esc(s.language)} <bdi>${esc(s.cite)}</bdi>${s.seen ? " · Visited" : ""}</small>
      </a></li>`).join("")}</ol>
    </details>`;
  }).join("");
  return items ? `<div class="guide-index">${items}</div>` : `<p class="muted">No reading guides for these texts.</p>`;
}
