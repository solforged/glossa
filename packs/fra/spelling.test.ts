import { describe, expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

describe("French spelling keys", () => {
  test("preserves accents and ligatures in fold while normalizing apostrophes", () => {
    expect(fold("Cité")).toBe("cité");
    expect(fold("côte")).not.toBe(fold("cote"));
    expect(fold("côte")).not.toBe(fold("côté"));
    expect(fold("Aujourd’hui")).toBe("aujourd'hui");
    expect(fold("MŒURS")).toBe("mœurs");
  });

  test("strips accents and expands ligatures in search keys", () => {
    expect(searchKey("La Cité antique")).toBe("la cite antique");
    expect(searchKey("Mœurs et œuvre")).toBe("moeurs et oeuvre");
    expect(searchKey("Cæsar")).toBe("caesar");
    expect(searchKey("L’âme des ancêtres")).toBe("l'ame des ancetres");
    expect(searchKey("français")).toBe("francais");
  });
});
