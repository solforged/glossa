import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { cacheDir } from "../../../../../scripts/core/fetch";
import { alignFaust1, FAUST1_SCENES, parseFaust1German, parseFaust1Taylor } from "./faust1";

const DE_XML = join(cacheDir("german"), "goethe-faust-1-de.xml");
const EN_TXT = join(cacheDir("german"), "goethe-faust-1-taylor.txt");
const HAS_CACHE = existsSync(DE_XML) && existsSync(EN_TXT);

describe("Goethe Faust I parser & Bayard Taylor alignment", () => {
  test.skipIf(!HAS_CACHE)("parses all 28 scenes with exact canonical Weimar line numbers 1–4612", async () => {
    const deScenes = parseFaust1German(await Bun.file(DE_XML).text());
    expect(deScenes).toHaveLength(28);
    expect(deScenes.map((s) => s.meta.id)).toEqual(FAUST1_SCENES.map((s) => s.id));

    const byLine = new Map<number, string[]>();
    for (const sc of deScenes) {
      for (const turn of sc.turns) {
        for (const it of turn.items) {
          if (it.kind !== "verse") continue;
          for (const line of it.lines) {
            const list = byLine.get(line.lineNo);
            if (list) list.push(line.text);
            else byLine.set(line.lineNo, [line.text]);
          }
        }
      }
    }
    expect(byLine.size).toBe(4612);
    for (let n = 1; n <= 4612; n++) expect(byLine.has(n)).toBe(true);

    // Famous canonical Weimar / Hamburger Ausgabe landmarks
    expect(byLine.get(1)?.[0]).toContain("Ihr naht euch wieder, schwankende Gestalten,");
    expect(byLine.get(33)?.[0]).toContain("Ihr beiden, die ihr mir so oft,");
    expect(byLine.get(243)?.[0]).toContain("Die Sonne tönt nach alter Weise");
    expect(byLine.get(299)).toEqual(["Kennst du den Faust?", "Den Doktor?", "Meinen Knecht."]);
    expect(byLine.get(317)?.[0]).toBe("Es irrt der Mensch, solang' er strebt.");
    expect(byLine.get(354)?.[0]).toContain("Habe nun, ach! Philosophie,");
    expect(byLine.get(1224)?.[0]).toContain("Im Anfang war das Wort");
    expect(byLine.get(1335)).toEqual(["Nun gut, wer bist du denn?", "Ein Teil von jener Kraft,"]);
    expect(byLine.get(1698)).toEqual(["Die Wette biet' ich!", "Topp!", "Und Schlag auf Schlag!"]);
    expect(byLine.get(1700)?.[0]).toBe("Verweile doch! du bist so schön!");
    expect(byLine.get(2049)?.[0]).toBe("Folg' nur dem alten Spruch und meiner Muhme, der Schlange,");
    expect(byLine.get(2540)?.[0]).toBe("Du mußt verstehn!");
    expect(byLine.get(2605)?.[0]).toContain("Mein schönes Fräulein");
    expect(byLine.get(2759)?.[0]).toBe("Es war ein König in Thule");
    expect(byLine.get(3374)?.[0]).toBe("Meine Ruh' ist hin,");
    expect(byLine.get(3415)?.[0]).toContain("wie hast du's mit der Religion?");
    expect(byLine.get(3587)?.[0]).toBe("Ach neige,");
    expect(byLine.get(3835)?.[0]).toContain("Besenstiele");
    expect(byLine.get(4223)?.[0]).toBe("Heute ruhen wir einmal,");
    expect(byLine.get(4399)?.[0]).toBe("Was weben die dort um den Rabenstein?");
    expect(byLine.get(4405)?.[0]).toContain("Mich faßt ein längst entwohnter Schauer,");
    expect(byLine.get(4611)).toEqual(["Sie ist gerichtet!", "Ist gerettet!", "Her zu mir!"]);
    expect(byLine.get(4612)).toEqual(["Heinrich! Heinrich!"]);
  });

  test.skipIf(!HAS_CACHE)("aligns all 28 scenes speech-for-speech with Bayard Taylor without missing or duplicate rows", async () => {
    const deXml = await Bun.file(DE_XML).text();
    const enTxt = await Bun.file(EN_TXT).text();
    const enScenes = parseFaust1Taylor(enTxt);
    expect(enScenes).toHaveLength(28);

    const plan = alignFaust1(deXml, enTxt);
    // Unique row ids across the entire play
    const ids = new Set(plan.rows.map((r) => r.id));
    expect(ids.size).toBe(plan.rows.length);

    // Every non-heading row has content on both German and English sides
    for (const row of plan.rows) {
      expect(row.de.length).toBeGreaterThan(0);
      expect(row.en.length).toBeGreaterThan(0);
    }

    // Zueignung splits into 4 eight-line stanzas (1, 9, 17, 25)
    expect(plan.rows.slice(0, 5).map((r) => r.id)).toEqual(["zueignung", "1", "9", "17", "25"]);
    // Gretchens Stube splits into 9 stanzas (eight quatrains + final 8-line stanza, lines 3374–3413)
    const stubeIdx = plan.rows.findIndex((r) => r.id === "gretchens-stube");
    expect(plan.rows.slice(stubeIdx, stubeIdx + 10).map((r) => r.id)).toEqual([
      "gretchens-stube", "3374", "3378", "3382", "3386", "3390", "3394", "3398", "3402", "3406",
    ]);
    // Spot-check aligned landmark passages across German and Bayard Taylor English
    const byId = new Map(plan.rows.map((r) => [r.id, r]));
    const firstVerseText = (id: string, side: "de" | "en") => {
      const unit = byId.get(id)?.[side].find((u) => u.kind === "stanza");
      return unit && unit.kind === "stanza" ? unit.lines[0] : undefined;
    };
    expect(firstVerseText("1", "de")).toBe("Ihr naht euch wieder, schwankende Gestalten,");
    expect(firstVerseText("1", "en")).toBe("Again ye come, ye hovering Forms! I find ye,");
    expect(firstVerseText("354", "de")).toBe("Habe nun, ach! Philosophie,");
    expect(firstVerseText("354", "en")).toBe("I’ve studied now Philosophy");
    expect(firstVerseText("2540", "de")).toBe("Du mußt verstehn!");
    expect(firstVerseText("2540", "en")).toBe("See, thus it’s done!");
    expect(firstVerseText("3374", "de")).toBe("Meine Ruh' ist hin,");
    expect(firstVerseText("3374", "en")).toBe("My peace is gone,");
    expect(firstVerseText("4611", "de")).toBe("Sie ist gerichtet!");
    expect(firstVerseText("4611", "en")).toBe("She is judged!");
    expect(firstVerseText("4611b", "de")).toBe("Ist gerettet!");
    expect(firstVerseText("4611b", "en")).toBe("She is saved!");
    expect(firstVerseText("4612", "de")).toBe("Heinrich! Heinrich!");
    expect(firstVerseText("4612", "en")).toBe("Henry! Henry!");

    // Trüber Tag. Feld. has 13 aligned prose exchanges between 4398 and 4399
    const proseRows = plan.rows.filter((r) => r.id.startsWith("trueber-tag."));
    expect(proseRows).toHaveLength(13);
    // Tagging paragraphs are numbered 1..N with non-empty German text
    expect(plan.paragraphs.length).toBeGreaterThan(1000);
    expect(plan.paragraphs[0]!.par).toBe(1);
    expect(plan.paragraphs.at(-1)!.par).toBe(plan.paragraphs.length);
  });
});
