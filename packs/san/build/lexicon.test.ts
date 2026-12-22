import { describe, expect, test } from "bun:test";
import { dictionaryHtmlFor } from "../../../src/lib/entry-html";
import { nameSense } from "../../../scripts/core/names";
import { pack as sanPack } from "../index";
import { macdonellArticle, parseMacdonell } from "./macdonell";
import { slp1ToIast } from "./slp1";
import { parseVei, veiArticles } from "./vei";

describe("Sanskrit Cologne dictionary parsers and names guide", () => {
  const agni = "Fire, and Agni, the god of fire. The Ṛgveda opens with a hymn to him (RV 1.1).";

  test("slp1ToIast converts Vedic and Classical SLP1 headwords accurately", () => {
    expect(slp1ToIast("agni")).toBe("agni");
    expect(slp1ToIast("ftvij")).toBe("ṛtvij");
    expect(slp1ToIast("viSvAmitra")).toBe("viśvāmitra");
    expect(slp1ToIast("vasizWa")).toBe("vasiṣṭha");
    expect(slp1ToIast("Darma")).toBe("dharma");
    expect(slp1ToIast("Iq")).toBe("īḍ");
    expect(slp1ToIast("aMSu")).toBe("aṃśu");
  });

  test("parseMacdonell parses accents, abbreviations, trims sub-compounds, and separates verb vs noun homographs", () => {
    const sample = `
<L>10<pc>001-1<k1>BU<k2>BU<h>1
{#BU#}¦ <hom>1.</hom> BHŪ, <cl>Ⅰ.</cl> <lex>P.</lex> {@bháva,@} become, arise (<ab>V.</ab>).
<LEND>
<L>11<pc>001-1<k1>BU<k2>BU<h>2
{#BU#}¦ <hom>2.</hom> bhū́, <lex>f.</lex> earth; space (<ab>V.</ab>); {@-pati,@} <lex>m.</lex> lord of earth.
<LEND>
`;
    const map = parseMacdonell(sample);
    const entries = map.get("bhū")!;
    expect(entries).toHaveLength(2);
    expect(entries[0]!.isVerbRoot).toBe(true);
    expect(entries[1]!.isVerbRoot).toBe(false);
    // Trailing sub-compound {@-pati,@} is trimmed so Scholia stays focused on the headword itself.
    expect(entries[1]!.html).not.toContain("-pati");

    const art = macdonellArticle(entries)!;
    expect(art.head).toBe("bhū");
    expect(art.sections[0]!.classes).toContain("VERB");
    expect(art.sections[1]!.classes).toContain("NOUN");
  });

  test("parseVei strips footnotes and page tags and formats clean paragraphs", () => {
    const sample = `
<L>3502<pc>2-434<k1>sarasvatI<k2>sarasvatI
{@Sarasvatī@}¦<sup>1</sup> is the name of a river frequently men-
tioned in the Rigveda.<sup>2</sup>
[Page2-435+ 70]
<div n="P"/>It is the holy stream of {%early%} Vedic India.
<F>1) Rv. vi. 61.</F>
<LEND>
`;
    const map = parseVei(sample);
    const entries = map.get("sarasvatī")!;
    expect(entries).toHaveLength(1);
    const [art] = veiArticles(entries);
    expect(art!.head).toBe("Sarasvatī");
    const gloss = art!.sections[0]!.senses![0]!.gloss;
    expect(gloss).toContain("<p>Sarasvatī is the name of a river frequently mentioned in the Rigveda.</p>");
    expect(gloss).toContain("<p>It is the holy stream of <i>early</i> Vedic India.</p>");
    expect(gloss).not.toContain("Rv. vi. 61");
    expect(gloss).not.toContain("Page2-435");
  });

  test("dictionaryHtmlFor renders Sanskrit names, DCS, collapsed Macdonell, collapsed VEI, and clickable RV citations", () => {
    const html = dictionaryHtmlFor(
      sanPack,
      {
        entries: {
          names: [{ head: "Agni", sections: [{ senses: [{ gloss: nameSense(agni) }] }] }],
          dcs: [{ head: "agni", sections: [{ grammar: "m", senses: [{ gloss: "fire; Agni" }] }] }],
          macdonell: [{ head: "agni", sections: [{ senses: [{ gloss: "ag-ní, <i>m.</i> fire; <i>god</i> Agni (RV.)." }] }] }],
          vei: [{ head: "Agni", sections: [{ senses: [{ gloss: "<p>Sacred fire of the Vedic altar.</p>" }] }] }],
        },
      },
      {
        morph: "NOUN Case=Acc|Gender=Masc|Number=Sing",
        citeHref: (w, c, r) => `#/${r}/read/${w}?cite=${c}`,
      },
    );
    // Names open at top even though DCS tags Agni as NOUN (anyPos: true), with live RV 1.1 link.
    expect(html).toContain("<h4>Name</h4>");
    expect(html).toContain('href="#/sanskrit/read/mandala-1?cite=1.1"');
    // DCS open, Macdonell & VEI neatly collapsed below.
    expect(html).toContain("<h4>DCS dictionary</h4>");
    expect(html).toContain('<details class="dict-collapsed"><summary>Macdonell (1893)</summary>');
    expect(html).toContain('<abbr title="Rigveda">RV.</abbr>');
    expect(html).toContain('<details class="dict-collapsed"><summary>Vedic Index (1912)</summary>');
  });

  test("long Macdonell and VEI entries never leak unclosed CDSL tags when truncated", () => {
    const longMd = `<L>99<pc>001-1<k1>gam<k2>gam\n{#gam#}¦ GAM, ${"go, move; ".repeat(55)}{%of an abst. noun with other senses%}.\n<LEND>`;
    const mdHtml = parseMacdonell(longMd).get("gam")![0]!.html;
    expect(mdHtml).not.toMatch(/\{[%@#]/);
    expect(mdHtml.endsWith("…")).toBe(true);

    const longVei = `<L>99<pc>2-100<k1>saBA<k2>saBA\n{@Sabhā@}¦ ${"assembly hall in Vedic times. ".repeat(23)}applied to a Brahmin, {%rayiḥ sabhāvān%}.\n<LEND>`;
    const veiHtml = parseVei(longVei).get("sabhā")![0]!.html;
    expect(veiHtml).not.toMatch(/\{[%@#]/);
  });
});
