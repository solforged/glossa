// The reader's own terms (data/glossary.jsonl): the compounds of Marx's and Engels's economics and politics that
// Wiktionary lacks, their senses of words it glosses otherwise first (Klasse, verschieden), and the people, places
// and foreign words of the prefaces.
import { join } from "node:path";
import { readGlossaryJsonl } from "../../../../scripts/core/glossary";

export const GLOSSARY = readGlossaryJsonl(join(import.meta.dir, "..", "data", "glossary.jsonl"));
