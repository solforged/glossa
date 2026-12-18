import { describe, expect, test } from "bun:test";
import { alignUpanishadDivision, normalizeChandogyaSbe, normalizeKathaSbe, parseKathaDcsValli } from "./alignment";
import { parseSaUpanishad } from "./lib/sanskrit";
import { convertSbeDiacritics, parseSbeUpanishad } from "./lib/sbe";

describe("Upaniṣads SBE English, Sanskrit Wikisource, and DCS alignment", () => {
  test("convertSbeDiacritics converts Max Müller's Missionary Alphabet and macrons to modern IAST", () => {
    expect(convertSbeDiacritics("Vâ''g''a''s''ravasa had a son Na''k''iketas.")).toBe("Vājaśravasa had a son Naciketas.");
    expect(convertSbeDiacritics("''Kh''ândogya-upanishad, First Kha''nd''a, ''Rig''-veda, ''Rik''.")).toBe(
      "Chāndogya-upanishad, First Khaṇḍa, Ṛg-veda, Ṛk.",
    );
    expect(convertSbeDiacritics("Mu''nd''aka and Ka''th''a and ''S''aunaka and ''S''vetaketu.")).toBe(
      "Muṇḍaka and Kaṭha and Śaunaka and Śvetaketu.",
    );
  });

  test("parseSbeUpanishad joins page breaks, merges <ref follow>, unwraps templates, and extracts footnotes", () => {
    const p1 = `<noinclude><pagequality level="4" /></noinclude>{{center|{{larger|{{sc|First Kha''nd''a.}}}}}}

1. {{sc|The}} Pupil asks: 'At whose wish does {{hws|Brah|Brahman}}<noinclude><references/></noinclude>`;
    const p2 = `<noinclude><pagequality level="4" /></noinclude>{{hwe|man|Brahman}} move<ref name="n1">First part of</ref>?'

2. He replied: 'It is {{SIC|teh|the}} Self ({{polytonic|τὸ ὄν}}).'<noinclude><references/></noinclude>`;
    const p3 = `<noinclude><pagequality level="4" /></noinclude><ref follow="n1">the note.</ref>

{{center|{{larger|{{sc|Second Kha''nd''a.}}}}}}

1. Next teaching.<noinclude><references/></noinclude>`;

    const verses = parseSbeUpanishad([p1, p2, p3], "kena");
    expect(verses).toHaveLength(3);
    expect(verses[0]!.division).toBe("1");
    expect(verses[0]!.paragraphs).toEqual(["The Pupil asks: 'At whose wish does Brahman move?'"]);
    expect(verses[0]!.notes).toEqual([{ num: 1, text: "First part of the note." }]);
    expect(verses[1]!.paragraphs).toEqual(["He replied: 'It is the Self (τὸ ὄν).'"]);
    expect(verses[2]!.division).toBe("2");
    expect(verses[2]!.verse).toBe(1);
  });

  test("parseSaUpanishad cleans Sanskrit Wikisource links, Vedic candrabindu, and verse markers", () => {
    const sample = `
=== ॥ प्रथमोऽध्यायः ॥ ===
॥ प्रथमः खण्डः ॥
ओमित्येतदक्षर[https://example.com मुद्गीथ]मुपासीत । रसानाꣳ रसतमः ॥ १ ॥
`;
    const verses = parseSaUpanishad(sample, "chandogya", 1);
    expect(verses).toHaveLength(1);
    expect(verses[0]!.division).toBe("1.1");
    expect(verses[0]!.verse).toBe(1);
    expect(verses[0]!.lines[0]).toContain("omityetadakṣaramudgīthamupāsīta");
    expect(verses[0]!.lines[0]).toContain("rasānāṃ");
    expect(verses[0]!.lines[0]).toEndWith("\u00A0||");
  });

  test("parseKathaDcsValli merges DCS 1.2.16 (om ity etat) into 1.2.15 and shifts 17..26 -> 16..25", () => {
    const sample = `## text: Kaṭhopaniṣad
# text = tat te padaṃ saṃgraheṇa bravīmi
# sent_id = 1
# sent_counter = 15
# sent_subcounter = 2
1	tat	tad	PRON	_	Case=Acc|Gender=Neut|Number=Sing	_	_	_	LemmaId=37875|Unsandhied=tad

# text = om ity etat
# sent_id = 2
# sent_counter = 16
# sent_subcounter = 1
1	om	oṃ	INTJ	_	_	_	_	_	LemmaId=40111|Unsandhied=oṃ
2	ity	iti	PART	_	_	_	_	_	LemmaId=63331|Unsandhied=iti
3	etat	etad	PRON	_	Case=Nom|Gender=Neut|Number=Sing	_	_	_	LemmaId=163744|Unsandhied=etad

# text = etad akṣaraṃ brahma
# sent_id = 3
# sent_counter = 17
# sent_subcounter = 1
1	etad	etad	PRON	_	Case=Nom|Gender=Neut|Number=Sing	_	_	_	LemmaId=163744|Unsandhied=etad
`;
    const verses = parseKathaDcsValli(2, sample);
    expect(verses.map((v) => `${v.division}.${v.verse}`)).toEqual(["1.2.15", "1.2.16"]);
    expect(verses[0]!.lines).toHaveLength(2);
    expect(verses[0]!.lines[1]!.map((t) => t.form)).toEqual(["om", "ity", "etat"]);
  });

  test("alignUpanishadDivision aligns sandhied Chāndogya 1.1.1 including DCS blank '_' oṃ form", () => {
    const sa = parseSaUpanishad("॥ प्रथमः खण्डः ॥\nओमित्येतदक्षरमुपासीत ॥ १ ॥", "chandogya", 1);
    const dcs = `# text = _ iti etat akṣaram upāsīta
# sent_id = 471430_1
1	_	oṃ	INTJ	_	_	4	ccomp	_	LemmaId=40111|OccId=1|Unsandhied=_
2	iti	iti	PART	_	_	1	mark	_	LemmaId=63331|OccId=2|Unsandhied=iti
3	etat	etad	PRON	_	Case=Acc|Gender=Neut|Number=Sing	4	det	_	LemmaId=163744|OccId=3|Unsandhied=etat
4	akṣaram	akṣara	NOUN	_	Case=Acc|Gender=Neut|Number=Sing	5	obj	_	LemmaId=5484|OccId=4|Unsandhied=akṣaram
5	upāsīta	upās	VERB	_	Mood=Opt|Number=Sing|Person=3|Tense=Pres	0	root	_	LemmaId=160725|OccId=5|Unsandhied=upāsīta
`;
    const { verses, stats } = alignUpanishadDivision(sa, dcs);
    expect(stats.aligned).toBe(1);
    expect(stats.rejected).toBe(0);
    expect(verses[0]!.lines[0]![0]!.words.map((w) => w.lemma)).toEqual(["oṃ", "iti", "etad", "akṣara", "upās"]);
  });

  test("crosswalks normalize Kaṭha 1.3.18..20 -> 15..17 and ChU 2.23.1+2 -> 1", () => {
    const katha = normalizeKathaSbe([
      { division: "1.3", verse: 18, paragraphs: ["Without sound"], notes: [] },
      { division: "2.3", verse: 19, paragraphs: ["May He protect us both"], notes: [] },
    ]);
    expect(katha.map((v) => `${v.division}.${v.verse}`)).toEqual(["1.3.15"]);

    const chu = normalizeChandogyaSbe([
      { division: "2.23", verse: 1, paragraphs: ["Three branches"], notes: [] },
      { division: "2.23", verse: 2, paragraphs: ["Austerity the second"], notes: [] },
      { division: "2.23", verse: 3, paragraphs: ["Prajāpati brooded"], notes: [] },
    ]);
    expect(chu.map((v) => `${v.division}.${v.verse}`)).toEqual(["2.23.1", "2.23.2"]);
    expect(chu[0]!.paragraphs).toEqual(["Three branches", "Austerity the second"]);
  });

  test("parseKathaDcsValli repairs DCS U+FFB1 mojibake in surface tokens, words, and Unsandhied", () => {
    const dcs = [
      "## text: Kaṭhopaniṣad",
      "# text = manasābhik\uFFB1pto",
      "# sent_id = 100",
      "# sent_counter = 9",
      "# sent_subcounter = 1",
      "1-2\tmanasābhik\uFFB1pto\t_\t_\t_\t_\t_\t_\t_\t_",
      "1\tmanasā\tmanas\tNOUN\t_\tCase=Ins|Gender=Neut|Number=Sing\t_\t_\t_\tLemmaId=1|Unsandhied=manasā",
      "2\tabhik\uFFB1ptaḥ\tabhik\uFFB1p\tVERB\t_\tCase=Nom|Gender=Masc|Number=Sing|VerbForm=Part\t_\t_\t_\tLemmaId=2|Unsandhied=abhik\uFFB1ptaḥ",
      "",
    ].join("\n");
    const [verse] = parseKathaDcsValli(6, dcs);
    const tok = verse!.lines[0]![0]!;
    expect(tok.form).toBe("manasābhikḷpto");
    expect(tok.words[1]!.form).toBe("abhikḷptaḥ");
    expect(tok.words[1]!.lemma).toBe("abhikḷp");
    expect(tok.words[1]!.misc.Unsandhied).toBe("abhikḷptaḥ");
  });
});
