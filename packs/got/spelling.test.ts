import { expect, test } from "bun:test";
import { gothicToLatin, latinToGothic } from "./script";
import { fold, searchKey } from "./spelling";

test("Gothic letters and Streitberg's transliteration convert letter for letter", () => {
  expect(latinToGothic("Guþ")).toBe("𐌲𐌿𐌸");
  expect(latinToGothic("ƕas jūs")).toBe("𐍈𐌰𐍃 𐌾𐌿𐍃");
  expect(gothicToLatin("𐌲𐌰𐍃𐌰𐌹𐍈𐌰𐌽")).toBe("gasaiƕan");
  expect(latinToGothic("ïst").normalize("NFD")).toBe("𐌹\u0308𐍃𐍄");
});

test("fold meets Wiktionary's headwords; searchKey takes th and hw", () => {
  expect(fold("ga-saiƕan")).toBe(fold("𐌲𐌰𐍃𐌰𐌹𐍈𐌰𐌽"));
  expect(fold("*magan")).toBe("magan");
  expect(fold("jūs")).toBe("jus");
  expect(searchKey("þata")).toBe("thata");
  expect(searchKey("ƕas")).toBe("hwas");
});
