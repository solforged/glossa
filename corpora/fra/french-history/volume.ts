import { join } from "node:path";
import { load, type CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { cacheDir } from "../../../scripts/core/fetch";
import { hasClass } from "../../../scripts/core/html";
import { sha256 } from "../../../scripts/core/pins";
import { htmlFile, ID, TOMES, type Tome } from "./sources";

interface Layout {
  /** Direct body children that open each division, in print order; the first division opens the book. */
  sections: readonly (readonly [slug: string, selector: string | null])[];
  /**
   * Verbatim plain-text headings bound to site metadata, not numbered rows. Each array item
   * is one printed block; LF marks a printed line break. Other rubrics are numbered rows.
   */
  headings: Readonly<Partial<Record<string, readonly string[]>>>;
  /** Printed endnotes, numbered 1 to notes. */
  notes: number;
  /**
   * Older (2007–2009) transcriptions: plain-text license blocks in <pre>, endnotes as body paragraphs
   * after the contents, and editorial matter to leave out of the printed rows.
   */
  legacy?: {
    /** Anchor prefix of endnotes (#noteN) and their calls (#notetagN). */
    notePrefix: NotePrefix;
    /** Openings of the transcriber's notes (paragraphs or div.tn blocks), which are not printed text. */
    transcriberNotes: readonly string[];
    /** Openings of printed paragraphs whose <p> tag the transcription omits. */
    bareParagraphs: readonly string[];
    /** Printed endings of endnotes that the transcription leaves after the note's closing </p>, by note number. */
    noteTails?: Readonly<Record<string, string>>;
  };
  /** A 2012 transcription with plain-text license blocks but the newer markup of text and endnotes (tome XII). */
  licenseInPre?: true;
  /**
   * Printed notes that the transcription gives no call, by number, with the division whose
   * first row shows them. The reader cannot place a call the transcription lacks.
   */
  uncalledNotes?: Readonly<Record<string, string>>;
}

export type NotePrefix = "note" | "footnote";

// Selector IDs identify page anchors, not links to those pages.
export const layouts: Readonly<Record<Tome, Layout>> = {
  1: {
    sections: [
      ["michelet-t1-front", null],
      ["michelet-t1-preface-1869", "h2:has(#pagei)"],
      ["michelet-t1-preface-contents", "p:has(#pagexlv)"],
      ["michelet-t1-l1-c1", "p:has(#page1)"],
      ["michelet-t1-l1-c1-supplement", "h4:has(#eclair1_1)"],
      ["michelet-t1-l1-c2", "h3:has(#page43)"],
      ["michelet-t1-l1-c2-supplement", "h4:has(#eclair1_2)"],
      ["michelet-t1-l1-c3", "h3:has(#page77)"],
      ["michelet-t1-l1-c3-supplement", "h4:has(#eclair1_3)"],
      ["michelet-t1-l1-c4", "h3:has(#page136)"],
      ["michelet-t1-l1-c4-supplement", "h4:has(#eclair1_4)"],
      ["michelet-t1-l2-c1", "h2:has(#page179)"],
      ["michelet-t1-l2-c1-supplement", "h4:has(#eclair2_1)"],
      ["michelet-t1-l2-c2", "h3:has(#page303)"],
      ["michelet-t1-contents", "h2:has(#page367)"],
    ],
    headings: {
      "michelet-t1-preface-1869": ["PRÉFACE DE 1869"],
      "michelet-t1-l1-c1": ["HISTOIRE DE FRANCE", "LIVRE PREMIER\nCELTES.—IBÈRES.—ROMAINS", "CHAPITRE PREMIER\nCELTES ET IBÈRES"],
      "michelet-t1-l1-c2": ["CHAPITRE II\nÉTAT DE LA GAULE DANS LE SIÈCLE QUI PRÉCÈDE LA CONQUÊTE—DRUIDISME—CONQUÊTE DE CÉSAR"],
      "michelet-t1-l1-c3": ["CHAPITRE III\nLA GAULE SOUS L'EMPIRE.—DÉCADENCE DE L'EMPIRE.—GAULE CHRÉTIENNE."],
      "michelet-t1-l1-c4": ["CHAPITRE IV\nRÉCAPITULATION—SYSTÈMES DIVERS—INFLUENCE DES RACES INDIGÈNES, DES RACES ÉTRANGÈRES—SOURCES CELTIQUES ET LATINES DE LA LANGUE FRANÇAISE—DESTINÉE DE LA RACE CELTIQUE"],
      "michelet-t1-l2-c1": ["LIVRE II\nLES ALLEMANDS", "CHAPITRE PREMIER\nMONDE GERMANIQUE—INVASION—MÉROVINGIENS"],
      "michelet-t1-l2-c2": ["CHAPITRE II\nCARLOVINGIENS—VIIIe, IXe ET Xe SIÈCLES"],
    },
    notes: 318,
  },
  // Tome II opens mid-book: its first chapter continues Livre II, chapter II, of tome I.
  2: {
    sections: [
      ["michelet-t2-front", null],
      ["michelet-t2-l2-c3", "h1:has(#page1)"],
      ["michelet-t2-l3", "h2:has(#page79)"],
      ["michelet-t2-l3-supplement", "h3:has(#page194)"],
      ["michelet-t2-l4-c1", "h2:has(#page199)"],
      ["michelet-t2-l4-c2", "h3:has(#page226)"],
      ["michelet-t2-l4-c3", "h3:has(#page272)"],
      ["michelet-t2-l4-c4", "h3:has(#page310)"],
      ["michelet-t2-l4-c5", "h3:has(#page353)"],
      ["michelet-t2-contents", "h2:has(#page429)"],
    ],
    headings: {
      "michelet-t2-l2-c3": ["HISTOIRE DE FRANCE", "CHAPITRE III\nSuite du chapitre II\nDISSOLUTION DE L'EMPIRE CARLOVINGIEN"],
      "michelet-t2-l3": ["LIVRE III\nTABLEAU DE LA FRANCE"],
      "michelet-t2-l4-c1": ["LIVRE IV", "CHAPITRE PREMIER\nL'AN 1000. LE ROI DE FRANGE ET LE PAPE FRANÇAIS. ROBERT ET GERBERT.—FRANCE FÉODALE\n1000-1031"],
      "michelet-t2-l4-c2": ["CHAPITRE II\nXIe SIÈCLE.—GRÉGOIRE VII.—ALLIANCE DES NORMANDS ET DE L'ÉGLISE.—CONQUÊTES DES DEUX-SICILES ET DE L'ANGLETERRE.\n1026-1095"],
      "michelet-t2-l4-c3": ["CHAPITRE III\nLA CROISADE\n1095-1099"],
      "michelet-t2-l4-c4": ["CHAPITRE IV\nSUITES DE LA CROISADE—LES COMMUNES\n—ABAILARD\n—PREMIÈRE MOITIÉ DU XIIe SIÈCLE\n1100-1135"],
      "michelet-t2-l4-c5": ["CHAPITRE V\nLE ROI DE FRANCE ET LE ROI D'ANGLETERRE. LOUIS LE JEUNE, HENRI II (PLANTAGENET).—SECONDE CROISADE; HUMILIATION DE LOUIS.—THOMAS BECKET, HUMILIATION D'HENRI (SECONDE MOITIÉ DU XIIe SIÈCLE).\n1135-1180"],
    },
    notes: 515,
  },
  // Tome III opens mid-book too: Livre IV continues from tome II's chapter V.
  3: {
    sections: [
      ["michelet-t3-front", null],
      ["michelet-t3-l4-c6", "h1:has(+ h3 #page001)"],
      ["michelet-t3-l4-c7", "h3:has(#page059)"],
      ["michelet-t3-l4-c8", "h3:has(#page116)"],
      ["michelet-t3-l4-supplement", "h3:has(#page196)"],
      ["michelet-t3-l5-c1", "h2:has(#page235)"],
      ["michelet-t3-l5-c2", "h3:has(#page263)"],
      ["michelet-t3-contents", "h2:has(+ span #page335)"],
    ],
    headings: {
      "michelet-t3-l4-c6": ["HISTOIRE DE FRANCE", "CHAPITRE VI", "1200. INNOCENT III. — LE PAPE PRÉVAUT PAR LES ARMES DES FRANÇAIS DU NORD, SUR LE ROI D'ANGLETERRE ET L'EMPEREUR D'ALLEMAGNE, SUR L'EMPIRE GREC ET SUR LES ALBIGEOIS. — GRANDEUR DU ROI DE FRANCE.", "1180-1204"],
      "michelet-t3-l4-c7": ["CHAPITRE VII", "RUINE DE JEAN. — DÉFAITE DE L'EMPEREUR. — GUERRE DES ALBIGEOIS. — GRANDEUR DU ROI DE FRANCE", "1204-1216"],
      "michelet-t3-l4-c8": ["CHAPITRE VIII", "PREMIÈRE MOITIÉ DU XIIIe SIÈCLE — MYSTICISME — LOUIS IX — SAINTETÉ DU ROI DE FRANCE", "1218-1270"],
      "michelet-t3-l4-supplement": ["ÉCLAIRCISSEMENTS", "LUTTE DES MENDIANTS DE L'UNIVERSITÉ — SAINT THOMAS — DOUTES DE SAINT LOUIS — LA PASSION, COMME PRINCIPE D'ART AU MOYEN ÂGE."],
      "michelet-t3-l5-c1": ["LIVRE V", "CHAPITRE PREMIER", "VÊPRES SICILIENNES", "1270-1299"],
      "michelet-t3-l5-c2": ["CHAPITRE II", "PHILIPPE LE BEL — BONIFACE VIII", "1285-1304"],
    },
    notes: 390,
    legacy: {
      notePrefix: "note",
      transcriberNotes: ["[Notes au lecteur de ce fichier digital."],
      bareParagraphs: ["La mort d'Henri II fut un malheur pour Philippe;"],
    },
  },
  // Tome IV opens with the 1837 preface, then continues Livre V from tome III's chapter II.
  4: {
    sections: [
      ["michelet-t4-front", null],
      ["michelet-t4-preface", "h1:has(+ h2 #page001)"],
      ["michelet-t4-l5-c3", "h2:has(#page003)"],
      ["michelet-t4-l5-c4", "h3:has(#page044)"],
      ["michelet-t4-l5-c5", "h3:has(#page101)"],
      ["michelet-t4-l6-c1", "h2:has(#page156)"],
      ["michelet-t4-l6-c2", "h3:has(#page238)"],
      ["michelet-t4-l6-c3", "h3:has(#page260)"],
      ["michelet-t4-contents", "h2:has(#page331)"],
    ],
    headings: {
      "michelet-t4-preface": ["HISTOIRE DE FRANCE", "PRÉFACE DE 1837"],
      "michelet-t4-l5-c3": ["LIVRE V.", "CHAPITRE III.", "L'OR — LE FISC — LES TEMPLIERS", "1305-1307."],
      "michelet-t4-l5-c4": ["CHAPITRE IV.", "— SUITE —\nDESTRUCTION DE L'ORDRE DU TEMPLE", "1307-1314."],
      "michelet-t4-l5-c5": ["CHAPITRE V.", "SUITE DU RÈGNE DE PHILIPPE LE BEL\n— SES TROIS FILS — PROCÈS — INSTITUTIONS", "1314-1328."],
      "michelet-t4-l6-c1": ["LIVRE VI.", "CHAPITRE PREMIER.", "L'ANGLETERRE — PHILIPPE DE VALOIS", "1328-1349."],
      "michelet-t4-l6-c2": ["CHAPITRE II.", "JEAN — BATAILLE DE POITIERS", "1350-1356."],
      "michelet-t4-l6-c3": ["CHAPITRE III.", "— SUITE —\nÉTATS GÉNÉRAUX — PARIS — JACQUERIE — PESTE", "1356-1364."],
    },
    notes: 452,
    legacy: {
      notePrefix: "footnote",
      transcriberNotes: ["[Transcriber's note: Seules les erreurs", "La note 276 n'étant pas complète"],
      bareParagraphs: [],
      noteTails: { 421: "1860.]" },
    },
  },
  // Tome V opens with the 1840 preface, then ends Livre VI and has Livres VII–VIII.
  5: {
    sections: [
      ["michelet-t5-front", null],
      ["michelet-t5-preface", "h2:has(#pagei)"],
      ["michelet-t5-l6-c4", "h2:has(#page1)"],
      ["michelet-t5-l7-c1", "h2:has(#page73)"],
      ["michelet-t5-l7-c2", "h3:has(#page105)"],
      ["michelet-t5-l7-c3", "h3:has(#page129)"],
      ["michelet-t5-l8-c1", "h2:has(#page163)"],
      ["michelet-t5-l8-c2", "h3:has(#page226)"],
      ["michelet-t5-l8-c3", "h3:has(#page280)"],
      ["michelet-t5-contents", "h2:has(#page337)"],
    ],
    headings: {
      "michelet-t5-preface": ["PRÉFACE DE 1840"],
      "michelet-t5-l6-c4": ["LIVRE VI", "CHAPITRE IV", "CHARLES V—EXPULSION DES ANGLAIS\n1364-1380"],
      "michelet-t5-l7-c1": ["LIVRE VII", "CHAPITRE PREMIER", "JEUNESSE DE CHARLES VI\n1380-1383"],
      "michelet-t5-l7-c2": ["CHAPITRE II", "JEUNESSE DE CHARLES VI\nSUITE\n1384-1391"],
      "michelet-t5-l7-c3": ["CHAPITRE III", "FOLIE DE CHARLES VI\n1392-1400"],
      "michelet-t5-l8-c1": ["LIVRE VIII", "CHAPITRE PREMIER", "LE DUC D'ORLÉANS, LE DUC DE BOURGOGNE—MEURTRE DU DUC D'ORLÉANS\n1400-1407"],
      "michelet-t5-l8-c2": ["CHAPITRE II", "LUTTE DES DEUX PARTIS.—CABOCHIENS.—ESSAIS DE RÉFORME DANS L'ÉTAT ET DANS L'ÉGLISE\n1408-1414"],
      "michelet-t5-l8-c3": ["CHAPITRE III", "ESSAIS DE RÉFORME DANS L'ÉTAT ET DANS L'ÉGLISE—CABOCHIENS DE PARIS; GRANDE ORDONNANCE—CONCILES DE PISE ET DE CONSTANCE.\n1409-1415"],
    },
    notes: 451,
  },
  // Tome VI: Livres IX–X and the opening of Livre XI.
  6: {
    sections: [
      ["michelet-t6-front", null],
      ["michelet-t6-l9-c1", "h2:has(#page1)"],
      ["michelet-t6-l9-c2", "h3:has(#page48)"],
      ["michelet-t6-l9-c3", "h3:has(#page90)"],
      ["michelet-t6-l10-c1", "h2:has(#page133)"],
      ["michelet-t6-l10-c2", "h3:has(#page153)"],
      ["michelet-t6-l10-c3", "h3:has(#page176)"],
      ["michelet-t6-l10-c4", "h3:has(#page220)"],
      ["michelet-t6-l11-c1", "h2:has(#page308)"],
      ["michelet-t6-contents", "h2:has(#page346)"],
    ],
    headings: {
      "michelet-t6-l9-c1": ["LIVRE IX", "CHAPITRE PREMIER\nL'ANGLETERRE: L'ÉTAT, L'ÉGLISE.—AZINCOURT.\n1414-1415"],
      "michelet-t6-l9-c2": ["CHAPITRE II\nMORT DU CONNÉTABLE D'ARMAGNAC; MORT DU DUC DE BOURGOGNE—HENRI V\n1416-1421"],
      "michelet-t6-l9-c3": ["CHAPITRE III\n—SUITE—\nCONCILE DE CONSTANCE—MORT DE CHARLES VI ET D'HENRI V DEUX ROIS DE FRANCE, CHARLES VII ET HENRI VI\n1414-1422"],
      "michelet-t6-l10-c1": ["LIVRE X", "CHAPITRE PREMIER\nCHARLES VII—HENRI VI—L'IMITATION—LA PUCELLE\n1422-1429"],
      "michelet-t6-l10-c2": ["CHAPITRE II\nCHARLES VII—HENRI VI—SIÉGE D'ORLÉANS\n1422-1429"],
      "michelet-t6-l10-c3": ["CHAPITRE III\nLA PUCELLE D'ORLÉANS\n1429"],
      "michelet-t6-l10-c4": ["CHAPITRE IV\nLE CARDINAL DE WINCHESTER.—PROCÈS ET MORT DE LA PUCELLE\n1429-1431"],
      "michelet-t6-l11-c1": ["LIVRE XI", "CHAPITRE PREMIER\nHENRI VI ET CHARLES VII.—DISCORDE DE L'ANGLETERRE; RÉCONCILIATION DES PRINCES FRANÇAIS.—ÉTAT DE LA FRANCE.\n1431-1440"],
    },
    notes: 568,
  },
  // Tome VII: the rest of Livre XI, Livres XII–XIII and the opening of Livre XIV.
  7: {
    sections: [
      ["michelet-t7-front", null],
      ["michelet-t7-l11-c2", "h2:has(#page1)"],
      ["michelet-t7-l11-c3", "h3:has(#page43)"],
      ["michelet-t7-l12-c1", "h2:has(#page91)"],
      ["michelet-t7-l12-c2", "h3:has(#page141)"],
      ["michelet-t7-l12-c3", "h3:has(#page156)"],
      ["michelet-t7-l12-c4", "h3:has(#page171)"],
      ["michelet-t7-l13-c1", "h2:has(#page193)"],
      ["michelet-t7-l13-c2", "h3:has(#page231)"],
      ["michelet-t7-l14-c1", "h2:has(#page276)"],
      ["michelet-t7-contents", "h2:has(#page323)"],
    ],
    headings: {
      "michelet-t7-l11-c2": ["LIVRE XI", "CHAPITRE II\nRÉFORME ET PACIFICATION DE LA FRANCE\n1439-1448"],
      "michelet-t7-l11-c3": ["CHAPITRE III\nTROUBLES DE L'ANGLETERRE.—LES ANGLAIS CHASSÉS DE FRANCE\n1442-1453"],
      "michelet-t7-l12-c1": ["LIVRE XII", "CHAPITRE PREMIER\nCHARLES VII. PHILIPPE LE BON.—GUERRE DE FLANDRE.\n1436-1453"],
      "michelet-t7-l12-c2": ["CHAPITRE II\nGRANDEUR DE LA MAISON DE BOURGOGNE. SES FÊTES—LA RENAISSANCE\n1453-1454"],
      "michelet-t7-l12-c3": ["CHAPITRE III\nRIVALITÉ DE CHARLES VII ET DE PHILIPPE LE BON—JACQUES CŒUR—LE DAUPHIN LOUIS\n1452-1456"],
      "michelet-t7-l12-c4": ["CHAPITRE IV\nSUITE DE LA RIVALITÉ DE CHARLES VII ET DE PHILIPPE LE BON\n1456-1461"],
      "michelet-t7-l13-c1": ["LIVRE XIII", "CHAPITRE PREMIER\nLOUIS XI\n1461-1463"],
      "michelet-t7-l13-c2": ["CHAPITRE II\nLOUIS XI—SA RÉVOLUTION\n1462-1464"],
      "michelet-t7-l14-c1": ["LIVRE XIV", "CHAPITRE PREMIER\nCONTRE-RÉVOLUTION FÉODALE: BIEN PUBLIC\n1465"],
    },
    notes: 491,
  },
  // Tome VIII: Livres XV–XVII, to the death of Louis XI.
  8: {
    sections: [
      ["michelet-t8-front", null],
      ["michelet-t8-l15-c1", "h2:has(#page1)"],
      ["michelet-t8-l15-c2", "h3:has(#page56)"],
      ["michelet-t8-l15-c3", "h3:has(#page86)"],
      ["michelet-t8-l15-c4", "h3:has(#page115)"],
      ["michelet-t8-l16-c1", "h2:has(#page154)"],
      ["michelet-t8-l16-c2", "h3:has(#page187)"],
      ["michelet-t8-l16-c3", "h3:has(#page219)"],
      ["michelet-t8-l17-c1", "h2:has(#page243)"],
      ["michelet-t8-l17-c2", "h3:has(#page263)"],
      ["michelet-t8-l17-c3", "h3:has(#page281)"],
      ["michelet-t8-l17-c4", "h3:has(#page303)"],
      ["michelet-t8-l17-c5", "h3:has(#page328)"],
      ["michelet-t8-contents", "h2:has(#page360)"],
    ],
    headings: {
      "michelet-t8-l15-c1": ["LIVRE XV", "CHAPITRE PREMIER\nLOUIS XI REPREND LA NORMANDIE—CHARLES LE TÉMÉRAIRE RUINE DINANT ET LIÉGE\n1466-1468"],
      "michelet-t8-l15-c2": ["CHAPITRE II\n—SUITE—\nSAC DE DINANT\n1466"],
      "michelet-t8-l15-c3": ["CHAPITRE III\nALLIANCE DU DUC DE BOURGOGNE ET DE L'ANGLETERRE—REDDITION DE LIÉGE\n1466-1467"],
      "michelet-t8-l15-c4": ["CHAPITRE IV\nPÉRONNE.—DESTRUCTION DE LIÉGE\n1468"],
      "michelet-t8-l16-c1": ["LIVRE XVI", "CHAPITRE PREMIER\nDIVERSIONS D'ANGLETERRE.—MORT DU FRÈRE DE LOUIS XI. BEAUVAIS\n1469-1472"],
      "michelet-t8-l16-c2": ["CHAPITRE II\nDIVERSION ALLEMANDE\n1473-1475"],
      "michelet-t8-l16-c3": ["CHAPITRE III\nDESCENTE ANGLAISE\n1475"],
      "michelet-t8-l17-c1": ["LIVRE XVII", "CHAPITRE PREMIER\nGUERRE DES SUISSES—BATAILLE DE GRANSON ET DE MORAT\n1476"],
      "michelet-t8-l17-c2": ["CHAPITRE II\nNANCY—MORT DE CHARLES LE TÉMÉRAIRE\n1476-1477"],
      "michelet-t8-l17-c3": ["CHAPITRE III\nCONTINUATION—RUINE DU TÉMÉRAIRE—MARIE ET MAXIMILIEN\n1477"],
      "michelet-t8-l17-c4": ["CHAPITRE IV\nOBSTACLES—DÉFIANCES—PROCÈS DU DUC DE NEMOURS\n1477-1479"],
      "michelet-t8-l17-c5": ["CHAPITRE V\nLOUIS XI TRIOMPHE, RECUEILLE ET MEURT\n1480-1482"],
    },
    notes: 456,
  },
  // Tome IX, the Renaissance: an untitled preface, an introduction in fourteen sections and Livre I, chapters I–XVII (1483–1515).
  // Several section and chapter rubrics carry note calls, so those rubrics stay numbered rows.
  9: {
    sections: [
      ["michelet-t9-front", null],
      ["michelet-t9-preface", "p:has(#pagei)"],
      ["michelet-t9-intro-1", "h2:has(#page5)"],
      ["michelet-t9-intro-2", "h3:contains(\"§ II\")"],
      ["michelet-t9-intro-3", "h3:contains(\"§ III\")"],
      ["michelet-t9-intro-4", "h3:contains(\"§ IV\")"],
      ["michelet-t9-intro-5", "h3:contains(\"§ V\")"],
      ["michelet-t9-intro-6", "h3:contains(\"§ VI\")"],
      ["michelet-t9-intro-7", "h3:contains(\"§ VII\")"],
      ["michelet-t9-intro-8", "h3:contains(\"§ VIII\")"],
      ["michelet-t9-intro-9", "h3:contains(\"§ IX\")"],
      ["michelet-t9-intro-10", "h3:contains(\"§ X\")"],
      ["michelet-t9-intro-11", "h3:contains(\"§ XI\")"],
      ["michelet-t9-intro-12", "h3:contains(\"§ XII\")"],
      ["michelet-t9-intro-13", "h3:contains(\"§ XIII\")"],
      ["michelet-t9-intro-14", "h3:contains(\"§ XIV\")"],
      ["michelet-t9-l1-c1", "h1:has(#page123)"],
      ["michelet-t9-l1-c2", "h3:has(#page141)"],
      ["michelet-t9-l1-c3", "h3:has(#page160)"],
      ["michelet-t9-l1-c4", "h3:has(#page175)"],
      ["michelet-t9-l1-c5", "h3:has(#page188)"],
      ["michelet-t9-l1-c6", "h3:has(#page210)"],
      ["michelet-t9-l1-c7", "h3:has(#page228)"],
      ["michelet-t9-l1-c8", "h3:has(#page241)"],
      ["michelet-t9-l1-c9", "h3:has(#page264)"],
      ["michelet-t9-l1-c10", "h3:has(#page276)"],
      ["michelet-t9-l1-c11", "h3:has(#page289)"],
      ["michelet-t9-l1-c12", "h3:has(#page310)"],
      ["michelet-t9-l1-c13", "h3:has(#page338)"],
      ["michelet-t9-l1-c14", "h3:has(#page354)"],
      ["michelet-t9-l1-c15", "h3:has(#page363)"],
      ["michelet-t9-l1-c16", "h3:has(#page382)"],
      ["michelet-t9-l1-c17", "h3:has(#page394)"],
      ["michelet-t9-contents", "h2:has(#page402)"],
    ],
    headings: {
      "michelet-t9-intro-1": ["INTRODUCTION"],
      "michelet-t9-l1-c1": ["HISTOIRE\nDE FRANCE\n\nAU XVIe SIÈCLE", "LIVRE PREMIER", "CHAPITRE PREMIER\nLA FRANCE, RÉUNIE SOUS CHARLES VIII, ENVAHIT L'ITALIE\n1483-1494"],
      "michelet-t9-l1-c2": ["CHAPITRE II\nDÉCOUVERTE DE L'ITALIE\n1494-1495"],
      "michelet-t9-l1-c3": ["CHAPITRE III\nLA DÉCOUVERTE DE ROME—FORNOUE\n1495"],
      "michelet-t9-l1-c4": ["CHAPITRE IV\nRÉSULTATS GÉNÉRAUX—LA FRANCE SE CARACTÉRISE—L'ARMÉE ADOPTE ET DÉFEND PISE, MALGRÉ LE ROI.\n1496"],
      "michelet-t9-l1-c6": ["CHAPITRE VI\nAVÉNEMENT DE CÉSAR BORGIA—SON ALLIANCE AVEC GEORGES D'AMBOISE\n1498-1504"],
      "michelet-t9-l1-c7": ["CHAPITRE VII\nLA CHUTE DE CÉSAR BORGIA—LA DÉCONFITURE D'AMBOISE ET DE LOUIS XII\n1501-1503"],
      "michelet-t9-l1-c8": ["CHAPITRE VIII\nLA FRANCE PORTE LE DERNIER COUP À L'ITALIE—LIGUE DE CAMBRAI\n1504-1509"],
      "michelet-t9-l1-c9": ["CHAPITRE IX\nLA PUNITION DE LA FRANCE.—LIGUE SAINTE CONTRE ELLE\n1510-1512"],
      "michelet-t9-l1-c10": ["CHAPITRE X\nLA BATAILLE DE RAVENNE.—LE DANGER DE LA FRANCE\n1512-1514"],
      "michelet-t9-l1-c11": ["CHAPITRE XI\nLA SITUATION S'ÉCLAIRCIT.—L'ANTIQUITÉ. ÉRASME. LES ÉTIENNE\n1512-1514"],
      "michelet-t9-l1-c12": ["CHAPITRE XII\nLA SITUATION RESTE ENCORE OBSCURE.—DE MICHEL-ANGE, COMME PROPHÈTE\n1512-1514"],
      "michelet-t9-l1-c13": ["CHAPITRE XIII\nCHARLES-QUINT\n1512-1514"],
      "michelet-t9-l1-c14": ["CHAPITRE XIV\nFRANÇOIS Ier\n1512-1514"],
      "michelet-t9-l1-c15": ["CHAPITRE XV\nMARIGNAN\n1515"],
      "michelet-t9-l1-c16": ["CHAPITRE XVI\nESPÉRANCES DE L'EUROPE.—FRANÇOIS Ier REPOUSSE L'ITALIE ET L'ALLEMAGNE\n1515"],
      "michelet-t9-l1-c17": ["CHAPITRE XVII\nCARACTÈRE DE CE PREMIER ÂGE DE LA RENAISSANCE\n1515"],
    },
    notes: 33,
  },
  // Tome X, the Reformation: a preface, a note on method and chapters I–XXI (1508–1547), not grouped into books.
  10: {
    sections: [
      ["michelet-t10-front", null],
      ["michelet-t10-preface", "h1:has(+ p #pageI)"],
      ["michelet-t10-method", "h2:has(#page9)"],
      ["michelet-t10-c1", "h3:has(#page11)"],
      ["michelet-t10-c2", "h3:has(#page33)"],
      ["michelet-t10-c3", "h3:has(#page49)"],
      ["michelet-t10-c4", "h3:has(#page63)"],
      ["michelet-t10-c5", "h3:has(#page81)"],
      ["michelet-t10-c6", "h3:has(#page101)"],
      ["michelet-t10-c7", "h3:has(#page122)"],
      ["michelet-t10-c8", "h3:has(#page143)"],
      ["michelet-t10-c9", "h3:has(#page172)"],
      ["michelet-t10-c10", "h3:has(#page188)"],
      ["michelet-t10-c11", "h3:has(#page209)"],
      ["michelet-t10-c12", "h3:has(#page220)"],
      ["michelet-t10-c13", "h3:has(#page243)"],
      ["michelet-t10-c14", "h3:has(#page258)"],
      ["michelet-t10-c15", "h3:has(#page275)"],
      ["michelet-t10-c16", "h3:has(#page307)"],
      ["michelet-t10-c17", "h3:has(#page323)"],
      ["michelet-t10-c18", "h3:has(#page343)"],
      ["michelet-t10-c19", "h3:has(#page358)"],
      ["michelet-t10-c20", "h3:has(#page378)"],
      ["michelet-t10-c21", "h3:has(#page406)"],
      ["michelet-t10-contents", "h2:has(#page431)"],
    ],
    headings: {
      "michelet-t10-preface": ["HISTOIRE DE FRANCE"],
      "michelet-t10-method": ["NOTE DE LA MÉTHODE"],
      "michelet-t10-c1": ["CHAPITRE PREMIER", "LE TURC.—LES JUIFS\n1508-1512"],
      "michelet-t10-c2": ["CHAPITRE II"],
      "michelet-t10-c3": ["CHAPITRE III", "LA BANQUE—L'ÉLECTION IMPÉRIALE ET LES INDULGENCES\n1516-1519"],
      "michelet-t10-c4": ["CHAPITRE IV", "—SUITE—\nLA BANQUE—LES INDULGENCES DE L'ÉLECTION\n1516-1519"],
      "michelet-t10-c5": ["CHAPITRE V", "RÉACTION CONTRE LA BANQUE—MELANCOLIA—LUTHER—LA MUSIQUE\n1516-1519"],
      "michelet-t10-c6": ["CHAPITRE VI", "—SUITE—\nLUTHER\n1517-1523"],
      "michelet-t10-c7": ["CHAPITRE VII", "LA COUR, LA RÉFORME, LA GUERRE IMMINENTE—LE CAMP DU DRAP D'OR\n1520"],
      "michelet-t10-c8": ["CHAPITRE VIII", "LA GUERRE.—LA RÉFORME.—MARGUERITE\n1521-1522"],
      "michelet-t10-c9": ["CHAPITRE IX"],
      "michelet-t10-c10": ["CHAPITRE X", "LA DÉFECTION DU CONNÉTABLE.—SON INVASION\n1523-1524"],
      "michelet-t10-c11": ["CHAPITRE XI"],
      "michelet-t10-c12": ["CHAPITRE XII", "LA CAPTIVITÉ\n1525"],
      "michelet-t10-c13": ["CHAPITRE XIII", "LE TRAITÉ DE MADRID ET SA VIOLATION\n1525-1526"],
      "michelet-t10-c14": ["CHAPITRE XIV", "LE SAC DE ROME\n1527"],
      "michelet-t10-c15": ["CHAPITRE XV", "SOLIMAN SAUVE L'EUROPE\n1529-1532"],
      "michelet-t10-c16": ["CHAPITRE XVI", "LA RÉFORME FRANÇAISE\n1521-1526"],
      "michelet-t10-c17": ["CHAPITRE XVII", "SUITE DE LA RÉFORME EN FRANCE ET EN ANGLETERRE\n1526-1535"],
      "michelet-t10-c18": ["CHAPITRE XVIII", "FLUCTUATION DU ROI ENTRE L'ANCIEN ET LE NOUVEL ESPRIT\n1530-1535"],
      "michelet-t10-c19": ["CHAPITRE XIX", "FRANÇOIS Ier ET CHARLES-QUINT—FONTAINEBLEAU—LE GARGANTUA\n1535"],
      "michelet-t10-c20": ["CHAPITRE XX", "ROME ET LES JÉSUITES—INVASION DE LA PROVENCE—FRANÇOIS Ier CÈDE À LA RÉACTION\n1535-1538"],
      "michelet-t10-c21": ["CHAPITRE XXI", "DERNIÈRE GUERRE, RUINE ET MORT DE FRANÇOIS Ier\n1539-1547"],
    },
    notes: 31,
  },
  // Tome XI, the Wars of Religion: an untitled preface (1856) and chapters I–XXVI (1547–1572), not grouped into books, without endnotes.
  11: {
    sections: [
      ["michelet-t11-front", null],
      ["michelet-t11-preface", "p:has(#pageI)"],
      ["michelet-t11-c1", "h1:has(#page9)"],
      ["michelet-t11-c2", "h3:has(#page21)"],
      ["michelet-t11-c3", "h3:has(#page36)"],
      ["michelet-t11-c4", "h3:has(#page55)"],
      ["michelet-t11-c5", "h3:has(#page74)"],
      ["michelet-t11-c6", "h3:has(#page89)"],
      ["michelet-t11-c7", "h3:has(#page103)"],
      ["michelet-t11-c8", "h3:has(#page117)"],
      ["michelet-t11-c9", "h3:has(#page135)"],
      ["michelet-t11-c10", "h3:has(#page159)"],
      ["michelet-t11-c11", "h3:has(#page174)"],
      ["michelet-t11-c12", "h3:has(#page193)"],
      ["michelet-t11-c13", "h3:has(#page207)"],
      ["michelet-t11-c14", "h3:has(#page232)"],
      ["michelet-t11-c15", "h3:has(#page240)"],
      ["michelet-t11-c16", "h3:has(#page249)"],
      ["michelet-t11-c17", "h3:has(#page274)"],
      ["michelet-t11-c18", "h3:has(#page284)"],
      ["michelet-t11-c19", "h3:has(#page294)"],
      ["michelet-t11-c20", "h3:has(#page309)"],
      ["michelet-t11-c21", "h3:has(#page324)"],
      ["michelet-t11-c22", "h3:has(#page343)"],
      ["michelet-t11-c23", "h3:has(#page358)"],
      ["michelet-t11-c24", "h3:has(#page372)"],
      ["michelet-t11-c25", "h3:has(#page385)"],
      ["michelet-t11-c26", "h3:has(#page394)"],
      ["michelet-t11-contents", "h2:has(#page409)"],
    ],
    headings: {
      "michelet-t11-c1": ["HISTOIRE DE FRANCE\nAU XVIe SIÈCLE", "CHAPITRE PREMIER\nHENRI II—LA COUR ET LA FRANCE—AFFAIRE DE JARNAC\n1547"],
      "michelet-t11-c2": ["CHAPITRE II\nLE COUP DE JARNAC—10 JUILLET\n1547"],
      "michelet-t11-c3": ["CHAPITRE III\nDIANE.—CATHERINE.—LES GUISES\n1547-1559"],
      "michelet-t11-c4": ["CHAPITRE IV\nL'INTRIGUE ESPAGNOLE\n1547-1559"],
      "michelet-t11-c5": ["CHAPITRE V\nLES MARTYRS\n1547-1559"],
      "michelet-t11-c6": ["CHAPITRE VI\nL'ÉCOLE DES MARTYRS\n1547-1559"],
      "michelet-t11-c7": ["CHAPITRE VII\nPOLITIQUE DES GUISES—LA GUERRE—METZ\n1548-1552"],
      "michelet-t11-c8": ["CHAPITRE VIII\nRONSARD—MARIE LA SANGUINAIRE—SAINT-QUENTIN\n1553-1558"],
      "michelet-t11-c9": ["CHAPITRE IX\nPERSÉCUTION—MORT D'HENRI II\n1558-1559"],
      "michelet-t11-c10": ["CHAPITRE X\nROYAUTÉ DES GUISES SOUS FRANÇOIS II\n1559-1560"],
      "michelet-t11-c11": ["CHAPITRE XI\nTERRORISME DES GUISES—LA RENAUDIE\n1560"],
      "michelet-t11-c12": ["CHAPITRE XII\nMORT DE FRANÇOIS II ET CHUTE DES GUISES\n1560"],
      "michelet-t11-c13": ["CHAPITRE XIII\nCHARLES IX—LE TRIUMVIRAT—POISSY ET PONTOISE\n1561"],
      "michelet-t11-c14": ["CHAPITRE XIV\nINTRIGUE DES GUISES EN ALLEMAGNE\n1562"],
      "michelet-t11-c15": ["CHAPITRE XV\nMASSACRE DE VASSY\n1562"],
      "michelet-t11-c16": ["CHAPITRE XVI\nPREMIÈRE GUERRE DE RELIGION\n1562-1563"],
      "michelet-t11-c17": ["CHAPITRE XVII\nLA PAIX, ET POINT DE PAIX\n1563-1564"],
      "michelet-t11-c18": ["CHAPITRE XVIII\nLE DUC D'ALBE.—LA SECONDE GUERRE CIVILE\n1564-1567"],
      "michelet-t11-c19": ["CHAPITRE XIX\n—SUITE—\nCONQUÊTE DE LA LIBERTÉ RELIGIEUSE\n1568-1570"],
      "michelet-t11-c20": ["CHAPITRE XX\nCHARLES IX CONTRE PHILIPPE II\n1570-1572"],
      "michelet-t11-c21": ["CHAPITRE XXI\nCOLIGNY À PARIS.—OCCASION DE LA SAINT-BARTHÉLEMY\n1572"],
      "michelet-t11-c22": ["CHAPITRE XXII\nLES NOCES VERMEILLES\nAoût 1572"],
      "michelet-t11-c23": ["CHAPITRE XXIII\nBLESSURE DE COLIGNY.—CHARLES IX CONSENT À SA MORT\n22-23 Août 1572"],
      "michelet-t11-c24": ["CHAPITRE XXIV\nMORT DE COLIGNY ET MASSACRE DU LOUVRE\n22-26 Août 1572"],
      "michelet-t11-c25": ["CHAPITRE XXV\nQUELLE PART PARIS EUT AU MASSACRE\nAoût 1572"],
      "michelet-t11-c26": ["CHAPITRE XXVI\nSUITE DU MASSACRE\nAoût, Septembre et Octobre 1572"],
    },
    notes: 0,
  },
  // Tome XII, the League and Henry IV: chapters I–XXV (1573–1598), a conclusion and Michelet's notes to tome XI.
  12: {
    sections: [
      ["michelet-t12-front", null],
      ["michelet-t12-c1", "h1:has(+ h2 #page1)"],
      ["michelet-t12-c2", "h2:has(#page14)"],
      ["michelet-t12-c3", "h2:has(#page40)"],
      ["michelet-t12-c4", "h2:has(#page52)"],
      ["michelet-t12-c5", "h2:has(#page58)"],
      ["michelet-t12-c6", "h2:has(#page72)"],
      ["michelet-t12-c7", "h2:has(#page81)"],
      ["michelet-t12-c8", "h2:has(#page89)"],
      ["michelet-t12-c9", "h2:has(#page102)"],
      ["michelet-t12-c10", "h2:has(#page122)"],
      ["michelet-t12-c11", "h2:has(#page138)"],
      ["michelet-t12-c12", "h2:has(#page159)"],
      ["michelet-t12-c13", "h2:has(#page175)"],
      ["michelet-t12-c14", "h2:has(#page195)"],
      ["michelet-t12-c15", "h2:has(#page212)"],
      ["michelet-t12-c16", "h2:has(#page223)"],
      ["michelet-t12-c17", "h2:has(#page234)"],
      ["michelet-t12-c18", "h2:has(#page256)"],
      ["michelet-t12-c19", "h2:has(#page274)"],
      ["michelet-t12-c20", "h2:has(#page293)"],
      ["michelet-t12-c21", "h2:has(#page311)"],
      ["michelet-t12-c22", "h2:has(#page322)"],
      ["michelet-t12-c23", "h2:has(#page332)"],
      ["michelet-t12-c24", "h2:has(#page347)"],
      ["michelet-t12-c25", "h2:has(#page358)"],
      ["michelet-t12-conclusion", "h2:has(#page370)"],
      ["michelet-t12-notes-xi", "h2:has(#page387)"],
      ["michelet-t12-contents", "h2:has(#page401)"],
    ],
    headings: {
      "michelet-t12-c1": ["HISTOIRE\nDE FRANCE", "CHAPITRE PREMIER\nLE LENDEMAIN DE LA SAINT-BARTHÉLEMY.—TRIOMPHE DE CHARLES IX\n1573-1574"],
      "michelet-t12-c2": ["CHAPITRE II\nFIN DE CHARLES IX\n1573-1574"],
      "michelet-t12-c3": ["CHAPITRE III\nDES SCIENCES AVANT LA SAINT-BARTHÉLEMY\n1573-1574"],
      "michelet-t12-c4": ["CHAPITRE IV\nDÉCADENCE DU SIÈCLE. TRIOMPHE DE LA MORT\n1573-1574"],
      "michelet-t12-c5": ["CHAPITRE V\nHENRI III\n1574-1576"],
      "michelet-t12-c6": ["CHAPITRE VI\nLA LIGUE\n1576"],
      "michelet-t12-c7": ["CHAPITRE VII\nLA LIGUE ÉCHOUE AUX ÉTATS DE BLOIS\n1576-1577"],
      "michelet-t12-c10": ["CHAPITRE X\nLA LIGUE ÉCLATE\n1583-1586"],
      "michelet-t12-c11": ["CHAPITRE XI\nLES CONSPIRATIONS DE REIMS.—MORT DE MARIE STUART\n1584-1587"],
      "michelet-t12-c12": ["CHAPITRE XII\nHENRI III EST FORCÉ DE S'ANÉANTIR LUI-MÊME\n1587"],
      "michelet-t12-c13": ["CHAPITRE XIII\nLE ROI D'ESPAGNE FAIT FAIRE LES BARRICADES DE PARIS\nMai 1588"],
      "michelet-t12-c15": ["CHAPITRE XV\nLE ROI, GUISE ET PARIS PENDANT L'EXPÉDITION DE L'ARMADA\nMai-Août 1588."],
      "michelet-t12-c16": ["CHAPITRE XVI\nLA LIGUE AUX ÉTATS DE BLOIS Août-Décembre 1588"],
      "michelet-t12-c17": ["CHAPITRE XVII\nMORT D'HENRI DE GUISE\nDécembre 1588"],
      "michelet-t12-c19": ["CHAPITRE XIX\nHENRI ET LE ROI DE NAVARRE ASSIÉGENT PARIS.\nMORT D'HENRI III.\n1589"],
      "michelet-t12-c20": ["CHAPITRE XX\nHENRI IV—ARQUES ET IVRY\n1589-1590"],
      "michelet-t12-c21": ["CHAPITRE XXI\nSIÉGE DE PARIS\n1590-1592"],
      "michelet-t12-c22": ["CHAPITRE XXII\nAVORTEMENT DES SEIZE ET DE L'ESPAGNE—SIÉGE DE ROME\n1591-1592"],
      "michelet-t12-c23": ["CHAPITRE XXIII\nMONTAIGNE.—LA MÉNIPPÉE.—L'ABJURATION\n1592-1593"],
      "michelet-t12-c24": ["CHAPITRE XXIV\nL'ENTRÉE À PARIS\nMars 1594"],
      "michelet-t12-c25": ["CHAPITRE XXV\nPAIX AVEC L'ESPAGNE.—ÉDIT DE NANTES\n1596-1598"],
      "michelet-t12-conclusion": ["CONCLUSION\nDE L'HISTOIRE DU XVIe SIÈCLE"],
    },
    notes: 15,
    licenseInPre: true,
    uncalledNotes: { 8: "michelet-t12-c12" },
  },
  // Tome XIII, Henry IV and Richelieu: chapters I–XXIV (1598–1628), Michelet's notes and the contents.
  13: {
    sections: [
      ["michelet-t13-front", null],
      ["michelet-t13-c1", "h1:has(+ h2 #page1)"],
      ["michelet-t13-c2", "h2:has(#page16)"],
      ["michelet-t13-c3", "h2:has(#page42)"],
      ["michelet-t13-c4", "h2:has(#page55)"],
      ["michelet-t13-c5", "h2:has(#page66)"],
      ["michelet-t13-c6", "h2:has(#page86)"],
      ["michelet-t13-c7", "h2:has(#page96)"],
      ["michelet-t13-c8", "h2:has(#page109)"],
      ["michelet-t13-c9", "h2:has(#page121)"],
      ["michelet-t13-c10", "h2:has(#page130)"],
      ["michelet-t13-c11", "h2:has(#page139)"],
      ["michelet-t13-c12", "h2:has(#page148)"],
      ["michelet-t13-c13", "h2:has(#page163)"],
      ["michelet-t13-c14", "h2:has(#page180)"],
      ["michelet-t13-c15", "h2:has(#page203)"],
      ["michelet-t13-c16", "h2:has(#page216)"],
      ["michelet-t13-c17", "h2:has(#page225)"],
      ["michelet-t13-c18", "h2:has(#page239)"],
      ["michelet-t13-c19", "h2:has(#page254)"],
      ["michelet-t13-c20", "h2:has(#page280)"],
      ["michelet-t13-c21", "h2:has(#page298)"],
      ["michelet-t13-c22", "h2:has(#page318)"],
      ["michelet-t13-c23", "h2:has(#page338)"],
      ["michelet-t13-c24", "h2:has(#page353)"],
      ["michelet-t13-appendix", "h2:has(#page377)"],
      ["michelet-t13-contents", "h2:has(#page387)"],
    ],
    headings: {
      "michelet-t13-c1": ["HISTOIRE DE FRANCE", "CHAPITRE PREMIER\nLIGUE DE LA COUR CONTRE GABRIELLE\n1598"],
      "michelet-t13-c2": ["CHAPITRE II\nMORT DE GABRIELLE\n1599"],
      "michelet-t13-c3": ["CHAPITRE III\nHENRIETTE D'ENTRAGUES ET MARIE DE MÉDICIS\n1599-1600"],
      "michelet-t13-c4": ["CHAPITRE IV\nGUERRE DE SAVOIE—MARIAGE\n1601"],
      "michelet-t13-c5": ["CHAPITRE V\nCONSPIRATION DE BIRON\n1601-1602"],
      "michelet-t13-c6": ["CHAPITRE VI\nLE RÉTABLISSEMENT DES JÉSUITES\n1603-1604"],
      "michelet-t13-c7": ["CHAPITRE VII\nLE ROI SE RAPPROCHE DES PROTESTANTS\n1604-1606"],
      "michelet-t13-c8": ["CHAPITRE VIII\nGRANDEUR D'HENRI IV\n1606"],
      "michelet-t13-c9": ["CHAPITRE IX\nLA CONSPIRATION DU ROI ET LA CONSPIRATION DE LA COUR\n1606-1608"],
      "michelet-t13-c10": ["CHAPITRE X\nLE DERNIER AMOUR D'HENRI IV\n1609"],
      "michelet-t13-c11": ["CHAPITRE XI\nPROGRÈS DE LA CONSPIRATION.—FUITE DE CONDÉ\n1609"],
      "michelet-t13-c12": ["CHAPITRE XII\nMORT D'HENRI IV\n1610"],
      "michelet-t13-c13": ["CHAPITRE XIII\nLOUIS XIII—RÉGENCE—RAVAILLAC ET LA D'ESCOMAN\n1610-1614"],
      "michelet-t13-c14": ["CHAPITRE XIV\nÉTATS GÉNÉRAUX\n1614"],
      "michelet-t13-c15": ["CHAPITRE XV\nPRISON DE CONDÉ—MORT DE CONCINI\n1615-1617"],
      "michelet-t13-c16": ["CHAPITRE XVI\nDES MŒURS—STÉRILITÉ PHYSIQUE, MORALE ET LITTÉRAIRE\n1615-1617"],
      "michelet-t13-c17": ["CHAPITRE XVII\nDU SABBAT AU MOYEN ÂGE ET DU SABBAT AU XVIIe SIÈCLE—L'ALCOOL ET LE TABAC\n1615-1617"],
      "michelet-t13-c18": ["CHAPITRE XVIII\nGÉOGRAPHIE DE LA SORCELLERIE, PAR NATIONS ET PROVINCES—LES SORCIÈRES BASQUES\n1615-1617"],
      "michelet-t13-c19": ["CHAPITRE XIX\nLES COUVENTS.—LA SORCELLERIE DANS LES COUVENTS.—LE PRINCE DES MAGICIENS\n1610-1611"],
      "michelet-t13-c20": ["CHAPITRE XX\nLUYNES ET LE P. ARNOUX.—PERSÉCUTION DES PROTESTANTS\n1618-1620"],
      "michelet-t13-c21": ["CHAPITRE XXI\nRICHELIEU ET BÉRULLE\n1621-1624"],
      "michelet-t13-c22": ["CHAPITRE XXII\nL'EUROPE EN DÉCOMPOSITION—RICHELIEU FORCÉ DE RÉTROGRADER\n1625-1626"],
      "michelet-t13-c23": ["CHAPITRE XXIII\nLIGUE DES REINES CONTRE RICHELIEU—COMPLOT DE CHALAIS\n1626"],
      "michelet-t13-c24": ["CHAPITRE XXIV\nSIÉGE DE LA ROCHELLE\n1627-1628"],
      "michelet-t13-appendix": ["NOTES"],
    },
    notes: 5,
    licenseInPre: true,
  },
  // Tome XIV, the Thirty Years' War, Richelieu and the Fronde: a preface and chapters I–XXVI (1618–1659).
  14: {
    sections: [
      ["michelet-t14-front", null],
      ["michelet-t14-preface", "h1:has(+ h2 #pagei)"],
      ["michelet-t14-c1", "h3:has(#page001)"],
      ["michelet-t14-c2", "h3:has(#page013)"],
      ["michelet-t14-c3", "h3:has(#page028)"],
      ["michelet-t14-c4", "h3:has(#page042)"],
      ["michelet-t14-c5", "h3:has(#page061)"],
      ["michelet-t14-c6", "h3:has(#page078)"],
      ["michelet-t14-c7", "h3:has(#page095)"],
      ["michelet-t14-c8", "h3:has(#page115)"],
      ["michelet-t14-c9", "h3:has(#page137)"],
      ["michelet-t14-c10", "h3:has(#page160)"],
      ["michelet-t14-c11", "h3:has(#page173)"],
      ["michelet-t14-c12", "h3:has(#page180)"],
      ["michelet-t14-c13", "h3:has(#page190)"],
      ["michelet-t14-c14", "h3:has(#page203)"],
      ["michelet-t14-c15", "h3:has(#page221)"],
      ["michelet-t14-c16", "h3:has(#page233)"],
      ["michelet-t14-c17", "h3:has(#page246)"],
      ["michelet-t14-c18", "h3:has(#page255)"],
      ["michelet-t14-c19", "h3:has(#page263)"],
      ["michelet-t14-c20", "h3:has(#page275)"],
      ["michelet-t14-c21", "h3:has(#page285)"],
      ["michelet-t14-c22", "h3:has(#page304)"],
      ["michelet-t14-c23", "h3:has(#page317)"],
      ["michelet-t14-c24", "h3:has(#page332)"],
      ["michelet-t14-c25", "h3:has(#page348)"],
      ["michelet-t14-c26", "h3:has(#page361)"],
      ["michelet-t14-contents", "h2:has(#page379)"],
    ],
    headings: {
      "michelet-t14-preface": ["HISTOIRE DE FRANCE", "PRÉFACE"],
      "michelet-t14-c1": ["CHAPITRE PREMIER", "LA GUERRE DE TRENTE ANS.—LES MARCHÉS D'HOMMES LA BONNE AVENTURE\n1618"],
      "michelet-t14-c2": ["CHAPITRE II", "LA SITUATION DE RICHELIEU\n1629"],
      "michelet-t14-c3": ["CHAPITRE III", "LA FRANCE NE PEUT SAUVER MANTOUE\n1629-1630"],
      "michelet-t14-c4": ["CHAPITRE IV"],
      "michelet-t14-c5": ["CHAPITRE V", "JOURNÉE DES DUPES.—VICTOIRE DE RICHELIEU SUR LES REINES ET MONSIEUR\nDe novembre 1630 à juillet 1631"],
      "michelet-t14-c6": ["CHAPITRE VI"],
      "michelet-t14-c7": ["CHAPITRE VII", "COMMENT RICHELIEU PROFITA DES VICTOIRES DE GUSTAVE\n1632"],
      "michelet-t14-c8": ["CHAPITRE VIII", "RICHELIEU, CHEF DES PROTESTANTS—SES REVERS—LA FRANCE ENVAHIE\n1633-1636."],
      "michelet-t14-c9": ["CHAPITRE IX", "LA TRILOGIE DIABOLIQUE SOUS LOUIS XIII—LES RELIGIEUSES DE LOUDUN\n1633-1634."],
      "michelet-t14-c10": ["CHAPITRE X", "LES CARMÉLITES—SUCCÈS DU CID\n1636-1637"],
      "michelet-t14-c11": ["CHAPITRE XI", "DANGER DE LA REINE\nAoût 1637"],
      "michelet-t14-c12": ["CHAPITRE XII", "LA NAISSANCE DE LOUIS XIV\n1636-1637"],
      "michelet-t14-c13": ["CHAPITRE XIII"],
      "michelet-t14-c14": ["CHAPITRE XIV", "RICHELIEU RELEVÉ PAR LES RÉVOLUTIONS ÉTRANGÈRES—LES FAVORIS, MAZARIN, CINQ-MARS\n1639-1641"],
      "michelet-t14-c15": ["CHAPITRE XV", "CONSPIRATION DE CINQ-MARS ET DE THOU\n1642"],
      "michelet-t14-c16": ["CHAPITRE XVI", "ISOLEMENT ET MORT DE RICHELIEU—MORT DE LOUIS XIII\n1642-1643"],
      "michelet-t14-c17": ["CHAPITRE XVII", "LOUIS XIV—ENGHIEN—BATAILLE DE ROCROY\n1643"],
      "michelet-t14-c18": ["CHAPITRE XVIII", "L'AVÉNEMENT DE MAZARIN\n1643"],
      "michelet-t14-c19": ["CHAPITRE XIX", "GLOIRE ET VICTOIRE—TRAITÉ DE WESTPHALIE\n1643-1648"],
      "michelet-t14-c20": ["CHAPITRE XX", "LE JANSÉNISME—LA FRONDE\n1648"],
      "michelet-t14-c21": ["CHAPITRE XXI", "LE PREMIER ÂGE DE LA FRONDE—LES BARRICADES—LA COUR, APPUYÉE SUR LA FRONDE, EMPRISONNE CONDÉ\n1648-1650"],
      "michelet-t14-c22": ["CHAPITRE XXII", "SECOND ÂGE DE LA FRONDE.—LA COUR, APPUYÉE PAR LA FRONDE, CHASSE CONDÉ\n1650-1651"],
      "michelet-t14-c23": ["CHAPITRE XXIII"],
      "michelet-t14-c24": ["CHAPITRE XXIV", "FIN DE LA FRONDE—LE TERRORISME DE CONDÉ—MASSACRE DE L'HÔTEL-DE-VILLE\n1652"],
      "michelet-t14-c25": ["CHAPITRE XXV", "TURENNE RELÈVE MAZARIN.—RÈGNE DE MAZARIN\n1652-1657"],
      "michelet-t14-c26": ["CHAPITRE XXVI", "PAIX UNIVERSELLE.—TRIOMPHE ET MORT DE MAZARIN\n1658-1659"],
    },
    notes: 31,
    legacy: { notePrefix: "footnote", transcriberNotes: ["Notes au lecteur de ce fichier digital:"], bareParagraphs: [] },
  },
  // Tome XV, Louis XIV and the Revocation: a preface, chapters I–XXVIII (1661–1690) and Michelet's notes, without endnotes.
  15: {
    sections: [
      ["michelet-t15-front", null],
      ["michelet-t15-preface", "h1:has(+ h2 #pagei)"],
      ["michelet-t15-c1", "h1:has(#page21)"],
      ["michelet-t15-c2", "h2:has(#page29)"],
      ["michelet-t15-c3", "h2:has(#page45)"],
      ["michelet-t15-c4", "h2:has(#page63)"],
      ["michelet-t15-c5", "h2:has(#page76)"],
      ["michelet-t15-c6", "h2:has(#page88)"],
      ["michelet-t15-c7", "h2:has(#page103)"],
      ["michelet-t15-c8", "h2:has(#page117)"],
      ["michelet-t15-c9", "h2:has(#page125)"],
      ["michelet-t15-c10", "h2:has(#page136)"],
      ["michelet-t15-c11", "h2:has(#page151)"],
      ["michelet-t15-c12", "h2:has(#page159)"],
      ["michelet-t15-c13", "h2:has(#page176)"],
      ["michelet-t15-c14", "h2:has(#page187)"],
      ["michelet-t15-c15", "h2:has(#page204)"],
      ["michelet-t15-c16", "h2:has(#page219)"],
      ["michelet-t15-c17", "h2:has(#page237)"],
      ["michelet-t15-c18", "h2:has(#page248)"],
      ["michelet-t15-c19", "h2:has(#page261)"],
      ["michelet-t15-c20", "h2:has(#page276)"],
      ["michelet-t15-c21", "h2:has(#page289)"],
      ["michelet-t15-c22", "h2:has(#page303)"],
      ["michelet-t15-c23", "h2:has(#page318)"],
      ["michelet-t15-c24", "h2:has(#page330)"],
      ["michelet-t15-c25", "h2:has(#page346)"],
      ["michelet-t15-c26", "h2:has(#page355)"],
      ["michelet-t15-c27", "h2:has(#page367)"],
      ["michelet-t15-c28", "h2:has(#page379)"],
      ["michelet-t15-appendix", "h2:has(#page401)"],
      ["michelet-t15-contents", "h2:has(#page423)"],
    ],
    headings: {
      "michelet-t15-preface": ["HISTOIRE\nDE FRANCE", "PRÉFACE"],
      "michelet-t15-c1": ["HISTOIRE\nDE FRANCE", "CHAPITRE PREMIER\nLE ROI ET L'EUROPE—FOUQUET—COLBERT\n1661"],
      "michelet-t15-c2": ["CHAPITRE II\nMADAME—CHUTE DE FOUQUET—LA VALLIÈRE\n1661"],
      "michelet-t15-c3": ["CHAPITRE III\nLE COMPLOT CONTRE MADAME—MORIN BRÛLÉ VIF\n1662-1663"],
      "michelet-t15-c4": ["CHAPITRE IV\nMOLIÈRE ET MADAME\n1663-1665"],
      "michelet-t15-c5": ["CHAPITRE V\nMOLIÈRE ET COLBERT—DON JUAN—LES GRANDS JOURS\n1665"],
      "michelet-t15-c6": ["CHAPITRE VI\nLE MISANTHROPE—LE ROI DÉFIE L'EUROPE, ATTAQUE L'EUROPE\n1662-1666"],
      "michelet-t15-c7": ["CHAPITRE VII\nLA CONQUÊTE DE LA FLANDRE—MONTESPAN—AMPHYTRION\n1667"],
      "michelet-t15-c8": ["CHAPITRE VIII\nGRANDEUR DU ROI—CRÉATIONS DE COLBERT—LE ROI ARRÊTÉ PAR LA HOLLANDE\n1668"],
      "michelet-t15-c9": ["CHAPITRE IX\nLA DÉBÂCLE DES MŒURS PUBLIQUES—DÉPOPULATION DE L'EUROPE MÉRIDIONALE\n1668"],
      "michelet-t15-c10": ["CHAPITRE X\nMORT DE MADAME\n1667-1670"],
      "michelet-t15-c11": ["CHAPITRE XI\nPRÉLUDES DE LA GUERRE DE HOLLANDE\n1670-1672"],
      "michelet-t15-c12": ["CHAPITRE XII\nGUERRE DE HOLLANDE\n1672"],
      "michelet-t15-c13": ["CHAPITRE XIII\nGUILLAUME.—MORT DES DE WITT.—L'ALLEMAGNE ET L'ANGLETERRE CONTRE LA FRANCE\n1672-1673"],
      "michelet-t15-c14": ["CHAPITRE XIV\nL'AUTRICHE ET L'ESPAGNE DÉFENDENT LES PROTESTANTS—MORT DE TURENNE\n1674-1675"],
      "michelet-t15-c15": ["CHAPITRE XV\nLE SACRÉ-CŒUR—TRAITÉ DE NIMÈGUE\n1676-1679"],
      "michelet-t15-c16": ["CHAPITRE XVI\nLES MŒURS—QUIÉTISME ET POISON—LA BRINVILLIERS—LA VOISIN\n1676-1679."],
      "michelet-t15-c17": ["CHAPITRE XVII\nCONQUÊTES EN PLEINE PAIX—FONTANGES—ASSEMBLÉE DU CLERGÉ\n1679-1682"],
      "michelet-t15-c18": ["CHAPITRE XVIII\nMADAME DE MAINTENON—EXÉCUTION MILITAIRE SUR LES PROTESTANTS.—MORT DE COLBERT.\n1683"],
      "michelet-t15-c19": ["CHAPITRE XIX\nMARIAGE DU ROI ET RÉVOCATION DE L'ÉDIT DE NANTES\n1684-1685"],
      "michelet-t15-c20": ["CHAPITRE XX\nSUITE\nLES DRAGONNADES\n1685-1686"],
      "michelet-t15-c21": ["CHAPITRE XXI\nHÔPITAUX, PRISONS, GALÈRES\n1686"],
      "michelet-t15-c22": ["CHAPITRE XXII\nPRISONS DE FEMMES ET D'ENFANTS—LES REPENTIES—LES NOUVELLES CATHOLIQUES\n1686"],
      "michelet-t15-c23": ["CHAPITRE XXIII\nLA FUITE—L'HOSPITALITÉ DE L'EUROPE\n1686"],
      "michelet-t15-c24": ["CHAPITRE XXIV\nMASSACRE DES VAUDOIS—LES VOIX D'EN HAUT ASSEMBLÉES DU DÉSERT\n1686"],
      "michelet-t15-c25": ["CHAPITRE XXV\nTENSION EXCESSIVE DE LA SITUATION—LE ROI OPÉRÉ—LA DÉTENTE—LES SUSPECTS\n1686-1687"],
      "michelet-t15-c26": ["CHAPITRE XXVI\nLES PETITS PROPHÈTES\n1688"],
      "michelet-t15-c27": ["CHAPITRE XXVII\nRÉVOLUTION D'ANGLETERRE\n1688"],
      "michelet-t15-c28": ["CHAPITRE XXVIII\nESTHER—LE PALATINAT—LES CÉVENNES—APPEL AUX ÉTATS GÉNÉRAUX\n1689-1690"],
      "michelet-t15-appendix": ["NOTES ET ÉCLAIRCISSEMENTS"],
    },
    notes: 0,
    licenseInPre: true,
  },
  // Tome XVI, Louis XIV and the Duke of Burgundy: chapters I–XX (1689–1715), Michelet's notes and the contents.
  16: {
    sections: [
      ["michelet-t16-front", null],
      ["michelet-t16-c1", "h1:has(#page1)"],
      ["michelet-t16-c2", "h2:has(#page11)"],
      ["michelet-t16-c3", "h2:has(#page23)"],
      ["michelet-t16-c4", "h2:has(#page37)"],
      ["michelet-t16-c5", "h2:has(#page62)"],
      ["michelet-t16-c6", "h2:has(#page83)"],
      ["michelet-t16-c7", "h2:has(#page97)"],
      ["michelet-t16-c8", "h2:has(#page117)"],
      ["michelet-t16-c9", "h2:has(#page142)"],
      ["michelet-t16-c10", "h2:has(#page161)"],
      ["michelet-t16-c11", "h2:has(#page175)"],
      ["michelet-t16-c12", "h2:has(#page187)"],
      ["michelet-t16-c13", "h2:has(#page207)"],
      ["michelet-t16-c14", "h2:has(#page228)"],
      ["michelet-t16-c15", "h2:has(#page252)"],
      ["michelet-t16-c16", "h2:has(#page271)"],
      ["michelet-t16-c17", "h2:has(#page295)"],
      ["michelet-t16-c18", "h2:has(#page309)"],
      ["michelet-t16-c19", "h2:has(#page329)"],
      ["michelet-t16-c20", "h2:has(#page348)"],
      ["michelet-t16-appendix", "h2:has(#page371)"],
      ["michelet-t16-contents", "h2:has(#page389)"],
    ],
    headings: {
      "michelet-t16-c1": ["HISTOIRE\nDE FRANCE", "CHAPITRE PREMIER\nCHUTE DE LOUVOIS—COUR DE SAINT-GERMAIN\n1689"],
      "michelet-t16-c2": ["CHAPITRE II\nCHUTE DE LOUVOIS—SAINT-CYR\n1689"],
      "michelet-t16-c3": ["CHAPITRE III\nMADAME GUYON\n1689-1690"],
      "michelet-t16-c4": ["CHAPITRE IV\nMADAME DE LA MAISONFORT—ATHALIE—MORT DE LOUVOIS\n1690-1691"],
      "michelet-t16-c5": ["CHAPITRE V\nLE DÉSASTRE DE LA HOGUE\n1692"],
      "michelet-t16-c6": ["CHAPITRE VI\nSTEINKERQUE—SAINT-CYR DEVIENT UN MONASTÈRE\n1692-1696"],
      "michelet-t16-c7": ["CHAPITRE VII\nNEERWINDE—AFFAISSEMENT—PAIX DE RYSWICK\n1693-1698"],
      "michelet-t16-c8": ["CHAPITRE VIII\nMISÈRE—DISSOLUTION—LIBERTINS—QUIÉTISTES—ESSOR DU SACRÉ-CŒUR\n1696-1700"],
      "michelet-t16-c9": ["CHAPITRE IX\nOUVERTURE DE LA SUCCESSION D'ESPAGNE\n1700-1704"],
      "michelet-t16-c10": ["CHAPITRE X\nGUERRE DE LA SUCCESSION D'ESPAGNE\n1702-1704"],
      "michelet-t16-c11": ["CHAPITRE XI\nVENDÔME—VILLARS\n1702-1704"],
      "michelet-t16-c12": ["CHAPITRE XII\nLES CÉVENNES\n1702-1704"],
      "michelet-t16-c13": ["CHAPITRE XIII\nGOUVERNEMENT DES DAMES—DÉFAITES DE BLENHEIM, RAMILLIES, TURIN\n1704-1706"],
      "michelet-t16-c14": ["CHAPITRE XIV\nGOUVERNEMENT DES SAINTS—LE MINISTÈRE OCCULTE\nLE DUC DE BOURGOGNE\n1707-1708"],
      "michelet-t16-c15": ["CHAPITRE XV\nSUITE DU GOUVERNEMENT DES SAINTS—L'ANNÉE 1709\n1708-1709"],
      "michelet-t16-c16": ["CHAPITRE XVI\nLA REINE ANNE ET SARAH MARLBOROUGH—MALPLAQUET\n1709-1710"],
      "michelet-t16-c17": ["CHAPITRE XVII\nRUINE DE LA NOBLESSE—RUINE DU CLERGÉ—MORT DU DUC DE BOURGOGNE\n1710-1712"],
      "michelet-t16-c18": ["CHAPITRE XVIII\nLE DUC D'ORLÉANS—FIN DU RÈGNE\n1712-1715"],
      "michelet-t16-c19": ["CHAPITRE XIX\nDERNIÈRE ANNÉE DU ROI\n1715"],
      "michelet-t16-c20": ["CHAPITRE XX\nMORT DU ROI—RÉGENCE\nAoût 1715"],
      "michelet-t16-appendix": ["NOTES"],
    },
    notes: 4,
  },
  // Tome XVII, the Regency: a preface and chapters I–XXV (1715–1723).
  17: {
    sections: [
      ["michelet-t17-front", null],
      ["michelet-t17-preface", "h1:has(+ h2 #pagei)"],
      ["michelet-t17-c1", "h1:has(#page015)"],
      ["michelet-t17-c2", "h3:has(#page034)"],
      ["michelet-t17-c3", "h3:has(#page063)"],
      ["michelet-t17-c4", "h3:has(#page083)"],
      ["michelet-t17-c5", "h3:has(#page102)"],
      ["michelet-t17-c6", "h3:has(#page127)"],
      ["michelet-t17-c7", "h3:has(#page146)"],
      ["michelet-t17-c8", "h3:has(#page170)"],
      ["michelet-t17-c9", "h3:has(#page190)"],
      ["michelet-t17-c10", "h3:has(#page202)"],
      ["michelet-t17-c11", "h3:has(#page211)"],
      ["michelet-t17-c12", "h3:has(#page224)"],
      ["michelet-t17-c13", "h3:has(#page241)"],
      ["michelet-t17-c14", "h3:has(#page252)"],
      ["michelet-t17-c15", "h3:has(#page263)"],
      ["michelet-t17-c16", "h3:has(#page271)"],
      ["michelet-t17-c17", "h3:has(#page281)"],
      ["michelet-t17-c18", "h3:has(#page297)"],
      ["michelet-t17-c19", "h3:has(#page308)"],
      ["michelet-t17-c20", "h3:has(#page321)"],
      ["michelet-t17-c21", "h3:has(#page333)"],
      ["michelet-t17-c22", "h3:has(#page345)"],
      ["michelet-t17-c23", "h3:has(#page353)"],
      ["michelet-t17-c24", "h3:has(#page363)"],
      ["michelet-t17-c25", "h3:has(#page382)"],
      ["michelet-t17-contents", "h2:has(#page397)"],
    ],
    headings: {
      "michelet-t17-preface": ["HISTOIRE DE FRANCE", "PRÉFACE"],
      "michelet-t17-c1": ["HISTOIRE DE FRANCE", "CHAPITRE PREMIER"],
      "michelet-t17-c2": ["CHAPITRE II", "GRANDEUR DE L'ANGLETERRE—ÉTAT INCURABLE DE LA FRANCE\n1716"],
      "michelet-t17-c3": ["CHAPITRE III", "DUBOIS—LA TENCIN. MADEMOISELLE AISSÉ\n1717"],
      "michelet-t17-c4": ["CHAPITRE IV", "LA FILLE DU RÉGENT—WATTEAU—LA RÉVOLUTION DE JANVIER\n1718"],
      "michelet-t17-c5": ["CHAPITRE V", "ALBERONI ET CHARLES XII—DÉFAITE D'ALBERONI—LA PAIX DU MONDE\n1718."],
      "michelet-t17-c6": ["CHAPITRE VI", "TRIOMPHE DU RÉGENT SUR LES BÂTARDS ET LE PARLEMENT\nAoût 1718."],
      "michelet-t17-c7": ["CHAPITRE VII", "LE ROI BANQUIER—CONSPIRATION ET GUERRE—ŒDIPE\nNovembre-Décembre 1718."],
      "michelet-t17-c8": ["CHAPITRE VIII", "LE CAFÉ—L'AMÉRIQUE\n1719"],
      "michelet-t17-c9": ["CHAPITRE IX", "TENTATIVES DE RÉFORMES—DANGER DE LA FILLE DU RÉGENT\nAvril 1719"],
      "michelet-t17-c10": ["CHAPITRE X", "GUERRE D'ESPAGNE—MORT DE LA DUCHESSE DE BERRY—DANGER DE LAW\nMai-Juillet 1719"],
      "michelet-t17-c11": ["CHAPITRE XI", "LA BOURSE—LES MISSISSIPIENS\nAoût-Septembre 1719"],
      "michelet-t17-c12": ["CHAPITRE XII", "LA CRISE DE LAW\nAoût-Septembre-Octobre 1719"],
      "michelet-t17-c13": ["CHAPITRE XIII", "LAW VEUT S'ENFUIR. ON LE FAIT CONTRÔLEUR GÉNÉRAL\nNovembre-Décembre 1719."],
      "michelet-t17-c14": ["CHAPITRE XIV", "LA BAISSE—L'ABOLITION DE L'OR\nJanvier-Mars 1720"],
      "michelet-t17-c15": ["CHAPITRE XV", "LAW ÉCRASÉ.—VICTOIRE DE LA BOURSE DE LONDRES\nMai 1720"],
      "michelet-t17-c16": ["CHAPITRE XVI", "LA RUINE—LA PESTE—LA BULLE\nJuin-Décembre 1720"],
      "michelet-t17-c17": ["CHAPITRE XVII", "LA PESTE\n1720-1721"],
      "michelet-t17-c18": ["CHAPITRE XVIII", "LE VISA\n1721"],
      "michelet-t17-c19": ["CHAPITRE XIX", "MANON LESCAUT.—MORT DE WATTEAU\n1721"],
      "michelet-t17-c20": ["CHAPITRE XX", "ROME ET LES SACRILÉGES—MARIAGES ESPAGNOLS\n1721"],
      "michelet-t17-c21": ["CHAPITRE XXI", "LOUIS XV—LES MÉCHANTS—CARTOUCHE\n1721"],
      "michelet-t17-c22": ["CHAPITRE XXII", "DUBOIS ABANDONNE TOUTE RÉFORME—APPROCHE DE LA MAJORITÉ\n1722"],
      "michelet-t17-c23": ["CHAPITRE XXIII", "LE ROI RAMENÉ À VERSAILLES—ENLÈVEMENT DE VILLEROI\n1722"],
      "michelet-t17-c24": ["CHAPITRE XXIV"],
      "michelet-t17-c25": ["CHAPITRE XXV"],
    },
    notes: 10,
    legacy: { notePrefix: "footnote", transcriberNotes: ["Notes au lecteur de ce fichier digital:"], bareParagraphs: [] },
  },
  // Tome XVIII, Louis XV: a preface and chapters I–XX and a last chapter (1724–1757).
  18: {
    sections: [
      ["michelet-t18-front", null],
      ["michelet-t18-preface", "h1:has(+ h2 #pagei)"],
      ["michelet-t18-c1", "h1:has(#page019)"],
      ["michelet-t18-c2", "h3:has(#page033)"],
      ["michelet-t18-c3", "h3:has(#page053)"],
      ["michelet-t18-c4", "h3:has(#page068)"],
      ["michelet-t18-c5", "h3:has(#page083)"],
      ["michelet-t18-c6", "h3:has(#page101)"],
      ["michelet-t18-c7", "h3:has(#page116)"],
      ["michelet-t18-c8", "h3:has(#page130)"],
      ["michelet-t18-c9", "h3:has(#page144)"],
      ["michelet-t18-c10", "h3:has(#page158)"],
      ["michelet-t18-c11", "h3:has(#page179)"],
      ["michelet-t18-c12", "h3:has(#page194)"],
      ["michelet-t18-c13", "h3:has(#page221)"],
      ["michelet-t18-c14", "h3:has(#page238)"],
      ["michelet-t18-c15", "h3:has(#page253)"],
      ["michelet-t18-c16", "h3:has(#page274)"],
      ["michelet-t18-c17", "h3:has(#page286)"],
      ["michelet-t18-c18", "h3:has(#page298)"],
      ["michelet-t18-c19", "h3:has(#page314)"],
      ["michelet-t18-c20", "h3:has(#page350)"],
      ["michelet-t18-c21", "h3:has(#page373)"],
      ["michelet-t18-contents", "h2:has(#page397)"],
    ],
    headings: {
      "michelet-t18-preface": ["HISTOIRE DE FRANCE", "PRÉFACE"],
      "michelet-t18-c1": ["HISTOIRE DE FRANCE", "CHAPITRE PREMIER", "FLEURY ET M. LE DUC\n1724"],
      "michelet-t18-c2": ["CHAPITRE II", "CHUTE DE M. LE DUC\n1725-1726"],
      "michelet-t18-c3": ["CHAPITRE III", "ESPRIT GUERRIER ET PROVOCATION DU CLERGÉ—FRANCE, POLOGNE, ESPAGNE\n1726-1727"],
      "michelet-t18-c4": ["CHAPITRE IV", "CHUTE DU SIÈCLE.—IMPUISSANCE DES JANSÉNISTES ET DES PROTESTANTS\n1727-1729"],
      "michelet-t18-c5": ["CHAPITRE V", "VOLTAIRE ET MADEMOISELLE LECOUVREUR\n1728-1730"],
      "michelet-t18-c6": ["CHAPITRE VI", "LES MARMOUSETS—LA CADIÈRE\n1730-1731"],
      "michelet-t18-c7": ["CHAPITRE VII", "ZAÏRE ET CHARLES XII—LA GUERRE\n1732-1733"],
      "michelet-t18-c8": ["CHAPITRE VIII", "LA GUERRE—FLEURY ET WALPOLE\n1733-1735"],
      "michelet-t18-c9": ["CHAPITRE IX", "VOLTAIRE—LE ROI NE FAIT POINT SES PÂQUES\n1734-1739"],
      "michelet-t18-c10": ["CHAPITRE X", "GUERRE D'AUTRICHE—GRANDEUR ET CATASTROPHE DE LA NESLE\n1740-1744."],
      "michelet-t18-c11": ["CHAPITRE XI", "LA CONSPIRATION DE FAMILLE—LA TOURNELLE—DÉSASTRE DE PRAGUE\n1742"],
      "michelet-t18-c12": ["CHAPITRE XII", "FRÉDÉRIC LE GRAND—FURIE DE L'ANGLETERRE—LA TOURNELLE—LE ROI MALADE\n1743-1744"],
      "michelet-t18-c13": ["CHAPITRE XIII", "LA POMPADOUR ET FONTENOY—VOLTAIRE ET L'ORIGINE DE L'ENCYCLOPÉDIE\n1745-1746."],
      "michelet-t18-c14": ["CHAPITRE XIV", "LE ROI CONQUIS PAR LA FAMILLE—RÈGNE DE Mme HENRIETTE PAIX DE 1748\n1748"],
      "michelet-t18-c15": ["CHAPITRE XV", "Mme HENRIETTE—LES BIENS D'ÉGLISE DÉFENDUS ET SAUVÉS\n1748-1751"],
      "michelet-t18-c16": ["CHAPITRE XVI", "MADAME ADÉLAÏDE—LES BIENS ECCLÉSIASTIQUES SONT SAUVÉS\n1752-1756."],
      "michelet-t18-c17": ["CHAPITRE XVII", "SUITE D'ADÉLAÏDE—FOURBERIE DU ROI—DÉCEPTION DU PARLEMENT\n1753-1755"],
      "michelet-t18-c18": ["CHAPITRE XVIII", "GUERRE DE SEPT ANS\n1756"],
      "michelet-t18-c19": ["CHAPITRE XIX", "DAMIENS\nJanvier-Mars 1757"],
      "michelet-t18-c20": ["CHAPITRE XX", "FRÉDÉRIC—ROSBACH\n1757"],
      "michelet-t18-c21": ["CHAPITRE DERNIER", "CREDO DU XVIIIe SIÈCLE\n1720-1757"],
    },
    notes: 45,
    legacy: { notePrefix: "footnote", transcriberNotes: ["Note: Seules les erreurs"], bareParagraphs: [] },
  },
  // Tome XIX, Louis XV and Louis XVI: a preface and chapters I–XXII and a last chapter (1758–1789).
  19: {
    sections: [
      ["michelet-t19-front", null],
      ["michelet-t19-preface", "h1:has(+ h2 #pagei)"],
      ["michelet-t19-c1", "h1:has(#page017)"],
      ["michelet-t19-c2", "h3:has(#page027)"],
      ["michelet-t19-c3", "h3:has(#page040)"],
      ["michelet-t19-c4", "h3:has(#page049)"],
      ["michelet-t19-c5", "h3:has(#page068)"],
      ["michelet-t19-c6", "h3:has(#page082)"],
      ["michelet-t19-c7", "h3:has(#page093)"],
      ["michelet-t19-c8", "h3:has(#page114)"],
      ["michelet-t19-c9", "h3:has(#page127)"],
      ["michelet-t19-c10", "h3:has(#page150)"],
      ["michelet-t19-c11", "h3:has(#page160)"],
      ["michelet-t19-c12", "h3:has(#page172)"],
      ["michelet-t19-c13", "h3:has(#page187)"],
      ["michelet-t19-c14", "h3:has(#page206)"],
      ["michelet-t19-c15", "h3:has(#page229)"],
      ["michelet-t19-c16", "h3:has(#page244)"],
      ["michelet-t19-c17", "h3:has(#page259)"],
      ["michelet-t19-c18", "h3:has(#page272)"],
      ["michelet-t19-c19", "h3:has(#page297)"],
      ["michelet-t19-c20", "h3:has(#page317)"],
      ["michelet-t19-c21", "h3:has(#page337)"],
      ["michelet-t19-c22", "h3:has(#page357)"],
      ["michelet-t19-c23", "h3:has(#page388)"],
      ["michelet-t19-contents", "h2:has(#page419)"],
    ],
    headings: {
      "michelet-t19-preface": ["HISTOIRE DE FRANCE", "PRÉFACE"],
      "michelet-t19-c1": ["HISTOIRE DE FRANCE", "CHAPITRE PREMIER.", "CHUTE DE BERNIS. — AVÉNEMENT DE CHOISEUL.", "1758."],
      "michelet-t19-c2": ["CHAPITRE II.", "CHOISEUL. — SON TRAITÉ AUTRICHIEN. — RUINE ET REVERS.", "1757."],
      "michelet-t19-c3": ["CHAPITRE III.", "L'ÉCLIPSE DE VOLTAIRE.", "1759-1761."],
      "michelet-t19-c4": ["CHAPITRE IV.", "ROUSSEAU. — NOUVELLE HÉLOÏSE.", "1754-1760."],
      "michelet-t19-c5": ["CHAPITRE V.", "LA COMÉDIE DES PHILOSOPHES, MAI 1760. — Mlle DE ROMANS.", "1760-1761."],
      "michelet-t19-c6": ["CHAPITRE VI.", "PACTE DE FAMILLE. — RÈGNE DU PARLEMENT. — JÉSUITES CONDAMNÉS.", "1761-1762."],
      "michelet-t19-c7": ["CHAPITRE VII.", "LES CALAS. — VOLTAIRE A AFFRANCHI LES PROTESTANTS.", "1761-1764."],
      "michelet-t19-c8": ["CHAPITRE VIII.", "L'EUROPE. — LA PAIX.", "1763."],
      "michelet-t19-c9": ["CHAPITRE IX.", "TYRANNIE DE CHOISEUL SUR LE ROI. — MORTS DE LA POMPADOUR, DU DAUPHIN, DE LA DAUPHINE.", "1763-1766."],
      "michelet-t19-c10": ["CHAPITRE X.", "FIN DES CHOISEUL.", "1767-1770."],
      "michelet-t19-c11": ["CHAPITRE XI.", "LA DU BARRY. — MORT DE LOUIS XV.", "1770-1774."],
      "michelet-t19-c12": ["CHAPITRE XII.", "AVÉNEMENT DE LOUIS XVI.", "1774."],
      "michelet-t19-c13": ["CHAPITRE XIII.", "MINISTÈRE DE TURGOT.", "1774-1776."],
      "michelet-t19-c14": ["CHAPITRE XIV.", "TRANSFORMATION DES ESPRITS. — L'ÉLAN POUR L'AMÉRIQUE. — LA GUERRE.", "1760-1783."],
      "michelet-t19-c15": ["CHAPITRE XV.", "LA REINE. — CALONNE ET FIGARO.", "1774-1784."],
      "michelet-t19-c16": ["CHAPITRE XVI.", "MONTGOLFIER, LAVOISIER. — ROHAN ET LA VALOIS.", "1783-1784."],
      "michelet-t19-c17": ["CHAPITRE XVII.", "LE COLLIER.", "1785."],
      "michelet-t19-c18": ["CHAPITRE XVIII.", "PROCÈS DU COLLIER.", "1785-1786."],
      "michelet-t19-c19": ["CHAPITRE XIX.", "RÉVOLUTION DANS LA FAMILLE. — MIRABEAU.", "1776-1786."],
      "michelet-t19-c20": ["CHAPITRE XX.", "CALONNE. — COMÉDIE DES NOTABLES.", "1787."],
      "michelet-t19-c21": ["CHAPITRE XXI.", "LA REINE ET BRIENNE. — FERA-T-ON LA BANQUEROUTE?", "1787."],
      "michelet-t19-c22": ["CHAPITRE XXII.", "LE COUP D'ÉTAT. — LES RÉSISTANCES DE BRETAGNE, DAUPHINÉ, ETC. — CONVOCATION DES ÉTATS GÉNÉRAUX.", "Mai-Août 1788."],
      "michelet-t19-c23": ["CHAPITRE DERNIER.", "LES FUSILLADES DE PARIS. — NECKER. — CAHIERS. — ÉLECTIONS. — MIRABEAU.", "Août 1788-avril 1789."],
    },
    notes: 22,
    legacy: { notePrefix: "footnote", transcriberNotes: ["Note: Seules les erreurs"], bareParagraphs: [] },
  },
};

const inlineTags = ["a", "abbr", "b", "cite", "em", "i", "span", "sup"];
/** The paragraph that opens each endnote in a legacy transcription. */
export const legacyNoteStart = (prefix: NotePrefix) => `p:has(> a[id^="${prefix}"]:not([id^="${prefix}tag"]):first-child)`;
/** A call to one of the transcriber's notes that follow tome XVII's notes ([NT-1], [NT-2]). */
export const isTranscriberNoteCall = (node: AnyNode): boolean => node.type === "tag" && node.name === "a" &&
  /^#footnote(NT-[1-9]\d*)$/u.test(node.attribs.href ?? "") && textOf(node).trim() === `[${node.attribs.href!.slice("#footnote".length)}]`;
/** A link to one of the transcriber's translations that follow tome V's notes. */
export const isTranslationLink = (node: AnyNode): boolean => node.type === "tag" && node.name === "a" &&
  /^#trad[1-9]\d*$/u.test(node.attribs.href ?? "") && /^\[TD-[1-9]\d*\]$/u.test(textOf(node).trim());
const textOf = (node: AnyNode): string => node.type === "text" ? node.data : node.type === "tag" ? node.children.map(textOf).join("") : "";
const blank = (node: AnyNode) => node.type === "comment" || (node.type === "text" && !node.data.trim());
const prose = (s: string) => s.replace(/\s+/gu, " ").trim();
const lines = (s: string) => s.split("\n").map(prose).join("\n").trim();

function unexpected(slug: string, node: AnyNode): never {
  const what = node.type === "tag" ? `<${node.name}>` : node.type === "text" ? `text ${JSON.stringify(prose(node.data).slice(0, 60))}` : node.type;
  throw new Error(`${slug}: unexpected ${what}`);
}

function inline(node: AnyNode, slug: string): string {
  if (node.type === "text") return node.data.replace(/\s+/gu, " "); // HTML wrapping is not lineation.
  if (node.type === "comment") return "";
  if (node.type !== "tag") return unexpected(slug, node);
  if (node.name === "br") return "\n";
  if (!inlineTags.includes(node.name)) return unexpected(slug, node);
  const text = inlineChildren(node, slug);
  if (node.name === "span" && hasClass(node, "pagenum")) {
    // Tome X numbers its preface pages in capitals.
    if (!/^\(p\. (?:[ivxlcdm]+|[IVXLCDM]+|\d+)\)$/u.test(prose(text))) throw new Error(`${slug}: unexpected page marker ${JSON.stringify(text)}`);
    return "";
  }
  // Tome V links some Latin to the transcriber's French translations ("[TD-n]"); they are not printed text.
  if (isTranslationLink(node)) return "";
  if (node.name === "a" && node.attribs.href?.startsWith("#trad")) throw new Error(`${slug}: unexpected translation link ${JSON.stringify(text)}`);
  // Tome IV closes some divisions with a link back to its contents, as tomes XIV and XVII–XIX close
  // their chapters; it is not printed text.
  if (node.name === "a" && node.attribs.href === "#tam") {
    if (!/^[([]Retour à la Table des Matières[)\]]$/u.test(prose(text))) throw new Error(`${slug}: unexpected contents link ${JSON.stringify(text)}`);
    return "";
  }
  // Tome XVII calls two transcriber's notes ([NT-1], [NT-2]); they are not printed text.
  if (isTranscriberNoteCall(node)) return "";
  return text;
}

function inlineChildren(node: Element, slug: string): string {
  return node.children.map(child => inline(child, slug)).join("");
}

function listRows(list: Element, slug: string, append: (text: string) => void): void {
  for (const item of list.children) {
    if (blank(item)) continue;
    if (item.type !== "tag" || item.name !== "li") return unexpected(slug, item);
    let text = "";
    for (const child of item.children) {
      if (child.type === "tag" && child.name === "ul") {
        append(text);
        text = "";
        listRows(child, slug, append);
      } else text += inline(child, slug);
    }
    append(text);
  }
}

/** A tome's transcription from the source cache, checked against its pin and parsed. */
export async function loadTome(tome: Tome): Promise<CheerioAPI> {
  const file = htmlFile(tome);
  const bytes = await Bun.file(join(cacheDir(ID), file)).bytes();
  const sha = sha256(bytes);
  if (sha !== TOMES[tome].sha) throw new Error(`${file}: SHA-256 ${sha}, expected ${TOMES[tome].sha}; check the edition before rebuilding`);
  // Older transcriptions declare ISO-8859-1.
  const charset = /<meta[^>]*charset=([\w-]+)/iu.exec(new TextDecoder("ascii").decode(bytes.subarray(0, 1024)))?.[1] ?? "utf-8";
  return load(new TextDecoder(charset).decode(bytes));
}

/** Extract the printed text of one tome, excluding its endnote apparatus. Does not mutate the DOM. */
export function extractVolume($: CheerioAPI, tome: Tome): Array<{ slug: string; rows: Array<{ id: number; fr: string }> }> {
  const { sections, headings: volumeHeadings, legacy } = layouts[tome];
  const pg = `PG ${TOMES[tome].ebook}`;
  const matchingTag = (node: AnyNode | undefined, selector: string): Element | undefined =>
    node?.type === "tag" && $(node).is(selector) ? node : undefined;
  const body = $("body");
  if (body.length !== 1) throw new Error(`${pg}: expected one body`);
  // Drop empty navigation anchors between blocks (tome II): they carry no printed text.
  const nodes = body.contents().toArray().filter(node => !blank(node) &&
    !(node.type === "tag" && node.name === "a" && !!node.attribs.id && node.children.every(blank)));
  // Older transcriptions (tomes III, IV, XII–XV and XVII–XIX) wrap the text in plain-text license blocks.
  if (legacy || layouts[tome].licenseInPre) {
    const start = matchingTag(nodes.shift(), "pre");
    const end = matchingTag(nodes.pop(), "pre");
    // The license header also carries the producers' credit.
    const header = start && prose($(start).text());
    if (!header?.includes(`[EBook #${TOMES[tome].ebook}]`) || !/\*\*\* START OF THIS PROJECT GUTENBERG EBOOK HISTOIRE DE FRANCE[\d -]*\*\*\*/u.test(header) ||
        !end || !/^End of (?:the Project Gutenberg EBook of|Project Gutenberg's) Histoire de France/u.test(prose($(end).text()))) {
      throw new Error(`${pg}: unexpected Gutenberg wrapper`);
    }
  } else {
    const start = matchingTag(nodes.shift(), "div");
    const end = matchingTag(nodes.pop(), "div");
    if (!start || prose($(start).text()) !== `*** START OF THE PROJECT GUTENBERG EBOOK ${TOMES[tome].ebook} ***` ||
        !end || prose($(end).text()) !== `*** END OF THE PROJECT GUTENBERG EBOOK ${TOMES[tome].ebook} ***`) {
      throw new Error(`${pg}: unexpected Gutenberg wrapper`);
    }
  }
  if (legacy) {
    // The endnotes run from note 1 to the end; extractEndnotes reads them.
    const notes = nodes.findIndex(node => matchingTag(node, legacyNoteStart(legacy.notePrefix)));
    const tails = new Set(Object.values(legacy.noteTails ?? {}));
    if (notes < 0 || nodes.slice(notes).some(node => !matchingTag(node, "p, div.poem") && !(node.type === "text" && tails.has(prose(node.data))))) {
      throw new Error(`${pg}: expected the terminal endnotes`);
    }
    nodes.splice(notes);
    for (const opening of legacy.transcriberNotes) {
      const note = nodes.findIndex(node => matchingTag(node, "p, div.tn") && prose($(node).text()).startsWith(opening));
      if (note < 0) throw new Error(`${pg}: missing transcriber's note`);
      nodes.splice(note, 1);
    }
  } else {
    // A transcriber's note, which is not printed text, opens tomes V, VI and X (twice in X) and closes tome XII.
    while (matchingTag(nodes[0], ".tn")) nodes.shift();
    while (matchingTag(nodes.at(-1), ".tn")) nodes.pop();
    // Do not hide unrecognized trailing material by truncating everything after a Notes heading.
    // Tome XI has no endnotes and so no Notes block.
    if (layouts[tome].notes) {
      const notes = matchingTag(nodes.pop(), "div.footnote");
      const notesHeading = matchingTag(nodes.pop(), "h2");
      if (!notes || !notesHeading || prose($(notesHeading).text()) !== "Notes") {
        throw new Error(`${pg}: expected the terminal Notes block`);
      }
    }
  }
  const bare = new Set(legacy?.bareParagraphs);

  let cursor = 0;
  const volume = sections.map(([slug, selector], section) => {
    const rows: Array<{ id: number; fr: string }> = [];
    const append = (text: string) => {
      const fr = lines(text);
      if (fr) rows.push({ id: rows.length + 1, fr });
    };
    if (selector) {
      const first = matchingTag(nodes[cursor], selector);
      if (!first) throw new Error(`${slug}: expected ${selector}`);
      const headings = volumeHeadings[slug];
      if (headings) {
        for (const expected of headings) {
          const node = matchingTag(nodes[cursor++], "p, h1, h2, h3, h4");
          if (!node || lines(inlineChildren(node, slug)) !== expected) {
            throw new Error(`${slug}: expected metadata heading ${JSON.stringify(expected)}`);
          }
        }
      } else {
        append(inlineChildren(first, slug));
        cursor++;
      }
    }

    const next = sections[section + 1]?.[1];
    for (;; cursor++) {
      const node = nodes[cursor];
      if (!node || (next && matchingTag(node, next))) break;
      if (node.type === "text") {
        // A printed paragraph without its <p>: gather it up to the next block.
        const opening = [...bare].find(text => prose(node.data).startsWith(text));
        if (!opening) return unexpected(slug, node);
        bare.delete(opening);
        let text = "";
        for (; nodes[cursor] && (nodes[cursor]!.type === "text" || (nodes[cursor]!.type === "tag" && inlineTags.includes((nodes[cursor] as Element).name))); cursor++) {
          text += inline(nodes[cursor]!, slug);
        }
        cursor--;
        append(text);
        continue;
      }
      if (node.type !== "tag") return unexpected(slug, node);
      if (node.name === "p" && hasClass(node, "index")) inlineChildren(node, slug).split("\n").forEach(append);
      else if (/^h[1-6]$/u.test(node.name) || node.name === "p") append(inlineChildren(node, slug));
      else if (node.name === "span" && hasClass(node, "pagenum")) inline(node, slug);
      else if (node.name === "ul") listRows(node, slug, append);
      else if (node.name === "div" && hasClass(node, "index")) {
        for (const block of node.children) {
          if (blank(block)) continue;
          if (matchingTag(block, "ul")) listRows(block as Element, slug, append);
          else if (matchingTag(block, "p, h3")) append(inlineChildren(block as Element, slug));
          else return unexpected(slug, block);
        }
      }
      else if (node.name === "hr") continue;
      else if (node.name === "div" && hasClass(node, "center_poem")) {
        for (const stanza of node.children) {
          if (blank(stanza)) continue;
          const poem = matchingTag(stanza, "p.poem");
          if (!poem) return unexpected(slug, stanza);
          append(inlineChildren(poem, slug));
        }
      } else if (node.name === "div" && hasClass(node, "quote")) {
        // Tomes IX and X set some long quotations as indented blocks of paragraphs.
        for (const block of node.children) {
          if (blank(block)) continue;
          const paragraph = matchingTag(block, "p");
          if (!paragraph) return unexpected(slug, block);
          append(inlineChildren(paragraph, slug));
        }
      } else if (node.name === "div" && hasClass(node, "figcenter")) {
        const [image, ...rest] = node.children.filter(child => !blank(child));
        if (!matchingTag(image, 'img[alt="Décoration"]') || rest.length) throw new Error(`${slug}: unexpected ornament content`);
      } else return unexpected(slug, node);
    }
    if (!rows.length) throw new Error(`${slug}: no printed rows`);
    return { slug, rows };
  });
  if (bare.size) throw new Error(`${pg}: missing bare paragraph ${JSON.stringify([...bare][0])}`);
  return volume;
}
