import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FRENCH } from "../../../../packs/fra/build/reader";
import { parseConlluUnit } from "../../../../scripts/core/conllu";
import { hasReadable, readTextSync } from "../../../../scripts/core/pins";
import { parseSourceTsv, parseTsvMap } from "../../../../scripts/core/source-tsv";
import { modernKey, repairWord } from "./lib/lemmas";
import { NOTE_MARK } from "./lib/works";
import { WORK_SLUGS } from "./sources";

const DATA = join(import.meta.dir, "data");
const HAS_CONLLU = WORK_SLUGS.some((slug) => hasReadable(join(DATA, "conllu", `${slug}.conllu`)));

describe("fustel corpus integrity", () => {
  test.skipIf(!HAS_CONLLU)("every chapter aligns French TSV, CoNLL-U, English TSV, and bilingual footnotes", () => {
    for (const slug of WORK_SLUGS) {
      const source = parseSourceTsv(readFileSync(join(DATA, "fr", `${slug}.tsv`), "utf8"), `data/fr/${slug}.tsv`);
      const conllu = parseConlluUnit(readTextSync(join(DATA, "conllu", `${slug}.conllu`)), slug, FRENCH.model);
      const english = parseTsvMap(readFileSync(join(DATA, "en", `${slug}.tsv`), "utf8"), `data/en/${slug}.tsv`);

      expect(conllu).toHaveLength(source.paragraphs.length);
      expect(english.size).toBe(source.paragraphs.length);

      const notesPath = join(DATA, "notes", `${slug}.tsv`);
      const notes = existsSync(notesPath)
        ? parseTsvMap(readFileSync(notesPath, "utf8"), `data/notes/${slug}.tsv`)
        : new Map<string, string>();
      const seenNotes: string[] = [];

      for (const [i, rec] of source.paragraphs.entries()) {
        expect(conllu[i]!.text).toBe(rec.text);
        const en = english.get(String(rec.par))!;
        expect(en).toBeTruthy();
        const marked = [...en.matchAll(NOTE_MARK)].map((m) => m[1]!);
        expect(marked).toEqual(rec.noteIds);
        for (const nid of rec.noteIds) {
          const val = notes.get(nid);
          expect(val).toBeTruthy();
          const parts = val!.split("\t");
          expect(parts).toHaveLength(2);
          seenNotes.push(nid);
        }
      }
      expect(seenNotes).toHaveLength(notes.size);
    }
  });

  test("repairs 19th-century literary forms and maps 1864 spellings to modern keys", () => {
    expect(repairWord({ form: "pût", lemma: "poûvoir", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" })).toEqual({
      lemma: "pouvoir",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "fusent", lemma: "êentre", upos: "AUX", morph: "AUX Mood=Sub|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "être",
      morph: "AUX Mood=Sub|Number=Plur|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "impiété", lemma: "impiéter", upos: "VERB", morph: "VERB VerbForm=Part" })).toEqual({
      lemma: "impiété",
      morph: "NOUN Gender=Fem|Number=Sing",
    });
    expect(repairWord({ form: "bût", lemma: "être", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "boire",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "vînt", lemma: "uînt", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" })).toEqual({
      lemma: "venir",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "très-clairement", lemma: "très-clairement", upos: "ADV", morph: "ADV" })).toEqual({
      lemma: "clairement",
      morph: "ADV",
    });
    expect(repairWord({ form: "état", lemma: "êtare", upos: "AUX", morph: "AUX" })).toEqual({
      lemma: "état",
      morph: "NOUN Gender=Masc|Number=Sing",
    });
    expect(repairWord({ form: "fît", lemma: "fîre", upos: "AUX", morph: "AUX Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" })).toEqual({
      lemma: "faire",
      morph: "AUX Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "crut", lemma: "croistre", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "croire",
      morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin",
    });
    expect(repairWord({ form: "suis-nous", lemma: "suis-nous", upos: "PRON", morph: "PRON Number=Plur" })).toEqual({
      lemma: "suivre",
      morph: "VERB Mood=Imp|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin",
    });
    expect(repairWord({ form: "mundus", lemma: "mundu", upos: "X", morph: "X" })).toEqual({
      lemma: "mundus",
      morph: "NOUN Number=Sing",
    });
    expect(repairWord({ form: "Dis", lemma: "dire", upos: "VERB", morph: "VERB" })).toEqual({
      lemma: "Dis",
      morph: "X Foreign=Yes",
    });
    expect(repairWord({ form: "fussions", lemma: "fussion", upos: "AUX", morph: "AUX Mood=Ind|Number=Plur|Person=1|Tense=Imp|VerbForm=Fin" })).toEqual({
      lemma: "être",
      morph: "AUX Mood=Sub|Number=Plur|Person=1|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "appartînt", lemma: "apparter", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "appartenir",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "elel", lemma: "elel", upos: "PRON", morph: "PRON Case=Nom|Gender=Fem|Number=Sing|Person=3|PronType=Prs" })).toEqual({
      lemma: "elle",
      morph: "PRON Case=Nom|Gender=Fem|Number=Sing|Person=3|PronType=Prs",
    });
    expect(repairWord({ form: "soutînt", lemma: "souter", upos: "VERB", morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "soutenir",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(repairWord({ form: "dépendît", lemma: "dépendître", upos: "VERB", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" })).toEqual({
      lemma: "dépendre",
      morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin",
    });
    expect(modernKey("complétement")).toBe("complètement");
    expect(modernKey("avénement")).toBe("avènement");
    expect(modernKey("privilége")).toBe("privilège");
    expect(modernKey("cortége")).toBe("cortège");
    expect(modernKey("sacrilége")).toBe("sacrilège");
    expect(modernKey("collége")).toBe("collège");
    expect(modernKey("chorége")).toBe("chorège");
    expect(modernKey("stratége")).toBe("stratège");
    expect(modernKey("siége")).toBe("siège");
    expect(modernKey("emblême")).toBe("emblème");
    expect(modernKey("poëte")).toBe("poète");
    expect(modernKey("poëme")).toBe("poème");
    expect(modernKey("rhythme")).toBe("rythme");
    expect(modernKey("rhythmer")).toBe("rythmer");
  });
});
