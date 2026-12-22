// The German Wiktionary extract all of the pack's readers share (data/wiktionary.jsonl): kaikki.org's German entries for
// the lemmas of every reader the registry lists for the pack, which fetch.ts of each reader exports as
// `wiktionaryKeys()` (scripts/core/fetch.ts sharedWiktionaryKeys), and for the words those entries call themselves a
// spelling or form of. The builds read it, checked against its pin, and ask it where to look a lemma up.
import { join } from "node:path";
import { kaikkiDump, keepWiktionary, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { parseEntries, scanKaikki } from "../../../scripts/core/kaikki";
import { readPinned } from "../../../scripts/core/pins";
import { fold, modernSpelling } from "../spelling";

export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl");
/** SHA-256 of the extract (updated after `READER=<id> bun run fetch --kaikki`). */
export const WIKTIONARY_SHA = "bcd645fa5ac1334ec2be8c33525f12fb14390c1b9a39cf1206f4c0ec20ca67b7";
const KAIKKI_URL = "https://kaikki.org/dictionary/German/kaikki.org-dictionary-German.jsonl";

/** The extract's text, after its bytes are checked against the pin. */
export const readWiktionary = (): Promise<string> => readPinned(WIKTIONARY, WIKTIONARY_SHA, "packs/deu/data/wiktionary.jsonl");

interface Entry {
  word: string;
  pos: string;
  senses?: { glosses?: string[]; tags?: string[] }[];
}

/** A sense that only calls its word an older or other spelling of one word it names (not of "z. B." or "fallen lassen"). */
const VARIANT_OF =
  /^(?:obsolete|archaic|dated|superseded|nonstandard|alternative) (?:spelling|form) of ([\p{L}-]+)(?=\.?$|[,;:]| \(| which | used )/iu;
/** The word an inflected form's gloss names at its end ("genitive singular of Theil", "inflection of rathen:"). */
const FORM_OF = /\bof ([\p{L}-]+)(?: \([^)]*\))?:?$/u;

/** What a sense of a Wiktionary entry says its word is. */
function senseKind({ glosses = [], tags = [] }: NonNullable<Entry["senses"]>[number]):
  { kind: "word" } | { kind: "variant" | "form"; of: string | undefined } {
  if (tags.includes("alt-of")) return { kind: "variant", of: VARIANT_OF.exec(glosses.at(-1) ?? "")?.[1] };
  if (tags.includes("form-of")) return { kind: "form", of: glosses.map((gloss) => FORM_OF.exec(gloss)?.[1]).find(Boolean) };
  return { kind: "word" };
}

/** The keys a German lemma's entries may stand under: its own and its modern spelling. */
export const spellingKeys = (key: string): string[] => {
  const modern = modernSpelling(key);
  return modern ? [key, modern] : [key];
};

/**
 * Where a German reader looks a lemma up (UdpipeReader.lookupKeys). A common word keeps its own spelling where
 * Wiktionary has it as a word in its own right. An old spelling ("Cultur"; "Werth", otherwise only a surname) yields to
 * the word in its modern spelling: the one the rules make (modernSpelling), the one the entry names ("Gränze" →
 * Grenze), or one of `more` of the reader's own. So does a form of an old spelling that the tagger left as the lemma
 * ("Theile", a plural of Theil).
 */
export async function germanLookupKeys(more: (key: string) => readonly string[] = () => []):
  Promise<(key: string, native: boolean) => string[]> {
  // Of the entries that are not proper nouns: the keys of words in their own right, and what the others name.
  const words = new Set<string>();
  const named = { variant: new Map<string, string[]>(), form: new Map<string, string[]>() };
  for (const { word, pos, senses = [] } of parseEntries<Entry>(await readWiktionary())) {
    if (pos === "name") continue;
    const key = fold(word);
    for (const sense of senses) {
      if (!sense.glosses?.length) continue;
      const said = senseKind(sense);
      if (said.kind === "word") words.add(key);
      else if (said.of) {
        const list = named[said.kind].get(key);
        if (list) list.push(fold(said.of));
        else named[said.kind].set(key, [fold(said.of)]);
      }
    }
  }
  const modern = (key: string): string[] => [...spellingKeys(key).slice(1), ...(named.variant.get(key) ?? [])];
  return (key, native) => {
    if (!native) return [key];
    const forms = named.form.get(key)?.filter((of) => !words.has(of)) ?? [];
    const candidates = [...modern(key), ...forms.flatMap(modern), ...more(key)];
    return [key, ...candidates].sort((a, b) => Number(!words.has(a)) - Number(!words.has(b)));
  };
}

/** What a reader's fetch.ts calls: checks the extract against its pin, or with `rewrite` rewrites it from kaikki.org's current dump. */
export const keepExtract = (rewrite: boolean, force: boolean): Promise<void> =>
  keepWiktionary({
    reader: "deu",
    path: WIKTIONARY,
    sha: WIKTIONARY_SHA,
    url: KAIKKI_URL,
    language: "German",
    fold,
    keys: async () => {
      const keys = await sharedWiktionaryKeys("deu");
      const named = new Set<string>();
      for await (const { senses = [] } of scanKaikki<Entry>(kaikkiDump("German"), "German", fold, keys)) {
        for (const sense of senses) {
          const said = senseKind(sense);
          if (said.kind !== "word" && said.of) for (const key of spellingKeys(fold(said.of))) named.add(key);
        }
      }
      for (const key of named) keys.add(key);
      return keys;
    },
  }, rewrite, force);
