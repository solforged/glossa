import { describe, expect, test } from "bun:test";
import { ensureManuscriptCss, hasCollectionEditions, hasManuscript, manuscriptGroupsForCollection, manuscriptOfflineAssets, manuscriptSectionAttr, manuscriptUnitLabel } from "./manuscript";
import { site as sanskritSite } from "../../corpora/san/sanskrit/site";
import { memoizeCssLoader, renderWitnessHtml } from "./manuscript/helpers";
import type { WitnessSpec } from "./manuscript/types";
import { escInlineHtml } from "./render";

describe("manuscript edition registry metadata", () => {
  test("recognizes all fourteen styled editions with their units", () => {
    for (const id of [
      "edda", "greek", "latin",
      "vulgate", "tanakh",
      "greek-bible", "gothic", "slavonic",
    ]) {
      expect(hasManuscript(id)).toBe(true);
      expect(hasCollectionEditions(id)).toBe(false);
    }
    expect(hasManuscript("italian", "dante")).toBe(true);
    expect(hasManuscript("italian", "machiavelli")).toBe(true);
    expect(hasManuscript("arabic", "muqaddimah")).toBe(true);
    expect(hasCollectionEditions("arabic")).toBe(true);
    expect(hasManuscript("french-history")).toBe(false);
    // An edition without a look still names its units.
    expect(hasManuscript("altertum")).toBe(false);
    expect(ensureManuscriptCss("altertum")).toBeNull();
    expect(manuscriptUnitLabel("altertum")).toBe("section");
    expect(hasManuscript(undefined)).toBe(false);
    expect(manuscriptUnitLabel("italian", "dante")).toBe("canto");
    expect(manuscriptUnitLabel("italian", "machiavelli")).toBe("work");
    expect(manuscriptUnitLabel("edda")).toBe("text");
    expect(manuscriptUnitLabel("arabic", "muqaddimah")).toBe("section");
    expect(manuscriptUnitLabel("arabic")).toBe("work");
    expect(manuscriptUnitLabel("greek")).toBe("work");
    expect(manuscriptUnitLabel("latin")).toBe("work");
    expect(manuscriptUnitLabel("vulgate")).toBe("book");
    expect(manuscriptUnitLabel("tanakh")).toBe("book");
    expect(manuscriptUnitLabel("greek-bible")).toBe("book");
    expect(manuscriptUnitLabel("gothic")).toBe("book");
    expect(manuscriptUnitLabel("slavonic")).toBe("gospel");
    expect(manuscriptUnitLabel("french-history")).toBe("work");
  });
});

describe("a reader whose collections wear different editions", () => {
  test("Italian resolves each collection's edition, none on its own page, and gives its collections pages", async () => {
    expect(hasCollectionEditions("italian")).toBe(true);
    expect(hasManuscript("italian")).toBe(false);
    expect(hasManuscript("italian", "index")).toBe(false);
    expect(hasManuscript("italian", "inferno")).toBe(false);
    expect(manuscriptUnitLabel("italian")).toBe("work");
    expect(ensureManuscriptCss("italian")).toBeNull();
    expect(ensureManuscriptCss("italian", "index")).toBeNull();

    await ensureManuscriptCss("italian", "dante");
    await ensureManuscriptCss("italian", "machiavelli");
    // Each collection reads its own edition, loaded once, and the reader's page none.
    expect(manuscriptSectionAttr("italian", "dante")).toBe(' data-cantica="index"');
    expect(manuscriptSectionAttr("italian", "machiavelli")).toBe(' data-realm="index"');
    expect(manuscriptSectionAttr("italian", "dante", "inferno")).toBe(' data-cantica="inferno"');
    expect(manuscriptSectionAttr("italian", "machiavelli", "arte")).toBe(' data-realm="arte"');
    expect(manuscriptSectionAttr("italian", "index")).toBe("");
    expect(manuscriptGroupsForCollection("italian", "dante")?.map((g) => g.id)).toEqual(["inferno", "purgatorio", "paradiso"]);
    expect(manuscriptGroupsForCollection("italian", "machiavelli")?.map((g) => g.id)).toEqual(["principe", "arte", "discorsi"]);
    expect(manuscriptGroupsForCollection("italian", "index")).toBeUndefined();
  });
});

describe("the Sanskrit reader's collections", () => {
  test("the Ṛgveda, the Upaniṣads and the Bhagavadgītā wear editions of their own, the classical collections none", async () => {
    expect(hasCollectionEditions("sanskrit")).toBe(true);
    expect(hasManuscript("sanskrit")).toBe(false);
    expect(sanskritSite.collections.filter((c) => hasManuscript("sanskrit", c.id)).map((c) => c.id)).toEqual(["rigveda", "upanishads", "gita"]);
    expect(manuscriptUnitLabel("sanskrit", "rigveda")).toBe("book");
    expect(manuscriptUnitLabel("sanskrit", "upanishads")).toBe("text");
    expect(manuscriptUnitLabel("sanskrit", "gita")).toBe("chapter");
    expect(manuscriptUnitLabel("sanskrit", "vyasa")).toBe("work");

    await Promise.all(["rigveda", "upanishads", "gita"].map((id) => ensureManuscriptCss("sanskrit", id)));
    // A collection's page is neutral; each work, and each group of the Ṛgveda's and Upaniṣads' pages, has its own realm.
    const { sanskritEditions } = await import("./manuscript/sanskrit");
    expect(manuscriptSectionAttr("sanskrit", "gita")).toBe(' data-realm="index"');
    expect(manuscriptSectionAttr("sanskrit", "rigveda")).toBe(' data-realm="index"');
    expect(sanskritEditions.gita.resolveSection("gita", "bhagavad-gita-9")).toBe("vishvarupa");
    expect(sanskritEditions.rigveda.resolveSection("rigveda", "mandala-8")).toBe("agni");
    expect(sanskritEditions.rigveda.resolveSection("rigveda", "mandala-10")).toBe("dawn");
    expect(sanskritEditions.upanishads.resolveSection("upanishads", "mundaka")).toBe("dawn");
    expect(sanskritEditions.upanishads.resolveSection("upanishads", "chandogya-3")).toBe("soma");
    expect(manuscriptSectionAttr("sanskrit", "vyasa")).toBe("");

    const rigveda = manuscriptGroupsForCollection("sanskrit", "rigveda") ?? [];
    expect(rigveda.map((g) => [g.id, g.section, g.head?.rubric.split(" · ")[1]])).toEqual([
      ["mandala-1", "agni", "Agni & the Sacred Fire"], ["family-books", "indra", "The Family Books (Maṇḍalas II–VII)"],
      ["mandala-8", "agni", undefined], ["mandala-9", "soma", "Maṇḍala IX"], ["mandala-10", "dawn", "Maṇḍala X"],
    ]);
    const works = sanskritSite.works.filter((w) => w.collection === "rigveda").map((w) => w.slug);
    expect(rigveda.map((g) => works.filter(g.match).join())).toEqual(
      ["mandala-1", "mandala-2,mandala-3,mandala-4,mandala-5,mandala-6,mandala-7", "mandala-8", "mandala-9", "mandala-10"]);
    // The Family Books' note speaks of all six.
    expect(rigveda[1]?.head?.blurb).toContain("six priestly lineages");

    const upanishads = manuscriptGroupsForCollection("sanskrit", "upanishads") ?? [];
    expect(upanishads.map((g) => [g.id, g.section])).toEqual([["verse-upanishads", "agni"], ["chandogya", "soma"]]);
    expect(["kena", "katha", "mundaka", "chandogya-1", "chandogya-8"].map((slug) => upanishads.find((g) => g.match(slug))?.id))
      .toEqual(["verse-upanishads", "verse-upanishads", "verse-upanishads", "chandogya", "chandogya"]);

    // The Gītā's page has the one head, and its chapters the groups its works name.
    expect(manuscriptGroupsForCollection("sanskrit", "gita")).toBeUndefined();
    expect(sanskritEditions.gita.headForCollection?.("gita")?.rubric).toBe("Mahābhārata · Bhīṣmaparvan");
    expect(manuscriptGroupsForCollection("sanskrit", "vyasa")).toBeUndefined();
  });
});

describe("witness renderer", () => {
  const sampleColor: WitnessSpec = {
    id: "muq-idrisi-world-map",
    workSlug: "discussion-2",
    shelfmark: "Bodleian Library, MS. Pococke 375, fols. 3v–4r (Cairo, 1456)",
    title: "Al-Idrīsī’s Circular World Map",
    caption: "South sits at the top.",
    credit: "Bodleian Library · Public domain.",
    src: "/assets/idrisi.webp",
    alt: "Circular map",
    kind: "color",
    rotatable: { initialLabel: "Rotate North-Up", rotatedLabel: "Restore South-Up" },
  };

  const sampleMono: WitnessSpec = {
    id: "mach-arte-camp",
    workSlug: "arte-della-guerra",
    cite: "6.3",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, p. 333",
    title: "Plan of the Encampment",
    caption: "Square Roman camp.",
    credit: "After 1521 Giunta.",
    src: "/assets/camp.webp",
    alt: "Camp plan",
    kind: "monochrome",
  };

  test("an opening witness loads at once, keeps its pigments, and offers its turn in the enlarged view", () => {
    const html = renderWitnessHtml(sampleColor, "opening");
    expect(html).toContain('class="witness witness-opening"');
    expect(html).toContain('class="witness-img"');
    expect(html).not.toContain('loading="lazy"');
    expect(html).toContain('data-zoom-kind="color"');
    expect(html).toContain('data-zoom-rotate-a="Rotate North-Up"');
    expect(html).toContain("<figcaption>Bodleian Library, MS. Pococke 375, fols. 3v–4r (Cairo, 1456)</figcaption>");
  });

  test("a print below its passage loads lazily, blends into the paper, and has no turn", () => {
    const html = renderWitnessHtml(sampleMono, "passage");
    expect(html).toContain('class="witness witness-passage"');
    expect(html).toContain('class="witness-img is-mono"');
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain("data-zoom-rotate");
    expect(html).toContain('data-zoom-kind="monochrome"');
  });
});

describe("edition section, head, and witness resolvers", () => {
  test("Dante resolves sub-cantica realms, cantica heads, and Botticelli's Map of Hell", async () => {
    const { danteEdition } = await import("./manuscript/dante");
    expect(danteEdition.resolveSection("dante", "inferno-1")).toBe("inferno");
    expect(danteEdition.resolveSection("dante", "inferno-34")).toBe("cocytus");
    expect(danteEdition.resolveSection("dante", "purgatorio-5")).toBe("purgatorio");
    expect(danteEdition.resolveSection("dante", "purgatorio-30")).toBe("eden");
    expect(danteEdition.resolveSection("dante", "paradiso-10")).toBe("paradiso");
    expect(danteEdition.resolveSection("dante", "paradiso-33")).toBe("empyrean");

    const witnesses11 = danteEdition.witnessesForWork?.("inferno-11") ?? [];
    expect(witnesses11.map((w) => [w.id, w.cite, w.kind])).toEqual([["dante-botticelli-hell", undefined, "color"]]);
    expect(danteEdition.witnessesForWork?.("paradiso-33")).toEqual([]);

    const cantiche = danteEdition.groupsForCollection?.("dante") ?? [];
    expect(cantiche.map((g) => [g.id, g.section, g.title])).toEqual([
      ["inferno", "inferno", "Inferno"], ["purgatorio", "purgatorio", "Purgatorio"], ["paradiso", "paradiso", "Paradiso"],
    ]);
    expect(cantiche.map((g) => g.match("purgatorio-12"))).toEqual([false, true, false]);
    expect(cantiche[2]?.head?.rubric).toBe("Cantica Terza · Paradiso");
  });

  test("Machiavelli resolves civic realms, group heads, and five Arte diagrams, the first opening the work", async () => {
    const { machiavelliEdition } = await import("./manuscript/machiavelli");
    expect(machiavelliEdition.resolveSection("machiavelli", "principe")).toBe("principe");
    expect(machiavelliEdition.resolveSection("machiavelli", "arte-della-guerra")).toBe("arte");
    expect(machiavelliEdition.resolveSection("machiavelli", "discorsi-2")).toBe("discorsi");

    const witnesses = machiavelliEdition.witnessesForWork?.("arte-della-guerra") ?? [];
    expect(witnesses.map((w) => w.cite)).toEqual([undefined, "2.21", "3.8", "5.1", "6.3"]);
    expect(witnesses.every((w) => w.kind === "monochrome")).toBe(true);

    const groups = machiavelliEdition.groupsForCollection?.("machiavelli") ?? [];
    expect(groups.map((g) => g.id)).toEqual(["principe", "arte", "discorsi"]);
    expect(groups[1]?.head?.rubric).toContain("Orti Oricellari");
    expect(groups[2]?.head?.blurb).toContain("<i>Discorsi sopra la prima deca di Tito Livio</i>");
    expect(["principe", "arte-della-guerra", "discorsi-dedication", "discorsi-1", "discorsi-3"]
      .map((slug) => groups.find((g) => g.match(slug))?.id)).toEqual(["principe", "arte", "discorsi", "discorsi", "discorsi"]);
  });

  test("Eddas resolve Nordic realms, myth and hero groups, and the Ramsund and SÁM 66 witnesses", async () => {
    const { eddaEdition } = await import("./manuscript/edda");
    expect(eddaEdition.resolveSection("poetic-edda", "voluspa")).toBe("myth");
    expect(eddaEdition.resolveSection("poetic-edda", "fafnismal")).toBe("hero");
    expect(eddaEdition.resolveSection("prose-edda", "gylfaginning")).toBe("snorri");

    const eddaGroups = eddaEdition.groupsForCollection?.("poetic-edda") ?? [];
    expect(eddaGroups.map((g) => g.section)).toEqual(["myth", "hero"]);
    expect(eddaGroups[0]?.match("voluspa")).toBe(true);
    expect(eddaGroups[1]?.match("fafnismal")).toBe(true);
    expect(eddaEdition.headForCollection?.("prose-edda")?.rubric).toBe("Snorra Edda · Gylfaginning");

    expect(eddaEdition.witnessesForWork?.("fafnismal").map((w) => w.id)).toEqual(["edda-ramsund-sigurd"]);
    expect(eddaEdition.witnessesForWork?.("reginsmal").map((w) => w.id)).toEqual(["edda-ramsund-sigurd"]);
    expect(eddaEdition.witnessesForWork?.("gylfaginning")[0]?.kind).toBe("color");
    expect(eddaEdition.witnessesForWork?.("voluspa")).toEqual([]);
  });

  test("Ibn Khaldūn resolves tadhhīb realms, group heads, and the turnable al-Idrīsī map", async () => {
    const { muqaddimahEdition } = await import("./manuscript/muqaddimah");
    expect(muqaddimahEdition.resolveSection("muqaddimah", "preface")).toBe("history");
    expect(muqaddimahEdition.resolveSection("muqaddimah", "discussion-2")).toBe("climes");
    expect(muqaddimahEdition.resolveSection("muqaddimah", "discussion-6")).toBe("spirit");

    const muqGroups = muqaddimahEdition.groupsForCollection?.("muqaddimah") ?? [];
    expect(muqGroups.map((g) => g.id)).toEqual(["preface-intro", "book-one"]);

    const witnesses = muqaddimahEdition.witnessesForWork?.("discussion-2") ?? [];
    expect(witnesses).toHaveLength(1);
    expect(witnesses[0]?.kind).toBe("color");
    expect(witnesses[0]?.rotatable?.initialLabel).toContain("North-Up");
  });

  test("Ancient Greek resolves 4 historical realms, Homer's groups, and 3 witnesses", async () => {
    const { greekEdition } = await import("./manuscript/greek");
    expect(greekEdition.resolveSection("homer", "iliad-1")).toBe("archaic");
    expect(greekEdition.resolveSection("thucydides", "thucydides-1")).toBe("history");
    expect(greekEdition.resolveSection("diodorus", "library-1")).toBe("history");
    expect(greekEdition.resolveSection("strabo", "geography-17-1")).toBe("history");
    expect(greekEdition.resolveSection("philo", "against-flaccus")).toBe("history");
    expect(greekEdition.resolveSection("josephus", "against-apion-1")).toBe("history");
    expect(greekEdition.resolveSection(undefined, "against-apion-1")).toBe("history");
    expect(greekEdition.resolveSection("aristotle", "politics-1")).toBe("stoa");
    expect(greekEdition.resolveSection("aristotle", "metaphysics-1")).toBe("stoa");
    expect(greekEdition.resolveSection("aristotle", "poetics")).toBe("stoa");
    expect(greekEdition.resolveSection("marcus", "meditations-1")).toBe("stoa");
    expect(greekEdition.resolveSection("anna", "alexiad-prologue")).toBe("byzantine");

    const homerGroups = greekEdition.groupsForCollection?.("homer") ?? [];
    expect(homerGroups.map((g) => g.id)).toEqual(["iliad", "odyssey"]);
    expect(greekEdition.headForCollection?.("thucydides")?.blurb).toContain("κτῆμα ἐς αἰεί");

    expect(greekEdition.witnessesForWork?.("iliad-1")[0]?.shelfmark).toBe("British Library, Burney MS 86, fol. 1r (1059)");
    expect(greekEdition.witnessesForWork?.("thucydides-1")[0]?.id).toBe("grc-thucydides-mosaic");
    expect(greekEdition.witnessesForWork?.("alexiad-prologue")[0]?.id).toBe("grc-alexios-komnenos");
    expect(greekEdition.witnessesForWork?.("iliad-2")).toEqual([]);
  });

  test("Latin resolves 4 historical realms, Vergil and Aquinas groups, and 4 witnesses", async () => {
    const { latinEdition } = await import("./manuscript/latin");
    expect(latinEdition.resolveSection("vergil", "aeneid-1")).toBe("augustan");
    expect(latinEdition.resolveSection("cicero", "in-catilinam-1")).toBe("republic");
    expect(latinEdition.resolveSection("boethius", "consolation-2")).toBe("ravenna");
    expect(latinEdition.resolveSection("aquinas", "summa-theologiae-i")).toBe("scholastic");

    expect(latinEdition.groupsForCollection?.("vergil")?.map((g) => g.id)).toEqual(["eclogues", "georgics", "voyage", "latium"]);
    expect(latinEdition.groupsForCollection?.("aquinas")?.map((g) => g.id)).toEqual(["summa-theologiae", "scg-opuscula"]);

    expect(["aeneid-1", "aeneid-4", "consolation-2", "summa-theologiae-i"].map((slug) => latinEdition.witnessesForWork?.(slug)[0]?.id))
      .toEqual(["lat-vergilius-carthage", "lat-vergilius-dido", "lat-boethius-fortune", "lat-aquinas-summa-basel"]);
  });

  test("Vulgate resolves 5 canonical realms, OT/NT groups, and 4 witnesses", async () => {
    const { vulgateEdition } = await import("./manuscript/vulgate");
    expect(vulgateEdition.resolveSection("old-testament", "genesis")).toBe("law");
    expect(vulgateEdition.resolveSection("old-testament", "psalms")).toBe("wisdom");
    expect(vulgateEdition.resolveSection("old-testament", "isaiah")).toBe("prophets");
    expect(vulgateEdition.resolveSection("new-testament", "john")).toBe("gospels");
    expect(vulgateEdition.resolveSection("new-testament", "apocalypse")).toBe("apocalypse");

    expect(vulgateEdition.groupsForCollection?.("old-testament")?.map((g) => g.id)).toEqual([
      "pentateuch", "histories", "wisdom", "prophets",
    ]);
    expect(vulgateEdition.groupsForCollection?.("new-testament")?.map((g) => g.id)).toEqual([
      "gospels", "epistles", "apocalypse",
    ]);

    expect(["genesis", "ezra", "matthew", "apocalypse"].map((slug) => vulgateEdition.witnessesForWork?.(slug)[0]?.id))
      .toEqual(["vulg-gutenberg-genesis", "vulg-amiatinus-ezra", "vulg-kells-chirho", "vulg-durer-candlesticks"]);
    expect(vulgateEdition.witnessesForWork?.("apocalypse")[0]?.kind).toBe("monochrome");
  });

  test("Tanakh resolves 3 Masoretic realms, the Torah's head, canonical groups, and 3 witnesses", async () => {
    const { tanakhEdition } = await import("./manuscript/tanakh");
    expect(tanakhEdition.resolveSection("torah", "genesis")).toBe("torah");
    expect(tanakhEdition.resolveSection("neviim", "isaiah")).toBe("neviim");
    expect(tanakhEdition.resolveSection("ketuvim", "psalms")).toBe("ketuvim");

    expect(tanakhEdition.headForCollection?.("torah")?.blurb).toContain("vocalized");
    expect(tanakhEdition.headForCollection?.("torah")?.blurb).not.toContain("accented");

    expect(tanakhEdition.groupsForCollection?.("torah")).toBeUndefined();
    expect(tanakhEdition.groupsForCollection?.("neviim")?.map((g) => g.id)).toEqual([
      "former-prophets", "latter-prophets", "twelve-prophets",
    ]);
    expect(tanakhEdition.groupsForCollection?.("ketuvim")?.map((g) => g.id)).toEqual([
      "sifrei-emet", "five-scrolls", "late-writings",
    ]);

    expect(["genesis", "deuteronomy", "isaiah"].map((slug) => tanakhEdition.witnessesForWork?.(slug)[0]?.id))
      .toEqual(["tan-leningrad-carpet", "tan-aleppo-deuteronomy", "tan-great-isaiah-scroll"]);
  });

  test("Greek Bible resolves 7 realms, both Testaments' groups, and 5 manuscript witnesses", async () => {
    const { greekBibleEdition } = await import("./manuscript/greek-bible");
    expect(greekBibleEdition.theme).toBe("greek-bible");
    const realm = (collection: string, slug: string) => greekBibleEdition.resolveSection(collection, slug);
    expect(realm("septuagint", "genesis")).toBe("law");
    expect(realm("septuagint", "joshua-alexandrinus")).toBe("histories");
    expect(realm("septuagint", "odes")).toBe("wisdom");
    expect(realm("septuagint", "daniel-theodotion")).toBe("prophets");
    expect(realm("new-testament", "john")).toBe("gospels");
    expect(realm("new-testament", "romans")).toBe("epistles");
    expect(realm("new-testament", "revelation")).toBe("revelation");
    // A book's realm follows from its slug alone; a collection's page from its id; the contents page is the Law's.
    expect(realm("", "jude")).toBe("epistles");
    expect(realm("septuagint", "septuagint")).toBe("law");
    expect(realm("new-testament", "new-testament")).toBe("gospels");
    expect(greekBibleEdition.resolveSection("index")).toBe("law");
    expect(greekBibleEdition.resolveSection()).toBe("law");

    expect(greekBibleEdition.groupsForCollection?.("septuagint")?.map((g) => g.id)).toEqual([
      "law", "histories", "wisdom", "prophets",
    ]);
    expect(greekBibleEdition.groupsForCollection?.("new-testament")?.map((g) => g.id)).toEqual([
      "gospels-acts", "paul", "general", "revelation",
    ]);
    expect(greekBibleEdition.groupsForCollection?.("vulgate")).toBeUndefined();

    expect(["genesis", "joshua", "matthew", "luke", "1-john"].map((slug) => greekBibleEdition.witnessesForWork?.(slug)[0]?.id))
      .toEqual(["lxx-vienna-genesis", "lxx-codex-vaticanus", "gnt-codex-sinaiticus", "gnt-alexandrinus-luke", "gnt-alexandrinus-1john"]);
  });

  test("editions omit dividers and close with a section mark and native label", async () => {
    const { greekBibleEdition } = await import("./manuscript/greek-bible");
    const { muqaddimahEdition } = await import("./manuscript/muqaddimah");
    expect(greekBibleEdition.renderDivider("law")).toBe("");
    expect(greekBibleEdition.renderDivider("gospels")).toBe("");
    const tail = greekBibleEdition.renderTailpiece("Genesis", "law");
    expect(tail).toContain("ΤΕΛΟΣ · Genesis");
    expect(tail).toContain("ms-mark-diamond");
    expect(tail).toContain("<svg");
    expect(greekBibleEdition.renderTailpiece("Matthew", "gospels")).toContain("ms-mark-cross");
    const arabic = muqaddimahEdition.renderTailpiece("المقدمة", "history");
    expect(arabic).toContain("ms-mark-rosette");
    expect(arabic).toContain('lang="ar" dir="rtl">المقدمة</span>');
  });

  test("Gothic Bible resolves Codex Argenteus & Ambrosian Palimpsest realms, their heads, and 2 Uppsala folios", async () => {
    const { gothicEdition } = await import("./manuscript/gothic");
    expect(gothicEdition.resolveSection("gospels", "mark")).toBe("argenteus");
    expect(gothicEdition.resolveSection("epistles", "romans")).toBe("palimpsest");
    expect(gothicEdition.headForCollection?.("gospels")?.rubric).toContain("Argenteus");
    expect(gothicEdition.headForCollection?.("epistles")?.rubric).toContain("Ambrosiani");
    expect(["mark", "john"].map((slug) => gothicEdition.witnessesForWork?.(slug)[0]?.id)).toEqual(["got-argenteus-mark", "got-argenteus-john"]);
  });

  test("Codex Marianus resolves synoptic/johannine realms and the Marianus and Ostromir witnesses", async () => {
    const { slavonicEdition } = await import("./manuscript/slavonic");
    expect(slavonicEdition.resolveSection("codex-marianus", "mark")).toBe("synoptic");
    expect(slavonicEdition.resolveSection("codex-marianus", "luke")).toBe("johannine");
    expect(["mark", "luke"].map((slug) => slavonicEdition.witnessesForWork?.(slug)[0]?.id)).toEqual(["ocs-codex-marianus-36r", "ocs-ostromir-gospels"]);
  });

  test("escInlineHtml preserves inline italics while escaping unsafe tags", () => {
    expect(escInlineHtml('Ibn Khaldūn’s <i>Muqaddima</i> & <script>x</script>')).toBe(
      "Ibn Khaldūn’s <i>Muqaddima</i> &amp; &lt;script&gt;x&lt;/script&gt;",
    );
  });

  test("edition links preserve reader and collection routes but not arbitrary URLs or attributes", () => {
    expect(escInlineHtml('Read the <a href="#/persian/house-of-wisdom">Persian selections</a>.')).toBe(
      'Read the <a href="#/persian/house-of-wisdom">Persian selections</a>.',
    );
    expect(escInlineHtml('<a href="#/arabic"><img src=x> & Arabic</a>')).toBe(
      '<a href="#/arabic">&lt;img src=x&gt; &amp; Arabic</a>',
    );
    expect(escInlineHtml('<a href="https://example.org/">external</a>')).not.toContain("<a ");
    expect(escInlineHtml('<a href="#/latin" onclick="x()">Latin</a>')).not.toContain("<a ");
  });

  test("memoizeCssLoader evicts rejected promises and caches in-flight and resolved loads", async () => {
    let calls = 0;
    let resolveLoad!: (value: string) => void;
    const loadCss = memoizeCssLoader(() => {
      calls++;
      if (calls === 1) return Promise.reject(new Error("offline"));
      return new Promise<string>((resolve) => { resolveLoad = resolve; });
    });

    await expect(loadCss()).rejects.toThrow("offline");

    const first = loadCss();
    const second = loadCss();
    expect(second).toBe(first);
    expect(calls).toBe(2);

    resolveLoad("loaded");
    expect(await first).toBe("loaded");
    expect(await loadCss()).toBe("loaded");
    expect(calls).toBe(2);
  });

  test("manuscriptOfflineAssets collects each witness image once, without loading edition CSS", async () => {
    // Botticelli's Map of Hell opens both cantos; Paradiso 33 has no witness.
    const dante = await manuscriptOfflineAssets("italian", [{ collectionId: "dante", slugs: ["inferno-1", "inferno-11", "paradiso-33"] }]);
    expect(dante).toHaveLength(1);

    const muq = await manuscriptOfflineAssets("arabic", [{ collectionId: "muqaddimah", slugs: ["preface", "discussion-2"] }]);
    expect(muq).toHaveLength(1);
    // Does not inject edition stylesheets or mark the edition CSS loaded.
    expect(manuscriptSectionAttr("arabic", "muqaddimah")).toBe("");

    const plain = await manuscriptOfflineAssets("french-history", [{ slugs: ["michelet-t1-l1-c1"] }]);
    expect(plain).toEqual([]);
  });
});
