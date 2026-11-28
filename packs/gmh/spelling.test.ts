import { expect, test } from "bun:test";
import { fold } from "./spelling";

test("fold meets the text's, MHDBDB's, Wright's and Wiktionary's spellings", () => {
  expect(fold("maere")).toBe(fold("mære"));
  expect(fold("schoenen")).toBe(fold("schœnen"));
  expect(fold("heiʒʒen")).toBe(fold("heizzen"));
  expect(fold("hōchgezīt")).toBe(fold("hôchgezît"));
  expect(fold("bëȥȥer")).toBe("bezzer");
  expect(fold("Kriemhilt")).toBe("kriemhilt");
  expect(fold("z'aller")).toBe("zaller");
  expect(fold("kün(n)egin")).toBe("kunnegin");
});
