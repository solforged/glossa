import { describe, expect, test } from "bun:test";
import { missingTerms, TERMS } from "./termbase";

const missing = (ru: string, en: string, where?: string) => missingTerms("tektology", ru, en, where).map((t) => t.rendering);

describe("Bogdanov term base", () => {
  test("asks for the locked rendering of every term in the Russian", () => {
    expect(missing("Цепная связь комплексов.", "The chain linkage of complexes.")).toEqual(["chain connection"]);
    expect(missing("Цепная связь комплексов.", "The chain connection of complexes.")).toEqual([]);
  });

  test("keeps ingression and disingression apart", () => {
    expect(missing("Дезингрессия.", "Ingression.")).toEqual(["disingression"]);
    expect(missing("Ингрессия.", "Disingression.")).toEqual(["ingression"]);
  });

  test("ignores the idioms по отдельности and в отдельности, and the preposition с", () => {
    expect(missing("Взятые по отдельности и в отдельности.", "Taken one by one.")).toEqual([]);
    expect(missing("Кризис с ним.", "A crisis with it.")).toEqual([]);
    expect(missing("Кризисы С.", "Crises.")).toEqual(["crisis C"]);
  });

  test("lets a listed paragraph render a term otherwise", () => {
    const linkage = TERMS.find((t) => t.rendering === "linkage")!;
    const where = linkage.except?.[0];
    if (where) expect(missing("связка ключей", "a bunch of keys", where)).not.toContain("linkage");
    expect(missing("связка ключей", "a bunch of keys")).toContain("linkage");
  });

  test("asks each work only for the terms in its scope", () => {
    expect(missing("Подстановка.", "Replacement.")).toEqual([]);
    expect(missingTerms("empiriomonism", "Подстановка.", "Replacement.").map((t) => t.rendering)).toEqual(["substitution"]);
    expect(missingTerms("empiriomonism", "Ингрессия.", "Ingression.")).toEqual([]);
    expect(missingTerms("empiriomonism", "Психический подбор.", "Mental choice.").map((t) => t.rendering))
      .toEqual(["selection", "psychical selection"]);
  });

  test("tells System C from the preposition с, and cognition from self-cognition", () => {
    const emp = (ru: string, en: string) => missingTerms("empiriomonism", ru, en).map((t) => t.rendering);
    expect(emp("Ряд, зависимый от системы С.", "The series dependent on the central system.")).toEqual(["system C"]);
    expect(emp("Связь системы с средой.", "The system’s link with the environment.")).toEqual([]);
    expect(emp("Самопознание философии.", "The self-awareness of philosophy.")).toEqual([]);
  });

  test("gives every term a distinct Russian label and glossary headword", () => {
    expect(new Set(TERMS.map((t) => t.term)).size).toBe(TERMS.length);
    const heads = TERMS.flatMap((t) => (t.glossary ? [t.glossary.head] : []));
    expect(new Set(heads).size).toBe(heads.length);
  });
});
