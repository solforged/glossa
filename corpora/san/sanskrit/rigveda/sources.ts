// Pinned sources of the Rigveda collection, under .cache/sources/sanskrit/rigveda/.
//
// 1. Morphological annotation, lemmas & English dictionary:
//    Oliver Hellwig, Digital Corpus of Sanskrit (DCS, 2010–2024), CC BY 4.0.
//    Every Rigveda hymn filename is pinned in data/dcs-hymns.tsv against this exact Git commit.
// 2. Canonical Śākala Saṃhitā verse layout, Ralph T. H. Griffith's English translation (2nd ed., 1896, public domain),
//    and hymn addressee/poet metadata:
//    VedaWeb (Cologne Center for eHumanities, University of Cologne), pinned to an exact Git commit:
//    - rigveda/info/addressees.json: CC BY 4.0
//    - rigveda/versions/aufrecht.csv (Theodor Aufrecht, 2nd ed., 1877): VedaWeb encoding CC BY-NC-SA 4.0
//    - rigveda/translations/eng/griffith.csv (Griffith 1896): VedaWeb encoding CC BY-NC-SA 4.0
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CACHE as READER_CACHE, DCS_COMMIT } from "../sources";

export const CACHE = join(READER_CACHE, "rigveda");
export const VEDAWEB_COMMIT = "d3eb8af7324338161520d2d35eae8f7e985a19a5";

export interface DcsHymnPin {
  mandala: number;
  hymn: number;
  seq: string;
  chapterId: string;
  relPath: string;
  url: string;
}

const DCS_BASE = `https://raw.githubusercontent.com/OliverHellwig/sanskrit/${DCS_COMMIT}`;
const VEDAWEB_BASE = `https://raw.githubusercontent.com/VedaWebProject/vedaweb-data/${VEDAWEB_COMMIT}/rigveda`;

const HYMNS_TSV = readFileSync(join(import.meta.dir, "data", "dcs-hymns.tsv"), "utf8");

export const DCS_HYMNS: readonly DcsHymnPin[] = HYMNS_TSV
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [m, h, seq, chapterId] = line.split("\t") as [string, string, string, string];
    const mandala = Number(m);
    const hymn = Number(h);
    const filename = `Ṛgveda-${seq}-ṚV, ${mandala}, ${hymn}-${chapterId}.conllu`;
    const dcsPath = `dcs/data/conllu/files/Ṛgveda/${filename}`;
    return {
      mandala,
      hymn,
      seq,
      chapterId,
      relPath: `dcs/${String(mandala).padStart(2, "0")}-${String(hymn).padStart(3, "0")}.conllu`,
      url: `${DCS_BASE}/${dcsPath.split("/").map(encodeURIComponent).join("/")}`,
    };
  });

export const CORE_SOURCES: Readonly<Record<string, string>> = {
  "vedaweb/aufrecht.csv": `${VEDAWEB_BASE}/versions/aufrecht.csv`,
  "vedaweb/griffith.csv": `${VEDAWEB_BASE}/translations/eng/griffith.csv`,
  "vedaweb/addressees.json": `${VEDAWEB_BASE}/info/addressees.json`,
};

export const SOURCES: Readonly<Record<string, string>> = {
  ...CORE_SOURCES,
  ...Object.fromEntries(DCS_HYMNS.map((h) => [h.relPath, h.url])),
};
