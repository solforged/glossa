import { expect, test } from "bun:test";
import { autenriethSections, normalizeWidth, repairAutenrieth } from "./lexica";

// τίθημι, shaped as the file has it: the head is the <orth>, the body runs on from a comma, and its note on forms
// (390 characters here) ends at the colon that opens the senses.
const TITHEMI = ", τίθησθα, τίθησι and τιθεῖ, 3 pl. τιθεῖσι, ipf. (ἐ）τίθει, τίθεσαν, fut. inf. θησέμεναι, aor. ἔθηκα, θῆκε, θῆκαν, " +
  "ἔθεσαν, θέσαν, subj. θείω, θείῃς (θήῃς), θέωμεν, θείομεν, opt. θείην, θεῖμεν, θεῖεν, imp. θές, inf. θεῖναι, θέμεναι, " +
  "mid. pres. part. τιθήμενος, fut. θήσομαι, aor. θήκατο, ἔθετο, θέτο, ἔθεσθε, θέσθε, opt. θεῖο, θεῖτο, imp. θέω, θέσθε: " +
  "I. act., <i>put, place</i>, properly local, w. dat. of place or w. prep.; metaph., <i>put into one's mind</i>, Od. 1.321.";

test("Autenrieth's long note on forms is the grammar line, not a sense that opens with its comma", () => {
  const { grammar, senses } = autenriethSections(TITHEMI);
  expect(TITHEMI.indexOf(":")).toBeGreaterThan(260);
  expect(grammar?.startsWith("τίθησθα, τίθησι")).toBe(true);
  expect(grammar?.endsWith("θέσθε")).toBe(true);
  expect(senses).toHaveLength(1);
  expect(senses[0]!.gloss.startsWith("I. act., <i>put, place</i>")).toBe(true);
});

test("an Autenrieth entry with no note drops the comma that continues its headword", () => {
  const { grammar, senses } = autenriethSections(", onos = <i>divinity</i>, Il. 1.1.");
  expect(grammar).toBeUndefined();
  expect(senses).toEqual([{ gloss: "onos = <i>divinity</i>, Il. 1.1." }]);
});

test("a sign Perseus could not read is dropped, and a word it broke is restored", () => {
  expect(repairAutenrieth("<f>*&lt;*&gt;)apo/llwnos</f> (<f>tr&lt;*&gt;fw</f>)")).toBe("<f>*)apo/llwnos</f> (<f>tre/fw</f>)");
});

test("full-width parentheses in Autenrieth become ASCII ones", () => {
  expect(normalizeWidth("ipf. (ἐ）τίθει, ἐδάμα（σ）σα")).toBe("ipf. (ἐ)τίθει, ἐδάμα(σ)σα");
});
