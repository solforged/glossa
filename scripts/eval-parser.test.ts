import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Piece, Row, Work } from "./core/types";

const cli = join(import.meta.dir, "eval-parser.ts");
const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

const row = (lines: Piece[][]): Row => ({
  id: "2.10",
  sides: {
    la: [{ key: "heading", kind: "head", lines: [] }, { key: "verse", kind: "stanza", firstLine: 10, lines }],
    en: [{ key: "translation", kind: "prose", lines: ["Translated text."] }],
  },
});
const work = (lines: Piece[][], analyses: Work["analyses"] = []): Work => ({
  slug: "poem", rows: [row(lines)], analyses, notes: {},
});
const word = (surface: string, ...lemmas: string[]) => ({ surface, parts: lemmas.map((lemma) => ({ lemmas: [lemma] })) });
const passage = { reader: "test-reader", work: "poem", cite: "2.10", side: "la", unit: 1, line: 0 };

async function setup(generated: string, fixture: unknown, built?: Work) {
  const cwd = await mkdtemp(join(tmpdir(), "parser-scorecard-"));
  dirs.push(cwd);
  const path = join(cwd, generated, passage.reader, "data", "works", `${passage.work}.json`);
  if (built) {
    await mkdir(dirname(path), { recursive: true });
    await Bun.write(path, JSON.stringify(built));
  }
  await Bun.write(join(cwd, "fixture.json"), JSON.stringify(fixture));
  return { cwd, path, run: (...args: string[]) => {
    const { exitCode, stdout, stderr } = Bun.spawnSync([process.execPath, cli, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
    return { exitCode, stdout: stdout.toString(), stderr: stderr.toString() };
  } };
}

test("groups by side, selects a single line by row citation and indices, and permits an explicit prefix", async () => {
  const built = work([[['other line', []]], ["[", ["cafe\u0301que", [0, 1, 2], 1], "]"]], [
    ["cafe\u0301", "NOUN", "a", ""], ["-que", "CCONJ", "a", "que"], ["candidate", "NOUN", "w"], ["deva", "NOUN", "e", "devaḥ"],
  ]);
  built.rows[0]!.sides.sa = [{ key: "verse", kind: "stanza", lines: [[["devo", [3]], " ", ["tail", []]]] }];
  const { run } = await setup("external works", [
    { ...passage, line: 1, words: [{ surface: "caféque", parts: [{ lemmas: ["café", "other"] }, { lemmas: ["-que"], upos: "CCONJ" }] }] },
    { ...passage, side: "sa", unit: 0, prefix: true, words: [word("devo", "deva")] },
  ], built);
  const result = run("--generated", "external works", "fixture.json");
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain("[la] passages aligned: 1/1\n  Segmentation (part count): 1/1; split words: 1/1; abstentions: 0/1\n  Lemma first: 2/2; any: 2/2");
  expect(result.stdout).toContain("POS: 1/1 correct; 1/1 addressed");
  expect(result.stdout).toContain("[sa] passages aligned: 1/1\n  Segmentation (part count): 1/1; split words: 0/0; abstentions: 0/1\n  Lemma first: 1/1; any: 1/1");
});

test("compares segment lemmas in order and never confuses parts and alternatives", async () => {
  const built = work([[["swapped", [0, 1]], ["unsplit", [2, 3]], ["split", [0, 1]], ["edition", [4, 4, 5]], ["repeated", [0, 0]]]], [
    ["a", "NOUN", "e", "a"], ["b", "NOUN", "e", "b"], ["a", "NOUN", "a"], ["b", "NOUN", "w"],
    ["a", "NOUN", "e"], ["b", "NOUN", "e"],
  ]);
  const { run } = await setup("generated", [{ ...passage, words: [
    word("swapped", "b", "a"), word("unsplit", "a", "b"), word("split", "b"), word("edition", "a", "b"), word("repeated", "a", "a"),
  ] }], built);
  const result = run("fixture.json");
  expect(result.exitCode).toBe(0); // A lower score is not an alignment/input failure.
  expect(result.stdout).toContain("Segmentation (part count): 3/5; split words: 3/4");
  expect(result.stdout).toContain("Lemma first: 4/9; any: 4/9");
  expect(result.stdout).toContain("Whole words with correct ordered first lemmas: 2/5");
  expect(result.stdout).toContain("lemma (no match): 2");
  expect(result.stdout).toContain("segmentation: 2");
  expect(result.stdout).toContain('cite "2.10" la unit 1 line 0 word 0 "swapped" part 0');
});

test("scores first/any lemma, uses one accepted reading for morphology, and includes abstentions", async () => {
  const built = work([[["saw", [0, 1, 2]], " ", ["unknown", []]]], [
    ["see", "ADJ Number=Sing", "a"], ["saw", "NOUN Case=Acc,Nom", "w"], ["saw", "ADJ Number=Sing", "w"],
  ]);
  const { run } = await setup("generated", [{ ...passage, words: [
    { surface: "saw", parts: [{ lemmas: ["saw"], upos: "ADJ", features: { Case: "Nom", Number: "Sing" } }] },
    { surface: "unknown", parts: [{ lemmas: ["unknown"], upos: "NOUN", features: { Case: "Acc" } }] },
  ] }], built);
  const result = run("fixture.json");
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain("Segmentation (part count): 1/2; split words: 0/0; abstentions: 1/2");
  expect(result.stdout).toContain("Lemma first: 0/2; any: 1/2");
  expect(result.stdout).toContain("POS: 0/2 correct; 1/2 addressed");
  expect(result.stdout).toContain("Features: 1/3 correct; 1/3 addressed");
  expect(result.stdout).toContain("expected ADJ; found NOUN");
  expect(result.stdout).toContain("expected Number=Sing; found no such feature on an accepted lemma");
});

test.each([
  { expected: ["a", "missing", "b"], prefix: false, reason: 'missing word span at word 1: expected ["missing"], found []' },
  { expected: ["a"], prefix: false, reason: 'extra word span at word 1: expected [], found ["b"]' },
  { expected: ["b"], prefix: true, reason: 'surface mismatch at word 0: expected ["b"], found ["a"]' },
  { expected: ["a", "b", "c"], prefix: true, reason: 'missing word span at word 2: expected ["c"], found []' },
])("detects line drift ($reason) without scoring shifted words", async ({ expected, prefix, reason }) => {
  const { run } = await setup("generated", [{ ...passage, prefix, words: expected.map((surface) => word(surface, "a")) }],
    work([[["a", [0]], ", ", ["b", [0]]], [["c", [0]]]], [["a", "NOUN", "a"]]));
  const result = run("fixture.json");
  expect(result.exitCode).toBe(1);
  expect(result.stdout).toContain("passages aligned: 0/1");
  expect(result.stdout).toContain("Lemma first: 0/0; any: 0/0");
  expect(result.stdout).toContain(`cite "2.10" la unit 1 line 0: ${reason}`);
});

test.each([
  { where: { cite: "2.11" }, reason: "row citation not found" },
  { where: { side: "missing" }, reason: "side not found or malformed" },
  { where: { side: "en", unit: 0 }, reason: "translation lines are plain strings" },
  { where: { unit: 2 }, reason: "unit not found or malformed" },
  { where: { line: 2 }, reason: "source line not found or malformed" },
  { where: {}, reason: "invalid analysis id or entry 99" },
])("fails on invalid coordinates or analysis references ($reason)", async ({ where, reason }) => {
  const { run } = await setup("generated", [{ ...passage, ...where, words: [word("a", "a")] }], work([[["a", [99]]]]));
  const result = run("fixture.json");
  expect(result.exitCode).toBe(1);
  expect(result.stdout).toContain("input/coordinate error: 1");
  expect(result.stdout).toContain(`cite "${"cite" in where ? where.cite : passage.cite}"`);
  expect(result.stdout).toContain(reason);
});

test("rejects broken fixture schema, missing option values, and missing or malformed Work files", async () => {
  const invalid = await setup("generated", [{ ...passage, words: [{ surface: "a", parts: [{ lemmas: [] }] }] }]);
  expect(invalid.run("fixture.json")).toMatchObject({ exitCode: 1, stderr: expect.stringContaining("passage 0 word 0 part 0") });
  expect(invalid.run("fixture.json", "--generated")).toMatchObject({ exitCode: 2, stderr: expect.stringContaining("Usage:") });
  const valid = await setup("generated", [{ ...passage, words: [word("a", "a")] }]);
  expect(valid.run("fixture.json")).toMatchObject({ exitCode: 1, stdout: expect.stringContaining(valid.path) });
  await mkdir(dirname(valid.path), { recursive: true });
  await Bun.write(valid.path, "not JSON");
  expect(valid.run("fixture.json")).toMatchObject({ exitCode: 1, stdout: expect.stringContaining("input/coordinate error: 1") });
});

test("accepts 4-element WordPiece tuples with contextual glosses and rejects malformed 4-element tuples", async () => {
  const built = work(
    [[["hat", [0], 0, "holds"], " ", ["hat", [0], 1, "owes"]]],
    [["haben", "VERB Number=Sing|Person=3", "e"]],
  );
  const { run } = await setup("generated", [{
    ...passage,
    words: [
      { surface: "hat", parts: [{ lemmas: ["haben"], upos: "VERB" }] },
      { surface: "hat", parts: [{ lemmas: ["haben"], upos: "VERB" }] },
    ],
  }], built);
  const ok = run("fixture.json");
  expect(ok.exitCode).toBe(0);
  expect(ok.stdout).toContain("[la] passages aligned: 1/1");
  expect(ok.stdout).toContain("Lemma first: 2/2; any: 2/2");

  const badBuilt = work([[["hat", [0], 0, 123] as unknown as Piece]], [["haben", "VERB", "e"]]);
  const bad = await setup("generated", [{ ...passage, words: [word("hat", "haben")] }], badBuilt);
  expect(bad.run("fixture.json")).toMatchObject({
    exitCode: 1,
    stdout: expect.stringContaining("invalid word piece at word 0"),
  });
});
