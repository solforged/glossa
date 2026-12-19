import { expect, test } from "bun:test";
import { site as michelet } from "../../corpora/fra/french-history/site";
import { herodotus } from "../../corpora/grc/greek/herodotus/site";
import { homer } from "../../corpora/grc/greek/homer/site";
import { lucian } from "../../corpora/grc/greek/lucian/site";
import { plato } from "../../corpora/grc/greek/plato/site";
import { indexWorks, searchWorks } from "./work-search";

test("a partial catalogue offers only its actual books, ordered numerically", () => {
  const works = homer.works.filter(w => ["iliad-2", "iliad-6", "iliad-16", "odyssey-6"].includes(w.slug)).reverse();
  const index = indexWorks([{ id: "greek", shortName: "Ancient Greek", works }]);
  const result = searchWorks(index, "Iliad");
  expect(result.featured?.parts.map(p => p.work.slug)).toEqual(["iliad-2", "iliad-6", "iliad-16"]);
  expect(result.rows).toEqual([]);
  expect(searchWorks(index, "Iliad, book 6").direct.map(d => d.work.slug)).toEqual(["iliad-6"]);
  expect(searchWorks(index, "Iliad 1")).toMatchObject({ direct: [], rows: [], groups: [] });
  expect(searchWorks(index, "catalogue of ships").rows.map(r => r.work.slug)).toEqual(["iliad-2"]);
});

test("exact titles precede overlapping titles and tetralogies do not merge dialogues", () => {
  const works = [...lucian.works, ...herodotus.works, ...plato.works];
  const index = indexWorks([{ id: "greek", shortName: "Ancient Greek", works }]);
  expect(searchWorks(index, "Histories").featured?.parts[0]?.work.slug).toBe("herodotus-1");
  expect(searchWorks(index, "Republic").featured?.parts.at(-1)?.work.slug).toBe("republic-10");
  expect(searchWorks(index, "Alcibiades").rows.map(r => r.work.slug)).toEqual(expect.arrayContaining(["alcibiades-1", "alcibiades-2"]));
});

test("Michelet links once per available volume, while individual chapters stay searchable", () => {
  const works = michelet.works.filter(w => ["michelet-t2-front", "michelet-t19-front", "michelet-t19-c17"].includes(w.slug));
  const collections = michelet.collections.map(c => ({ title: c.title, works: works.filter(w => w.collection === c.id) }));
  const index = indexWorks([{ id: michelet.id, shortName: michelet.shortName, works, collections }]);
  expect(searchWorks(index, "Michelet").featured?.parts.map(p => p.work.slug)).toEqual(["michelet-t2-front", "michelet-t19-front"]);
  for (const q of ["Histoire de France 19", "Michelet volume 19", "Tome XIX"]) {
    expect(searchWorks(index, q).direct[0]?.work.slug).toBe("michelet-t19-front");
  }
  expect(searchWorks(index, "Le collier").direct[0]?.work.slug).toBe("michelet-t19-c17");
});
