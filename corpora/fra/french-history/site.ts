import type { ReaderSite, WorkInfo } from "../../../src/sites/types";
import { ID, type Tome, tomeNumbers } from "./sources";

// Every group names its tome: they are the headings of the contents page and of the reader's contents drawer.
const front = "Tome I · Pièces liminaires · Front matter";
const bookI = "Tome I · Livre I · Celtes, Ibères, Romains";
const bookII = "Tome I · Livre II · Les Allemands";
const contents = "Tome I · Table des matières · Contents";
const frontII = "Tome II · Pièces liminaires · Front matter";
const bookIIcontinued = "Tome II · Livre II (suite) · Les Carlovingiens";
const bookIII = "Tome II · Livre III · Tableau de la France";
const bookIV = "Tome II · Livre IV · 1000–1180";
const contentsII = "Tome II · Table des matières · Contents";
const bookIVcontinued = "Tome III · Livre IV (suite) · 1180–1270";
const bookV = "Tome III · Livre V · 1270–1304";
const frontIII = "Tome III · Pièces liminaires · Front matter";
const contentsIII = "Tome III · Table des matières · Contents";
const frontIV = "Tome IV · Pièces liminaires · Front matter";
const bookVcontinued = "Tome IV · Livre V (suite) · 1305–1328";
const bookVI = "Tome IV · Livre VI · 1328–1364";
const contentsIV = "Tome IV · Table des matières · Contents";
const frontV = "Tome V · Pièces liminaires · Front matter";
const bookVIend = "Tome V · Livre VI (fin) · 1364–1380";
const bookVII = "Tome V · Livre VII · 1380–1400";
const bookVIII = "Tome V · Livre VIII · 1400–1415";
const contentsV = "Tome V · Table des matières · Contents";
const frontVI = "Tome VI · Pièces liminaires · Front matter";
const bookIX = "Tome VI · Livre IX · 1414–1422";
const bookX = "Tome VI · Livre X · 1422–1431";
const bookXI = "Tome VI · Livre XI · 1431–1440";
const contentsVI = "Tome VI · Table des matières · Contents";
const frontVII = "Tome VII · Pièces liminaires · Front matter";
const bookXIcontinued = "Tome VII · Livre XI (suite) · 1439–1453";
const bookXII = "Tome VII · Livre XII · 1436–1461";
const bookXIII = "Tome VII · Livre XIII · 1461–1464";
const bookXIV = "Tome VII · Livre XIV · 1465";
const contentsVII = "Tome VII · Table des matières · Contents";
const frontVIII = "Tome VIII · Pièces liminaires · Front matter";
const bookXV = "Tome VIII · Livre XV · 1466–1468";
const bookXVI = "Tome VIII · Livre XVI · 1469–1475";
const bookXVII = "Tome VIII · Livre XVII · 1476–1483";
const contentsVIII = "Tome VIII · Table des matières · Contents";
const frontIX = "Tome IX · Pièces liminaires · Front matter";
const introIX = "Tome IX · Introduction";
const bookIrenaissance = "Tome IX · Livre I · 1483–1515";
const contentsIX = "Tome IX · Table des matières · Contents";
const frontX = "Tome X · Pièces liminaires · Front matter";
const chaptersX = "Tome X · Chapitres I–XXI · 1508–1547";
const contentsX = "Tome X · Table des matières · Contents";
const frontXI = "Tome XI · Pièces liminaires · Front matter";
const chaptersXI = "Tome XI · Chapitres I–XXVI · 1547–1572";
const contentsXI = "Tome XI · Table des matières · Contents";
const frontXII = "Tome XII · Pièces liminaires · Front matter";
const chaptersXII = "Tome XII · Chapitres I–XXV · 1573–1598";
const endXII = "Tome XII · Conclusion et notes";
const contentsXII = "Tome XII · Table des matières · Contents";
const frontXIII = "Tome XIII · Pièces liminaires · Front matter";
const chaptersXIII = "Tome XIII · Chapitres I–XXIV · 1598–1628";
const notesXIII = "Tome XIII · Notes";
const contentsXIII = "Tome XIII · Table des matières · Contents";
const frontXIV = "Tome XIV · Pièces liminaires · Front matter";
const chaptersXIV = "Tome XIV · Chapitres I–XXVI · 1618–1659";
const contentsXIV = "Tome XIV · Table des matières · Contents";
const frontXV = "Tome XV · Pièces liminaires · Front matter";
const chaptersXV = "Tome XV · Chapitres I–XXVIII · 1661–1690";
const notesXV = "Tome XV · Notes et éclaircissements";
const contentsXV = "Tome XV · Table des matières · Contents";
const frontXVI = "Tome XVI · Pièces liminaires · Front matter";
const chaptersXVI = "Tome XVI · Chapitres I–XX · 1689–1715";
const notesXVI = "Tome XVI · Notes";
const contentsXVI = "Tome XVI · Table des matières · Contents";
const frontXVII = "Tome XVII · Pièces liminaires · Front matter";
const chaptersXVII = "Tome XVII · Chapitres I–XXV · 1715–1723";
const contentsXVII = "Tome XVII · Table des matières · Contents";
const frontXVIII = "Tome XVIII · Pièces liminaires · Front matter";
const chaptersXVIII = "Tome XVIII · Chapitres I–XXI · 1724–1757";
const contentsXVIII = "Tome XVIII · Table des matières · Contents";
const frontXIX = "Tome XIX · Pièces liminaires · Front matter";
const chaptersXIX = "Tome XIX · Chapitres I–XXIII · 1758–1789";
const contentsXIX = "Tome XIX · Table des matières · Contents";
const roman: Record<Tome, string> = {
  1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X",
  11: "XI", 12: "XII", 13: "XIII", 14: "XIV", 15: "XV", 16: "XVI", 17: "XVII", 18: "XVIII", 19: "XIX",
};
// Tomes XII–XVIII of the edition are dated 1877 on their title pages.
const edition = (tome: Tome) => `Jules Michelet, Histoire de France, nouvelle édition, revue et augmentée (Paris: Librairie internationale, A. Lacroix & Cie, ${tome >= 12 && tome <= 18 ? 1877 : 1876}), tome`;
const MORPH_NOTE = "Morphology: UDPipe 2 (french-gsd-ud-2.17-251125), machine-tagged.";
const english = "AI-assisted English draft made from the facing French for this reader; awaiting independent human review.";

// Match the blocks and line breaks of volumeHeadings. Other rubrics are already part of the numbered text.
export const englishHeadings: Record<string, readonly string[]> = {
  "michelet-t1-preface-1869": ["PREFACE OF 1869"],
  "michelet-t1-l1-c1": ["HISTORY OF FRANCE", "BOOK ONE\nCELTS.—IBERIANS.—ROMANS", "CHAPTER ONE\nCELTS AND IBERIANS"],
  "michelet-t1-l1-c2": ["CHAPTER II\nTHE STATE OF GAUL IN THE CENTURY BEFORE THE CONQUEST—DRUIDISM—CAESAR’S CONQUEST"],
  "michelet-t1-l1-c3": ["CHAPTER III\nGAUL UNDER THE EMPIRE.—DECLINE OF THE EMPIRE.—CHRISTIAN GAUL."],
  "michelet-t1-l1-c4": ["CHAPTER IV\nRECAPITULATION—VARIOUS SYSTEMS—INFLUENCE OF NATIVE RACES, OF FOREIGN RACES—CELTIC AND LATIN SOURCES OF THE FRENCH LANGUAGE—DESTINY OF THE CELTIC RACE"],
  "michelet-t1-l2-c1": ["BOOK II\nTHE GERMANS", "CHAPTER ONE\nTHE GERMANIC WORLD—INVASION—MEROVINGIANS"],
  "michelet-t1-l2-c2": ["CHAPTER II\nCAROLINGIANS—8TH, 9TH AND 10TH CENTURIES"],
  "michelet-t2-l2-c3": ["HISTORY OF FRANCE", "CHAPTER III\nContinuation of Chapter II\nDISSOLUTION OF THE CAROLINGIAN EMPIRE"],
  "michelet-t2-l3": ["BOOK III\nA PICTURE OF FRANCE"],
  "michelet-t2-l4-c1": ["BOOK IV", "CHAPTER ONE\nTHE YEAR 1000. THE KING OF FRANCE AND THE FRENCH POPE. ROBERT AND GERBERT.—FEUDAL FRANCE\n1000-1031"],
  "michelet-t2-l4-c2": ["CHAPTER II\n11TH CENTURY.—GREGORY VII.—ALLIANCE OF THE NORMANS AND THE CHURCH.—CONQUESTS OF THE TWO SICILIES AND OF ENGLAND.\n1026-1095"],
  "michelet-t2-l4-c3": ["CHAPTER III\nTHE CRUSADE\n1095-1099"],
  "michelet-t2-l4-c4": ["CHAPTER IV\nCONSEQUENCES OF THE CRUSADE—THE COMMUNES\n—ABELARD\n—FIRST HALF OF THE 12TH CENTURY\n1100-1135"],
  "michelet-t2-l4-c5": ["CHAPTER V\nTHE KING OF FRANCE AND THE KING OF ENGLAND. LOUIS THE YOUNG, HENRY II (PLANTAGENET).—SECOND CRUSADE; HUMILIATION OF LOUIS.—THOMAS BECKET, HUMILIATION OF HENRY (SECOND HALF OF THE 12TH CENTURY).\n1135-1180"],
  "michelet-t3-l4-c6": ["HISTORY OF FRANCE", "CHAPTER VI", "1200. INNOCENT III.—THE POPE PREVAILS BY THE ARMS OF THE FRENCH OF THE NORTH OVER THE KING OF ENGLAND AND THE EMPEROR OF GERMANY, OVER THE GREEK EMPIRE AND OVER THE ALBIGENSIANS.—GREATNESS OF THE KING OF FRANCE.", "1180-1204"],
  "michelet-t3-l4-c7": ["CHAPTER VII", "RUIN OF JOHN.—DEFEAT OF THE EMPEROR.—WAR OF THE ALBIGENSIANS.—GREATNESS OF THE KING OF FRANCE", "1204-1216"],
  "michelet-t3-l4-c8": ["CHAPTER VIII", "FIRST HALF OF THE 13TH CENTURY—MYSTICISM—LOUIS IX—SANCTITY OF THE KING OF FRANCE", "1218-1270"],
  "michelet-t3-l4-supplement": ["SUPPLEMENTARY NOTES", "STRUGGLE OF THE MENDICANTS AND THE UNIVERSITY—SAINT THOMAS—DOUBTS OF SAINT LOUIS—THE PASSION AS THE PRINCIPLE OF ART IN THE MIDDLE AGES."],
  "michelet-t3-l5-c1": ["BOOK V", "CHAPTER ONE", "SICILIAN VESPERS", "1270-1299"],
  "michelet-t3-l5-c2": ["CHAPTER II", "PHILIP THE FAIR—BONIFACE VIII", "1285-1304"],
  "michelet-t4-preface": ["HISTORY OF FRANCE", "PREFACE OF 1837"],
  "michelet-t4-l5-c3": ["BOOK V.", "CHAPTER III.", "GOLD—THE FISC—THE TEMPLARS", "1305-1307."],
  "michelet-t4-l5-c4": ["CHAPTER IV.", "—CONTINUATION—\nDESTRUCTION OF THE ORDER OF THE TEMPLE", "1307-1314."],
  "michelet-t4-l5-c5": ["CHAPTER V.", "THE REIGN OF PHILIP THE FAIR CONTINUED\n—HIS THREE SONS—TRIALS—INSTITUTIONS", "1314-1328."],
  "michelet-t4-l6-c1": ["BOOK VI.", "CHAPTER ONE.", "ENGLAND—PHILIP OF VALOIS", "1328-1349."],
  "michelet-t4-l6-c2": ["CHAPTER II.", "JOHN—BATTLE OF POITIERS", "1350-1356."],
  "michelet-t4-l6-c3": ["CHAPTER III.", "—CONTINUATION—\nSTATES GENERAL—PARIS—JACQUERIE—PLAGUE", "1356-1364."],
  "michelet-t5-preface": ["PREFACE OF 1840"],
  "michelet-t5-l6-c4": ["BOOK VI", "CHAPTER IV", "CHARLES V—EXPULSION OF THE ENGLISH\n1364-1380"],
  "michelet-t5-l7-c1": ["BOOK VII", "CHAPTER ONE", "YOUTH OF CHARLES VI\n1380-1383"],
  "michelet-t5-l7-c2": ["CHAPTER II", "YOUTH OF CHARLES VI\nCONTINUED\n1384-1391"],
  "michelet-t5-l7-c3": ["CHAPTER III", "MADNESS OF CHARLES VI\n1392-1400"],
  "michelet-t5-l8-c1": ["BOOK VIII", "CHAPTER ONE", "THE DUKE OF ORLÉANS, THE DUKE OF BURGUNDY—MURDER OF THE DUKE OF ORLÉANS\n1400-1407"],
  "michelet-t5-l8-c2": ["CHAPTER II", "STRUGGLE OF THE TWO PARTIES.—CABOCHIENS.—ATTEMPTS AT REFORM IN THE STATE AND IN THE CHURCH\n1408-1414"],
  "michelet-t5-l8-c3": ["CHAPTER III", "ATTEMPTS AT REFORM IN THE STATE AND IN THE CHURCH—CABOCHIENS OF PARIS; GREAT ORDINANCE—COUNCILS OF PISA AND CONSTANCE.\n1409-1415"],
  "michelet-t6-l9-c1": ["BOOK IX", "CHAPTER ONE\nENGLAND: THE STATE, THE CHURCH.—AGINCOURT.\n1414-1415"],
  "michelet-t6-l9-c2": ["CHAPTER II\nDEATH OF THE CONSTABLE OF ARMAGNAC; DEATH OF THE DUKE OF BURGUNDY—HENRY V\n1416-1421"],
  "michelet-t6-l9-c3": ["CHAPTER III\n—CONTINUATION—\nCOUNCIL OF CONSTANCE—DEATH OF CHARLES VI AND OF HENRY V TWO KINGS OF FRANCE, CHARLES VII AND HENRY VI\n1414-1422"],
  "michelet-t6-l10-c1": ["BOOK X", "CHAPTER ONE\nCHARLES VII—HENRY VI—THE IMITATION—THE MAID\n1422-1429"],
  "michelet-t6-l10-c2": ["CHAPTER II\nCHARLES VII—HENRY VI—SIEGE OF ORLÉANS\n1422-1429"],
  "michelet-t6-l10-c3": ["CHAPTER III\nTHE MAID OF ORLÉANS\n1429"],
  "michelet-t6-l10-c4": ["CHAPTER IV\nTHE CARDINAL OF WINCHESTER.—TRIAL AND DEATH OF THE MAID\n1429-1431"],
  "michelet-t6-l11-c1": ["BOOK XI", "CHAPTER ONE\nHENRY VI AND CHARLES VII.—DISCORD IN ENGLAND; RECONCILIATION OF THE FRENCH PRINCES.—STATE OF FRANCE.\n1431-1440"],
  "michelet-t7-l11-c2": ["BOOK XI", "CHAPTER II\nREFORM AND PACIFICATION OF FRANCE\n1439-1448"],
  "michelet-t7-l11-c3": ["CHAPTER III\nTROUBLES IN ENGLAND.—THE ENGLISH DRIVEN OUT OF FRANCE\n1442-1453"],
  "michelet-t7-l12-c1": ["BOOK XII", "CHAPTER ONE\nCHARLES VII. PHILIP THE GOOD.—WAR OF FLANDERS.\n1436-1453"],
  "michelet-t7-l12-c2": ["CHAPTER II\nGREATNESS OF THE HOUSE OF BURGUNDY. ITS FESTIVALS—THE RENAISSANCE\n1453-1454"],
  "michelet-t7-l12-c3": ["CHAPTER III\nRIVALRY OF CHARLES VII AND PHILIP THE GOOD—JACQUES CŒUR—THE DAUPHIN LOUIS\n1452-1456"],
  "michelet-t7-l12-c4": ["CHAPTER IV\nCONTINUATION OF THE RIVALRY OF CHARLES VII AND PHILIP THE GOOD\n1456-1461"],
  "michelet-t7-l13-c1": ["BOOK XIII", "CHAPTER ONE\nLOUIS XI\n1461-1463"],
  "michelet-t7-l13-c2": ["CHAPTER II\nLOUIS XI—HIS REVOLUTION\n1462-1464"],
  "michelet-t7-l14-c1": ["BOOK XIV", "CHAPTER ONE\nFEUDAL COUNTER-REVOLUTION: THE PUBLIC WEAL\n1465"],
  "michelet-t8-l15-c1": ["BOOK XV", "CHAPTER ONE\nLOUIS XI RETAKES NORMANDY—CHARLES THE BOLD RUINS DINANT AND LIÈGE\n1466-1468"],
  "michelet-t8-l15-c2": ["CHAPTER II\n—CONTINUATION—\nSACK OF DINANT\n1466"],
  "michelet-t8-l15-c3": ["CHAPTER III\nALLIANCE OF THE DUKE OF BURGUNDY AND ENGLAND—SURRENDER OF LIÈGE\n1466-1467"],
  "michelet-t8-l15-c4": ["CHAPTER IV\nPÉRONNE.—DESTRUCTION OF LIÈGE\n1468"],
  "michelet-t8-l16-c1": ["BOOK XVI", "CHAPTER ONE\nENGLISH DIVERSIONS.—DEATH OF THE BROTHER OF LOUIS XI. BEAUVAIS\n1469-1472"],
  "michelet-t8-l16-c2": ["CHAPTER II\nGERMAN DIVERSION\n1473-1475"],
  "michelet-t8-l16-c3": ["CHAPTER III\nENGLISH LANDING\n1475"],
  "michelet-t8-l17-c1": ["BOOK XVII", "CHAPTER ONE\nWAR OF THE SWISS—BATTLE OF GRANSON AND OF MORAT\n1476"],
  "michelet-t8-l17-c2": ["CHAPTER II\nNANCY—DEATH OF CHARLES THE BOLD\n1476-1477"],
  "michelet-t8-l17-c3": ["CHAPTER III\nCONTINUATION—RUIN OF CHARLES THE BOLD—MARY AND MAXIMILIAN\n1477"],
  "michelet-t8-l17-c4": ["CHAPTER IV\nOBSTACLES—MISTRUST—TRIAL OF THE DUKE OF NEMOURS\n1477-1479"],
  "michelet-t8-l17-c5": ["CHAPTER V\nLOUIS XI TRIUMPHS, GATHERS IN, AND DIES\n1480-1482"],
  "michelet-t9-intro-1": ["INTRODUCTION"],
  "michelet-t9-l1-c1": ["HISTORY\nOF FRANCE\n\nIN THE 16TH CENTURY", "BOOK ONE", "CHAPTER ONE\nFRANCE, UNITED UNDER CHARLES VIII, INVADES ITALY\n1483-1494"],
  "michelet-t9-l1-c2": ["CHAPTER II\nTHE DISCOVERY OF ITALY\n1494-1495"],
  "michelet-t9-l1-c3": ["CHAPTER III\nTHE DISCOVERY OF ROME—FORNOVO\n1495"],
  "michelet-t9-l1-c4": ["CHAPTER IV\nGENERAL RESULTS—FRANCE TAKES ON HER CHARACTER—THE ARMY ADOPTS AND DEFENDS PISA, DESPITE THE KING.\n1496"],
  "michelet-t9-l1-c6": ["CHAPTER VI\nRISE OF CESARE BORGIA—HIS ALLIANCE WITH GEORGES D’AMBOISE\n1498-1504"],
  "michelet-t9-l1-c7": ["CHAPTER VII\nTHE FALL OF CESARE BORGIA—THE DISCOMFITURE OF AMBOISE AND OF LOUIS XII\n1501-1503"],
  "michelet-t9-l1-c8": ["CHAPTER VIII\nFRANCE DEALS ITALY THE LAST BLOW—LEAGUE OF CAMBRAI\n1504-1509"],
  "michelet-t9-l1-c9": ["CHAPTER IX\nTHE PUNISHMENT OF FRANCE.—HOLY LEAGUE AGAINST HER\n1510-1512"],
  "michelet-t9-l1-c10": ["CHAPTER X\nTHE BATTLE OF RAVENNA.—THE DANGER OF FRANCE\n1512-1514"],
  "michelet-t9-l1-c11": ["CHAPTER XI\nTHE SITUATION CLEARS.—ANTIQUITY. ERASMUS. THE ESTIENNES\n1512-1514"],
  "michelet-t9-l1-c12": ["CHAPTER XII\nTHE SITUATION STILL REMAINS OBSCURE.—OF MICHELANGELO AS PROPHET\n1512-1514"],
  "michelet-t9-l1-c13": ["CHAPTER XIII\nCHARLES V\n1512-1514"],
  "michelet-t9-l1-c14": ["CHAPTER XIV\nFRANCIS I\n1512-1514"],
  "michelet-t9-l1-c15": ["CHAPTER XV\nMARIGNANO\n1515"],
  "michelet-t9-l1-c16": ["CHAPTER XVI\nHOPES OF EUROPE.—FRANCIS I REPULSES ITALY AND GERMANY\n1515"],
  "michelet-t9-l1-c17": ["CHAPTER XVII\nCHARACTER OF THIS FIRST AGE OF THE RENAISSANCE\n1515"],
  "michelet-t10-preface": ["HISTORY OF FRANCE"],
  "michelet-t10-method": ["NOTE ON METHOD"],
  "michelet-t10-c1": ["CHAPTER ONE", "THE TURK.—THE JEWS\n1508-1512"],
  "michelet-t10-c2": ["CHAPTER II"],
  "michelet-t10-c3": ["CHAPTER III", "BANKING—THE IMPERIAL ELECTION AND THE INDULGENCES\n1516-1519"],
  "michelet-t10-c4": ["CHAPTER IV", "—CONTINUATION—\nBANKING—THE INDULGENCES OF THE ELECTION\n1516-1519"],
  "michelet-t10-c5": ["CHAPTER V", "REACTION AGAINST BANKING—MELANCOLIA—LUTHER—MUSIC\n1516-1519"],
  "michelet-t10-c6": ["CHAPTER VI", "—CONTINUATION—\nLUTHER\n1517-1523"],
  "michelet-t10-c7": ["CHAPTER VII", "THE COURT, THE REFORMATION, THE IMMINENT WAR—THE FIELD OF THE CLOTH OF GOLD\n1520"],
  "michelet-t10-c8": ["CHAPTER VIII", "THE WAR.—THE REFORMATION.—MARGUERITE\n1521-1522"],
  "michelet-t10-c9": ["CHAPTER IX"],
  "michelet-t10-c10": ["CHAPTER X", "THE CONSTABLE’S DEFECTION.—HIS INVASION\n1523-1524"],
  "michelet-t10-c11": ["CHAPTER XI"],
  "michelet-t10-c12": ["CHAPTER XII", "THE CAPTIVITY\n1525"],
  "michelet-t10-c13": ["CHAPTER XIII", "THE TREATY OF MADRID AND ITS VIOLATION\n1525-1526"],
  "michelet-t10-c14": ["CHAPTER XIV", "THE SACK OF ROME\n1527"],
  "michelet-t10-c15": ["CHAPTER XV", "SULEIMAN SAVES EUROPE\n1529-1532"],
  "michelet-t10-c16": ["CHAPTER XVI", "THE FRENCH REFORMATION\n1521-1526"],
  "michelet-t10-c17": ["CHAPTER XVII", "CONTINUATION OF THE REFORMATION IN FRANCE AND IN ENGLAND\n1526-1535"],
  "michelet-t10-c18": ["CHAPTER XVIII", "THE KING’S WAVERING BETWEEN THE OLD AND THE NEW SPIRIT\n1530-1535"],
  "michelet-t10-c19": ["CHAPTER XIX", "FRANCIS I AND CHARLES V—FONTAINEBLEAU—GARGANTUA\n1535"],
  "michelet-t10-c20": ["CHAPTER XX", "ROME AND THE JESUITS—INVASION OF PROVENCE—FRANCIS I YIELDS TO THE REACTION\n1535-1538"],
  "michelet-t10-c21": ["CHAPTER XXI", "LAST WAR, RUIN AND DEATH OF FRANCIS I\n1539-1547"],
  "michelet-t11-c1": ["HISTORY OF FRANCE\nIN THE 16TH CENTURY", "CHAPTER ONE\nHENRY II—THE COURT AND FRANCE—THE JARNAC AFFAIR\n1547"],
  "michelet-t11-c2": ["CHAPTER II\nTHE STROKE OF JARNAC—10 JULY\n1547"],
  "michelet-t11-c3": ["CHAPTER III\nDIANE.—CATHERINE.—THE GUISES\n1547-1559"],
  "michelet-t11-c4": ["CHAPTER IV\nTHE SPANISH INTRIGUE\n1547-1559"],
  "michelet-t11-c5": ["CHAPTER V\nTHE MARTYRS\n1547-1559"],
  "michelet-t11-c6": ["CHAPTER VI\nTHE SCHOOL OF THE MARTYRS\n1547-1559"],
  "michelet-t11-c7": ["CHAPTER VII\nTHE POLICY OF THE GUISES—THE WAR—METZ\n1548-1552"],
  "michelet-t11-c8": ["CHAPTER VIII\nRONSARD—BLOODY MARY—SAINT-QUENTIN\n1553-1558"],
  "michelet-t11-c9": ["CHAPTER IX\nPERSECUTION—DEATH OF HENRY II\n1558-1559"],
  "michelet-t11-c10": ["CHAPTER X\nTHE KINGSHIP OF THE GUISES UNDER FRANCIS II\n1559-1560"],
  "michelet-t11-c11": ["CHAPTER XI\nTHE TERRORISM OF THE GUISES—LA RENAUDIE\n1560"],
  "michelet-t11-c12": ["CHAPTER XII\nDEATH OF FRANCIS II AND FALL OF THE GUISES\n1560"],
  "michelet-t11-c13": ["CHAPTER XIII\nCHARLES IX—THE TRIUMVIRATE—POISSY AND PONTOISE\n1561"],
  "michelet-t11-c14": ["CHAPTER XIV\nTHE INTRIGUE OF THE GUISES IN GERMANY\n1562"],
  "michelet-t11-c15": ["CHAPTER XV\nTHE MASSACRE OF VASSY\n1562"],
  "michelet-t11-c16": ["CHAPTER XVI\nTHE FIRST WAR OF RELIGION\n1562-1563"],
  "michelet-t11-c17": ["CHAPTER XVII\nPEACE, AND NO PEACE\n1563-1564"],
  "michelet-t11-c18": ["CHAPTER XVIII\nTHE DUKE OF ALBA.—THE SECOND CIVIL WAR\n1564-1567"],
  "michelet-t11-c19": ["CHAPTER XIX\n—CONTINUATION—\nTHE CONQUEST OF RELIGIOUS LIBERTY\n1568-1570"],
  "michelet-t11-c20": ["CHAPTER XX\nCHARLES IX AGAINST PHILIP II\n1570-1572"],
  "michelet-t11-c21": ["CHAPTER XXI\nCOLIGNY IN PARIS.—THE OCCASION OF THE SAINT BARTHOLOMEW\n1572"],
  "michelet-t11-c22": ["CHAPTER XXII\nTHE CRIMSON WEDDING\nAugust 1572"],
  "michelet-t11-c23": ["CHAPTER XXIII\nCOLIGNY WOUNDED.—CHARLES IX CONSENTS TO HIS DEATH\n22-23 August 1572"],
  "michelet-t11-c24": ["CHAPTER XXIV\nDEATH OF COLIGNY AND MASSACRE OF THE LOUVRE\n22-26 August 1572"],
  "michelet-t11-c25": ["CHAPTER XXV\nWHAT PART PARIS HAD IN THE MASSACRE\nAugust 1572"],
  "michelet-t11-c26": ["CHAPTER XXVI\nTHE MASSACRE CONTINUED\nAugust, September and October 1572"],
  "michelet-t12-c1": ["HISTORY\nOF FRANCE", "CHAPTER ONE\nTHE MORROW OF THE SAINT BARTHOLOMEW.—TRIUMPH OF CHARLES IX\n1573-1574"],
  "michelet-t12-c2": ["CHAPTER II\nEND OF CHARLES IX\n1573-1574"],
  "michelet-t12-c3": ["CHAPTER III\nTHE SCIENCES BEFORE THE SAINT BARTHOLOMEW\n1573-1574"],
  "michelet-t12-c4": ["CHAPTER IV\nDECLINE OF THE CENTURY. TRIUMPH OF DEATH\n1573-1574"],
  "michelet-t12-c5": ["CHAPTER V\nHENRY III\n1574-1576"],
  "michelet-t12-c6": ["CHAPTER VI\nTHE LEAGUE\n1576"],
  "michelet-t12-c7": ["CHAPTER VII\nTHE LEAGUE FAILS AT THE ESTATES OF BLOIS\n1576-1577"],
  "michelet-t12-c10": ["CHAPTER X\nTHE LEAGUE BREAKS OUT\n1583-1586"],
  "michelet-t12-c11": ["CHAPTER XI\nTHE CONSPIRACIES OF RHEIMS.—DEATH OF MARY STUART\n1584-1587"],
  "michelet-t12-c12": ["CHAPTER XII\nHENRY III IS FORCED TO ANNIHILATE HIMSELF\n1587"],
  "michelet-t12-c13": ["CHAPTER XIII\nTHE KING OF SPAIN HAS THE BARRICADES OF PARIS MADE\nMay 1588"],
  "michelet-t12-c15": ["CHAPTER XV\nTHE KING, GUISE AND PARIS DURING THE EXPEDITION OF THE ARMADA\nMay-August 1588."],
  "michelet-t12-c16": ["CHAPTER XVI\nTHE LEAGUE AT THE ESTATES OF BLOIS August-December 1588"],
  "michelet-t12-c17": ["CHAPTER XVII\nDEATH OF HENRI DE GUISE\nDecember 1588"],
  "michelet-t12-c19": ["CHAPTER XIX\nHENRY AND THE KING OF NAVARRE BESIEGE PARIS.\nDEATH OF HENRY III.\n1589"],
  "michelet-t12-c20": ["CHAPTER XX\nHENRY IV—ARQUES AND IVRY\n1589-1590"],
  "michelet-t12-c21": ["CHAPTER XXI\nTHE SIEGE OF PARIS\n1590-1592"],
  "michelet-t12-c22": ["CHAPTER XXII\nMISCARRIAGE OF THE SIXTEEN AND OF SPAIN—THE SIEGE OF ROUEN\n1591-1592"],
  "michelet-t12-c23": ["CHAPTER XXIII\nMONTAIGNE.—THE MÉNIPPÉE.—THE ABJURATION\n1592-1593"],
  "michelet-t12-c24": ["CHAPTER XXIV\nTHE ENTRY INTO PARIS\nMarch 1594"],
  "michelet-t12-c25": ["CHAPTER XXV\nPEACE WITH SPAIN.—EDICT OF NANTES\n1596-1598"],
  "michelet-t12-conclusion": ["CONCLUSION\nOF THE HISTORY OF THE 16TH CENTURY"],
  "michelet-t13-c1": ["HISTORY OF FRANCE", "CHAPTER ONE\nLEAGUE OF THE COURT AGAINST GABRIELLE\n1598"],
  "michelet-t13-c2": ["CHAPTER II\nDEATH OF GABRIELLE\n1599"],
  "michelet-t13-c3": ["CHAPTER III\nHENRIETTE D’ENTRAGUES AND MARIE DE’ MEDICI\n1599-1600"],
  "michelet-t13-c4": ["CHAPTER IV\nWAR OF SAVOY—MARRIAGE\n1601"],
  "michelet-t13-c5": ["CHAPTER V\nCONSPIRACY OF BIRON\n1601-1602"],
  "michelet-t13-c6": ["CHAPTER VI\nTHE RESTORATION OF THE JESUITS\n1603-1604"],
  "michelet-t13-c7": ["CHAPTER VII\nTHE KING DRAWS CLOSER TO THE PROTESTANTS\n1604-1606"],
  "michelet-t13-c8": ["CHAPTER VIII\nGREATNESS OF HENRY IV\n1606"],
  "michelet-t13-c9": ["CHAPTER IX\nTHE CONSPIRACY OF THE KING AND THE CONSPIRACY OF THE COURT\n1606-1608"],
  "michelet-t13-c10": ["CHAPTER X\nTHE LAST LOVE OF HENRY IV\n1609"],
  "michelet-t13-c11": ["CHAPTER XI\nPROGRESS OF THE CONSPIRACY.—FLIGHT OF CONDÉ\n1609"],
  "michelet-t13-c12": ["CHAPTER XII\nDEATH OF HENRY IV\n1610"],
  "michelet-t13-c13": ["CHAPTER XIII\nLOUIS XIII—REGENCY—RAVAILLAC AND THE D’ESCOMAN\n1610-1614"],
  "michelet-t13-c14": ["CHAPTER XIV\nESTATES GENERAL\n1614"],
  "michelet-t13-c15": ["CHAPTER XV\nIMPRISONMENT OF CONDÉ—DEATH OF CONCINI\n1615-1617"],
  "michelet-t13-c16": ["CHAPTER XVI\nOF MANNERS—PHYSICAL, MORAL AND LITERARY STERILITY\n1615-1617"],
  "michelet-t13-c17": ["CHAPTER XVII\nTHE SABBATH IN THE MIDDLE AGES AND THE SABBATH IN THE SEVENTEENTH CENTURY—ALCOHOL AND TOBACCO\n1615-1617"],
  "michelet-t13-c18": ["CHAPTER XVIII\nGEOGRAPHY OF SORCERY, BY NATIONS AND PROVINCES—THE BASQUE WITCHES\n1615-1617"],
  "michelet-t13-c19": ["CHAPTER XIX\nTHE CONVENTS.—SORCERY IN THE CONVENTS.—THE PRINCE OF THE MAGICIANS\n1610-1611"],
  "michelet-t13-c20": ["CHAPTER XX\nLUYNES AND FATHER ARNOUX.—PERSECUTION OF THE PROTESTANTS\n1618-1620"],
  "michelet-t13-c21": ["CHAPTER XXI\nRICHELIEU AND BÉRULLE\n1621-1624"],
  "michelet-t13-c22": ["CHAPTER XXII\nEUROPE IN DECOMPOSITION—RICHELIEU FORCED TO RETREAT\n1625-1626"],
  "michelet-t13-c23": ["CHAPTER XXIII\nLEAGUE OF THE QUEENS AGAINST RICHELIEU—CHALAIS PLOT\n1626"],
  "michelet-t13-c24": ["CHAPTER XXIV\nTHE SIEGE OF LA ROCHELLE\n1627-1628"],
  "michelet-t13-appendix": ["NOTES"],
  "michelet-t14-preface": ["HISTORY OF FRANCE", "PREFACE"],
  "michelet-t14-c1": ["CHAPTER ONE", "THE THIRTY YEARS’ WAR.—THE MARKETS OF MEN.—LUCK OF THE DRAW\n1618"],
  "michelet-t14-c2": ["CHAPTER II", "RICHELIEU’S SITUATION\n1629"],
  "michelet-t14-c3": ["CHAPTER III", "FRANCE CANNOT SAVE MANTUA\n1629-1630"],
  "michelet-t14-c4": ["CHAPTER IV"],
  "michelet-t14-c5": ["CHAPTER V", "DAY OF THE DUPES.—RICHELIEU’S VICTORY OVER THE QUEENS AND MONSIEUR\nFrom November 1630 to July 1631"],
  "michelet-t14-c6": ["CHAPTER VI"],
  "michelet-t14-c7": ["CHAPTER VII", "HOW RICHELIEU PROFITED BY THE VICTORIES OF GUSTAVUS\n1632"],
  "michelet-t14-c8": ["CHAPTER VIII", "RICHELIEU, CHIEF OF THE PROTESTANTS—HIS REVERSES—FRANCE INVADED\n1633-1636."],
  "michelet-t14-c9": ["CHAPTER IX", "THE DIABOLICAL TRILOGY UNDER LOUIS XIII—THE NUNS OF LOUDUN\n1633-1634."],
  "michelet-t14-c10": ["CHAPTER X", "THE CARMELITES—SUCCESS OF THE CID\n1636-1637"],
  "michelet-t14-c11": ["CHAPTER XI", "DANGER OF THE QUEEN\nAugust 1637"],
  "michelet-t14-c12": ["CHAPTER XII", "THE BIRTH OF LOUIS XIV\n1636-1637"],
  "michelet-t14-c13": ["CHAPTER XIII"],
  "michelet-t14-c14": ["CHAPTER XIV", "RICHELIEU RESTORED BY FOREIGN REVOLUTIONS—THE FAVOURITES, MAZARIN, CINQ-MARS\n1639-1641"],
  "michelet-t14-c15": ["CHAPTER XV", "CONSPIRACY OF CINQ-MARS AND DE THOU\n1642"],
  "michelet-t14-c16": ["CHAPTER XVI", "ISOLATION AND DEATH OF RICHELIEU—DEATH OF LOUIS XIII\n1642-1643"],
  "michelet-t14-c17": ["CHAPTER XVII", "LOUIS XIV—ENGHIEN—BATTLE OF ROCROY\n1643"],
  "michelet-t14-c18": ["CHAPTER XVIII", "THE ACCESSION OF MAZARIN\n1643"],
  "michelet-t14-c19": ["CHAPTER XIX", "GLORY AND VICTORY—TREATY OF WESTPHALIA\n1643-1648"],
  "michelet-t14-c20": ["CHAPTER XX", "JANSENISM—THE FRONDE\n1648"],
  "michelet-t14-c21": ["CHAPTER XXI", "THE FIRST AGE OF THE FRONDE—THE BARRICADES—THE COURT, SUPPORTED BY THE FRONDE, IMPRISONS CONDÉ\n1648-1650"],
  "michelet-t14-c22": ["CHAPTER XXII", "SECOND AGE OF THE FRONDE.—THE COURT, SUPPORTED BY THE FRONDE, DRIVES OUT CONDÉ\n1650-1651"],
  "michelet-t14-c23": ["CHAPTER XXIII"],
  "michelet-t14-c24": ["CHAPTER XXIV", "END OF THE FRONDE—THE TERRORISM OF CONDÉ—MASSACRE AT THE HÔTEL DE VILLE\n1652"],
  "michelet-t14-c25": ["CHAPTER XXV", "TURENNE RESTORES MAZARIN.—REIGN OF MAZARIN\n1652-1657"],
  "michelet-t14-c26": ["CHAPTER XXVI", "UNIVERSAL PEACE.—TRIUMPH AND DEATH OF MAZARIN\n1658-1659"],
  "michelet-t15-preface": ["HISTORY\nOF FRANCE", "PREFACE"],
  "michelet-t15-c1": ["HISTORY\nOF FRANCE", "CHAPTER ONE\nTHE KING AND EUROPE—FOUQUET—COLBERT\n1661"],
  "michelet-t15-c2": ["CHAPTER II\nMADAME—FALL OF FOUQUET—LA VALLIÈRE\n1661"],
  "michelet-t15-c3": ["CHAPTER III\nTHE PLOT AGAINST MADAME—MORIN BURNED ALIVE\n1662-1663"],
  "michelet-t15-c4": ["CHAPTER IV\nMOLIÈRE AND MADAME\n1663-1665"],
  "michelet-t15-c5": ["CHAPTER V\nMOLIÈRE AND COLBERT—DON JUAN—THE GRANDS JOURS\n1665"],
  "michelet-t15-c6": ["CHAPTER VI\nTHE MISANTHROPE—THE KING DEFIES EUROPE, ATTACKS EUROPE\n1662-1666"],
  "michelet-t15-c7": ["CHAPTER VII\nTHE CONQUEST OF FLANDERS—MONTESPAN—AMPHITRYON\n1667"],
  "michelet-t15-c8": ["CHAPTER VIII\nGREATNESS OF THE KING—CREATIONS OF COLBERT—THE KING STOPPED BY HOLLAND\n1668"],
  "michelet-t15-c9": ["CHAPTER IX\nTHE COLLAPSE OF PUBLIC MORALS—DEPOPULATION OF SOUTHERN EUROPE\n1668"],
  "michelet-t15-c10": ["CHAPTER X\nDEATH OF MADAME\n1667-1670"],
  "michelet-t15-c11": ["CHAPTER XI\nPRELUDES TO THE WAR OF HOLLAND\n1670-1672"],
  "michelet-t15-c12": ["CHAPTER XII\nWAR OF HOLLAND\n1672"],
  "michelet-t15-c13": ["CHAPTER XIII\nWILLIAM.—DEATH OF THE DE WITTS.—GERMANY AND ENGLAND AGAINST FRANCE\n1672-1673"],
  "michelet-t15-c14": ["CHAPTER XIV\nAUSTRIA AND SPAIN DEFEND THE PROTESTANTS—DEATH OF TURENNE\n1674-1675"],
  "michelet-t15-c15": ["CHAPTER XV\nTHE SACRED HEART—TREATY OF NIJMEGEN\n1676-1679"],
  "michelet-t15-c16": ["CHAPTER XVI\nMANNERS—QUIETISM AND POISON—THE BRINVILLIERS—LA VOISIN\n1676-1679."],
  "michelet-t15-c17": ["CHAPTER XVII\nCONQUESTS IN FULL PEACE—FONTANGES—ASSEMBLY OF THE CLERGY\n1679-1682"],
  "michelet-t15-c18": ["CHAPTER XVIII\nMADAME DE MAINTENON—MILITARY EXECUTION ON THE PROTESTANTS.—DEATH OF COLBERT.\n1683"],
  "michelet-t15-c19": ["CHAPTER XIX\nMARRIAGE OF THE KING AND REVOCATION OF THE EDICT OF NANTES\n1684-1685"],
  "michelet-t15-c20": ["CHAPTER XX\nCONTINUED\nTHE DRAGONNADES\n1685-1686"],
  "michelet-t15-c21": ["CHAPTER XXI\nHOSPITALS, PRISONS, GALLEYS\n1686"],
  "michelet-t15-c22": ["CHAPTER XXII\nPRISONS FOR WOMEN AND CHILDREN—THE REPENTIES—THE NEW CATHOLICS\n1686"],
  "michelet-t15-c23": ["CHAPTER XXIII\nTHE FLIGHT—THE HOSPITALITY OF EUROPE\n1686"],
  "michelet-t15-c24": ["CHAPTER XXIV\nMASSACRE OF THE WALDENSIANS—THE VOICES FROM ON HIGH ASSEMBLIES OF THE DESERT\n1686"],
  "michelet-t15-c25": ["CHAPTER XXV\nEXCESSIVE STRAIN OF THE SITUATION—THE KING OPERATED ON—THE RELAXATION—THE SUSPECTS\n1686-1687"],
  "michelet-t15-c26": ["CHAPTER XXVI\nTHE LITTLE PROPHETS\n1688"],
  "michelet-t15-c27": ["CHAPTER XXVII\nREVOLUTION IN ENGLAND\n1688"],
  "michelet-t15-c28": ["CHAPTER XXVIII\nESTHER—THE PALATINATE—THE CÉVENNES—APPEAL TO THE ESTATES GENERAL\n1689-1690"],
  "michelet-t15-appendix": ["NOTES AND SUPPLEMENTS"],
  "michelet-t16-c1": ["HISTORY\nOF FRANCE", "CHAPTER ONE\nFALL OF LOUVOIS—COURT OF SAINT-GERMAIN\n1689"],
  "michelet-t16-c2": ["CHAPTER II\nFALL OF LOUVOIS—SAINT-CYR\n1689"],
  "michelet-t16-c3": ["CHAPTER III\nMADAME GUYON\n1689-1690"],
  "michelet-t16-c4": ["CHAPTER IV\nMADAME DE LA MAISONFORT—ATHALIE—DEATH OF LOUVOIS\n1690-1691"],
  "michelet-t16-c5": ["CHAPTER V\nTHE DISASTER OF LA HOGUE\n1692"],
  "michelet-t16-c6": ["CHAPTER VI\nSTEINKERQUE—SAINT-CYR BECOMES A MONASTERY\n1692-1696"],
  "michelet-t16-c7": ["CHAPTER VII\nNEERWINDE—COLLAPSE—PEACE OF RYSWICK\n1693-1698"],
  "michelet-t16-c8": ["CHAPTER VIII\nMISERY—DISSOLUTION—LIBERTINES—QUIETISTS—RISE OF THE SACRED HEART\n1696-1700"],
  "michelet-t16-c9": ["CHAPTER IX\nOPENING OF THE SPANISH SUCCESSION\n1700-1704"],
  "michelet-t16-c10": ["CHAPTER X\nWAR OF THE SPANISH SUCCESSION\n1702-1704"],
  "michelet-t16-c11": ["CHAPTER XI\nVENDÔME—VILLARS\n1702-1704"],
  "michelet-t16-c12": ["CHAPTER XII\nTHE CÉVENNES\n1702-1704"],
  "michelet-t16-c13": ["CHAPTER XIII\nGOVERNMENT OF THE LADIES—DEFEATS AT BLENHEIM, RAMILLIES, TURIN\n1704-1706"],
  "michelet-t16-c14": ["CHAPTER XIV\nGOVERNMENT OF THE SAINTS—THE HIDDEN MINISTRY\nTHE DUKE OF BURGUNDY\n1707-1708"],
  "michelet-t16-c15": ["CHAPTER XV\nCONTINUATION OF THE GOVERNMENT OF THE SAINTS—THE YEAR 1709\n1708-1709"],
  "michelet-t16-c16": ["CHAPTER XVI\nQUEEN ANNE AND SARAH MARLBOROUGH—MALPLAQUET\n1709-1710"],
  "michelet-t16-c17": ["CHAPTER XVII\nRUIN OF THE NOBILITY—RUIN OF THE CLERGY—DEATH OF THE DUKE OF BURGUNDY\n1710-1712"],
  "michelet-t16-c18": ["CHAPTER XVIII\nTHE DUKE OF ORLÉANS—END OF THE REIGN\n1712-1715"],
  "michelet-t16-c19": ["CHAPTER XIX\nLAST YEAR OF THE KING\n1715"],
  "michelet-t16-c20": ["CHAPTER XX\nDEATH OF THE KING—REGENCY\nAugust 1715"],
  "michelet-t16-appendix": ["NOTES"],
  "michelet-t17-preface": ["HISTORY OF FRANCE", "PREFACE"],
  "michelet-t17-c1": ["HISTORY OF FRANCE", "CHAPTER ONE"],
  "michelet-t17-c2": ["CHAPTER II", "GREATNESS OF ENGLAND—INCURABLE STATE OF FRANCE\n1716"],
  "michelet-t17-c3": ["CHAPTER III", "DUBOIS—THE TENCIN. MADEMOISELLE AISSÉ\n1717"],
  "michelet-t17-c4": ["CHAPTER IV", "THE REGENT’S DAUGHTER—WATTEAU—THE REVOLUTION OF JANUARY\n1718"],
  "michelet-t17-c5": ["CHAPTER V", "ALBERONI AND CHARLES XII—DEFEAT OF ALBERONI—THE PEACE OF THE WORLD\n1718."],
  "michelet-t17-c6": ["CHAPTER VI", "TRIUMPH OF THE REGENT OVER THE BASTARDS AND THE PARLEMENT\nAugust 1718."],
  "michelet-t17-c7": ["CHAPTER VII", "THE BANKER KING—CONSPIRACY AND WAR—ŒDIPUS\nNovember-December 1718."],
  "michelet-t17-c8": ["CHAPTER VIII", "COFFEE—AMERICA\n1719"],
  "michelet-t17-c9": ["CHAPTER IX", "ATTEMPTS AT REFORM—DANGER TO THE REGENT’S DAUGHTER\nApril 1719"],
  "michelet-t17-c10": ["CHAPTER X", "WAR WITH SPAIN—DEATH OF THE DUCHESS OF BERRY—DANGER TO LAW\nMay-July 1719"],
  "michelet-t17-c11": ["CHAPTER XI", "THE BOURSE—THE MISSISSIPPIANS\nAugust-September 1719"],
  "michelet-t17-c12": ["CHAPTER XII", "LAW’S CRISIS\nAugust-September-October 1719"],
  "michelet-t17-c13": ["CHAPTER XIII", "LAW WANTS TO FLEE. HE IS MADE COMPTROLLER GENERAL\nNovember-December 1719."],
  "michelet-t17-c14": ["CHAPTER XIV", "THE FALL—THE ABOLITION OF GOLD\nJanuary-March 1720"],
  "michelet-t17-c15": ["CHAPTER XV", "LAW CRUSHED.—VICTORY OF THE LONDON EXCHANGE\nMay 1720"],
  "michelet-t17-c16": ["CHAPTER XVI", "THE RUIN—THE PLAGUE—THE BULL\nJune-December 1720"],
  "michelet-t17-c17": ["CHAPTER XVII", "THE PLAGUE\n1720-1721"],
  "michelet-t17-c18": ["CHAPTER XVIII", "THE VISA\n1721"],
  "michelet-t17-c19": ["CHAPTER XIX", "MANON LESCAUT.—DEATH OF WATTEAU\n1721"],
  "michelet-t17-c20": ["CHAPTER XX", "ROME AND THE SACRILEGES—SPANISH MARRIAGES\n1721"],
  "michelet-t17-c21": ["CHAPTER XXI", "LOUIS XV—THE WICKED—CARTOUCHE\n1721"],
  "michelet-t17-c22": ["CHAPTER XXII", "DUBOIS ABANDONS ALL REFORM—APPROACH OF THE MAJORITY\n1722"],
  "michelet-t17-c23": ["CHAPTER XXIII", "THE KING BROUGHT BACK TO VERSAILLES—ABDUCTION OF VILLEROI\n1722"],
  "michelet-t17-c24": ["CHAPTER XXIV"],
  "michelet-t17-c25": ["CHAPTER XXV"],
  "michelet-t18-preface": ["HISTORY OF FRANCE", "PREFACE"],
  "michelet-t18-c1": ["HISTORY OF FRANCE", "CHAPTER ONE", "FLEURY AND M. LE DUC\n1724"],
  "michelet-t18-c2": ["CHAPTER II", "FALL OF M. LE DUC\n1725-1726"],
  "michelet-t18-c3": ["CHAPTER III", "WARLIKE SPIRIT AND PROVOCATION OF THE CLERGY—FRANCE, POLAND, SPAIN\n1726-1727"],
  "michelet-t18-c4": ["CHAPTER IV", "FALL OF THE CENTURY.—IMPOTENCE OF THE JANSENISTS AND THE PROTESTANTS\n1727-1729"],
  "michelet-t18-c5": ["CHAPTER V", "VOLTAIRE AND MADEMOISELLE LECOUVREUR\n1728-1730"],
  "michelet-t18-c6": ["CHAPTER VI", "THE MARMOUSETS—THE CADIÈRE\n1730-1731"],
  "michelet-t18-c7": ["CHAPTER VII", "ZAÏRE AND CHARLES XII—THE WAR\n1732-1733"],
  "michelet-t18-c8": ["CHAPTER VIII", "THE WAR—FLEURY AND WALPOLE\n1733-1735"],
  "michelet-t18-c9": ["CHAPTER IX", "VOLTAIRE—THE KING DOES NOT MAKE HIS EASTER DUTIES\n1734-1739"],
  "michelet-t18-c10": ["CHAPTER X", "WAR OF AUSTRIA—GREATNESS AND CATASTROPHE OF THE NESLE\n1740-1744."],
  "michelet-t18-c11": ["CHAPTER XI", "THE FAMILY CONSPIRACY—LA TOURNELLE—DISASTER OF PRAGUE\n1742"],
  "michelet-t18-c12": ["CHAPTER XII", "FREDERICK THE GREAT—FURY OF ENGLAND—LA TOURNELLE—THE KING ILL\n1743-1744"],
  "michelet-t18-c13": ["CHAPTER XIII", "THE POMPADOUR AND FONTENOY—VOLTAIRE AND THE ORIGIN OF THE ENCYCLOPÉDIE\n1745-1746."],
  "michelet-t18-c14": ["CHAPTER XIV", "THE KING CONQUERED BY THE FAMILY—REIGN OF MADAME HENRIETTE PEACE OF 1748\n1748"],
  "michelet-t18-c15": ["CHAPTER XV", "MADAME HENRIETTE—CHURCH PROPERTY DEFENDED AND SAVED\n1748-1751"],
  "michelet-t18-c16": ["CHAPTER XVI", "MADAME ADÉLAÏDE—ECCLESIASTICAL PROPERTY IS SAVED\n1752-1756."],
  "michelet-t18-c17": ["CHAPTER XVII", "SEQUEL OF ADÉLAÏDE—THE KING’S TRICKERY—THE PARLEMENT’S DISAPPOINTMENT\n1753-1755"],
  "michelet-t18-c18": ["CHAPTER XVIII", "SEVEN YEARS’ WAR\n1756"],
  "michelet-t18-c19": ["CHAPTER XIX", "DAMIENS\nJanuary-March 1757"],
  "michelet-t18-c20": ["CHAPTER XX", "FREDERICK—ROSBACH\n1757"],
  "michelet-t18-c21": ["LAST CHAPTER", "CREED OF THE EIGHTEENTH CENTURY\n1720-1757"],
  "michelet-t19-preface": ["HISTORY OF FRANCE", "PREFACE"],
  "michelet-t19-c1": ["HISTORY OF FRANCE", "CHAPTER ONE.", "FALL OF BERNIS. — ACCESSION OF CHOISEUL.", "1758."],
  "michelet-t19-c2": ["CHAPTER II.", "CHOISEUL. — HIS AUSTRIAN TREATY. — RUIN AND REVERSES.", "1757."],
  "michelet-t19-c3": ["CHAPTER III.", "THE ECLIPSE OF VOLTAIRE.", "1759-1761."],
  "michelet-t19-c4": ["CHAPTER IV.", "ROUSSEAU. — NEW HÉLOÏSE.", "1754-1760."],
  "michelet-t19-c5": ["CHAPTER V.", "THE COMEDY OF THE PHILOSOPHERS, MAY 1760. — Mlle DE ROMANS.", "1760-1761."],
  "michelet-t19-c6": ["CHAPTER VI.", "FAMILY COMPACT. — REIGN OF THE PARLEMENT. — JESUITS CONDEMNED.", "1761-1762."],
  "michelet-t19-c7": ["CHAPTER VII.", "THE CALAS. — VOLTAIRE HAS FREED THE PROTESTANTS.", "1761-1764."],
  "michelet-t19-c8": ["CHAPTER VIII.", "EUROPE. — THE PEACE.", "1763."],
  "michelet-t19-c9": ["CHAPTER IX.", "CHOISEUL’S TYRANNY OVER THE KING. — DEATHS OF THE POMPADOUR, THE DAUPHIN, THE DAUPHINE.", "1763-1766."],
  "michelet-t19-c10": ["CHAPTER X.", "END OF THE CHOISEULS.", "1767-1770."],
  "michelet-t19-c11": ["CHAPTER XI.", "THE DU BARRY. — DEATH OF LOUIS XV.", "1770-1774."],
  "michelet-t19-c12": ["CHAPTER XII.", "ACCESSION OF LOUIS XVI.", "1774."],
  "michelet-t19-c13": ["CHAPTER XIII.", "MINISTRY OF TURGOT.", "1774-1776."],
  "michelet-t19-c14": ["CHAPTER XIV.", "TRANSFORMATION OF MINDS. — THE IMPULSE FOR AMERICA. — THE WAR.", "1760-1783."],
  "michelet-t19-c15": ["CHAPTER XV.", "THE QUEEN. — CALONNE AND FIGARO.", "1774-1784."],
  "michelet-t19-c16": ["CHAPTER XVI.", "MONTGOLFIER, LAVOISIER. — ROHAN AND THE VALOIS.", "1783-1784."],
  "michelet-t19-c17": ["CHAPTER XVII.", "THE NECKLACE.", "1785."],
  "michelet-t19-c18": ["CHAPTER XVIII.", "TRIAL OF THE NECKLACE.", "1785-1786."],
  "michelet-t19-c19": ["CHAPTER XIX.", "REVOLUTION IN THE FAMILY. — MIRABEAU.", "1776-1786."],
  "michelet-t19-c20": ["CHAPTER XX.", "CALONNE. — COMEDY OF THE NOTABLES.", "1787."],
  "michelet-t19-c21": ["CHAPTER XXI.", "THE QUEEN AND BRIENNE. — WILL THERE BE A BANKRUPTCY?", "1787."],
  "michelet-t19-c22": ["CHAPTER XXII.", "THE COUP D’ÉTAT. — THE RESISTANCES OF BRITTANY, DAUPHINÉ, ETC. — CONVOCATION OF THE ESTATES GENERAL.", "May-August 1788."],
  "michelet-t19-c23": ["LAST CHAPTER.", "THE SHOOTINGS OF PARIS. — NECKER. — CAHIERS. — ELECTIONS. — MIRABEAU.", "August 1788-April 1789."],
};

type Division = Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group"> & {
  pages: string;
  level?: "Row";
};

// A tome lists only its drafted divisions, in print order (align.ts checks both).
const divisions: Readonly<Record<Tome, readonly Division[]>> = {
  1: [
    {
      slug: "michelet-t1-front", abbr: "Mich. I Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: front, pages: "unnumbered front matter", level: "Row",
      summary: "The publisher’s prospectus lists the eighteen volumes of the history and advertises Michelet’s separate history of the Revolution. The title page identifies this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t1-preface-1869", abbr: "Mich. I Préf.", title: "Préface de 1869", english: "Preface of 1869",
      group: front, pages: "pp. i–xliv",
      summary: "How do you write the history of a country as if it were the life of a person? Michelet recalls the flash of July 1830, the archives that changed his method, and the books in which he tried to bring the past back to life. Paragraphs 1–9 also say what words mean there.",
    },
    {
      slug: "michelet-t1-preface-contents", abbr: "Mich. I Table Préf.", title: "Table de la préface de 1869", english: "Contents of the 1869 Preface",
      group: front, pages: "pp. xlv–xlvii", level: "Row",
      summary: "The printed outline of Michelet’s account of his method and career, with its original page references.",
    },
    {
      slug: "michelet-t1-l1-c1", abbr: "Mich. I.1.1", title: "Celtes et Ibères", english: "Celts and Iberians",
      group: bookI, pages: "livre I, chapitre I, pp. 1–32",
      summary: "Michelet begins with Strabo’s portrait of the Gauls, contrasts Celts and Iberians, and follows Celtic migrations and encounters with Rome. The generalizations about peoples and races are his and his sources’, not the reader’s. Paragraphs 1–3 also say what words mean there.",
    },
    {
      slug: "michelet-t1-l1-c1-supplement", abbr: "Mich. I.1.1 Écl.", title: "Éclaircissements : les Ibères ou Basques", english: "Supplement: The Iberians or Basques",
      group: bookI, pages: "livre I, chapitre I, pp. 33–42", level: "Row",
      summary: "Michelet excerpts Wilhelm von Humboldt’s argument about Iberian origins, based on ancient place names and comparisons with Basque.",
    },
    {
      slug: "michelet-t1-l1-c2", abbr: "Mich. I.1.2", title: "La Gaule avant la conquête — Druidisme — César", english: "Gaul before the Conquest — Druidism — Caesar",
      group: bookI, pages: "livre I, chapitre II, pp. 43–67",
      summary: "Michelet describes Druidism and rival powers within Gaul, then follows Caesar’s campaigns and the resistance led by Vercingetorix.",
    },
    {
      slug: "michelet-t1-l1-c2-supplement", abbr: "Mich. I.1.2 Écl.", title: "Éclaircissements : traditions religieuses de l’Irlande et du pays de Galles", english: "Supplement: Religious Traditions of Ireland and Wales",
      group: bookI, pages: "livre I, chapitre II, pp. 68–76", level: "Row",
      summary: "Michelet turns to Irish and Welsh traditions and related Breton tales for indirect evidence about older Celtic beliefs.",
    },
    {
      slug: "michelet-t1-l1-c3", abbr: "Mich. I.1.3", title: "La Gaule sous l’Empire — Gaule chrétienne", english: "Gaul under the Empire — Christian Gaul",
      group: bookI, pages: "livre I, chapitre III, pp. 77–126",
      summary: "Gaul both absorbs and reshapes Roman rule. Michelet links imperial decline to the conditions of labour and taxation, then follows the growth of the Christian Church and the dispute over Pelagius.",
    },
    {
      slug: "michelet-t1-l1-c3-supplement", abbr: "Mich. I.1.3 Écl.", title: "Éclaircissements : la légende de saint Martin", english: "Supplement: The Legend of Saint Martin",
      group: bookI, pages: "livre I, chapitre III, pp. 127–135", level: "Row",
      summary: "Michelet retells the miracles and visions of Saint Martin from Sulpicius Severus, a contemporary whose account became a model for later saints’ lives.",
    },
    {
      slug: "michelet-t1-l1-c4", abbr: "Mich. I.1.4", title: "Récapitulation — Langue française et héritage celtique", english: "Recapitulation — The French Language and Celtic Legacy",
      group: bookI, pages: "livre I, chapitre IV, pp. 136–169",
      summary: "Michelet weighs competing accounts of France’s origins, asks what French owes to Celtic and Latin, and reflects on the fate of Celtic-speaking peoples.",
    },
    {
      slug: "michelet-t1-l1-c4-supplement", abbr: "Mich. I.1.4 Écl.", title: "Éclaircissements : ouvrage de Price, pierres celtiques et bardes", english: "Supplement: Price’s Study, Celtic Stones and Bards",
      group: bookI, pages: "livre I, chapitre IV, pp. 170–178", level: "Row",
      summary: "An excerpt from Thomas Price’s study of the inhabitants of Britain is followed by material on Celtic stone monuments and the traditions of the bards.",
    },
    {
      slug: "michelet-t1-l2-c1", abbr: "Mich. I.2.1", title: "Monde germanique — Invasion — Mérovingiens", english: "The Germanic World — Invasion — Merovingians",
      group: bookII, pages: "livre II, chapitre I, pp. 179–287",
      summary: "From Germanic heroic traditions and migrations into Roman Gaul, Michelet moves to Clovis, the rival Frankish kingdoms, and the growing power of the Church and the mayors of the palace.",
    },
    {
      slug: "michelet-t1-l2-c1-supplement", abbr: "Mich. I.2.1 Écl.", title: "Éclaircissements : les triades de l’île de Bretagne et l’Auvergne", english: "Supplement: British Triads and Auvergne",
      group: bookII, pages: "livre II, chapitre I, pp. 288–302", level: "Row",
      summary: "Triads preserve stories and traditions of Britain in groups of three. A separate section turns to fifth-century Auvergne and the testimony of Sidonius Apollinaris.",
    },
    {
      slug: "michelet-t1-l2-c2", abbr: "Mich. I.2.2", title: "Carlovingiens — VIIIe, IXe et Xe siècles", english: "Carolingians — Eighth, Ninth and Tenth Centuries",
      group: bookII, pages: "livre II, chapitre II, pp. 303–365",
      summary: "Charles Martel, Pepin and Charlemagne build Frankish power with and against the Church. Michelet questions the grandeur of Charlemagne’s empire and shows it straining to defend its frontiers.",
    },
    {
      slug: "michelet-t1-contents", abbr: "Mich. I Table", title: "Table des matières", english: "Volume Contents",
      group: contents, pages: "pp. 367–378", level: "Row",
      summary: "The detailed contents of both books and their supplements in print order, with the original page references and the printer’s colophon.",
    },
  ],
  2: [
    {
      slug: "michelet-t2-front", abbr: "Mich. II Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the second volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t2-l2-c3", abbr: "Mich. II.2.3", title: "Dissolution de l’Empire carlovingien", english: "The Dissolution of the Carolingian Empire",
      group: bookIIcontinued, pages: "livre II, chapitre III, pp. 1–78",
      summary: "Continuing the second book of the first volume, Michelet follows Louis the Pious, his sons’ revolts and the partition of the Empire, the raids of the Northmen and the rise of local lords, down to the accession of Hugh Capet in 987. He closes the first period of French history by setting material unity, which divides, against the unity of the spirit.",
    },
    {
      slug: "michelet-t2-l3", abbr: "Mich. II.3", title: "Tableau de la France", english: "A Picture of France",
      group: bookIII, pages: "livre III, pp. 79–193",
      summary: "With the feudal age, France appears in her geographical divisions. Michelet travels around the provinces from Brittany through the West, the Pyrenees, Languedoc and Provence, up the eastern frontier to Lorraine, then through Lyons, Burgundy, Champagne, Normandy and Flanders to Picardy, Paris and the Île-de-France. He weighs the long struggle with England and closes on the centralization that made France a single person.",
    },
    {
      slug: "michelet-t2-l3-supplement", abbr: "Mich. II.3 Écl.", title: "Éclaircissements : Colliberts, Cagots, Caqueux, Gésitains", english: "Supplement: Colliberts, Cagots, Caqueux and Gésitains",
      group: bookIII, pages: "livre III, pp. 194–198", level: "Row",
      summary: "Michelet gathers what old laws, charters and scholars record of the outcast communities of western and southern France and the conflicting accounts of their origin.",
    },
    {
      slug: "michelet-t2-l4-c1", abbr: "Mich. II.4.1", title: "L’an 1000 — Robert et Gerbert — France féodale", english: "The Year 1000 — Robert and Gerbert — Feudal France",
      group: bookIV, pages: "livre IV, chapitre I, pp. 199–225",
      summary: "Michelet describes the dread of the world’s end around the year 1000 and the hope that followed it: the saintly King Robert, Gerbert as Pope Sylvester II, and the Capetians’ reliance on the Church and the Normans. He then traces the rivalry of the houses of Blois, Anjou and Normandy through the weak reigns of Henry I and Philip I.",
    },
    {
      slug: "michelet-t2-l4-c2", abbr: "Mich. II.4.2", title: "Grégoire VII — Les Normands et l’Église — Deux-Siciles et Angleterre", english: "Gregory VII — The Normans and the Church — The Two Sicilies and England",
      group: bookIV, pages: "livre IV, chapitre II, pp. 226–271",
      summary: "Gregory VII sets out to free the Church from the feudal world and raise it above the Empire. Allied with the papacy, the Normans conquer southern Italy and Sicily, and William the Bastard takes England at Hastings in 1066 and divides it among his followers.",
    },
    {
      slug: "michelet-t2-l4-c3", abbr: "Mich. II.4.3", title: "La Croisade", english: "The Crusade",
      group: bookIV, pages: "livre IV, chapitre III, pp. 272–309",
      summary: "After a survey of Islam and its divisions, Michelet follows the First Crusade from Urban II’s preaching at Clermont through Constantinople, Nicaea and Antioch to the taking of Jerusalem in 1099 and the feudal kingdom of Godfrey of Bouillon.",
    },
    {
      slug: "michelet-t2-l4-c4", abbr: "Mich. II.4.4", title: "Suites de la croisade — Les communes — Abailard", english: "Consequences of the Crusade — The Communes — Abelard",
      group: bookIV, pages: "livre IV, chapitre IV, pp. 310–352",
      summary: "The crusade leaves Europe readier for equality. Towns win communes, and Louis VI leans on them and on the Church against the barons. Abelard’s teaching meets Saint Bernard’s opposition, while Héloïse, Robert d’Arbrissel and the cult of the Virgin raise the standing of women.",
    },
    {
      slug: "michelet-t2-l4-c5", abbr: "Mich. II.4.5", title: "Louis le Jeune et Henri II — Seconde croisade — Thomas Becket", english: "Louis the Young and Henry II — The Second Crusade — Thomas Becket",
      group: bookIV, pages: "livre IV, chapitre V, pp. 353–427",
      summary: "Michelet sets the violent, heroic kings of England against the pale but lawful king of France. Louis VII’s failed Second Crusade and his divorce give Eleanor’s Aquitaine to Henry II. Becket’s struggle and murder, the revolt of Henry’s sons and his lonely death leave the Church’s ally, Philip Augustus, to profit.",
    },
    {
      slug: "michelet-t2-contents", abbr: "Mich. II Table", title: "Table des matières", english: "Volume Contents",
      group: contentsII, pages: "pp. 429–440", level: "Row",
      summary: "The detailed contents of the volume, from the end of Livre II through Livre IV and the supplement, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  3: [
    {
      slug: "michelet-t3-front", abbr: "Mich. III Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontIII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the third volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t3-l4-c6", abbr: "Mich. III.4.6", title: "Innocent III — Le pape prévaut par les armes des Français du Nord", english: "Innocent III — The Pope Prevails by the Arms of the French of the North",
      group: bookIVcontinued, pages: "livre IV, chapitre VI, pp. 1–58",
      summary: "Continuing Livre IV, Michelet surveys the religious unrest of the late twelfth century: mysticism in Flanders and on the Rhine, rationalism in the Alps, and the Manichaeans of Languedoc. Innocent III faces this revolt. Philip Augustus rises against Henry II and Richard, the Third Crusade fails, and the Fourth is turned by Venice against Constantinople.",
    },
    {
      slug: "michelet-t3-l4-c7", abbr: "Mich. III.4.7", title: "Ruine de Jean — Défaite de l’empereur — Guerre des Albigeois", english: "Ruin of John — Defeat of the Emperor — War of the Albigensians",
      group: bookIVcontinued, pages: "livre IV, chapitre VII, pp. 59–115",
      summary: "Philip Augustus takes Normandy from John after Arthur’s murder. Saint Dominic and the legates preach against the heretics, and after Pierre de Castelnau’s murder Simon de Montfort leads the crusade that sacks Béziers and wins at Muret. After Philip’s victory over John’s allies at Bouvines, the weakness of every other state works to the profit of the king of France.",
    },
    {
      slug: "michelet-t3-l4-c8", abbr: "Mich. III.4.8", title: "Mysticisme — Louis IX — Sainteté du roi de France", english: "Mysticism — Louis IX — Sanctity of the King of France",
      group: bookIVcontinued, pages: "livre IV, chapitre VIII, pp. 116–195",
      summary: "The Dominicans and Franciscans carry a new mysticism to the people. Under Blanche of Castile and then Louis IX the monarchy subdues the barons and the South. Michelet follows Saint Louis’s crusade in Egypt and his captivity, the struggle of the popes with Frederick II, Charles of Anjou’s conquest of Naples, the last crusade at Tunis, and the king’s justice and piety.",
    },
    {
      slug: "michelet-t3-l4-supplement", abbr: "Mich. III.4 Écl.", title: "Éclaircissements : les Mendiants et l’Université, saint Thomas, doutes de saint Louis, la Passion dans l’art", english: "Supplement: The Mendicants and the University, Saint Thomas, Saint Louis’s Doubts, the Passion in Art",
      group: bookIVcontinued, pages: "livre IV, pp. 196–234",
      summary: "Closing Livre IV, Michelet turns to the University’s quarrel with the mendicant orders and to Saint Thomas, then to the doubts that tried Saint Louis’s faith. He treats the Passion as the principle of medieval art, from epic and drama to the Gothic church, and ends with a word on the National Archives from which he drew the volume.",
    },
    {
      slug: "michelet-t3-l5-c1", abbr: "Mich. III.5.1", title: "Vêpres siciliennes", english: "The Sicilian Vespers",
      group: bookV, pages: "livre V, chapitre I, pp. 235–262",
      summary: "Opening Livre V, Michelet turns from Saint Louis to his brother Charles of Anjou, master of Naples and Sicily. John of Procida and Peter of Aragon conspire against him, the Sicilians rise at the Vespers of 1282, and Philip the Bold’s crusade against Aragon ends in retreat and death.",
    },
    {
      slug: "michelet-t3-l5-c2", abbr: "Mich. III.5.2", title: "Philippe le Bel — Boniface VIII", english: "Philip the Fair — Boniface VIII",
      group: bookV, pages: "livre V, chapitre II, pp. 263–334",
      summary: "Philip the Fair’s legists and his hunger for money set the crown against the Church and the feudal lords. Michelet follows the Jubilee of 1300 and Boniface VIII’s bulls, the Estates of 1302, the Flemish victory at Courtrai, Nogaret’s seizure of the pope at Anagni, and the war that ends with Mons-en-Puelle.",
    },
    {
      slug: "michelet-t3-contents", abbr: "Mich. III Table", title: "Table des matières", english: "Volume Contents",
      group: contentsIII, pages: "from p. 335", level: "Row",
      summary: "The detailed contents of the volume, from the end of Livre IV through Livre V, chapter II, in print order, with the printer’s colophon. The transcription gives the page references only as links, so they are not shown.",
    },
  ],
  4: [
    {
      slug: "michelet-t4-front", abbr: "Mich. IV Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontIV, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the fourth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t4-preface", abbr: "Mich. IV Préf.", title: "Préface de 1837", english: "Preface of 1837",
      group: frontIV, pages: "pp. 1–2",
      summary: "Michelet’s short preface to the volume as first published in 1837: the fourteenth century as the national era of France, when legists succeed priests and knights, the chronicle succeeds the epic, and French law shows its early maturity.",
    },
    {
      slug: "michelet-t4-l5-c3", abbr: "Mich. IV.5.3", title: "L’or — Le fisc — Les Templiers", english: "Gold — The Fisc — The Templars",
      group: bookVcontinued, pages: "livre V, chapitre III, pp. 3–43",
      summary: "Michelet opens with the new reign of gold and the fiscal hunger of Philip the Fair, who squeezes Jews, Lombards and coinage alike. He follows the bargain that made Clement V pope, then turns to the Order of the Temple, its origins, wealth and secrets, and the king’s sudden arrest of every Templar in France in October 1307.",
    },
    {
      slug: "michelet-t4-l5-c4", abbr: "Mich. IV.5.4", title: "Destruction de l’ordre du Temple", english: "Destruction of the Order of the Temple",
      group: bookVcontinued, pages: "livre V, chapitre IV, pp. 44–100",
      summary: "Clement V yields to Philip the Fair. Michelet follows the trial of the Templars through the papal commission, the defenders who retract and the brothers burned in 1310, the process against Boniface’s memory, and the council of Vienne that suppresses the order. He ends with Molay’s death and the passing of the symbolic Middle Ages.",
    },
    {
      slug: "michelet-t4-l5-c5", abbr: "Mich. IV.5.5", title: "Suite du règne de Philippe le Bel — Ses trois fils", english: "The Reign of Philip the Fair Continued — His Three Sons",
      group: bookVcontinued, pages: "livre V, chapitre V, pp. 101–155",
      summary: "After the Temple come other trials: sorcery, the adultery of the king’s daughters-in-law, the death of Philip the Fair and the fall of Marigny under Louis X. Michelet weighs the institutions of the reign and the weak rule of Philip the Tall, the persecution of the lepers and the Jews, and closes with Isabella’s invasion of England and the end of Charles the Fair.",
    },
    {
      slug: "michelet-t4-l6-c1", abbr: "Mich. IV.6.1", title: "L’Angleterre — Philippe de Valois", english: "England — Philip of Valois",
      group: bookVI, pages: "livre VI, chapitre I, pp. 156–237",
      summary: "Opening Livre VI, Michelet sets mercantile England beside feudal France. Edward III claims the French crown, Artevelde’s Flanders sides with England, and the war runs from the sea fight at Sluys through the Breton wars to Crécy and the siege of Calais. The chapter ends with the Black Death and the Flagellants.",
    },
    {
      slug: "michelet-t4-l6-c2", abbr: "Mich. IV.6.2", title: "Jean — Bataille de Poitiers", english: "John — Battle of Poitiers",
      group: bookVI, pages: "livre VI, chapitre II, pp. 238–259",
      summary: "After the plague, Michelet turns to Petrarch’s hopes in Rienzi and the emperor, then to King John: his prodigal court, the Estates’ demands to vote and collect the taxes, the quarrel with Charles the Bad, and the defeat and capture of the king at Poitiers in 1356.",
    },
    {
      slug: "michelet-t4-l6-c3", abbr: "Mich. IV.6.3", title: "États généraux — Paris — Jacquerie — Peste", english: "Estates General — Paris — Jacquerie — Plague",
      group: bookVI, pages: "livre VI, chapitre III, pp. 260–330",
      summary: "With the king a prisoner, the Estates General of 1356–1358 try to govern France. Michelet follows Étienne Marcel and Paris against the dauphin, the Jacquerie and its crushing, Charles the Bad’s double game, the ravages of the companies, the Treaty of Brétigny and John’s return, and closes with his death in London in 1364.",
    },
    {
      slug: "michelet-t4-contents", abbr: "Mich. IV Table", title: "Table des matières", english: "Volume Contents",
      group: contentsIV, pages: "from p. 331", level: "Row",
      summary: "The detailed contents of the volume, from Livre V, chapter III, through Livre VI, in print order, with the printer’s colophon. The transcription gives the page references only as links, so they are not shown.",
    },
  ],
  5: [
    {
      slug: "michelet-t5-front", abbr: "Mich. V Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontV, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the fifth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t5-preface", abbr: "Mich. V Préf.", title: "Préface de 1840", english: "Preface of 1840",
      group: frontV, pages: "pp. i–iii",
      summary: "Michelet’s preface to the volumes on the crisis of the fifteenth century: the schism of the Church and of Orléans and Burgundy, France’s descent toward ruin, and the ordinances, registers and council acts that now give his history its sources.",
    },
    {
      slug: "michelet-t5-l6-c4", abbr: "Mich. V.6.4", title: "Charles V — Expulsion des Anglais", english: "Charles V — Expulsion of the English",
      group: bookVIend, pages: "livre VI, chapitre IV, pp. 1–72",
      summary: "Closing Livre VI, Michelet follows Charles the Wise, a sickly king who wins by policy. Du Guesclin leads the Companies into Spain, the war with England resumes, and the English are driven back to a few ports. The chapter ends with the Great Schism, the misery of the taxed people and the king’s death.",
    },
    {
      slug: "michelet-t5-l7-c1", abbr: "Mich. V.7.1", title: "Jeunesse de Charles VI", english: "The Youth of Charles VI",
      group: bookVII, pages: "livre VII, chapitre I, pp. 73–104",
      summary: "Opening Livre VII, Michelet sets the boy king Charles VI among his quarrelling uncles. Paris, Rouen and Ghent rise against the taxes; the French crush the Flemings at Roosebeke and return to punish Paris.",
    },
    {
      slug: "michelet-t5-l7-c2", abbr: "Mich. V.7.2", title: "Jeunesse de Charles VI (suite)", english: "The Youth of Charles VI, Continued",
      group: bookVII, pages: "livre VII, chapitre II, pp. 105–128",
      summary: "Flanders is pacified at a price, the king sends his uncles home and rules with his father’s old counsellors. Michelet follows the festivals of the court, the arrival of Valentina Visconti, the king’s journey to Languedoc and the spiritual crisis that precedes his madness.",
    },
    {
      slug: "michelet-t5-l7-c3", abbr: "Mich. V.7.3", title: "Folie de Charles VI", english: "The Madness of Charles VI",
      group: bookVII, pages: "livre VII, chapitre III, pp. 129–162",
      summary: "The attack on Clisson leads to the king’s first fit of madness in the forest of Le Mans. Michelet follows the schism, the crusade that ends at Nicopolis, the cures tried on the king and the Bal des Ardents, and the fall of Richard II in England.",
    },
    {
      slug: "michelet-t5-l8-c1", abbr: "Mich. V.8.1", title: "Le duc d’Orléans, le duc de Bourgogne — Meurtre du duc d’Orléans", english: "The Duke of Orléans, the Duke of Burgundy — Murder of the Duke of Orléans",
      group: bookVIII, pages: "livre VIII, chapitre I, pp. 163–225",
      summary: "Opening Livre VIII, Michelet sets the king’s brother Louis of Orléans, prodigal and unpopular, against the Burgundians, Philip the Bold and then John the Fearless. Their rivalry over the government, the schism and Paris ends with the murder of Orléans in the rue Barbette in 1407.",
    },
    {
      slug: "michelet-t5-l8-c2", abbr: "Mich. V.8.2", title: "Lutte des deux partis — Cabochiens", english: "Struggle of the Two Parties — Cabochiens",
      group: bookVIII, pages: "livre VIII, chapitre II, pp. 226–279",
      summary: "John the Fearless has Jean Petit justify the murder, wins at Othée and makes himself master of Paris. Michelet follows the war of Armagnacs and Burgundians, the plundering bands that blacken the countryside and the turn of the towns against the Orléans party.",
    },
    {
      slug: "michelet-t5-l8-c3", abbr: "Mich. V.8.3", title: "Essais de réforme — Cabochiens de Paris — Conciles de Pise et de Constance", english: "Attempts at Reform — the Cabochiens of Paris — the Councils of Pisa and Constance",
      group: bookVIII, pages: "livre VIII, chapitre III, pp. 280–336",
      summary: "The Burgundian party convokes the Estates, the butchers of Paris rise with Caboche, and the University drafts the great Cabochian ordinance before the Armagnac reaction sweeps it away. Michelet ends with the attempts to reform the Church at Pisa and Constance.",
    },
    {
      slug: "michelet-t5-contents", abbr: "Mich. V Table", title: "Table des matières", english: "Volume Contents",
      group: contentsV, pages: "pp. 337–344", level: "Row",
      summary: "The detailed contents of the volume, from Livre VI, chapter IV, through Livre VIII, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  6: [
    {
      slug: "michelet-t6-front", abbr: "Mich. VI Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontVI, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the sixth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t6-l9-c1", abbr: "Mich. VI.9.1", title: "L’Angleterre : l’État, l’Église — Azincourt", english: "England: the State, the Church — Agincourt",
      group: bookIX, pages: "livre IX, chapitre I, pp. 1–47",
      summary: "Opening Livre IX, Michelet explains England under the house of Lancaster, its kings bound to the Church and its war on a schismatic France. Henry V lands, takes Harfleur and crushes the French chivalry at Agincourt in 1415.",
    },
    {
      slug: "michelet-t6-l9-c2", abbr: "Mich. VI.9.2", title: "Mort du connétable d’Armagnac ; mort du duc de Bourgogne — Henri V", english: "Death of the Constable of Armagnac; Death of the Duke of Burgundy — Henry V",
      group: bookIX, pages: "livre IX, chapitre II, pp. 48–89",
      summary: "The Armagnacs rule Paris by terror until the Burgundians retake it and massacre the constable and his party. Henry V conquers Normandy and besieges Rouen; John the Fearless is murdered at Montereau, and Henry, allied with Burgundy, presses on to Melun.",
    },
    {
      slug: "michelet-t6-l9-c3", abbr: "Mich. VI.9.3", title: "Concile de Constance — Mort de Charles VI et d’Henri V", english: "Council of Constance — Deaths of Charles VI and Henry V",
      group: bookIX, pages: "livre IX, chapitre III, pp. 90–132",
      summary: "Henry V rules from the Louvre while Michelet turns back to the council of Constance, the Gallicans and the burning of Hus. Paris starves under English taxes; Henry dies before Meaux is forgotten, Charles VI follows him, and France has two kings.",
    },
    {
      slug: "michelet-t6-l10-c1", abbr: "Mich. VI.10.1", title: "Charles VII — Henri VI — L’Imitation — La Pucelle", english: "Charles VII — Henry VI — The Imitation — The Maid",
      group: bookX, pages: "livre X, chapitre I, pp. 133–152",
      summary: "Opening Livre X, Michelet reads the Imitation of Christ as the book of a France at the edge of death, follows the mystics who prepared it, and sets out the religious and popular causes of the revival that the Maid would lead.",
    },
    {
      slug: "michelet-t6-l10-c2", abbr: "Mich. VI.10.2", title: "Charles VII — Henri VI — Siége d’Orléans", english: "Charles VII — Henry VI — The Siege of Orléans",
      group: bookX, pages: "livre X, chapitre II, pp. 153–175",
      summary: "Charles VII’s little court at Bourges is torn by favourites while Bedford governs for the child Henry VI. Jacqueline of Hainaut sets Gloucester against Burgundy, and the English lay siege to Orléans, where the Battle of the Herrings leaves the city near despair.",
    },
    {
      slug: "michelet-t6-l10-c3", abbr: "Mich. VI.10.3", title: "La Pucelle d’Orléans", english: "The Maid of Orléans",
      group: bookX, pages: "livre X, chapitre III, pp. 176–219",
      summary: "Michelet tells Joan’s childhood at Domremy, her voices, her journey through Vaucouleurs to Chinon and her examination at Poitiers. She relieves Orléans in ten days, wins at Patay and leads Charles VII to his coronation at Rheims.",
    },
    {
      slug: "michelet-t6-l10-c4", abbr: "Mich. VI.10.4", title: "Le cardinal de Winchester — Procès et mort de la Pucelle", english: "The Cardinal of Winchester — Trial and Death of the Maid",
      group: bookX, pages: "livre X, chapitre IV, pp. 220–307",
      summary: "After Rheims the Maid’s fortune turns: the failure before Paris, her capture at Compiègne and her sale to the English. Michelet follows Cardinal Beaufort’s policy and Cauchon’s trial at Rouen session by session, to her abjuration, relapse and burning in 1431.",
    },
    {
      slug: "michelet-t6-l11-c1", abbr: "Mich. VI.11.1", title: "Henri VI et Charles VII — Discorde de l’Angleterre ; réconciliation des princes français — État de la France", english: "Henry VI and Charles VII — Discord in England; Reconciliation of the French Princes — State of France",
      group: bookXI, pages: "livre XI, chapitre I, pp. 308–345",
      summary: "After the Maid’s death, Gloucester and Winchester divide England while Burgundy is won back at the Treaty of Arras and Paris returns to Charles VII. Michelet surveys a France ruined by the Écorcheurs and the barons, with the crimes of Gilles de Rais.",
    },
    {
      slug: "michelet-t6-contents", abbr: "Mich. VI Table", title: "Table des matières", english: "Volume Contents",
      group: contentsVI, pages: "pp. 346–351", level: "Row",
      summary: "The detailed contents of the volume, Livres IX–X and Livre XI, chapter I, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  7: [
    {
      slug: "michelet-t7-front", abbr: "Mich. VII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontVII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the seventh volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t7-l11-c2", abbr: "Mich. VII.11.2", title: "Réforme et pacification de la France", english: "Reform and Pacification of France",
      group: bookXIcontinued, pages: "livre XI, chapitre II, pp. 1–42",
      summary: "Charles VII’s counsellors reform the men-at-arms, and the king puts down the Praguerie of the great lords and the dauphin. The bands of soldiers are drained off toward Lorraine and the Swiss, who fight at Saint-Jacques, and the regular gendarmerie and the francs-archers are founded.",
    },
    {
      slug: "michelet-t7-l11-c3", abbr: "Mich. VII.11.3", title: "Troubles de l’Angleterre — Les Anglais chassés de France", english: "Troubles in England — The English Driven Out of France",
      group: bookXIcontinued, pages: "livre XI, chapitre III, pp. 43–90",
      summary: "Margaret of Anjou marries Henry VI while Winchester, Gloucester and Suffolk quarrel over the peace. Normandy is lost, Suffolk falls, Cade and then York rise, and Charles VII takes Guienne; after Talbot’s death and the surrender of Bordeaux the English keep only Calais.",
    },
    {
      slug: "michelet-t7-l12-c1", abbr: "Mich. VII.12.1", title: "Charles VII — Philippe le Bon — Guerre de Flandre", english: "Charles VII — Philip the Good — The War of Flanders",
      group: bookXII, pages: "livre XII, chapitre I, pp. 91–140",
      summary: "Opening Livre XII, Michelet weighs the rivalry of France and Burgundy and portrays Flanders, its trades, guilds and communal symbols. Philip the Good subdues Bruges and then Ghent, whose rising ends in defeat at Gavre in 1453.",
    },
    {
      slug: "michelet-t7-l12-c2", abbr: "Mich. VII.12.2", title: "Grandeur de la maison de Bourgogne — Ses fêtes — La Renaissance", english: "Greatness of the House of Burgundy — Its Festivals — The Renaissance",
      group: bookXII, pages: "livre XII, chapitre II, pp. 141–155",
      summary: "After Gavre and the fall of Constantinople, Philip the Good plans a crusade and holds the Feast of the Pheasant in 1454. Michelet turns to the Golden Fleece, Van Eyck’s Lamb and the school of Bruges.",
    },
    {
      slug: "michelet-t7-l12-c3", abbr: "Mich. VII.12.3", title: "Rivalité de Charles VII et de Philippe le Bon — Jacques Cœur — Le dauphin Louis", english: "Rivalry of Charles VII and Philip the Good — Jacques Cœur — The Dauphin Louis",
      group: bookXII, pages: "livre XII, chapitre III, pp. 156–170",
      summary: "The duke of Burgundy leans on the dauphin Louis against Brézé and the king’s court. Jacques Cœur is ruined in 1452, the duke of Alençon falls in 1456, and the dauphin flees from the Dauphiné to Burgundy.",
    },
    {
      slug: "michelet-t7-l12-c4", abbr: "Mich. VII.12.4", title: "Suite de la rivalité de Charles VII et de Philippe le Bon", english: "The Rivalry of Charles VII and Philip the Good, Continued",
      group: bookXII, pages: "livre XII, chapitre IV, pp. 171–192",
      summary: "While the dauphin lives as the duke’s guest at Genappe, Charles VII presses on Luxembourg. Michelet weighs the splendour and weakness of Burgundy, a composite empire drawn toward France, against the critical spirit of France, printing and the Parlement.",
    },
    {
      slug: "michelet-t7-l13-c1", abbr: "Mich. VII.13.1", title: "Louis XI", english: "Louis XI",
      group: bookXIII, pages: "livre XIII, chapitre I, pp. 193–230",
      summary: "Opening Livre XIII, Louis XI is crowned at Rheims under Burgundian escort and at once replaces his father’s officers. Poor and pressed, he abolishes the Pragmatic Sanction, occupies Roussillon, neutralizes England and arbitrates in Spain.",
    },
    {
      slug: "michelet-t7-l13-c2", abbr: "Mich. VII.13.2", title: "Louis XI — Sa révolution", english: "Louis XI — His Revolution",
      group: bookXIII, pages: "livre XIII, chapitre II, pp. 231–275",
      summary: "Using the quarrel of the Croy and the count of Charolais, Louis XI buys back the towns on the Somme. He threatens the nobles, the clergy and the duke of Brittany, breaks with Burgundy in 1464 and tries to abolish the hunting rights of the lords.",
    },
    {
      slug: "michelet-t7-l14-c1", abbr: "Mich. VII.14.1", title: "Contre-révolution féodale : Bien public", english: "Feudal Counter-Revolution: The Public Weal",
      group: bookXIV, pages: "livre XIV, chapitre I, pp. 276–322",
      summary: "Opening Livre XIV, the princes form the League of the Public Weal against an isolated Louis XI. After the battle of Montlhéry they besiege Paris, Liège rises, Rouen is handed over, and the king accepts the Treaty of Conflans and loses Normandy.",
    },
    {
      slug: "michelet-t7-contents", abbr: "Mich. VII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsVII, pages: "pp. 323–328", level: "Row",
      summary: "The detailed contents of the volume, the rest of Livre XI, Livres XII–XIII and Livre XIV, chapter I, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  8: [
    {
      slug: "michelet-t8-front", abbr: "Mich. VIII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontVIII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the eighth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t8-l15-c1", abbr: "Mich. VIII.15.1", title: "Louis XI reprend la Normandie — Charles le Téméraire ruine Dinant et Liége", english: "Louis XI Retakes Normandy — Charles the Bold Ruins Dinant and Liège",
      group: bookXV, pages: "livre XV, chapitre I, pp. 1–55",
      summary: "Opening Livre XV, Michelet portrays the industry and liberties of Liège and Dinant and their rivalry with the duke of Burgundy’s subjects. Stirred up by France, the two towns defy the duke, are abandoned by Louis XI and accept a wretched peace, while the king retakes Normandy.",
    },
    {
      slug: "michelet-t8-l15-c2", abbr: "Mich. VIII.15.2", title: "Sac de Dinant", english: "The Sack of Dinant",
      group: bookXV, pages: "livre XV, chapitre II, pp. 56–85",
      summary: "Louis XI wins back the houses of Bourbon, Anjou and Orléans and the constable de Saint-Pol. Michelet describes Dinant’s brassware and the Liège exiles of the Green Tent before Charles the Bold besieges, sacks and burns the town in August 1466.",
    },
    {
      slug: "michelet-t8-l15-c3", abbr: "Mich. VIII.15.3", title: "Alliance du duc de Bourgogne et de l’Angleterre — Reddition de Liége", english: "Alliance of the Duke of Burgundy and England — Surrender of Liège",
      group: bookXV, pages: "livre XV, chapitre III, pp. 86–114",
      summary: "Charolais negotiates with Edward IV while Warwick courts Louis XI. Philip the Good dies in 1467 and Ghent revolts at Charles’s accession; the new duke beats the Liégeois at Saint-Trond and imposes his sentence on Liège.",
    },
    {
      slug: "michelet-t8-l15-c4", abbr: "Mich. VIII.15.4", title: "Péronne — Destruction de Liége", english: "Péronne — The Destruction of Liège",
      group: bookXV, pages: "livre XV, chapitre IV, pp. 115–153",
      summary: "The duke marries Margaret of York and the king calls the Estates General against the princes. Louis XI goes to Péronne, finds himself the duke’s prisoner when Liège rises again, signs the treaty and must watch the taking and destruction of Liège.",
    },
    {
      slug: "michelet-t8-l16-c1", abbr: "Mich. VIII.16.1", title: "Diversions d’Angleterre — Mort du frère de Louis XI — Beauvais", english: "English Diversions — Death of the Brother of Louis XI — Beauvais",
      group: bookXVI, pages: "livre XVI, chapitre I, pp. 154–186",
      summary: "Opening Livre XVI, Warwick holds three kings in his hand, flees to France and restores Henry VI, until Edward IV returns to win at Barnet and Tewkesbury. The king’s brother dies in 1472, and Charles the Bold’s invasion fails before Beauvais.",
    },
    {
      slug: "michelet-t8-l16-c2", abbr: "Mich. VIII.16.2", title: "Diversion allemande", english: "The German Diversion",
      group: bookXVI, pages: "livre XVI, chapitre II, pp. 187–218",
      summary: "Charles the Bold dreams of a great kingdom of Burgundy on the Rhine: he takes Guelders, meets the emperor and occupies Lorraine’s border towns. Alsace rises against Hagenbach, the Swiss ally with Louis XI, and the duke spends a year before Neuss.",
    },
    {
      slug: "michelet-t8-l16-c3", abbr: "Mich. VIII.16.3", title: "Descente anglaise", english: "The English Landing",
      group: bookXVI, pages: "livre XVI, chapitre III, pp. 219–242",
      summary: "Edward IV lands in 1475 but is received neither by the duke nor by Saint-Pol, and Louis XI buys him off at Picquigny. Armagnac and then Saint-Pol, handed over by the duke, are punished, and Charles the Bold, master of Lorraine, turns toward the South.",
    },
    {
      slug: "michelet-t8-l17-c1", abbr: "Mich. VIII.17.1", title: "Guerre des Suisses — Bataille de Granson et de Morat", english: "War of the Swiss — Battles of Grandson and Morat",
      group: bookXVII, pages: "livre XVII, chapitre I, pp. 243–262",
      summary: "Opening Livre XVII, Michelet surveys the Swiss, Savoy and Vaud before Charles the Bold is beaten at Grandson in March 1476. Ill at Lausanne, he gathers a new army, besieges Morat and is routed there in June while Louis XI watches from Lyons.",
    },
    {
      slug: "michelet-t8-l17-c2", abbr: "Mich. VIII.17.2", title: "Nancy — Mort de Charles le Téméraire", english: "Nancy — The Death of Charles the Bold",
      group: bookXVII, pages: "livre XVII, chapitre II, pp. 263–280",
      summary: "Refused by his subjects and sunk in melancholy, the duke besieges Nancy in the autumn of 1476. René of Lorraine hires a Swiss army and beats him on 5 January 1477, and Charles the Bold is killed.",
    },
    {
      slug: "michelet-t8-l17-c3", abbr: "Mich. VIII.17.3", title: "Ruine du Téméraire — Marie et Maximilien", english: "The Ruin of Charles the Bold — Mary and Maximilian",
      group: bookXVII, pages: "livre XVII, chapitre III, pp. 281–302",
      summary: "Louis XI seizes Picardy and the two Burgundies while Flanders rises. He uses Hugonet and Humbercourt to get Arras; Mary of Burgundy fails to save them from the men of Ghent, and her marriage to Maximilian is agreed.",
    },
    {
      slug: "michelet-t8-l17-c4", abbr: "Mich. VIII.17.4", title: "Obstacles — Défiances — Procès du duc de Nemours", english: "Obstacles — Mistrust — The Trial of the Duke of Nemours",
      group: bookXVII, pages: "livre XVII, chapitre IV, pp. 303–327",
      summary: "Louis XI loses and retakes Arras, fails at Tournai and cannot stop Mary’s marriage to Maximilian. The duke of Nemours is tried and executed, the king gives up Hainaut and Cambrai, reforms the army and recovers after Guinegate.",
    },
    {
      slug: "michelet-t8-l17-c5", abbr: "Mich. VIII.17.5", title: "Louis XI triomphe, recueille et meurt", english: "Louis XI Triumphs, Gathers In, and Dies",
      group: bookXVII, pages: "livre XVII, chapitre V, pp. 328–359",
      summary: "Outliving his neighbours, Louis XI dominates the great fiefs, tries Bourbon and the count of Perche by commission and inherits Maine and Provence. Mary of Burgundy dies, the treaty of Arras promises her daughter to the dauphin, and the king dies at Plessis in 1483.",
    },
    {
      slug: "michelet-t8-contents", abbr: "Mich. VIII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsVIII, pages: "pp. 360–367", level: "Row",
      summary: "The detailed contents of the volume, Livres XV–XVII, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  9: [
    {
      slug: "michelet-t9-front", abbr: "Mich. IX Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontIX, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the ninth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t9-preface", abbr: "Mich. IX Préf.", title: "Préface", english: "Preface",
      group: frontIX, pages: "pp. i–iv",
      summary: "Michelet places the Renaissance between his finished histories of the Middle Ages and the Revolution, reviews scholarship since then, and protests against a history that crushes the will. He calls on the living forces of the individual, citing Luther, Columbus and Copernicus as the foundation of the 16th century.",
    },
    {
      slug: "michelet-t9-intro-1", abbr: "Mich. IX Intr. 1", title: "§ I. Sens et portée de la Renaissance", english: "§ I. Meaning and Scope of the Renaissance",
      group: introIX, pages: "introduction, § I, pp. 5–7",
      summary: "Michelet rejects views of the Renaissance as only new art, revived learning or sceptical doubt. He defines the 16th century, from Columbus to Copernicus and Galileo, by the discovery of the world and of man, and by the reconciliation of antiquity, the East and the modern West.",
    },
    {
      slug: "michelet-t9-intro-2", abbr: "Mich. IX Intr. 2", title: "§ II. L’ère de la Renaissance", english: "§ II. The Era of the Renaissance",
      group: introIX, pages: "introduction, § II, pp. 7–14",
      summary: "Michelet traces the repeated endings of the Middle Ages from Abelard and the Eternal Gospel to Dante, printing and the discoveries. He notes how the legend, the councils, art, scholasticism and science dried up or degenerated, so that the 16th century begins from nothing, through an immense heroic will.",
    },
    {
      slug: "michelet-t9-intro-3", abbr: "Mich. IX Intr. 3", title: "§ III. L’organisation de l’ordre et l’énervation de l’individu, du XIIe au XVe siècle", english: "§ III. The Organization of Order and the Enervation of the Individual, from the 12th to the 15th Century",
      group: introIX, pages: "introduction, § III, pp. 14–18",
      summary: "Michelet argues that between the 12th and 15th centuries papal and royal monarchy built order on the ruin of councils, communes and estates, while literature and character declined. He answers Guizot and Augustin Thierry: civil liberty and administrative progress came with the enervation of the individual soul.",
    },
    {
      slug: "michelet-t9-intro-4", abbr: "Mich. IX Intr. 4", title: "§ IV. Nobles origines du Moyen âge — Abaissement au XIIIe siècle", english: "§ IV. Noble Origins of the Middle Ages — Degradation in the 13th Century",
      group: introIX, pages: "introduction, § IV, pp. 18–25",
      summary: "Michelet traces medieval tyranny back to a free tenth century of mutual defence pacts, which produced the Song of Roland. He then follows the slide into serfdom and the wordy reworkings of the poem made under Saint Louis, a break he places around 1200.",
    },
    {
      slug: "michelet-t9-intro-5", abbr: "Mich. IX Intr. 5", title: "§ V. Des abdications successives de l’indépendance humaine, du XIIe au XVe siècle", english: "§ V. Of the Successive Abdications of Human Independence, from the 12th to the 15th Century",
      group: introIX, pages: "introduction, § V, pp. 25–33",
      summary: "Michelet contrasts the serf’s ambiguous status with ancient slavery and reads medieval farce as the laughter of the unfree. The communes surrender to the king, a corrupt royal bourgeoisie rises, and centralization leaves even Louis XI king of a void, while La Boétie writes the Contr’un.",
    },
    {
      slug: "michelet-t9-intro-6", abbr: "Mich. IX Intr. 6", title: "§ VI. De la création du peuple des sots", english: "§ VI. Of the Creation of the People of Fools",
      group: introIX, pages: "introduction, § VI, pp. 33–44",
      summary: "Michelet blames scholastic realism for creating a “people of fools”. Abelard is silenced, the mystics are tamed, and a falsified Arab Aristotle shapes Albertus Magnus, Saint Thomas, Duns Scotus and Raymond Lull. The schools’ endless disputations outlive Ockham as an exercise in nothing.",
    },
    {
      slug: "michelet-t9-intro-7", abbr: "Mich. IX Intr. 7", title: "§ VII. Proscription de la nature", english: "§ VII. The Proscription of Nature",
      group: introIX, pages: "introduction, § VII, pp. 44–59",
      summary: "Michelet argues that the medieval Church proscribed nature: God the Father goes unworshipped, monks scrape classical manuscripts, and Arab and Jewish medicine at Salerno revives the study of nature. Roger Bacon’s Opus majus foretells modern science, but the popes forbid anatomy and the 14th century turns to astrology and alchemy.",
    },
    {
      slug: "michelet-t9-intro-8", abbr: "Mich. IX Intr. 8", title: "§ VIII. Prophétie de la Renaissance — Évangile éternel — Impuissance de Dante", english: "§ VIII. Prophecy of the Renaissance — The Eternal Gospel — Dante’s Impotence",
      group: introIX, pages: "introduction, § VIII, pp. 59–64",
      summary: "Michelet traces the Renaissance’s first, missed opportunity to the twelfth century: Abelard’s Paraclete and his doctrine of the Spirit as love, the Waldensian Eternal Gospel, and Joachim of Flora’s three ages, the last an age of liberty, knowledge and childhood.",
    },
    {
      slug: "michelet-t9-intro-9", abbr: "Mich. IX Intr. 9", title: "§ IX. L’évangile héroïque — Jean et Jeanne — Efforts impuissants", english: "§ IX. The Heroic Gospel — John and Joan — Powerless Efforts",
      group: introIX, pages: "introduction, § IX, pp. 64–71",
      summary: "Michelet argues that after Joachim every attempt at renewal, from Dante and Petrarch to Luther, stays within the medieval frame. New national languages and Joan of Arc’s heroic Gospel of the fatherland go unheard, and the Middle Ages leave France split into two peoples.",
    },
    {
      slug: "michelet-t9-intro-10", abbr: "Mich. IX Intr. 10", title: "§ X. L’architecture rationnelle et mathématique — La déroute du gothique", english: "§ X. Rational and Mathematical Architecture — The Rout of the Gothic",
      group: introIX, pages: "introduction, § X, pp. 71–85",
      summary: "With theology and science closed, the decisive blow falls in art. Michelet contrasts the Gothic cathedral, propped by buttresses and endless repairs, with Roman building, and tells how Brunelleschi studies Rome’s ruins, defeats the masters at the 1420 Florentine congress and raises a self-supporting dome.",
    },
    {
      slug: "michelet-t9-intro-11", abbr: "Mich. IX Intr. 11", title: "§ XI. Élans et rechute — Vinci — L’imprimerie — La Bible", english: "§ XI. Surges and Relapse — Vinci — Printing — The Bible",
      group: introIX, pages: "introduction, § XI, pp. 85–92",
      summary: "Brunelleschi’s dome finds few imitators, the Gothic declines into ornament, and Flemish painting falls back after Van Eyck. Leonardo da Vinci stands alone as prophet of science; printing at first spreads scholastic books, and the newly translated Bible bewilders more than it guides.",
    },
    {
      slug: "michelet-t9-intro-12", abbr: "Mich. IX Intr. 12", title: "§ XII. La farce de Patelin — La bourgeoisie — L’ennemi", english: "§ XII. The Farce of Patelin — The Bourgeoisie — The Enemy",
      group: introIX, pages: "introduction, § XII, pp. 92–100",
      summary: "Michelet reads the farce of Patelin and the romance Petit Jehan de Saintré as portraits of a swindling bourgeoisie and a degraded nobility. He describes the ennui of worn-out satire and church chant, while the people secretly keep the old cults of springs and oaks.",
    },
    {
      slug: "michelet-t9-intro-13", abbr: "Mich. IX Intr. 13", title: "§ XIII. La sorcellerie — Résumé", english: "§ XIII. Witchcraft — Summary",
      group: introIX, pages: "introduction, § XIII, pp. 100–119",
      summary: "Michelet portrays the Dominican Sprenger, author of the Hammer of Witches, and his mission to Germany in 1484. He covers the outcast old woman turned witch, the inquisitor’s scholastic method and credulity, and a Devil who seems to share creation with God, answered only by the rosary.",
    },
    {
      slug: "michelet-t9-intro-14", abbr: "Mich. IX Intr. 14", title: "§ XIV. Résumé de l’introduction", english: "§ XIV. Summary of the Introduction",
      group: introIX, pages: "introduction, § XIV, pp. 119–122",
      summary: "Michelet sums up why the Renaissance came three centuries late: scholasticism, sterile mysticism, the bargain between king and pope, and the faith in Evil shared by inquisitor and witch. Printing and the fall of Constantinople change nothing yet, so renewal must come from heroic wills.",
    },
    {
      slug: "michelet-t9-l1-c1", abbr: "Mich. IX.1.1", title: "La France, réunie sous Charles VIII, envahit l’Italie", english: "France, United under Charles VIII, Invades Italy",
      group: bookIrenaissance, pages: "livre I, chapitre I, pp. 123–140",
      summary: "Charles VIII’s army enters Rome on 31 December 1494 and shows Italy a new French art of war. Michelet looks back on the Estates of 1484 and Anne de Beaujeu’s rule. He weighs the Turkish and Spanish threats to Italy, including the Inquisition and the expulsion of the Jews.",
    },
    {
      slug: "michelet-t9-l1-c2", abbr: "Mich. IX.1.2", title: "Découverte de l’Italie", english: "The Discovery of Italy",
      group: bookIrenaissance, pages: "livre I, chapitre II, pp. 141–159",
      summary: "Savonarola prophesies Italy’s ruin as Charles VIII crosses the Alps. Michelet describes French wonder at Italy, its decay under tyrannies and the quarrel of three courts, then the king’s liberation of Pisa from Florence, his armed entry into Florence and the ransom he exacts.",
    },
    {
      slug: "michelet-t9-l1-c3", abbr: "Mich. IX.1.3", title: "La découverte de Rome — Fornoue", english: "The Discovery of Rome — Fornovo",
      group: bookIrenaissance, pages: "livre I, chapitre III, pp. 160–174",
      summary: "Michelet portrays Alexander VI and the corrupt popes before him. Charles VIII enters Rome, spares the pope, takes the Turkish prince Djem, who soon dies, and conquers Naples without a fight; on the way home his small army wins the battle of Fornovo.",
    },
    {
      slug: "michelet-t9-l1-c4", abbr: "Mich. IX.1.4", title: "Résultats généraux — La France se caractérise — L’armée adopte et défend Pise, malgré le roi", english: "General Results — France Takes On Her Character — The Army Adopts and Defends Pisa, Despite the King",
      group: bookIrenaissance, pages: "livre I, chapitre IV, pp. 175–187",
      summary: "Michelet argues that the discovery of Italy, more than that of America, awakens Europe and launches the Renaissance and the Reformation, while France reveals her sensual, generous character. French soldiers defend Pisa against Florence despite the king’s orders, and Pisan exiles settle in France.",
    },
    {
      slug: "michelet-t9-l1-c5", abbr: "Mich. IX.1.5", title: "Abandon du parti français à Florence — Mort de Savonarole", english: "Abandonment of the French Party in Florence — Death of Savonarola",
      group: bookIrenaissance, pages: "livre I, chapitre V, pp. 188–209",
      summary: "Michelet faults France for abandoning its Florentine allies. Savonarola’s republic of clemency condemns the Medicean traitors but loses the people. Alexander VI excommunicates him, and the ordeal by fire fails on the day Charles VIII dies. On 23 May 1498 he is hanged and burned.",
    },
    {
      slug: "michelet-t9-l1-c6", abbr: "Mich. IX.1.6", title: "Avénement de César Borgia — Son alliance avec Georges d’Amboise", english: "Rise of Cesare Borgia — His Alliance with Georges d’Amboise",
      group: bookIrenaissance, pages: "livre I, chapitre VI, pp. 210–227",
      summary: "Burchard’s journal recounts the murder of the duke of Gandia, which makes Cesare Borgia master of Rome. Cesare wins over Georges d’Amboise and Louis XII; the king takes Milan from Ludovico Sforza, Cesare seizes the Romagna with French lances, and the treaty of Granada divides Naples.",
    },
    {
      slug: "michelet-t9-l1-c7", abbr: "Mich. IX.1.7", title: "La chute de César Borgia — La déconfiture d’Amboise et de Louis XII", english: "The Fall of Cesare Borgia — The Discomfiture of Amboise and of Louis XII",
      group: bookIrenaissance, pages: "livre I, chapitre VII, pp. 228–240",
      summary: "Michelet sets Machiavelli’s Cesare Borgia against the Legations. Cesare marries Lucrezia into Ferrara, takes Urbino and strangles his rebel captains. Alexander VI dies of poison in 1503, Amboise loses the tiara to Julius II, the French lose Naples on the Garigliano, and Gonsalvo ships Cesare to Spain.",
    },
    {
      slug: "michelet-t9-l1-c8", abbr: "Mich. IX.1.8", title: "La France porte le dernier coup à l’Italie — Ligue de Cambrai", english: "France Deals Italy the Last Blow — League of Cambrai",
      group: bookIrenaissance, pages: "livre I, chapitre VIII, pp. 241–263",
      summary: "Michelet blames France for handing Italy over to foreigners. Anne of Brittany’s marriage treaty nearly gives France to the infant Charles V, and Margaret of Austria weaves the League of Cambrai. Louis XII crushes Genoa, then routs Venice on the Adda, and Venice’s people rise for Saint Mark.",
    },
    {
      slug: "michelet-t9-l1-c9", abbr: "Mich. IX.1.9", title: "La punition de la France — Ligue sainte contre elle", english: "The Punishment of France — Holy League against Her",
      group: bookIrenaissance, pages: "livre I, chapitre IX, pp. 264–275",
      summary: "Margaret of Austria quietly builds a coalition of Maximilian, Ferdinand and Henry VIII while Julius II fights France noisily and Louis XII hesitates. La Palice raises a French infantry, Gaston de Foix relieves Bologna and sacks Brescia, and Maximilian orders his landsknechts to desert before the battle.",
    },
    {
      slug: "michelet-t9-l1-c10", abbr: "Mich. IX.1.10", title: "La bataille de Ravenne — Le danger de la France", english: "The Battle of Ravenna — The Danger of France",
      group: bookIrenaissance, pages: "livre I, chapitre X, pp. 276–288",
      summary: "At Ravenna (1512) the new French infantry fights beside the German landsknechts, and Gaston de Foix wins but is killed. The army is disbanded and Italy lost; Leo X succeeds Julius II, and Louis XII, beaten at Novara and Guinegate, marries a young English princess and dies.",
    },
    {
      slug: "michelet-t9-l1-c11", abbr: "Mich. IX.1.11", title: "La situation s’éclaircit — L’antiquité. Érasme. Les Étienne", english: "The Situation Clears — Antiquity. Erasmus. The Estiennes",
      group: bookIrenaissance, pages: "livre I, chapitre XI, pp. 289–309",
      summary: "Michelet reviews Louis XII’s reign: thrift, judicial reform and the written Customs drafted under Rochefort. Printing, Roman law and the recovery of antiquity undermine Church authority, while Erasmus’s Adages, the Greek schools of Paris and the Estienne printing house spread the new learning.",
    },
    {
      slug: "michelet-t9-l1-c12", abbr: "Mich. IX.1.12", title: "La situation reste encore obscure — De Michel-Ange, comme prophète", english: "The Situation Still Remains Obscure — Of Michelangelo as Prophet",
      group: bookIrenaissance, pages: "livre I, chapitre XII, pp. 310–337",
      summary: "Under the new idolatry of kingship, law, history and art grow servile, and the sack of Brescia marks Italy’s ruin. Michelet presents Michelangelo as Italy’s prophet and conscience, from the Moses to the prophets and sibyls of the Sistine ceiling.",
    },
    {
      slug: "michelet-t9-l1-c13", abbr: "Mich. IX.1.13", title: "Charles-Quint", english: "Charles V",
      group: bookIrenaissance, pages: "livre I, chapitre XIII, pp. 338–353",
      summary: "Michelet traces Charles V to the dynastic marriages of Burgundy, Austria and Spain and sees in him a cold centralizer of many peoples. He describes Margaret of Austria’s court and Franc-Comtois councillors, the Croys, and de Chièvres’s training of the young prince, whose first treaties turn against both grandfathers.",
    },
    {
      slug: "michelet-t9-l1-c14", abbr: "Mich. IX.1.14", title: "François Ier", english: "Francis I",
      group: bookIrenaissance, pages: "livre I, chapitre XIV, pp. 354–362",
      summary: "Michelet portrays the young Francis I through Marguerite’s adoring verses: his upbringing at Cognac and Amboise by Louise of Savoy and his sister, his reckless youth, and the hopes of France and of an Italy ravaged by Swiss and Spanish troops as he prepares to invade.",
    },
    {
      slug: "michelet-t9-l1-c15", abbr: "Mich. IX.1.15", title: "Marignan", english: "Marignano",
      group: bookIrenaissance, pages: "livre I, chapitre XV, pp. 363–381",
      summary: "Michelet praises the French infantry’s five-day crossing of the Alps in 1515 under Pietro Navarro. He then tells the two-day battle of Marignano against the Swiss, whom the cardinal of Sion has stirred up, until Alviano’s Venetians arrive. Maximilian Sforza gives up Milan and the Swiss are bought off.",
    },
    {
      slug: "michelet-t9-l1-c16", abbr: "Mich. IX.1.16", title: "Espérances de l’Europe — François Ier repousse l’Italie et l’Allemagne", english: "Hopes of Europe — Francis I Repulses Italy and Germany",
      group: bookIrenaissance, pages: "livre I, chapitre XVI, pp. 382–393",
      summary: "After Marignano, Leo X fears the victor. Michelet sets out the policy open to Francis I: to support the German revolution, the chiefs of the Black Bands and the secularization of the Church. Instead, ruled by his mother and Duprat, he allies with the Medici and signs the Concordat.",
    },
    {
      slug: "michelet-t9-l1-c17", abbr: "Mich. IX.1.17", title: "Caractère de ce premier âge de la Renaissance", english: "Character of This First Age of the Renaissance",
      group: bookIrenaissance, pages: "livre I, chapitre XVII, pp. 394–401",
      summary: "Michelet sums up the first age of the Renaissance, from Charles VIII’s expedition to 1515. A new people is born, and Columbus, Copernicus and Luther lay the foundations of the new Church. The age’s true meaning is a return to Nature, with goodness and tolerance toward all living things.",
    },
    {
      slug: "michelet-t9-contents", abbr: "Mich. IX Table", title: "Table des matières", english: "Volume Contents",
      group: contentsIX, pages: "pp. 402–411", level: "Row",
      summary: "The detailed contents of the volume, the preface, the introduction and Livre I, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  10: [
    {
      slug: "michelet-t10-front", abbr: "Mich. X Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontX, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the tenth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t10-preface", abbr: "Mich. X Préf.", title: "Préface", english: "Preface",
      group: frontX, pages: "pp. I–VIII",
      summary: "Michelet presents the newly published documents that renew the history of Francis I’s reign, from the Granvelle papers to the Venetian reports, and weighs their reliability. He then sums up the volume: a Renaissance betrayed by the king’s fickleness and saved by Calvin’s Geneva.",
    },
    {
      slug: "michelet-t10-method", abbr: "Mich. X Méth.", title: "Note de la méthode", english: "Note on Method",
      group: frontX, pages: "pp. 9–10",
      summary: "Michelet hails Quinet’s article of April 1855 as the collapse of the doctrinaire history that held that fourteen centuries of despotism had founded liberty. He recalls that only Sismondi and he resisted this school’s worship of success, and calls for clearing away its ruins.",
    },
    {
      slug: "michelet-t10-c1", abbr: "Mich. X.1", title: "Le Turc — Les Juifs", english: "The Turk — The Jews",
      group: chaptersX, pages: "chapitre I, pp. 11–32",
      summary: "The Turkish advance and the flood of Jews expelled from Spain and Portugal haunt the early sixteenth century. Michelet compares Turkish and Spanish ravages, describes the persecution of the Jews, and follows Pico’s and Reuchlin’s defence of Hebrew books and the Kabbalah against Pfefferkorn and the Dominicans.",
    },
    {
      slug: "michelet-t10-c2", abbr: "Mich. X.2", title: "La presse — Le chevalier Hutten", english: "The Press — The Knight Hutten",
      group: chaptersX, pages: "chapitre II, pp. 33–48",
      summary: "Germany’s restless life of cities, peasants and scholars contrasts with France. The Dominicans’ attack on Reuchlin is routed by the satirical Epistolæ obscurorum virorum, chiefly the work of the knight Ulrich Hutten, who publishes Valla against the Donation of Constantine, lingers at the court of Mainz, then joins Sickingen.",
    },
    {
      slug: "michelet-t10-c3", abbr: "Mich. X.3", title: "La banque — L’élection impériale et les indulgences", english: "Banking — The Imperial Election and the Indulgences",
      group: chaptersX, pages: "chapitre III, pp. 49–62",
      summary: "Michelet traces how the Fuggers and German banking overtook the Jewish and Italian banks. He portrays the young, spendthrift courts of Henry VIII, Francis I and Leo X, and the Flemings stripping Spain, and sets the imperial election against Sultan Selim’s threat.",
    },
    {
      slug: "michelet-t10-c4", abbr: "Mich. X.4", title: "Suite — La banque — Les indulgences de l’élection", english: "Continuation — Banking — The Indulgences of the Election",
      group: chaptersX, pages: "chapitre IV, pp. 63–80",
      summary: "The Fuggers and the archbishop of Mainz run both Tetzel’s sale of indulgences and the imperial election. Margaret of Austria buys the electors, spreads fear of the French and wins over Sickingen’s army, and Charles V is elected in June 1519, at Hungary’s cost.",
    },
    {
      slug: "michelet-t10-c5", abbr: "Mich. X.5", title: "Réaction contre la banque — Melancolia — Luther — La musique", english: "Reaction against Banking — Melancolia — Luther — Music",
      group: chaptersX, pages: "chapitre V, pp. 81–100",
      summary: "Michelet reads Germany’s silent despair at being sold in the election through Dürer’s Melencolia, then shows it released in Luther’s hymns. He traces music back to popular song and the Reformation psalm, and presents Luther’s heroic joy as Germany’s answer.",
    },
    {
      slug: "michelet-t10-c6", abbr: "Mich. X.6", title: "Suite — Luther", english: "Continuation — Luther",
      group: chaptersX, pages: "chapitre VI, pp. 101–121",
      summary: "Michelet credits Luther with purifying the family by putting the Bible in place of the confessor and with making reading popular. He then follows Luther’s forerunners, his preaching, the Diet of Worms and the Wartburg, his tolerance, and his difficulty with the runaway nuns who come to him.",
    },
    {
      slug: "michelet-t10-c7", abbr: "Mich. X.7", title: "La cour, la Réforme, la guerre imminente — Le camp du drap d’or", english: "The Court, the Reformation, the Imminent War — The Field of the Cloth of Gold",
      group: chaptersX, pages: "chapitre VII, pp. 122–142",
      summary: "Michelet roots the French Reformation in the despair of the undefended North and sets out the quarrel of Francis I and Charles V. At the Field of the Cloth of Gold, Francis outshines and throws Henry VIII, the young Anne Boleyn appears, and Wolsey turns to the Emperor.",
    },
    {
      slug: "michelet-t10-c8", abbr: "Mich. X.8", title: "La guerre — La Réforme — Marguerite", english: "The War — The Reformation — Marguerite",
      group: chaptersX, pages: "chapitre VIII, pp. 143–171",
      summary: "The war of 1521 opens with Francis I short of money: Bayard holds Mézières, Wolsey’s Calais conference favours Charles V, and the abandoned North turns to the reform at Meaux. Michelet portrays Marguerite, her letters and her brother’s brutality, and blames Louise of Savoy for losing Milan.",
    },
    {
      slug: "michelet-t10-c9", abbr: "Mich. X.9", title: "Le connétable de Bourbon", english: "The Constable of Bourbon",
      group: chaptersX, pages: "chapitre IX, pp. 172–187",
      summary: "Michelet traces the constable of Bourbon’s Gonzaga and Montpensier descent, his marriage to the Bourbon heiress and his almost royal power. Louise of Savoy, who wants to marry him, contests his inheritance at law, and Bourbon, backed by the nobility and the parlements, negotiates with the Emperor.",
    },
    {
      slug: "michelet-t10-c10", abbr: "Mich. X.10", title: "La défection du connétable — Son invasion", english: "The Constable’s Defection — His Invasion",
      group: chaptersX, pages: "chapitre X, pp. 188–208",
      summary: "Bourbon’s treaty with Charles V and Henry VIII leads to the invasion of 1523, his flight, and the discord and retreat of the English and imperial armies. Diane de Poitiers saves Saint-Vallier, Bayard dies, and in 1524 Bourbon invades Provence and besieges Marseilles.",
    },
    {
      slug: "michelet-t10-c11", abbr: "Mich. X.11", title: "La bataille de Pavie", english: "The Battle of Pavia",
      group: chaptersX, pages: "chapitre XI, pp. 209–219",
      summary: "Francis I crosses into Lombardy, takes Milan and besieges Pavia, lingering four months amid Italian villas while his army melts away. Pescara, Leyva and Bourbon rally the Imperialists; at Pavia the king charges before his own guns, his nobles fall, and he surrenders to Lannoy.",
    },
    {
      slug: "michelet-t10-c12", abbr: "Mich. X.12", title: "La captivité", english: "The Captivity",
      group: chaptersX, pages: "chapitre XII, pp. 220–242",
      summary: "Captive after Pavia, Francis I sends his ring to the Sultan and begs Charles V, who demands half of France. Ill in a Madrid tower, he is revived by Marguerite; Michelet suspects the French court of betraying the Italian plot that Pescara then betrays.",
    },
    {
      slug: "michelet-t10-c13", abbr: "Mich. X.13", title: "Le traité de Madrid et sa violation", english: "The Treaty of Madrid and Its Violation",
      group: chaptersX, pages: "chapitre XIII, pp. 243–257",
      summary: "Francis I abdicates in prison and Marguerite carries the act home, while Spanish opinion, England and the Sultan turn toward him. He signs the treaty of Madrid after secretly protesting, breaks it once free, takes Anne de Pisseleu as mistress, marries Marguerite off and builds Chambord.",
    },
    {
      slug: "michelet-t10-c14", abbr: "Mich. X.14", title: "Le sac de Rome", english: "The Sack of Rome",
      group: chaptersX, pages: "chapitre XIV, pp. 258–274",
      summary: "Bourbon leads the Imperial army and Frondsberg’s German bands from ruined Milan to Rome, where he dies in the assault on 6 May and the city is sacked. Michelet weighs Europe’s muted response, Machiavelli’s last writing on the plague of Florence and Michelangelo’s Medici tomb.",
    },
    {
      slug: "michelet-t10-c15", abbr: "Mich. X.15", title: "Soliman sauve l’Europe", english: "Suleiman Saves Europe",
      group: chaptersX, pages: "chapitre XV, pp. 275–306",
      summary: "Michelet praises the discipline and moderation of the Turkish armies and the civilizing viziers, above all Ibrahim, victor of Mohács in 1526. Francis I, beaten in Italy, signs the Peace of Cambrai and abandons his allies; Suleiman fails before Vienna, invades again in 1532, and Ibrahim falls to Roxelana.",
    },
    {
      slug: "michelet-t10-c16", abbr: "Mich. X.16", title: "La Réforme française", english: "The French Reformation",
      group: chaptersX, pages: "chapitre XVI, pp. 307–322",
      summary: "Michelet turns to the origins of the French Reformation, from the Vaudois of the Alps to the reformers of France, the Low Countries and England. Charles V leads the persecutions, the first French martyrs die in 1525, the king saves Berquin, and Zwingli appeals to Francis I.",
    },
    {
      slug: "michelet-t10-c17", abbr: "Mich. X.17", title: "Suite de la Réforme en France et en Angleterre", english: "Continuation of the Reformation in France and in England",
      group: chaptersX, pages: "chapitre XVII, pp. 323–342",
      summary: "As Montmorency gains ground at court, Marguerite despairs of converting her brother, and Henry VIII pursues his divorce. In Paris a mutilated image of the Virgin revives persecution: Béda and his Cappets, Loyola at Montaigu, Berquin’s execution in 1529, and the king’s reply to the Sorbonne, the Collège de France.",
    },
    {
      slug: "michelet-t10-c18", abbr: "Mich. X.18", title: "Fluctuation du roi entre l’ancien et le nouvel esprit", english: "The King’s Wavering between the Old and the New Spirit",
      group: chaptersX, pages: "chapitre XVIII, pp. 343–357",
      summary: "Michelet praises the Reformation as a founder of schools, then follows Francis I’s wavering around 1532: courted by the Protestants and the pope, he weds his son to Catherine de’ Medici. After the placards of October 1534, Paris burns Protestants all winter and the Sorbonne wins an ordinance abolishing printing.",
    },
    {
      slug: "michelet-t10-c19", abbr: "Mich. X.19", title: "François Ier et Charles-Quint — Fontainebleau — Le Gargantua", english: "Francis I and Charles V — Fontainebleau — Gargantua",
      group: chaptersX, pages: "chapitre XIX, pp. 358–377",
      summary: "In 1535 the ailing Francis I withdraws to Fontainebleau, where Rosso, Andrea del Sarto and Jean Goujon make a French Italy for him. Michelet then turns to Rabelais and Gargantua, a book of education built on trust in nature, noble but incomplete before the coming Jesuit reaction.",
    },
    {
      slug: "michelet-t10-c20", abbr: "Mich. X.20", title: "Rome et les jésuites — Invasion de la Provence — François Ier cède à la réaction", english: "Rome and the Jesuits — Invasion of Provence — Francis I Yields to the Reaction",
      group: chaptersX, pages: "chapitre XX, pp. 378–405",
      summary: "Michelet sets Loyola’s Exercises and the Society of Jesus, with its obedience unto sin, at the head of the Catholic reaction under Paul III. Charles V takes Tunis and invades Provence, which Montmorency lays waste; Diane de Poitiers rises, and at Aigues-Mortes Francis I turns to the Emperor.",
    },
    {
      slug: "michelet-t10-c21", abbr: "Mich. X.21", title: "Dernière guerre, ruine et mort de François Ier", english: "Last War, Ruin and Death of Francis I",
      group: chaptersX, pages: "chapitre XXI, pp. 406–430",
      summary: "After 1538 the ailing Francis I yields to Montmorency, Diane de Poitiers and the cardinals. Charles V crosses France, the last war brings Cérisoles and the invasion of 1544, the Waldensians of Provence are massacred, and the king dies as refugees found Calvin’s Geneva.",
    },
    {
      slug: "michelet-t10-contents", abbr: "Mich. X Table", title: "Table des matières", english: "Volume Contents",
      group: contentsX, pages: "pp. 431–439", level: "Row",
      summary: "The detailed contents of the volume, the preface, the note on method and chapters I–XXI, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  11: [
    {
      slug: "michelet-t11-front", abbr: "Mich. XI Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXI, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the eleventh volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t11-preface", abbr: "Mich. XI Préf.", title: "Préface", english: "Preface",
      group: frontXI, pages: "pp. I–VIII",
      summary: "Michelet explains why art and letters give way here to the religious revolution and its martyrs, and how new archives from Madrid, Brussels and Rome show the blind groping behind the Saint Bartholomew. Above it all he sets Coligny, hero of duty and conscience, whose death saves his cause.",
    },
    {
      slug: "michelet-t11-c1", abbr: "Mich. XI.1", title: "Henri II — La cour et la France — Affaire de Jarnac", english: "Henry II — The Court and France — The Jarnac Affair",
      group: chaptersXI, pages: "chapitre I, pp. 9–20",
      summary: "Henry II’s reign opens as a chivalric romance ruled by Diane de Poitiers and the Guises. To humiliate the duchess d’Étampes, the king revives the judicial duel and authorizes La Châtaigneraie’s challenge to Jarnac, while impoverished nobles flock to Saint-Germain for the spectacle.",
    },
    {
      slug: "michelet-t11-c2", abbr: "Mich. XI.2", title: "Le coup de Jarnac — 10 juillet", english: "The Stroke of Jarnac — 10 July",
      group: chaptersXI, pages: "chapitre II, pp. 21–35",
      summary: "On 10 July 1547 at Saint-Germain, before the court, Jarnac hamstrings the king’s champion La Châtaigneraie with an unexpected stroke. Abandoned by Henry II, the loser tears off his bandages and dies; the crowd pillages his feast, and “the stroke of Jarnac” becomes a proverb against royalty.",
    },
    {
      slug: "michelet-t11-c3", abbr: "Mich. XI.3", title: "Diane — Catherine — Les Guises", english: "Diane — Catherine — The Guises",
      group: chaptersXI, pages: "chapitre III, pp. 36–54",
      summary: "Diane de Poitiers, ageing mistress of a passive Henry II, holds him through building at Anet, where Goujon carves her as Diana, and through her control of Catherine de’ Medici. Michelet traces the rise of the grasping Guises: Antoinette, Duke Claude, and the cardinal of Lorraine’s many sees.",
    },
    {
      slug: "michelet-t11-c4", abbr: "Mich. XI.4", title: "L’intrigue espagnole", english: "The Spanish Intrigue",
      group: chaptersXI, pages: "chapitre IV, pp. 55–73",
      summary: "Michelet sets Spain and Protestantism face to face as the drama’s two real actors. He traces Spain’s idle, romance-fed spirit through Teresa and Loyola, argues that Jesuit Exercitia, colleges and confession work through the senses, and shows Charles V yielding to the Inquisition.",
    },
    {
      slug: "michelet-t11-c5", abbr: "Mich. XI.5", title: "Les martyrs", english: "The Martyrs",
      group: chaptersXI, pages: "chapitre V, pp. 74–88",
      summary: "Michelet describes the first Reformed communities, their changed morals and part-singing, and forty years of non-resistance under persecution. He recounts Charles V’s laws in the Low Countries, women buried alive, a tailor’s journeyman burned before Henry II, and the friendship of the martyrs Gilles and Just Jusberg.",
    },
    {
      slug: "michelet-t11-c6", abbr: "Mich. XI.6", title: "L’école des martyrs", english: "The School of the Martyrs",
      group: chaptersXI, pages: "chapitre VI, pp. 89–102",
      summary: "Michelet presents Calvin, the young jurist whose Institutes defended persecuted Protestants in a new French prose, brought by Farel to merry Geneva. Calvin remakes the town into a school of martyrs, sending out books and colporteurs, while Marot’s and Beza’s psalms, set by Goudimel, sustain the persecuted.",
    },
    {
      slug: "michelet-t11-c7", abbr: "Mich. XI.7", title: "Politique des Guises — La guerre — Metz", english: "The Policy of the Guises — The War — Metz",
      group: chaptersXI, pages: "chapitre VII, pp. 103–116",
      summary: "Michelet follows the policy of the Guises and Diane from 1548, which he calls folly: Mary Stuart brought to France, Charles V’s arrogance after Muhlberg, the seizure of Metz, Toul and Verdun, and Guise’s defence of Metz, paid for by selling judgeships and restoring Church jurisdictions.",
    },
    {
      slug: "michelet-t11-c8", abbr: "Mich. XI.8", title: "Ronsard — Marie la Sanguinaire — Saint-Quentin", english: "Ronsard — Bloody Mary — Saint-Quentin",
      group: chaptersXI, pages: "chapitre VIII, pp. 117–134",
      summary: "Michelet sets Ronsard, the Guises’ court poet, against Rabelais. He then follows Mary Tudor’s marriage to Philip II, the Guises’ Italian war for Pope Paul IV, Coligny’s defence of Saint-Quentin, Montmorency’s defeat and capture, and Guise’s recapture of Calais in 1558.",
    },
    {
      slug: "michelet-t11-c9", abbr: "Mich. XI.9", title: "Persécution — Mort d’Henri II", english: "Persecution — Death of Henry II",
      group: chaptersXI, pages: "chapitre IX, pp. 135–158",
      summary: "Michelet argues that French Protestantism had to take up the sword. He traces the founding of the Church of Paris, the psalm-singing at the Pré-aux-Clercs, the rue Saint-Jacques raid, the mercuriale that breaks the Parlement, Henry II’s fatal tournament wound and the first national synod of 1559.",
    },
    {
      slug: "michelet-t11-c10", abbr: "Mich. XI.10", title: "Royauté des Guises sous François II", english: "The Kingship of the Guises under Francis II",
      group: chaptersXI, pages: "chapitre X, pp. 159–173",
      summary: "After Henry II’s death the Guises take power through Francis II and Mary Stuart. Michelet portrays the Guises, Catherine and the young queen, shows the king of Navarre betraying the Protestants, and describes Spain’s influence in France and Philip II’s ruinous budget.",
    },
    {
      slug: "michelet-t11-c11", abbr: "Mich. XI.11", title: "Terrorisme des Guises — La Renaudie", english: "The Terrorism of the Guises — La Renaudie",
      group: chaptersXI, pages: "chapitre XI, pp. 174–192",
      summary: "In 1560 the Guises rule Paris through the clergy’s hold on the people, and an informer betrays the Paris church. Resistance spreads while the Châtillons and Condé remain obedient. La Renaudie’s plot is betrayed and the court withdraws to Amboise. The chapter ends with his death and the executions.",
    },
    {
      slug: "michelet-t11-c12", abbr: "Mich. XI.12", title: "Mort de François II et chute des Guises", english: "Death of Francis II and Fall of the Guises",
      group: chaptersXI, pages: "chapitre XII, pp. 193–206",
      summary: "After Amboise the Guises waver: Catherine, watched by Mary Stuart, forms a timid third party with the Châtillons, L’Hospital becomes chancellor, and Coligny pleads for toleration at Fontainebleau. Lured to Orléans, Navarre is held and Condé condemned, until Francis II’s death in December 1560 breaks the Guises’ power.",
    },
    {
      slug: "michelet-t11-c13", abbr: "Mich. XI.13", title: "Charles IX — Le Triumvirat — Poissy et Pontoise", english: "Charles IX — The Triumvirate — Poissy and Pontoise",
      group: chaptersXI, pages: "chapitre XIII, pp. 207–231",
      summary: "Under Charles IX the Estates of Orléans expose the deficit, and Montmorency joins Guise and Saint-André in the triumvirate. At Pontoise a deputy of the Third proposes taking church property; Michelet argues the clergy turned the Poissy colloquy to its profit, before the Saint-Médard riot and the January edict of 1562.",
    },
    {
      slug: "michelet-t11-c14", abbr: "Mich. XI.14", title: "Intrigue des Guises en Allemagne", english: "The Intrigue of the Guises in Germany",
      group: chaptersXI, pages: "chapitre XIV, pp. 232–239",
      summary: "Michelet reads the Guises’ winter journey to Saverne as a deliberate deception: the duke and the cardinal of Lorraine feign Lutheran beliefs and swear to Christopher of Württemberg not to persecute, so that German Protestants will not aid their French brethren while Spain pushes for war.",
    },
    {
      slug: "michelet-t11-c15", abbr: "Mich. XI.15", title: "Massacre de Vassy", english: "The Massacre of Vassy",
      group: chaptersXI, pages: "chapitre XV, pp. 240–248",
      summary: "Michelet traces the Guises’ quarrel with the Reformed church of Vassy, near Joinville, to the massacre of 1 March 1562, when the duke’s men attack a service in a barn. Shielded by Montmorency and Spain’s ambassador, Guise enters Paris, and his party adopts Spanish red.",
    },
    {
      slug: "michelet-t11-c16", abbr: "Mich. XI.16", title: "Première guerre de religion", english: "The First War of Religion",
      group: chaptersXI, pages: "chapitre XVI, pp. 249–273",
      summary: "Massacres at Vassy and Sens drive the Protestants to arms under Condé and Coligny, while Michelet casts the Guises as the party of the foreigner. Catherine’s parleys sap the rising, Catholic massacres spread, Guise wins at Dreux and Poltrot assassinates him before Orléans.",
    },
    {
      slug: "michelet-t11-c17", abbr: "Mich. XI.17", title: "La paix, et point de paix", english: "Peace, and No Peace",
      group: chaptersXI, pages: "chapitre XVII, pp. 274–283",
      summary: "Condé signs the Peace of Amboise (1563), trading the towns’ freedom of worship for the lords’, and Catherine bends to Spain. Michelet denies that any middle party was possible, then follows the murders of Protestants, Mouvans’s killing of Charry and d’Andelot’s wedding near Nancy.",
    },
    {
      slug: "michelet-t11-c18", abbr: "Mich. XI.18", title: "Le duc d’Albe — La seconde guerre civile", english: "The Duke of Alba — The Second Civil War",
      group: chaptersXI, pages: "chapitre XVIII, pp. 284–293",
      summary: "With the duke of Alba in the ascendant, Spain pushes France toward repression: the Bayonne interview, edicts against the Protestants, and Alba’s army passing Geneva. Coligny proposes seizing the king, the Protestants besiege Paris, and Montmorency falls at Saint-Denis (1567).",
    },
    {
      slug: "michelet-t11-c19", abbr: "Mich. XI.19", title: "Suite — Conquête de la liberté religieuse", english: "Continuation — The Conquest of Religious Liberty",
      group: chaptersXI, pages: "chapitre XIX, pp. 294–308",
      summary: "Michelet turns from Philip II, Don Carlos and Mary Stuart’s fall to the rise of Henry of Anjou, Catherine’s favourite. After the Peace of Longjumeau, Condé and Coligny flee to La Rochelle; Condé is murdered at Jarnac, Coligny is beaten at Montcontour but wins the Peace of Saint-Germain (1570).",
    },
    {
      slug: "michelet-t11-c20", abbr: "Mich. XI.20", title: "Charles IX contre Philippe II", english: "Charles IX against Philip II",
      group: chaptersXI, pages: "chapitre XX, pp. 309–323",
      summary: "Michelet portrays Catherine de’ Medici as an Italian scribbler devoted to Henry of Anjou, and Charles IX as a violent, jealous king who loves Marie Touchet. Charles courts England and the Protestants against Philip II, and Coligny comes to court at Blois in 1571.",
    },
    {
      slug: "michelet-t11-c21", abbr: "Mich. XI.21", title: "Coligny à Paris — Occasion de la Saint-Barthélemy", english: "Coligny in Paris — The Occasion of the Saint Bartholomew",
      group: chaptersXI, pages: "chapitre XXI, pp. 324–342",
      summary: "Michelet explains why Coligny, ill, bereaved and weary of his own party, trusts Charles IX and comes to Paris. The king backs the Dutch rising and the Navarre marriage, but Catherine and Anjou obstruct him, and Genlis’s defeat before Mons in July 1572 discourages him.",
    },
    {
      slug: "michelet-t11-c22", abbr: "Mich. XI.22", title: "Les noces vermeilles", english: "The Crimson Wedding",
      group: chaptersXI, pages: "chapitre XXII, pp. 343–357",
      summary: "Coligny stays in Paris through the summer of 1572 to hold the Protestant cause together while French volunteers fight in Holland. The Guises fill the city with armed men, preachers rage, Navarre marries Marguerite on 18 August, and Anjou, threatened by his brother, plots Coligny’s murder with the Guises.",
    },
    {
      slug: "michelet-t11-c23", abbr: "Mich. XI.23", title: "Blessure de Coligny — Charles IX consent à sa mort", english: "Coligny Wounded — Charles IX Consents to His Death",
      group: chaptersXI, pages: "chapitre XXIII, pp. 358–371",
      summary: "On 22 August 1572 Maurevert’s shot wounds Coligny, and Charles IX visits him and promises vengeance. Fearing exposure, Catherine and Anjou send Retz to frighten the king with a Protestant rising, and late on 23 August Charles IX consents to the massacre, which Catherine then half regrets.",
    },
    {
      slug: "michelet-t11-c24", abbr: "Mich. XI.24", title: "Mort de Coligny et massacre du Louvre", english: "Death of Coligny and Massacre of the Louvre",
      group: chaptersXI, pages: "chapitre XXIV, pp. 372–384",
      summary: "Before dawn on 24 August 1572 Guise’s men break into Coligny’s lodging. Behme runs the admiral through, and his body is thrown from the window, mutilated and hung at Montfaucon. Marguerite’s memoirs tell how, at the Louvre, Navarre’s gentlemen are slaughtered under Charles IX’s eyes.",
    },
    {
      slug: "michelet-t11-c25", abbr: "Mich. XI.25", title: "Quelle part Paris eut au massacre", english: "What Part Paris Had in the Massacre",
      group: chaptersXI, pages: "chapitre XXV, pp. 385–393",
      summary: "Michelet weighs Paris’s share in the massacre. Guise, Tavannes, Nevers and Montpensier direct the killing, the Hôtel de Ville asks the king to stop it, and ruined shopkeepers join in. Captain Charpentier, a professor and Ramus’s rival, has Pierre Ramus murdered on 26 August.",
    },
    {
      slug: "michelet-t11-c26", abbr: "Mich. XI.26", title: "Suite du massacre", english: "The Massacre Continued",
      group: chaptersXI, pages: "chapitre XXVI, pp. 394–408",
      summary: "On 25 August the massacre resumes. A Cordelier’s flowering hawthorn and the bells revive the killing, and neighbours and office-seekers murder for gain. Charles IX declares himself its author before the Parlement, the provinces follow unevenly, and the Parlement condemns the dead Coligny.",
    },
    {
      slug: "michelet-t11-contents", abbr: "Mich. XI Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXI, pages: "pp. 409–416", level: "Row",
      summary: "The detailed contents of the volume, the preface and chapters I–XXVI, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  12: [
    {
      slug: "michelet-t12-front", abbr: "Mich. XII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the twelfth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t12-c1", abbr: "Mich. XII.1", title: "Le lendemain de la Saint-Barthélemy — Triomphe de Charles IX", english: "The Morrow of the Saint Bartholomew — Triumph of Charles IX",
      group: chaptersXII, pages: "chapitre I, pp. 1–13",
      summary: "In the months after the Saint Bartholomew, Europe courts the house of France: Elizabeth stands godmother, William the Silent seeks Charles IX’s protection, Anjou seeks the Polish crown. Michelet argues that policy replaces religion, while Charles IX, Guise, Rome and Philip II dispute the credit for premeditation.",
    },
    {
      slug: "michelet-t12-c2", abbr: "Mich. XII.2", title: "Fin de Charles IX", english: "End of Charles IX",
      group: chaptersXII, pages: "chapitre II, pp. 14–39",
      summary: "Haunted and isolated after the massacre, Charles IX watches La Rochelle defeat his army, the Nassaus fail and the Protestant South demand guarantees. Michelet praises the republican ideas of Languedoc and Hotman’s Franco-Gallia, then recounts Catherine’s repression of the Politiques’ plot and Charles’s death in May 1574.",
    },
    {
      slug: "michelet-t12-c3", abbr: "Mich. XII.3", title: "Des sciences avant la Saint-Barthélemy", english: "The Sciences before the Saint Bartholomew",
      group: chaptersXII, pages: "chapitre III, pp. 40–51",
      summary: "Turning back from the massacres, Michelet traces the sixteenth century’s sciences of life: Paracelsus’s chemistry, the anatomy of Vesalius in Paris, Servetus’s discovery of the pulmonary circulation, and Rabelais, whose laughing book crowns them with a humane education of science and nature.",
    },
    {
      slug: "michelet-t12-c4", abbr: "Mich. XII.4", title: "Décadence du siècle — Triomphe de la mort", english: "Decline of the Century — Triumph of Death",
      group: chaptersXII, pages: "chapitre IV, pp. 52–57",
      summary: "Michelet sees the age after the Saint Bartholomew shrink into decadence: great men are dead, art grimaces, and Michelangelo leaves a triumphal arch to Death. He reads Germain Pilon’s tomb of Valentina Balbiani, Birague’s wife, as the sculpture of death triumphant.",
    },
    {
      slug: "michelet-t12-c5", abbr: "Mich. XII.5", title: "Henri III", english: "Henry III",
      group: chaptersXII, pages: "chapitre V, pp. 58–71",
      summary: "Henry III flees Poland, lingers in Venice and returns enfeebled under Catherine’s sway; her war policy unites Politiques and Protestants. Alençon escapes, Guise wins at Dormans, Marguerite has Du Guast murdered, and the peace of May 1576 dismembers the kingdom.",
    },
    {
      slug: "michelet-t12-c6", abbr: "Mich. XII.6", title: "La Ligue", english: "The League",
      group: chaptersXII, pages: "chapitre VI, pp. 72–80",
      summary: "Michelet traces the League to the Paris clergy’s appeal to Spain and Guise in 1561 and to the preaching of the curés, and sets its offensive character against the defensive Protestant unions. The League spreads by rumour and fear, and Henry III opens the Estates of Blois with the Gelosi.",
    },
    {
      slug: "michelet-t12-c7", abbr: "Mich. XII.7", title: "La Ligue échoue aux États de Blois", english: "The League Fails at the Estates of Blois",
      group: chaptersXII, pages: "chapitre VII, pp. 81–88",
      summary: "At the Estates of Blois (1576–1577) the League tries to subject the king to a commission of the Estates, but the Third Estate saves him and the Estates refuse money for war. Henry III signs the League, then fears the Guises’ successes and makes the Peace of Bergerac.",
    },
    {
      slug: "michelet-t12-c8", abbr: "Mich. XII.8", title: "Le vieux parti échoue dans l’intrigue de Don Juan", english: "The Old Party Fails in the Intrigue of Don John",
      group: chaptersXII, pages: "chapitre VIII, pp. 89–101",
      summary: "Philip II, bankrupt and cautious, will not back the Catholic party’s schemes; Michelet ascribes its hidden drive to the Jesuits, through confession and teaching. Their romance of Don John, sent to the Low Countries, ends with Escovedo’s murder and Don John’s death in 1578.",
    },
    {
      slug: "michelet-t12-c9", abbr: "Mich. XII.9", title: "Le Gesù — Premier assassinat du prince d’Orange", english: "The Gesù — First Assassination of the Prince of Orange",
      group: chaptersXII, pages: "chapitre IX, pp. 102–121",
      summary: "The Jesuits rule Rome under Gregory XIII and teach tyrannicide in their seminaries, using the romance of the captive Mary Stuart. Granvelle has Philip II outlaw William of Orange; the Dutch answer with his Apology and depose Philip, and a young Spaniard stabs Orange.",
    },
    {
      slug: "michelet-t12-c10", abbr: "Mich. XII.10", title: "La Ligue éclate", english: "The League Breaks Out",
      group: chaptersXII, pages: "chapitre X, pp. 122–137",
      summary: "Guise’s plan to invade England stalls, Orange is murdered and Farnese besieges Antwerp while Henry III dares not accept the Low Countries. Michelet calls the League, signed with Spain at Joinville, a political affair; Guise takes Châlons and Catherine yields everything at Nemours (1585).",
    },
    {
      slug: "michelet-t12-c11", abbr: "Mich. XII.11", title: "Les conspirations de Reims — Mort de Marie Stuart", english: "The Conspiracies of Rheims — Death of Mary Stuart",
      group: chaptersXII, pages: "chapitre XI, pp. 138–158",
      summary: "Michelet traces the murderous spirit of the English seminaries of Rheims and the Jesuits’ plots against Elizabeth, from Parry to Savage and Babington. Walsingham lets the plot ripen through Gifford; Mary Stuart, who approves the killing of Elizabeth, is tried, and Michelet asks why her death still moves readers.",
    },
    {
      slug: "michelet-t12-c12", abbr: "Mich. XII.12", title: "Henri III est forcé de s’anéantir lui-même", english: "Henry III Is Forced to Annihilate Himself",
      group: chaptersXII, pages: "chapitre XII, pp. 159–174",
      summary: "Michelet calls the League an intrigue under the pretext of religion, kept alive by the clergy, Paris mobs and Spanish money. Henry III, torn between Épernon and Joyeuse, must fight the German army; Navarre crushes Joyeuse at Coutras (1587), and the League at Nancy demands the king’s submission.",
    },
    {
      slug: "michelet-t12-c13", abbr: "Mich. XII.13", title: "Le roi d’Espagne fait faire les barricades de Paris", english: "The King of Spain Has the Barricades of Paris Made",
      group: chaptersXII, pages: "chapitre XIII, pp. 175–194",
      summary: "Michelet argues that Guise, tied to Philip II, must act on Spain’s timetable, so the Barricades of May 1588 clear the way for the Armada. Guise enters Paris against Henry III’s wishes, the Leaguers barricade the city and the king slips away through the Tuileries.",
    },
    {
      slug: "michelet-t12-c14", abbr: "Mich. XII.14", title: "L’Armada", english: "The Armada",
      group: chaptersXII, pages: "chapitre XIV, pp. 195–211",
      summary: "The Armada sails from Lisbon in May 1588 while Holland blockades Parma in Flanders and the Guises try to open Boulogne to Spain. Drake’s fireships and English gunnery break the fleet, storms wreck it around Scotland and Ireland, and Elizabeth triumphs at Tilbury.",
    },
    {
      slug: "michelet-t12-c15", abbr: "Mich. XII.15", title: "Le roi, Guise et Paris pendant l’expédition de l’Armada", english: "The King, Guise and Paris during the Expedition of the Armada",
      group: chaptersXII, pages: "chapitre XV, pp. 212–222",
      summary: "While the Armada threatens, Guise asks Spain for help and also courts Henry III through penitents, the Parlement and the queen mother. The frightened king sends Épernon away, calls the Estates General and signs the act of Union of July 1588, which hands strongholds and commands to the Guises.",
    },
    {
      slug: "michelet-t12-c16", abbr: "Mich. XII.16", title: "La Ligue aux États de Blois", english: "The League at the Estates of Blois",
      group: chaptersXII, pages: "chapitre XVI, pp. 223–233",
      summary: "After the Armada’s defeat, Philip II backs Guise again, and the League-packed Estates General at Blois refuse taxes, censure the king’s tolerance and exclude a heretic heir. Henry III dismisses his mother’s councillors and sounds out Navarre, and after Savoy seizes Saluzzo he judges Guise ripe for killing.",
    },
    {
      slug: "michelet-t12-c17", abbr: "Mich. XII.17", title: "Mort d’Henri de Guise", english: "Death of Henri de Guise",
      group: chaptersXII, pages: "chapitre XVII, pp. 234–255",
      summary: "At the Estates of Blois, Henry III resolves to kill Guise. On 23 December 1588 the Forty-Five stab the duke in the royal antechamber, and the cardinal de Guise is killed the next day. Catherine de’ Medici, rebuked by the cardinal de Bourbon, dies on 5 January.",
    },
    {
      slug: "michelet-t12-c18", abbr: "Mich. XII.18", title: "Le terrorisme de la Ligue", english: "The Terrorism of the League",
      group: chaptersXII, pages: "chapitre XVIII, pp. 256–273",
      summary: "After Guise’s death, the Sorbonne releases the people from their oath and Mayenne governs through the Sixteen’s General Council of the Union. The Parlement is taken to the Bastille, Duranti is murdered at Toulouse, and Michelet compares the League’s terrorism with that of 1793.",
    },
    {
      slug: "michelet-t12-c19", abbr: "Mich. XII.19", title: "Henri et le roi de Navarre assiégent Paris — Mort d’Henri III", english: "Henry and the King of Navarre Besiege Paris — Death of Henry III",
      group: chaptersXII, pages: "chapitre XIX, pp. 274–292",
      summary: "Michelet portrays the king of Navarre, a Gascon soldier steered by Mornay and the Huguenot leaders. The two kings meet at Plessis-lez-Tours, the League is driven back at Tours and Senlis, and the royal army besieges Paris until the monk Jacques Clément stabs Henry III at Saint-Cloud.",
    },
    {
      slug: "michelet-t12-c20", abbr: "Mich. XII.20", title: "Henri IV — Arques et Ivry", english: "Henry IV — Arques and Ivry",
      group: chaptersXII, pages: "chapitre XX, pp. 293–310",
      summary: "Henry IV comes to the throne poor and deserted by many Catholics, and he refuses to give up Calais to Elizabeth. He holds off Mayenne’s larger army at Arques, attacks the suburbs of Paris, wins Venice’s recognition and beats the League at Ivry on 14 March 1590.",
    },
    {
      slug: "michelet-t12-c21", abbr: "Mich. XII.21", title: "Siége de Paris", english: "The Siege of Paris",
      group: chaptersXII, pages: "chapitre XXI, pp. 311–321",
      summary: "After the death of the old cardinal de Bourbon, the League turns openly to Spain. Henry IV starves Paris through the terror of the 1590 siege, until the prince of Parma marches in, takes Lagny and Corbeil to relieve the city, and withdraws.",
    },
    {
      slug: "michelet-t12-c22", abbr: "Mich. XII.22", title: "Avortement des Seize et de l’Espagne — Siége de Rome", english: "Miscarriage of the Sixteen and of Spain — The Siege of Rouen",
      group: chaptersXII, pages: "chapitre XXII, pp. 322–331",
      summary: "Ambroise Paré, Palissy, La Noue and Châtillon die. The Sixteen hang President Brisson, and Mayenne punishes them. Parma escapes Henry IV at Rouen and Caudebec by crossing the Seine and then dies, while those around the king, Chicot among them, press him to convert.",
    },
    {
      slug: "michelet-t12-c23", abbr: "Mich. XII.23", title: "Montaigne — La Ménippée — L’abjuration", english: "Montaigne — The Ménippée — The Abjuration",
      group: chaptersXII, pages: "chapitre XXIII, pp. 332–346",
      summary: "Michelet reads Montaigne’s Essays as the gospel of indifference and the Ménippée as the satire of the League’s Estates General, where Spain’s candidates fail. Henry IV’s passion for Gabrielle d’Estrées and the fear of a rival Bourbon lead to his abjuration in July 1593.",
    },
    {
      slug: "michelet-t12-c24", abbr: "Mich. XII.24", title: "L’entrée à Paris", english: "The Entry into Paris",
      group: chaptersXII, pages: "chapitre XXIV, pp. 347–357",
      summary: "The Reformed protest at the king’s conversion, while Protestant Europe and the Vaudois offer him the sea and Italy. Disorder spreads, Barrière plots murder and the towns rally, until Brissac and Lhuillier open Paris in March 1594 and the Spaniards march out.",
    },
    {
      slug: "michelet-t12-c25", abbr: "Mich. XII.25", title: "Paix avec l’Espagne — Édit de Nantes", english: "Peace with Spain — Edict of Nantes",
      group: chaptersXII, pages: "chapitre XXV, pp. 358–369",
      summary: "Henry IV buys Villars’s submission, survives Jean Chastel’s knife, expels the Jesuits, wins at Fontaine-Française and obtains the pope’s absolution. After Amiens he makes the peace of Vervins without his allies, and the Edict of Nantes gives the Huguenots less than the peaces of Charles IX and Henry III.",
    },
    {
      slug: "michelet-t12-conclusion", abbr: "Mich. XII Concl.", title: "Conclusion de l’histoire du XVIe siècle", english: "Conclusion: Of the History of the Sixteenth Century",
      group: endXII, pages: "pp. 370–386",
      summary: "Michelet declares his history partial for right and truth and sums up the century. He treats the Renaissance and the Reformation as one movement toward liberty and the League as the old party’s mask and the party of the foreigner, and takes Palestrina’s music as a sign that the Catholic reaction stayed mute.",
    },
    {
      slug: "michelet-t12-notes-xi", abbr: "Mich. XII Notes", title: "Notes des guerres de religion", english: "Notes to the Wars of Religion",
      group: endXII, pages: "pp. 387–400",
      summary: "Michelet’s notes to the Wars of Religion, keyed to that volume’s chapters and pages: his sources on Henry II’s reign, Catherine de’ Medici, the martyrs, Calvin and Servetus, Ronsard, the Protestant historians, Alba and William of Orange, Coligny’s portraits and the Saint Bartholomew, with Morillon’s unpublished letters to Granvelle.",
    },
    {
      slug: "michelet-t12-contents", abbr: "Mich. XII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXII, pages: "pp. 401 ff.", level: "Row",
      summary: "The detailed contents of the volume, chapters I–XXV, the conclusion and the notes to the Wars of Religion, in print order, with the original page references and the printer’s colophon.",
    },
  ],
  13: [
    {
      slug: "michelet-t13-front", abbr: "Mich. XIII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXIII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the thirteenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t13-c1", abbr: "Mich. XIII.1", title: "Ligue de la cour contre Gabrielle", english: "League of the Court against Gabrielle",
      group: chaptersXIII, pages: "chapitre I, pp. 1–15",
      summary: "After the peace, Henry IV, ageing and ailing, is fought over by Spain, Rome and Tuscany, who want him killed or married to a foreign queen. Gabrielle d’Estrées has the stronger claim, but Sully, wary of her future, breaks with her at the baptism of her son, and the court’s jesters La Varenne and Zamet work against her.",
    },
    {
      slug: "michelet-t13-c2", abbr: "Mich. XIII.2", title: "Mort de Gabrielle", english: "Death of Gabrielle",
      group: chaptersXIII, pages: "chapitre II, pp. 16–41",
      summary: "Frightening omens and plots against Henry IV mark the year of Gabrielle’s hoped-for marriage, which the princess of Orange supports. Sent to Paris for Easter, Gabrielle is lodged at Zamet’s, collapses in convulsions and dies abandoned; Michelet suspects poison, which the king never investigates.",
    },
    {
      slug: "michelet-t13-c3", abbr: "Mich. XIII.3", title: "Henriette d’Entragues et Marie de Médicis", english: "Henriette d’Entragues and Marie de’ Medici",
      group: chaptersXIII, pages: "chapitre III, pp. 42–54",
      summary: "Michelet paints the heavy, Spanish-minded Marie de’ Medici, whom the ministers want for her dowry and a Medici pope, while the king takes up with the sharp-tongued Henriette d’Entragues. As the duke of Savoy cheats him over Saluzzo, Du Perron humiliates Du Plessis Mornay in a staged debate, Biron’s treason is reported, and after the Spanish rout at Newport the king declares war.",
    },
    {
      slug: "michelet-t13-c4", abbr: "Mich. XIII.4", title: "Guerre de Savoie — Mariage", english: "War of Savoy — Marriage",
      group: chaptersXIII, pages: "chapitre IV, pp. 55–65",
      summary: "Sully’s artillery carries Henry IV’s lightning campaign through Bresse and Savoy, while Biron plays a double game and Henriette is consoled with promises. The treaty gives up Saluzzo, and the cold, heavy Marie de’ Medici, with her Orsini and Concini, becomes queen and bears the future Louis XIII.",
    },
    {
      slug: "michelet-t13-c5", abbr: "Mich. XIII.5", title: "Conspiration de Biron", english: "Conspiracy of Biron",
      group: chaptersXIII, pages: "chapitre V, pp. 66–85",
      summary: "Michelet follows the vainglorious Marshal Biron, tool of Spain and Savoy, from his secret plots to the king’s vain attempts at Fontainebleau to draw a confession from him and forgive. The Parlement condemns him despite the great lords, and he dies furious on the scaffold, leaving Henry IV deeply grateful to Sully.",
    },
    {
      slug: "michelet-t13-c6", abbr: "Mich. XIII.6", title: "Le rétablissement des Jésuites", english: "The Restoration of the Jesuits",
      group: chaptersXIII, pages: "chapitre VI, pp. 86–95",
      summary: "Beyond Biron’s intrigue, Michelet sees the great conspiracy of Spain and the Jesuits, who win over the German nobility and wait for Henry IV to weaken. Ailing and besieged by the Spanish party at court, the king yields to the charming Francis de Sales and the humble Father Cotton, and re-admits the Jesuits.",
    },
    {
      slug: "michelet-t13-c7", abbr: "Mich. XIII.7", title: "Le roi se rapproche des protestants", english: "The King Draws Closer to the Protestants",
      group: chaptersXIII, pages: "chapitre VII, pp. 96–108",
      summary: "Spain presses Henry IV through Concini and the Entragues plot, while the Gunpowder conspiracy in England shows how far the fanatics will go. Sully reassures the Protestants and the Rochellais offer the king their gates; Henry, now knowing friend from foe, reduces Bouillon, moves the Reformed temple to Charenton and regains even d’Aubigné.",
    },
    {
      slug: "michelet-t13-c8", abbr: "Mich. XIII.8", title: "Grandeur d’Henri IV", english: "Greatness of Henry IV",
      group: chaptersXIII, pages: "chapitre VIII, pp. 109–120",
      summary: "Michelet weighs the reign of Henry IV against that of Louis XIV and finds it the greater, for the revolution it began against the great lords, the abuses and the old privileges. He surveys Sully’s roads, forests, industries, colonies, canals and fortresses, the rebuilding of Paris and the Louvre, and the king’s care for the people.",
    },
    {
      slug: "michelet-t13-c9", abbr: "Mich. XIII.9", title: "La conspiration du roi et la conspiration de la cour", english: "The Conspiracy of the King and the Conspiracy of the Court",
      group: chaptersXIII, pages: "chapitre IX, pp. 121–129",
      summary: "In 1606 two plots begin: the king’s secret scheme to divide the Catholics and save Europe, and the court’s plot to kill him. Épernon, Henriette d’Entragues, the Guises and Concini join forces, the queen scandalizes Paris, and the Spanish ambassador Don Pedro stirs up the old leaven of the League.",
    },
    {
      slug: "michelet-t13-c10", abbr: "Mich. XIII.10", title: "Le dernier amour d’Henri IV", english: "The Last Love of Henry IV",
      group: chaptersXIII, pages: "chapitre X, pp. 130–138",
      summary: "Bored and isolated at the Louvre, the ageing Henry IV reads the Astrée and falls in love at fifty-eight with the young Mademoiselle de Montmorency, whom he sees as a nymph at the queen’s ballet. Michelet studies the king’s face, the marriage of the girl to Condé, and the death of the duke of Cleves, which opens the Rhine question.",
    },
    {
      slug: "michelet-t13-c11", abbr: "Mich. XIII.11", title: "Progrès de la conspiration — Fuite de Condé", english: "Progress of the Conspiracy — Flight of Condé",
      group: chaptersXIII, pages: "chapitre XI, pp. 139–147",
      summary: "Prophecies of the king’s death circulate while the queen, ruled by Concini, turns against her husband and the Jesuits and Guises plot. Henry’s mad passion for the young princess of Condé ends with her abduction to Brussels, which hands Spain the advantage.",
    },
    {
      slug: "michelet-t13-c12", abbr: "Mich. XIII.12", title: "Mort d’Henri IV", english: "Death of Henry IV",
      group: chaptersXIII, pages: "chapitre XII, pp. 148–162",
      summary: "Michelet follows Ravaillac from his visions at Angoulême to Paris, where Madame d’Escoman vainly tries to warn the court while Concini hastens the queen’s coronation. Henry, dejected and uncertain, drives out on 14 May 1610 and is stabbed in the rue de la Ferronnerie.",
    },
    {
      slug: "michelet-t13-c13", abbr: "Mich. XIII.13", title: "Louis XIII — Régence — Ravaillac et la d’Escoman", english: "Louis XIII — Regency — Ravaillac and the d’Escoman",
      group: chaptersXIII, pages: "chapitre XIII, pp. 163–179",
      summary: "Épernon and the Parlement hand the regency to Marie de’ Medici within hours of the murder, the treasure is squandered, and Spain rules through Concini. Ravaillac is tortured and quartered without his accomplices being sought, while Madame d’Escoman, who had tried to warn the king, is left to rot in prison.",
    },
    {
      slug: "michelet-t13-c14", abbr: "Mich. XIII.14", title: "États généraux", english: "Estates General",
      group: chaptersXIII, pages: "chapitre XIV, pp. 180–202",
      summary: "At the Estates General of 1614 the Third Estate, made up of magistrates, faces a nobility swollen with pensions and a court that shelters Épernon. Michelet follows the speeches of Savaron and de Mesmes, the fight over venality of offices, the king’s order to silence the Third Estate, and the abrupt closing of the assembly.",
    },
    {
      slug: "michelet-t13-c15", abbr: "Mich. XIII.15", title: "Prison de Condé — Mort de Concini", english: "Imprisonment of Condé — Death of Concini",
      group: chaptersXIII, pages: "chapitre XV, pp. 203–215",
      summary: "After the Estates, Condé bargains his way back, is arrested, and Concini’s rule holds until the young Louis XIII, prompted by Luynes, has him killed on the Louvre bridge. Michelet then follows the sorcery trial of Leonora and the fate of Madame d’Escoman, walled up for having sought justice for Henry IV.",
    },
    {
      slug: "michelet-t13-c16", abbr: "Mich. XIII.16", title: "Des mœurs — Stérilité physique, morale et littéraire", english: "Of Manners — Physical, Moral and Literary Sterility",
      group: chaptersXIII, pages: "chapitre XVI, pp. 216–224",
      summary: "Pausing the political narrative, Michelet surveys the moral state of France after Henry IV, from Malherbe’s empty verse to the shrinking bourgeoisie and the starved countryside. He argues that misery breeds a voluntary sterility, which convents, casuistry and sorcery each serve in their own way.",
    },
    {
      slug: "michelet-t13-c17", abbr: "Mich. XIII.17", title: "Du sabbat au Moyen âge et du sabbat au XVIIe siècle — L’alcool et le tabac", english: "The Sabbath in the Middle Ages and the Sabbath in the Seventeenth Century — Alcohol and Tobacco",
      group: chaptersXIII, pages: "chapitre XVII, pp. 225–238",
      summary: "Michelet describes the medieval sabbath as the serfs’ nocturnal parody of Church and lord, played in five acts around a Druidic stone with the Devil as a symbol of liberty. By the seventeenth century it has turned mercenary and burlesque, and Michelet blames alcohol and tobacco, two new demons of solitude, for driving man and woman apart.",
    },
    {
      slug: "michelet-t13-c18", abbr: "Mich. XIII.18", title: "Géographie de la sorcellerie, par nations et provinces — Les sorcières basques", english: "Geography of Sorcery, by Nations and Provinces — The Basque Witches",
      group: chaptersXIII, pages: "chapitre XVIII, pp. 239–253",
      summary: "Michelet surveys sorcery nation by nation, from Italian atheism and German paganism to Spanish shepherds and the visionary Basques, and shows lay jurists such as Remy, Boguet and Lancre replacing priests as judges. He follows Lancre’s 1609 commission in the Basque country, with its corrupt young informer, its trial of priests and the Logrono auto-da-fé.",
    },
    {
      slug: "michelet-t13-c19", abbr: "Mich. XIII.19", title: "Les couvents — La sorcellerie dans les couvents — Le prince des magiciens", english: "The Convents — Sorcery in the Convents — The Prince of the Magicians",
      group: chaptersXIII, pages: "chapitre XIX, pp. 254–279",
      summary: "The Parlement of Provence tears open the secret life of the convents in the case of Gauffridi, the Marseilles priest who ruined the child Madeleine de la Palud. Michelet follows the possessed Ursulines Louise and Madeleine, the Dominican inquisitor Michaëlis and the Capuchins to the pyre of April 1611.",
    },
    {
      slug: "michelet-t13-c20", abbr: "Mich. XIII.20", title: "Luynes et le P. Arnoux — Persécution des protestants", english: "Luynes and Father Arnoux — Persecution of the Protestants",
      group: chaptersXIII, pages: "chapitre XX, pp. 280–297",
      summary: "Michelet turns from the convents to the Jesuit machine that moves opinion, and shows Luynes, as faithful to Spain as Concini, installing Father Arnoux as royal confessor. Through chicanery, abducted children and desecrated burials the Protestants are driven on, until the king crushes Béarn and Germany is left to Austria.",
    },
    {
      slug: "michelet-t13-c21", abbr: "Mich. XIII.21", title: "Richelieu et Bérulle", english: "Richelieu and Bérulle",
      group: chaptersXIII, pages: "chapitre XXI, pp. 298–317",
      summary: "Michelet paints Richelieu as a grey, sphinx-like figure of genius and deceit, and follows his rise through the queen mother, Luynes and the Oratorian Bérulle to the cardinal’s hat. La Vieuville’s anti-Spanish turn leads Richelieu to confront the pope over the Valtelline, where d’Estrées drives the papal troops out in 1624.",
    },
    {
      slug: "michelet-t13-c22", abbr: "Mich. XIII.22", title: "L’Europe en décomposition — Richelieu forcé de rétrograder", english: "Europe in Decomposition — Richelieu Forced to Retreat",
      group: chaptersXIII, pages: "chapitre XXII, pp. 318–337",
      summary: "Richelieu sees the emptiness of Rome and the decay of Holland and England, yet the English marriage and Buckingham’s follies tie his hands. He faces the legate Barberini, wins the Notables, and is finally forced to accept the Fargis treaty that Bérulle’s party and the queen mother contrived.",
    },
    {
      slug: "michelet-t13-c23", abbr: "Mich. XIII.23", title: "Ligue des reines contre Richelieu — Complot de Chalais", english: "League of the Queens against Richelieu — Chalais Plot",
      group: chaptersXIII, pages: "chapitre XXIII, pp. 338–352",
      summary: "Isolated after his treacherous peace, Richelieu faces a league of queens and the Chalais conspiracy to murder him, while Henrietta’s quarrel with Charles I threatens war with England. Michelet shows how the Notables’ comedy forces the burden of arming France onto the poor and spares the privileged.",
    },
    {
      slug: "michelet-t13-c24", abbr: "Mich. XIII.24", title: "Siége de la Rochelle", english: "The Siege of La Rochelle",
      group: chaptersXIII, pages: "chapitre XXIV, pp. 353–376",
      summary: "Buckingham’s half-hearted English landing on the island of Ré fails, and the Huguenot town, abandoned by its protector, starves for a year behind Guiton’s dagger while Richelieu closes the sea with a mole. Michelet mourns the destruction of France’s best sailors and contrasts her misery with free, prosperous Holland.",
    },
    {
      slug: "michelet-t13-appendix", abbr: "Mich. XIII Notes", title: "Notes", english: "Notes",
      group: notesXIII, pages: "pp. 377–385",
      summary: "Michelet’s four closing notes. He explains the sense of the volume and defends his contradictory portrait of Henry IV, then assesses Poirson’s history of the reign and the sources, and argues from Sully and the d’Escoman deposition that Henry IV’s court conspired his death.",
    },
    {
      slug: "michelet-t13-contents", abbr: "Mich. XIII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXIII, pages: "pp. 387 ff.", level: "Row",
      summary: "The detailed contents of the volume, chapters I–XXIV and the four closing notes, in print order, with the original page references and the printer’s colophon. Each chapter is listed with its dated title and the successive headings of its argument.",
    },
  ],
  14: [
    {
      slug: "michelet-t14-front", abbr: "Mich. XIV Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXIV, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the fourteenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t14-preface", abbr: "Mich. XIV Préf.", title: "Préface", english: "Preface",
      group: frontXIV, pages: "pp. I–VI",
      summary: "Michelet presents the two pure lights of the thirty hard years of this volume, Galileo and Gustavus Adolphus. He sets out what makes each a complete hero, the one in science and the other in war, and notes that great captains bowed to the Swede’s memory.",
    },
    {
      slug: "michelet-t14-c1", abbr: "Mich. XIV.1", title: "La guerre de Trente ans — Les marchés d’hommes — La bonne aventure", english: "The Thirty Years’ War — The Markets of Men — Luck of the Draw",
      group: chaptersXIV, pages: "chapitre I, pp. 1–12",
      summary: "Michelet opens the Thirty Years’ War as a barbarous age ruled by the soldier, surveying the four markets where men sold themselves, above all Waldstein’s vast one in Germany. He makes gambling and the lottery the idol of the age, from Waldstein and Tilly to Richelieu’s own risky play.",
    },
    {
      slug: "michelet-t14-c2", abbr: "Mich. XIV.2", title: "La situation de Richelieu", english: "Richelieu’s Situation",
      group: chaptersXIV, pages: "chapitre II, pp. 13–27",
      summary: "Michelet shows Richelieu after La Rochelle, sick, hated and short of money, ruling a sick king and planning a Gallican reform to give the State a share of the Church’s property. He traces the Jesuits’ and monks’ rallying to the cardinal, including Father Joseph’s spies and Campanella, and judges that France cannot save Mantua.",
    },
    {
      slug: "michelet-t14-c3", abbr: "Mich. XIV.3", title: "La France ne peut sauver Mantoue", english: "France Cannot Save Mantua",
      group: chaptersXIV, pages: "chapitre III, pp. 28–41",
      summary: "Michelet follows the Mantuan succession crisis as Spain, the emperor and the two queens of France undermine Richelieu’s Italian campaigns, while Waldstein’s swollen armies press on. He ends with the imperial sack of Mantua in July 1630, a horror worked on a prostrate and plague-stricken people.",
    },
    {
      slug: "michelet-t14-c4", abbr: "Mich. XIV.4", title: "Lutte de Richelieu contre les deux reines", english: "Struggle of Richelieu against the Two Queens",
      group: chaptersXIV, pages: "chapitre IV, pp. 42–60",
      summary: "With Louis XIII dying at Lyons, the two queens, Monsieur and the court plot to be rid of Richelieu, steered by the Fargis and the physician Vaultier. The king’s sudden recovery saves the minister, but Father Joseph’s treaty at Ratisbon and Mazarin’s theatrical ruse at Casal undo his Italian campaign.",
    },
    {
      slug: "michelet-t14-c5", abbr: "Mich. XIV.5", title: "Journée des dupes — Victoire de Richelieu sur les reines et Monsieur", english: "Day of the Dupes — Richelieu’s Victory over the Queens and Monsieur",
      group: chaptersXIV, pages: "chapitre V, pp. 61–77",
      summary: "After the king’s recovery, Vaultier and the queens set the young Mademoiselle de Hautefort before Louis XIII, and Richelieu survives the Day of the Dupes. He then exposes the plot through Senelle’s seized letters, binds the king to himself with Father Joseph’s Capuchins, and drives Monsieur and the queen mother abroad.",
    },
    {
      slug: "michelet-t14-c6", abbr: "Mich. XIV.6", title: "Gustave-Adolphe", english: "Gustavus Adolphus",
      group: chaptersXIV, pages: "chapitre VI, pp. 78–94",
      summary: "Surveying three barren years, Michelet finds an age without joy and sets against it two gay men, Galileo and Gustavus Adolphus, then portrays the Swedish king and his new infantry tactics. Gustavus crosses into Germany in 1630, signs Richelieu’s meagre subsidy treaty, and wins at Leipzig after Tilly’s sack of Magdeburg.",
    },
    {
      slug: "michelet-t14-c7", abbr: "Mich. XIV.7", title: "Comment Richelieu profita des victoires de Gustave", english: "How Richelieu Profited by the Victories of Gustavus",
      group: chaptersXIV, pages: "chapitre VII, pp. 95–114",
      summary: "Richelieu hems in Gustavus Adolphus while he seizes Lorraine piece by piece, and crushes the plots of Gaston and Montmorency by sending Montmorency to the scaffold. Then, at Bordeaux, he falls gravely ill, while the queen’s court dances at La Rochelle until news comes that Gustavus is dead.",
    },
    {
      slug: "michelet-t14-c8", abbr: "Mich. XIV.8", title: "Richelieu, chef des protestants — Ses revers — La France envahie", english: "Richelieu, Chief of the Protestants — His Reverses — France Invaded",
      group: chaptersXIV, pages: "chapitre VIII, pp. 115–136",
      summary: "Michelet mourns Gustavus Adolphus, judges Richelieu’s balance of power a blunder, and shows him driven to lead the Protestant cause and declare war on Spain. After a ridiculous first campaign, the invasion of 1636 brings the enemy to Corbie and within reach of Paris, until plunderers withdraw and the nation rescues the government.",
    },
    {
      slug: "michelet-t14-c9", abbr: "Mich. XIV.9", title: "La trilogie diabolique sous Louis XIII — Les religieuses de Loudun", english: "The Diabolical Trilogy under Louis XIII — The Nuns of Loudun",
      group: chaptersXIV, pages: "chapitre IX, pp. 137–159",
      summary: "Michelet explains why Father Joseph’s hunt for a great heresy ends in silence, and how the cloister, the casuists and the Quietists made confessors masters of nuns. He then follows the Ursulines’ possession and the trial of Urbain Grandier, destroyed by jealous rivals, to his burning in 1634.",
    },
    {
      slug: "michelet-t14-c10", abbr: "Mich. XIV.10", title: "Les Carmélites — Succès du Cid", english: "The Carmelites — Success of the Cid",
      group: chaptersXIV, pages: "chapitre X, pp. 160–172",
      summary: "The Carmelite convent in the rue Saint-Jacques is the centre of Spanish intrigue around the queen, while Richelieu tries to rule the world of letters. Corneille’s Cid, glorifying the duel and Spain, triumphs even at the cardinal’s own house, and Richelieu answers with the Academy, yet he is beaten by the public.",
    },
    {
      slug: "michelet-t14-c11", abbr: "Mich. XIV.11", title: "Danger de la reine", english: "Danger of the Queen",
      group: chaptersXIV, pages: "chapitre XI, pp. 173–179",
      summary: "Anne of Austria, plump, credulous and in correspondence with Spain, is caught up in a court cabal to replace Mademoiselle de Hautefort by Lafayette in the king’s heart and to bring down Richelieu. When her letters are seized she humbles herself before the cardinal, and the cabal collapses in December.",
    },
    {
      slug: "michelet-t14-c12", abbr: "Mich. XIV.12", title: "La naissance de Louis XIV", english: "The Birth of Louis XIV",
      group: chaptersXIV, pages: "chapitre XII, pp. 180–189",
      summary: "Michelet examines the obscure origins of the miraculous Dauphin, reckoning the conception to the night of 9 December 1637 after the queen’s humiliations and Lafayette’s plea to the king. The court embraces the miracle, Gaston is silenced, and the king shows only cold indifference at the birth.",
    },
    {
      slug: "michelet-t14-c13", abbr: "Mich. XIV.13", title: "Misère — Révoltes — La question des biens du clergé", english: "Misery — Revolts — The Question of the Clergy’s Property",
      group: chaptersXIV, pages: "chapitre XIII, pp. 190–202",
      summary: "With the birth of an heir, Gaston loses the throne and Richelieu faces a Spanish regency, while Father Joseph dies and Mazarin rises. Michelet shows the kingdom sinking into tax misery and revolt, and Richelieu’s attack on the clergy’s wealth ending in a small payment.",
    },
    {
      slug: "michelet-t14-c14", abbr: "Mich. XIV.14", title: "Richelieu relevé par les révolutions étrangères — Les favoris, Mazarin, Cinq-Mars", english: "Richelieu Restored by Foreign Revolutions — The Favourites, Mazarin, Cinq-Mars",
      group: chaptersXIV, pages: "chapitre XIV, pp. 203–220",
      summary: "Revolts in England, Catalonia and Portugal rescue Richelieu from failure, and he plants two new creatures at court: Mazarin, soon the queen’s lover, and the young Cinq-Mars, set to amuse the king. Michelet ridicules the king’s infatuation and follows the league of Soissons and Bouillon, ended by Soissons’s death.",
    },
    {
      slug: "michelet-t14-c15", abbr: "Mich. XIV.15", title: "Conspiration de Cinq-Mars et de Thou", english: "Conspiracy of Cinq-Mars and de Thou",
      group: chaptersXIV, pages: "chapitre XV, pp. 221–232",
      summary: "With the king and the cardinal both dying, Gaston’s men, Bouillon, Cinq-Mars and the honest, lovelorn de Thou weave a plot with Spain, while the queen, probably advised by Mazarin, betrays it to Richelieu. Gaston buys his safety by confessing everything, and Cinq-Mars and de Thou die at Lyons.",
    },
    {
      slug: "michelet-t14-c16", abbr: "Mich. XIV.16", title: "Isolement et mort de Richelieu — Mort de Louis XIII", english: "Isolation and Death of Richelieu — Death of Louis XIII",
      group: chaptersXIV, pages: "chapitre XVI, pp. 233–245",
      summary: "Dying at enmity with the king, Richelieu is served only by Chavigny, Dunoyer and the doubtful Mazarin, and humbles the sinister young Enghien, future Condé. Michelet weighs his character and legacy, then shows Louis XIII, who hated him, obeying him to the letter after his death yet losing the regency to the queen’s rising tide.",
    },
    {
      slug: "michelet-t14-c17", abbr: "Mich. XIV.17", title: "Louis XIV — Enghien — Bataille de Rocroy", english: "Louis XIV — Enghien — Battle of Rocroy",
      group: chaptersXIV, pages: "chapitre XVII, pp. 246–254",
      summary: "Anne of Austria opens her regency amid popular adoration, and Michelet shows how the Condés turn Rocroy into the brilliant preface of the new reign. He tells the battle through Gassion and Sirot, whose steadiness, not Enghien’s alone, wins the day, and he praises the lasting strength of the French infantry.",
    },
    {
      slug: "michelet-t14-c18", abbr: "Mich. XIV.18", title: "L’avénement de Mazarin", english: "The Accession of Mazarin",
      group: chaptersXIV, pages: "chapitre XVIII, pp. 255–261",
      summary: "Mazarin slips into power through the queen’s indolence and the Condés’ protection, ungrateful to every patron and rid of every rival. Michelet follows him as he sets aside Châteauneuf and Chavigny, makes an Italian comptroller of finances, and breaks the queen’s friends, Beaufort and the Importants, until he rules her like a husband.",
    },
    {
      slug: "michelet-t14-c19", abbr: "Mich. XIV.19", title: "Gloire et victoire — Traité de Westphalie", english: "Glory and Victory — Treaty of Westphalia",
      group: chaptersXIV, pages: "chapitre XIX, pp. 263–274",
      summary: "Mazarin feeds France on yearly victories, Condé’s bloody summer battles at Fribourg, Nordlingen and Lens, while the finances are ruined. Michelet contrasts Condé with Mercy and Turenne, mocks Mazarin’s war on the pope and Condé’s failure at Lérida, notes the delays of the Westphalian peace, and shows Condé’s rage helping to bring on the Fronde.",
    },
    {
      slug: "michelet-t14-c20", abbr: "Mich. XIV.20", title: "Le jansénisme — La Fronde", english: "Jansenism — The Fronde",
      group: chaptersXIV, pages: "chapitre XX, pp. 275–284",
      summary: "Michelet paints Mazarin’s France as a ruined palace, tells of the young king’s neglected education, then presents the Fronde as a moral revolution of honest men led by Broussel and the Parlement. He traces the rise of Port-Royal and the taxes on houses and provisions that drive the sovereign companies to unite.",
    },
    {
      slug: "michelet-t14-c21", abbr: "Mich. XIV.21", title: "Le premier âge de la Fronde — Les barricades — La cour, appuyée sur la Fronde, emprisonne Condé", english: "The First Age of the Fronde — The Barricades — The Court, Supported by the Fronde, Imprisons Condé",
      group: chaptersXIV, pages: "chapitre XXI, pp. 285–303",
      summary: "Broussel’s arrest raises Paris, which throws up twelve hundred barricades while Retz schemes; the queen yields, then flees with the king and besieges the city, while the Parlement and the Hôtel de Ville dither. Michelet follows Condé’s insolence and Mazarin’s nieces until the queen, allied with the Fronde, has the three princes arrested.",
    },
    {
      slug: "michelet-t14-c22", abbr: "Mich. XIV.22", title: "Second âge de la Fronde — La cour, appuyée par la Fronde, chasse Condé", english: "Second Age of the Fronde — The Court, Supported by the Fronde, Drives Out Condé",
      group: chaptersXIV, pages: "chapitre XXII, pp. 304–316",
      summary: "With Condé in prison, the women take over the war: Madame de Chevreuse, Madame de Longueville and Condé’s young wife, whom Lenet carries to Bordeaux. Mazarin flees Paris, the old and new Frondes join in a monstrous union, and Condé’s brutality splits them again, so the court, helped by the Fronde, drives Condé out and has Mazarin banished on paper.",
    },
    {
      slug: "michelet-t14-c23", abbr: "Mich. XIV.23", title: "Fin de la Fronde — Combat du faubourg Saint-Antoine", english: "End of the Fronde — Battle of the Faubourg Saint-Antoine",
      group: chaptersXIV, pages: "chapitre XXIII, pp. 317–331",
      summary: "Michelet sets the jests of the Fronde beside the famine and rape that ravaged Champagne and Lorraine. Mazarin returns with an army, Mademoiselle de Montpensier dreams of marrying the boy king, and Condé, cornered at the faubourg Saint-Antoine, is saved when the Bastille fires its cannon.",
    },
    {
      slug: "michelet-t14-c24", abbr: "Mich. XIV.24", title: "Fin de la Fronde — Le terrorisme de Condé — Massacre de l’Hôtel-de-Ville", english: "End of the Fronde — The Terrorism of Condé — Massacre at the Hôtel de Ville",
      group: chaptersXIV, pages: "chapitre XXIV, pp. 332–347",
      summary: "Condé enters Paris, and on 4 July his disguised soldiers butcher the Frondeur assembly at the Hôtel de Ville while he sits whistling; the horror turns the city against him and he leaves. Michelet then asks what the Fronde leaves behind: a free, mocking spirit that soon fades into Scarron’s laughter and the court’s ballets.",
    },
    {
      slug: "michelet-t14-c25", abbr: "Mich. XIV.25", title: "Turenne relève Mazarin — Règne de Mazarin", english: "Turenne Restores Mazarin — Reign of Mazarin",
      group: chaptersXIV, pages: "chapitre XXV, pp. 348–360",
      summary: "Michelet credits Turenne’s firmness with bringing the court back to Paris in October 1652 and Mazarin soon after, and portrays him as a cold, thrifty, prosaic soldier whose art is technique without passion. He follows the campaigns against Condé and the Spaniards, and sets beside them the cannibal misery of the countryside.",
    },
    {
      slug: "michelet-t14-c26", abbr: "Mich. XIV.26", title: "Paix universelle — Triomphe et mort de Mazarin", english: "Universal Peace — Triumph and Death of Mazarin",
      group: chaptersXIV, pages: "chapitre XXVI, pp. 361–378",
      summary: "Michelet exposes Mazarin as a gambler and speculator who sacrifices France to his nieces’ marriages, his fortune and a shabby diplomacy, from the Cromwell treaty to the Peace of the Pyrenees and his death in 1661. He closes on the hollow peace, the dancing beggars of Louis XIV’s France and the new French language, born of the Fronde, that dissolves everything.",
    },
    {
      slug: "michelet-t14-contents", abbr: "Mich. XIV Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXIV, pages: "pp. 379 ff.", level: "Row",
      summary: "The detailed contents of the volume, the preface and chapters I–XXVI, in print order, with the original page references. Each chapter is listed with its dated title and the successive headings of its argument, from the Thirty Years’ War to the new French language.",
    },
  ],
  15: [
    {
      slug: "michelet-t15-front", abbr: "Mich. XV Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXV, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the fifteenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t15-preface", abbr: "Mich. XV Préf.", title: "Préface", english: "Preface",
      group: frontXV, pages: "pp. I–XX",
      summary: "Michelet explains how he compresses the years 1661–1690 into one volume, why contemporaries mislead the historian, and what the administrative correspondence shows of the living hand behind the great machine of government. He argues that the Revocation of the Edict of Nantes dominates the century and that Louis XIV buries a world rather than opening one.",
    },
    {
      slug: "michelet-t15-c1", abbr: "Mich. XV.1", title: "Le roi et l'Europe — Fouquet — Colbert", english: "The King and Europe — Fouquet — Colbert",
      group: chaptersXV, pages: "chapitre I, pp. 21–28",
      summary: "Louis XIV begins his personal reign in 1661, confident in his divinity and ignorant of obstacles, with a first blow against the Protestants. While Colbert prepares Fouquet’s fall, Michelet surveys an exhausted Europe in which no power can resist the young king.",
    },
    {
      slug: "michelet-t15-c2", abbr: "Mich. XV.2", title: "Madame — Chute de Fouquet — La Vallière", english: "Madame — Fall of Fouquet — La Vallière",
      group: chaptersXV, pages: "chapitre II, pp. 29–44",
      summary: "Michelet draws Henrietta of England, a frail and gentle princess married to the effeminate Monsieur, and shows how the king’s attachment to her leads, through La Vallière, to the festival of Vaux. Fouquet is arrested, tried and imprisoned at Pignerol while Colbert launches his chamber of justice against the financiers.",
    },
    {
      slug: "michelet-t15-c3", abbr: "Mich. XV.3", title: "Le complot contre Madame — Morin brûlé vif", english: "The Plot against Madame — Morin Burned Alive",
      group: chaptersXV, pages: "chapitre III, pp. 45–62",
      summary: "The devout party, led by the salons of the great ladies and the director Desmarets, destroys the harmless visionary Simon Morin at the stake while the king, ill and unwarned, does nothing to prevent it. At court Vardes and Olympe Mancini entrap Madame, the one person who might have restrained the king, with her own indiscreet letters.",
    },
    {
      slug: "michelet-t15-c4", abbr: "Mich. XV.4", title: "Molière et Madame", english: "Molière and Madame",
      group: chaptersXV, pages: "chapitre IV, pp. 63–75",
      summary: "Cured of his illness, the king shields Molière from the devout and the marquises, and Michelet traces the playwright’s troubled marriage and the origins of Tartuffe. Vardes keeps plotting to ruin Madame, who survives them, while Molière stakes everything on Don Juan in February 1665.",
    },
    {
      slug: "michelet-t15-c5", abbr: "Mich. XV.5", title: "Molière et Colbert — Don Juan — Les Grands jours", english: "Molière and Colbert — Don Juan — The Grands Jours",
      group: chaptersXV, pages: "chapitre V, pp. 76–87",
      summary: "Michelet reads Molière in his portrait and in Don Juan, whose stone Commander strikes Vardes down, and turns to Colbert’s finances and his campaign against the provincial tyrants. The Grands Jours of Auvergne end in gallantry and leniency, while the intendants and the navy’s hunger for galley slaves reveal the limits of his reforms.",
    },
    {
      slug: "michelet-t15-c6", abbr: "Mich. XV.6", title: "Le Misanthrope — Le roi défie l’Europe, attaque l’Europe", english: "The Misanthrope — The King Defies Europe, Attacks Europe",
      group: chaptersXV, pages: "chapitre VI, pp. 88–102",
      summary: "Colbert gives ground to the clergy and the persecution of the Protestants while Molière stages the Misanthrope against the court. Michelet traces Louis XIV’s double-dealing toward Spain, England and Holland, and the ruse by which he prepares the invasion of the Low Countries.",
    },
    {
      slug: "michelet-t15-c7", abbr: "Mich. XV.7", title: "La conquête de la Flandre — Montespan — Amphytrion", english: "The Conquest of Flanders — Montespan — Amphitryon",
      group: chaptersXV, pages: "chapitre VII, pp. 103–116",
      summary: "The campaign of 1667 is a court outing while Ruyter burns English ships in the Thames. Michelet tells how Madame de Montespan, helped by Lauzun, wins the king at Compiègne, and how Molière’s Amphitryon stages the humiliation of La Vallière, Montausier and the whole court.",
    },
    {
      slug: "michelet-t15-c8", abbr: "Mich. XV.8", title: "Grandeur du roi — Créations de Colbert — Le roi arrêté par la Hollande", english: "Greatness of the King — Creations of Colbert — The King Stopped by Holland",
      group: chaptersXV, pages: "chapitre VIII, pp. 117–124",
      summary: "Condé’s ruse and a bought abbé open the way to the lightning conquest of the Franche-Comté in fourteen days. Michelet surveys Colbert’s laws, navy and manufactures and the king’s dreams of universal empire, until the Triple Alliance forces the peace of Aix-la-Chapelle.",
    },
    {
      slug: "michelet-t15-c9", abbr: "Mich. XV.9", title: "La débâcle des mœurs publiques — Dépopulation de l’Europe méridionale", english: "The Collapse of Public Morals — Depopulation of Southern Europe",
      group: chaptersXV, pages: "chapitre IX, pp. 125–135",
      summary: "Michelet argues that Colbert’s labour could not outlast a France turned to idleness and sterility, and he looks at depopulated Spain and Turkey, and at the casuists’ accommodation of Poland and Italy. He closes on the court’s shameless triumph of Amphitryon and Molière’s hidden suffering.",
    },
    {
      slug: "michelet-t15-c10", abbr: "Mich. XV.10", title: "Mort de Madame", english: "Death of Madame",
      group: chaptersXV, pages: "chapitre X, pp. 136–150",
      summary: "Henrietta of England, caught between a brutal court, her husband’s favourite the chevalier de Lorraine and Louis XIV’s demands, negotiates the secret alliance with her brother Charles II. Michelet follows her to Saint-Cloud, where she dies of poison in 1670, and sees the poisoners rewarded.",
    },
    {
      slug: "michelet-t15-c11", abbr: "Mich. XV.11", title: "Préludes de la guerre de Hollande", english: "Preludes to the War of Holland",
      group: chaptersXV, pages: "chapitre XI, pp. 151–158",
      summary: "Michelet argues that the coming war is above all a war of religion, driven by Louis XIV’s confessors and the devout party. He traces the diplomacy that buys the German princes and Sweden, the lulling of the French Protestants, the fate of Marsilly and Leibnitz’s vain plan for Egypt.",
    },
    {
      slug: "michelet-t15-c12", abbr: "Mich. XV.12", title: "Guerre de Hollande", english: "War of Holland",
      group: chaptersXV, pages: "chapitre XII, pp. 159–175",
      summary: "Michelet portrays Holland as a free France of thought and domestic peace, undermined by the House of Orange and its Orangist rabble. He follows the French invasion of 1672, the folly of Louvois that saves Amsterdam, the demands of the king and the opening of the sluices.",
    },
    {
      slug: "michelet-t15-c13", abbr: "Mich. XV.13", title: "Guillaume — Mort des de Witt — L’Allemagne et l’Angleterre contre la France", english: "William — Death of the De Witts — Germany and England against France",
      group: chaptersXV, pages: "chapitre XIII, pp. 176–186",
      summary: "Germany stirs, and William of Orange, proclaimed stadtholder, lets the Orangist mob murder the brothers de Witt. Michelet then shows Turenne and Luxembourg ravaging Westphalia and Utrecht, Colbert crushed by the war’s costs, and England answering Charles II’s treason with the Test oath.",
    },
    {
      slug: "michelet-t15-c14", abbr: "Mich. XV.14", title: "L’Autriche et l’Espagne défendent les protestants — Mort de Turenne", english: "Austria and Spain Defend the Protestants — Death of Turenne",
      group: chaptersXV, pages: "chapitre XIV, pp. 187–203",
      summary: "Michelet judges Louis XIV’s diplomacy not skilful but blind, since it turns Holland, England and the Empire against him, and Austria and Spain end by defending the Protestants. Seneffe, Vauban’s bombardments, Turenne’s devastation of the Palatinate, his Alsace campaign and his death follow, until the king declines to attack Orange at Bouchain.",
    },
    {
      slug: "michelet-t15-c15", abbr: "Mich. XV.15", title: "Le Sacré-Cœur — Traité de Nimègue", english: "The Sacred Heart — Treaty of Nijmegen",
      group: chaptersXV, pages: "chapitre XV, pp. 204–218",
      summary: "Weary of Madame de Montespan and ailing in body, the king drifts towards devotion under Madame Scarron and the Jesuits, who exploit Marie Alacoque’s visions of the Sacred Heart. Abroad, the Treaty of Nijmegen crowns his campaigns but betrays Hungary and Messina and sacrifices Colbert’s commercial policy.",
    },
    {
      slug: "michelet-t15-c16", abbr: "Mich. XV.16", title: "Les mœurs — Quiétisme et poison — La Brinvilliers — La Voisin", english: "Manners — Quietism and Poison — The Brinvilliers — La Voisin",
      group: chaptersXV, pages: "chapitre XVI, pp. 219–236",
      summary: "Michelet turns from the harmony of the Grand Siècle to the discord of the Brinvilliers affair, in which the rich financier Penautier escapes and the Chamber of the Arsenal buries the poison scandals touching the court. He sees the Church shielding its own priests, and England rightly fearing a Jesuit plot.",
    },
    {
      slug: "michelet-t15-c17", abbr: "Mich. XV.17", title: "Conquêtes en pleine paix — Fontanges — Assemblée du clergé", english: "Conquests in Full Peace — Fontanges — Assembly of the Clergy",
      group: chaptersXV, pages: "chapitre XVII, pp. 237–247",
      summary: "Louis XIV, rejuvenated after Nijmegen, builds and annexes in peacetime, takes up the foolish Fontanges, then falls under Madame de Maintenon’s sway as the first dragonnades begin. Michelet follows the clash with Innocent XI and Bossuet’s Gallican articles, and closes with the Jesuit gossip about Bossuet and Mademoiselle de Mauléon.",
    },
    {
      slug: "michelet-t15-c18", abbr: "Mich. XV.18", title: "Madame de Maintenon — Exécution militaire sur les protestants — Mort de Colbert", english: "Madame de Maintenon — Military Execution on the Protestants — Death of Colbert",
      group: chaptersXV, pages: "chapitre XVIII, pp. 248–260",
      summary: "The queen dies in 1683, Madame de Maintenon takes her place beside the king, and Noailles and Louvois turn the dragonnades on the South. Michelet describes Colbert’s death, hated and defeated, and weighs the ministry, the navy, the manufactures and the financiers who overwhelmed him.",
    },
    {
      slug: "michelet-t15-c19", abbr: "Mich. XV.19", title: "Mariage du roi et révocation de l’édit de Nantes", english: "Marriage of the King and Revocation of the Edict of Nantes",
      group: chaptersXV, pages: "chapitre XIX, pp. 261–275",
      summary: "Michelet asks who persecutes whom, then shows what the Revocation offered: the nobles’ ruin, confiscated Protestant property and the king’s failing health. Madame de Maintenon pays the Jesuits’ price, the bombardments of Brussels, Genoa and Algiers show his temper, and a secret marriage follows in the autumn of 1685.",
    },
    {
      slug: "michelet-t15-c20", abbr: "Mich. XV.20", title: "Suite — Les dragonnades", english: "Continued — The Dragonnades",
      group: chaptersXV, pages: "chapitre XX, pp. 276–288",
      summary: "The Revocation takes the Protestants by surprise, rooted as they are to their homes and slow to emigrate. Michelet describes the billeted dragoons’ tortures and outrages, the Protestant woman and her children, the callousness of the intendants, and the ordeal of Madame Pechels at Montauban.",
    },
    {
      slug: "michelet-t15-c21", abbr: "Mich. XV.21", title: "Hôpitaux, prisons, galères", english: "Hospitals, Prisons, Galleys",
      group: chaptersXV, pages: "chapitre XXI, pp. 289–302",
      summary: "Michelet describes the filth and terror of the hospitals and prisons of Louis XIV, and the monstrous Guichard, called d’Hérapine, whom the bishop Cosnac sets over the hospital of Valence. He then turns to the galleys, drawing on Bion and Marteilhe, and ends with the Lazarists’ tortures and the serene sufferers of Puget’s sculpture.",
    },
    {
      slug: "michelet-t15-c22", abbr: "Mich. XV.22", title: "Prisons de femmes et d’enfants — Les Repenties — Les Nouvelles catholiques", english: "Prisons for Women and Children — The Repenties — The New Catholics",
      group: chaptersXV, pages: "chapitre XXII, pp. 303–317",
      summary: "Michelet follows the Protestant women into convents, citadels and the General Hospital, and the children seized from their parents under the decree of December 1685, some of whom resist for years. He then turns to the convent of the New Catholics in Paris, whose young superior Fénelon, a gentle and subtle mystic, softens the girls’ resistance.",
    },
    {
      slug: "michelet-t15-c23", abbr: "Mich. XV.23", title: "La fuite — L’hospitalité de l’Europe", english: "The Flight — The Hospitality of Europe",
      group: chaptersXV, pages: "chapitre XXIII, pp. 318–329",
      summary: "Michelet tells of the Protestants’ perilous flight, in disguise, in casks and in open boats, through the Ardennes and the Jura and over the sea, despite the laws that send fugitives and their guides to the galleys. He praises the welcome of Geneva, Germany, England and above all Holland, ending with the pastor Léger and the widow who offers him her hand.",
    },
    {
      slug: "michelet-t15-c24", abbr: "Mich. XV.24", title: "Massacre des Vaudois — Les voix d’en haut — Assemblées du désert", english: "Massacre of the Waldensians — The Voices from on High — Assemblies of the Desert",
      group: chaptersXV, pages: "chapitre XXIV, pp. 330–345",
      summary: "While Bossuet hails the king as a new Constantine and Louis XIV is raised in bronze at the place des Victoires, Louvois sends troops into the Waldensian valleys, and Michelet recounts the atrocities in detail. Back in France the forbidden Reformed hear psalms in the night air, then gather in the open, and Jurieu’s prophetic book announces the end of Antichrist.",
    },
    {
      slug: "michelet-t15-c25", abbr: "Mich. XV.25", title: "Tension excessive de la situation — Le roi opéré — La détente — Les suspects", english: "Excessive Strain of the Situation — The King Operated On — The Relaxation — The Suspects",
      group: chaptersXV, pages: "chapitre XXV, pp. 346–354",
      summary: "As the king awaits his operation, Louvois pushes on the Rhine while the Revocation turns from fury into plunder, and the corpses of relapsed Protestants are dragged on hurdles. After the operation the persecution slackens, courtiers seize the fugitives’ property, the frontiers close again, and the poor who cannot leave endure a century of suspicion.",
    },
    {
      slug: "michelet-t15-c26", abbr: "Mich. XV.26", title: "Les petits prophètes", english: "The Little Prophets",
      group: chaptersXV, pages: "chapitre XXVI, pp. 355–366",
      summary: "Michelet describes the epidemic of ecstasy and prophecy among the Protestants of southern France, born of despair under Basville, the Capuchin missions and the archpriest du Chayla. He follows the girl prophet Ysabeau, then Jurieu’s quarrel with Bossuet over the right of resistance, and the refugees’ share in William’s expedition.",
    },
    {
      slug: "michelet-t15-c27", abbr: "Mich. XV.27", title: "Révolution d’Angleterre", english: "Revolution in England",
      group: chaptersXV, pages: "chapitre XXVII, pp. 367–378",
      summary: "Michelet traces how James II’s policy of indulgence and the Dutch grievances against Louis XIV make William’s expedition possible, while the king’s quarrel with Innocent XI and the Rhine campaign leave England unguarded. He credits the French Huguenots in William’s army, and the flight of James and the contract of 1688 end divine right.",
    },
    {
      slug: "michelet-t15-c28", abbr: "Mich. XV.28", title: "Esther — Le Palatinat — Les Cévennes — Appel aux États généraux", english: "Esther — The Palatinate — The Cévennes — Appeal to the Estates General",
      group: chaptersXV, pages: "chapitre XXVIII, pp. 379–400",
      summary: "While Saint-Cyr plays Esther for the exiled James, Louvois obtains his orders to devastate the Palatinate and crush the Cévennes, where the desert assemblies are massacred. Michelet sets Jurieu’s argument for right and his Sighs against Bossuet, and laments that the refugees were squandered in William’s wars.",
    },
    {
      slug: "michelet-t15-appendix", abbr: "Mich. XV Notes", title: "Notes et éclaircissements", english: "Notes and Supplements",
      group: notesXV, pages: "pp. 401–421",
      summary: "Michelet’s four notes treat the court and Madame, the policy of Louis XIV’s reign, Jansenism and convent morals with the story of the nun of Louviers, and the Protestant sources of the Revocation. He judges the reign severely and vouches for the Protestant witnesses.",
    },
    {
      slug: "michelet-t15-contents", abbr: "Mich. XV Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXV, pages: "pp. 423 ff.", level: "Row",
      summary: "The detailed contents of the volume, the preface, chapters I–XXVIII and the four notes, in print order, with the original page references and the printer’s colophon. Each chapter is listed by its full rubric, with its dates where printed and the page on which it begins.",
    },
  ],
  16: [
    {
      slug: "michelet-t16-front", abbr: "Mich. XVI Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXVI, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the sixteenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t16-c1", abbr: "Mich. XVI.1", title: "Chute de Louvois — Cour de Saint-Germain", english: "Fall of Louvois — Court of Saint-Germain",
      group: chaptersXVI, pages: "chapitre I, pp. 1–10",
      summary: "With James II at Saint-Germain, Louvois, blamed for the disaster, is hated by the king and undermined by Madame de Maintenon. Michelet surveys the ruinous growth of Versailles and Marly and the devout exiled court, whose queen allies herself with Maintenon against the minister.",
    },
    {
      slug: "michelet-t16-c2", abbr: "Mich. XVI.2", title: "Chute de Louvois — Saint-Cyr", english: "Fall of Louvois — Saint-Cyr",
      group: chaptersXVI, pages: "chapitre II, pp. 11–22",
      summary: "Michelet traces Saint-Cyr from Madame de Maintenon’s early care of the royal children to the school for poor noble girls and the staging of Racine’s Esther. Behind the play’s fashion and fervour, it becomes a weapon against Louvois, yet when James II sails from Brest only Louvois has everything ready.",
    },
    {
      slug: "michelet-t16-c3", abbr: "Mich. XVI.3", title: "Madame Guyon", english: "Madame Guyon",
      group: chaptersXVI, pages: "chapitre III, pp. 23–36",
      summary: "Madame de Maintenon and a circle of pious dukes and duchesses work to make the king devout, but Michelet finds the court faded and awaiting a young soul. He tells the unhappy childhood, mystic raptures and wanderings of Madame Guyon, and her arrival at Saint-Cyr and meeting with Fénelon.",
    },
    {
      slug: "michelet-t16-c4", abbr: "Mich. XVI.4", title: "Madame de la Maisonfort — Athalie — Mort de Louvois", english: "Madame de La Maisonfort — Athalie — Death of Louvois",
      group: chaptersXVI, pages: "chapitre IV, pp. 37–61",
      summary: "Half drawn into the mysticism of Madame Guyon and the duchesses, Madame de Maintenon tightens her hold on the sensitive La Maisonfort at Saint-Cyr and has her steered to Fénelon, while Seignelay rages over the navy and Racine’s Athalie voices the court’s hopes. Louvois triumphs at Mons, takes up the Grandval plot against William and dies, leaving the king alone with the secrets of government.",
    },
    {
      slug: "michelet-t16-c5", abbr: "Mich. XVI.5", title: "Le désastre de la Hogue", english: "The Disaster of La Hogue",
      group: chaptersXVI, pages: "chapitre V, pp. 62–82",
      summary: "With Louvois dead, Louis XIV governs alone, and Pontchartrain’s bureaux starve and muddle the fleet while the court dreams of an easy English landing. Tourville, ordered to fight at all costs against a vastly superior force, loses his ships at La Hogue, an episode Michelet judges as fateful as the Armada.",
    },
    {
      slug: "michelet-t16-c6", abbr: "Mich. XVI.6", title: "Steinkerque — Saint-Cyr devient un monastère", english: "Steinkerque — Saint-Cyr Becomes a Monastery",
      group: chaptersXVI, pages: "chapitre VI, pp. 83–96",
      summary: "After the battle of Steinkerque sets a fashion at court, the war languishes and Versailles grows sombre. Madame de Maintenon, aided by Godet and a compliant Fénelon, breaks the resistance of La Maisonfort and forces the ladies of Saint-Cyr into the cloister, ending the age of Esther.",
    },
    {
      slug: "michelet-t16-c7", abbr: "Mich. XVI.7", title: "Neerwinde — Affaissement — Paix de Ryswick", english: "Neerwinde — Collapse — Peace of Ryswick",
      group: chaptersXVI, pages: "chapitre VII, pp. 97–116",
      summary: "The war grows crueller: Heidelberg is sacked, Neerwinde is won at heavy cost, and Jean Bart and the privateers ravage Dutch commerce. William takes Namur, England rallies to him after the failed assassination plot, and exhausted France must recognize him and sign the peace of Ryswick.",
    },
    {
      slug: "michelet-t16-c8", abbr: "Mich. XVI.8", title: "Misère — Dissolution — Libertins — Quiétistes — Essor du Sacré-Cœur", english: "Misery — Dissolution — Libertines — Quietists — Rise of the Sacred Heart",
      group: chaptersXVI, pages: "chapitre VIII, pp. 117–141",
      summary: "Michelet salutes Boisguilbert as the first voice of the Revolution, bolder than Vauban or Fénelon, then paints a court and a Church sunk in dissolution under an ageing Louis XIV. He follows the Quietist quarrel of Bossuet, Fénelon and Madame Guyon to its end and shows the carnal devotion of the Sacred Heart taking its place.",
    },
    {
      slug: "michelet-t16-c9", abbr: "Mich. XVI.9", title: "Ouverture de la succession d’Espagne", english: "Opening of the Spanish Succession",
      group: chaptersXVI, pages: "chapitre IX, pp. 142–160",
      summary: "Michelet shows dying Spain, bewitched by her own theology and tormented by the Inquisition, while the French and Austrian parties fight over the childless Charles II’s deathbed. He then follows Louis XIV’s fatal acceptance of the will, Madame de Maintenon’s surrender, and the blunders that bring England and Holland into the war.",
    },
    {
      slug: "michelet-t16-c10", abbr: "Mich. XVI.10", title: "Guerre de la succession d’Espagne", english: "War of the Spanish Succession",
      group: chaptersXVI, pages: "chapitre X, pp. 161–174",
      summary: "Michelet sets Marlborough and Prince Eugène against the feeble generals of Chamillart, and watches Villeroi captured at Cremona. At Madrid the child queen from Savoy and Madame des Ursins rule the pitiable Philip V, and Michelet denies that Spain rose again under the Bourbons.",
    },
    {
      slug: "michelet-t16-c11", abbr: "Mich. XVI.11", title: "Vendôme — Villars", english: "Vendôme — Villars",
      group: chaptersXVI, pages: "chapitre XI, pp. 175–186",
      summary: "Michelet shows women steering the war through court favour and the constant shuffling of Louis XIV’s generals, then contrasts Vendôme, the sleepy and corpulent grand seigneur, with the boastful, energetic Villars. Villars crosses the Rhine, wins Friedlingen, marches on Bavaria and wins at Hochstedt before being sent to the Cévennes.",
    },
    {
      slug: "michelet-t16-c12", abbr: "Mich. XVI.12", title: "Les Cévennes", english: "The Cévennes",
      group: chaptersXVI, pages: "chapitre XII, pp. 187–206",
      summary: "Michelet traces the Camisard rising to the persecution of Languedoc and the prophesying children. He follows Laporte, Séguier, Roland and Cavalier, the failure of English aid, and Basville’s destruction of villages, until Villars buys Cavalier with a false peace and leaves Roland to die.",
    },
    {
      slug: "michelet-t16-c13", abbr: "Mich. XVI.13", title: "Gouvernement des dames — Défaites de Blenheim, Ramillies, Turin", english: "Government of the Ladies — Defeats at Blenheim, Ramillies, Turin",
      group: chaptersXVI, pages: "chapitre XIII, pp. 207–227",
      summary: "Michelet traces the disasters of Blenheim, Ramillies and Turin to the bedchamber of Madame de Maintenon and to the young duchess of Burgundy, whose Italian pranks and intrigues he portrays. Court favourites like Villeroi and La Feuillade command the armies, and Versailles’s timid orders hand victory to Marlborough and Eugène.",
    },
    {
      slug: "michelet-t16-c14", abbr: "Mich. XVI.14", title: "Gouvernement des saints — Le ministère occulte — Le duc de Bourgogne", english: "Government of the Saints — The Hidden Ministry — The Duke of Burgundy",
      group: chaptersXVI, pages: "chapitre XIV, pp. 228–251",
      summary: "Humbled after Blenheim, Louis XIV leans on the devout circle of Beauvilliers and Chevreuse, Fénelon’s friends, who form a hidden ministry and favour the Jesuits. Michelet portrays Fénelon’s pupil, the duke of Burgundy, whose scruples and incapacity, given command in Flanders, bring defeat at Oudenarde and the loss of Lille.",
    },
    {
      slug: "michelet-t16-c15", abbr: "Mich. XVI.15", title: "Suite du gouvernement des saints — L’année 1709", english: "Continuation of the Government of the Saints — The Year 1709",
      group: chaptersXVI, pages: "chapitre XV, pp. 252–270",
      summary: "As the terrible winter of 1709 strikes a people already stripped by Desmarets’s finance, Louis XIV humbles himself before Heinsius, Eugène and Marlborough. Michelet shows the devout cabal of Beauvilliers, Chevreuse and Fénelon placing Father Tellier at the king’s ear, and treating the war as a matter of theology.",
    },
    {
      slug: "michelet-t16-c16", abbr: "Mich. XVI.16", title: "La reine Anne et Sarah Marlborough — Malplaquet", english: "Queen Anne and Sarah Marlborough — Malplaquet",
      group: chaptersXVI, pages: "chapitre XVI, pp. 271–294",
      summary: "While France starves in silence and her soldiers make the allies pay dearly at Malplaquet, Michelet shows Queen Anne, a weak and pitying woman, enslaved by Sarah Marlborough. The Dutch humiliation of France’s envoys at Gertruydemberg stirs English opinion, and the Tories, aided by Sacheverell, free the queen and make the peace.",
    },
    {
      slug: "michelet-t16-c17", abbr: "Mich. XVI.17", title: "Ruine de la noblesse — Ruine du clergé — Mort du duc de Bourgogne", english: "Ruin of the Nobility — Ruin of the Clergy — Death of the Duke of Burgundy",
      group: chaptersXVI, pages: "chapitre XVII, pp. 295–308",
      summary: "The Tenth lays bare the ruin of the nobility, while the destruction of Port-Royal and the bull Unigenitus, pressed by Tellier and Fénelon, dishonour the clergy. Michelet judges the dead duke of Burgundy with tenderness yet doubts his legend, and sees the king’s ordinance against dying Protestants as the duke’s funeral rite.",
    },
    {
      slug: "michelet-t16-c18", abbr: "Mich. XVI.18", title: "Le duc d’Orléans — Fin du règne", english: "The Duke of Orléans — End of the Reign",
      group: chaptersXVI, pages: "chapitre XVIII, pp. 309–328",
      summary: "Michelet draws the Regent as a gifted, weak and libertine child of the new century, slandered after the duke of Burgundy’s death, and traces the duchess of Berry’s disorders. Denain and the Peace of Utrecht bring relief, and the bull Unigenitus, with Tellier’s follies, kills the old regime’s religion in laughter.",
    },
    {
      slug: "michelet-t16-c19", abbr: "Mich. XVI.19", title: "Dernière année du roi", english: "Last Year of the King",
      group: chaptersXVI, pages: "chapitre XIX, pp. 329–347",
      summary: "Michelet describes the dying reign: Louis XIV, wearied and driven by Madame de Maintenon and Father Tellier, persecutes the Jansenists for the Bull Unigenitus, while Fénelon writes and schemes from Cambrai. As the king declines, the Jesuits and the duke of Maine prepare a will to seize the Regency, and d’Aguesseau defeats the king’s last attempt to bend the Parlement.",
    },
    {
      slug: "michelet-t16-c20", abbr: "Mich. XVI.20", title: "Mort du roi — Régence", english: "Death of the King — Regency",
      group: chaptersXVI, pages: "chapitre XX, pp. 348–369",
      summary: "Weighing the accounts of Saint-Simon, Dangeau and Lémontey, Michelet narrates Louis XIV’s last days: the codicil, the deathbed deceptions practised on Orléans, and the parade of the troops that shows the duke of Maine’s cowardice. At the Parlement, Orléans breaks the will, becomes Regent and frees the Jansenists.",
    },
    {
      slug: "michelet-t16-appendix", abbr: "Mich. XVI Notes", title: "Notes", english: "Notes",
      group: notesXVI, pages: "pp. 371–388",
      summary: "Michelet frames the volume as the dissolution that follows the mutilation of the Revocation, then appends seven notes on the king’s health, the two periods of the reign, 1709, Saint-Simon and Voltaire, the navy, and the corruption of the clergy. A closing note judges Louis XIV’s reign and its collapse in 1715.",
    },
    {
      slug: "michelet-t16-contents", abbr: "Mich. XVI Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXVI, pages: "pp. 389 ff.", level: "Row",
      summary: "The detailed contents of the volume, chapters I–XX and the closing notes, in print order, with the original page references and the printer’s colophon. Each chapter is listed with its dated title and the successive headings of its argument, and the notes with their own headings.",
    },
  ],
  17: [
    {
      slug: "michelet-t17-front", abbr: "Mich. XVII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXVII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the seventeenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t17-preface", abbr: "Mich. XVII Préf.", title: "Préface", english: "Preface",
      group: frontXVII, pages: "pp. I–XIV",
      summary: "Michelet calls the Regency a whole century in eight years, a revelation, a revolution and a creation, from which the new spirit of the eighteenth century is born against the seventeenth. He states the single principle of the volume, judges Saint-Simon, Lemontey and the economist historians, and defends his day-by-day method.",
    },
    {
      slug: "michelet-t17-c1", abbr: "Mich. XVII.1", title: "Trois mois de la Régence — Hostilité de l’Espagne", english: "Three Months of the Regency — Hostility of Spain",
      group: chaptersXVII, pages: "chapitre I, pp. 15–33",
      summary: "The Regent’s first acts after Louis XIV’s death are humane and reforming, and Michelet praises them, though the empty treasury, the fatal will and a threatened France weigh on the Regent. Philip V, ruled by his wife and Alberoni, turns Spain against the Regency and offers England concessions, leaving France isolated.",
    },
    {
      slug: "michelet-t17-c2", abbr: "Mich. XVII.2", title: "Grandeur de l’Angleterre — État incurable de la France", english: "Greatness of England — Incurable State of France",
      group: chaptersXVII, pages: "chapitre II, pp. 34–62",
      summary: "England, carried by the young party of money, the Bank and the Debt, rises as France sinks into bankruptcy: Noailles’s reforms and the Chamber of Justice fail, and even the harsh visa of titles leaves a hundred millions missing. Dubois, against nearly every opinion, wins George over and concludes the Triple Alliance, which frees the Regent from the Pretender and the duke of Maine.",
    },
    {
      slug: "michelet-t17-c3", abbr: "Mich. XVII.3", title: "Dubois — La Tencin. Mademoiselle Aïssé", english: "Dubois — The Tencin. Mademoiselle Aïssé",
      group: chaptersXVII, pages: "chapitre III, pp. 63–82",
      summary: "Dubois, the ugly and brazen negotiator of peace, schemes with Law and Madame de Tencin to lead the weary Regent into reaction and the banking system, while Michelet contrasts the licence of the Regency with the brutality of other courts. The chapter ends with Mademoiselle Aïssé, the Circassian slave raised in Paris, whom the ladies offer to the Regent and who refuses.",
    },
    {
      slug: "michelet-t17-c4", abbr: "Mich. XVII.4", title: "La fille du Régent — Watteau — La révolution de janvier", english: "The Regent’s Daughter — Watteau — The Revolution of January",
      group: chaptersXVII, pages: "chapitre IV, pp. 83–101",
      summary: "The January revolution revives Louis XIV’s persecutions, and Michelet looks to the Regent’s daughter, the duchess of Berry: her tainted birth, her pride, her passion for Riom and her hold over her father, who yields her the secret of the Iron Mask. He turns next to Watteau, the hooped skirt, the libels of Sceaux, Voltaire’s Œdipus and Law’s System as a breath of air.",
    },
    {
      slug: "michelet-t17-c5", abbr: "Mich. XVII.5", title: "Alberoni et Charles XII — Défaite d’Alberoni — La paix du monde", english: "Alberoni and Charles XII — Defeat of Alberoni — The Peace of the World",
      group: chaptersXVII, pages: "chapitre V, pp. 102–126",
      summary: "Dubois pursues two opposite policies, serving the Jesuits at home while crushing Catholic Spain abroad, and Michelet shows Alberoni’s plan to land Charles XII in Britain. The Spanish court and the Quadruple Alliance lead to Byng’s destruction of the Spanish fleet off Sicily, which secures the peace of the world.",
    },
    {
      slug: "michelet-t17-c6", abbr: "Mich. XVII.6", title: "Triomphe du Régent sur les bâtards et le Parlement", english: "Triumph of the Regent over the Bastards and the Parlement",
      group: chaptersXVII, pages: "chapitre VI, pp. 127–145",
      summary: "In August 1718 the Parlement, driven by leaders tied to Sceaux and Madrid, threatens Law with the gallows until news of the Spanish fleet’s destruction in Sicily breaks its nerve. Dubois and the Regent crush it in a lit de justice and strip the duke of Maine of his princely rank, while the pregnant duchess of Berry plays the queen.",
    },
    {
      slug: "michelet-t17-c7", abbr: "Mich. XVII.7", title: "Le roi banquier — Conspiration et guerre — Œdipe", english: "The Banker King — Conspiracy and War — Œdipus",
      group: chaptersXVII, pages: "chapitre VII, pp. 146–169",
      summary: "Michelet portrays Law as a poet of credit whose faith in paper money draws the Regent into making the Bank royal on 4 December, just as the Cellamare conspiracy is seized and war with Spain begins. Voltaire’s Œdipus, first a hostile cabal’s weapon, turns into the Regent’s triumph, with the duchess of Berry enthroned in the audience.",
    },
    {
      slug: "michelet-t17-c8", abbr: "Mich. XVII.8", title: "Le café — L’Amérique", english: "Coffee — America",
      group: chaptersXVII, pages: "chapitre VIII, pp. 170–189",
      summary: "Michelet shows France talking, in the new cafés, of Law, of islands and of savages, and credits coffee with the sober brilliance of the age. He traces the myth of the Indies through Lahontan and Cavelier de la Salle to Law’s Company of the West, whose launch in spring 1719 revives credit.",
    },
    {
      slug: "michelet-t17-c9", abbr: "Mich. XVII.9", title: "Tentatives de réformes — Danger de la fille du Régent", english: "Attempts at Reform — Danger to the Regent’s Daughter",
      group: chaptersXVII, pages: "chapitre IX, pp. 190–201",
      summary: "Buoyed by Law’s success, the Regent and Law launch free education, press for equal taxation and court Protestant capital, while Michelet contrasts a burning, priest-ridden Spain. Meanwhile the duchess of Berry gives birth amid the scandal of Languet’s siege at her door, and Saint-Simon’s hatred of her is weighed.",
    },
    {
      slug: "michelet-t17-c10", abbr: "Mich. XVII.10", title: "Guerre d’Espagne — Mort de la duchesse de Berry — Danger de Law", english: "War with Spain — Death of the Duchess of Berry — Danger to Law",
      group: chaptersXVII, pages: "chapitre X, pp. 202–210",
      summary: "Alberoni’s hollow hopes collapse as Berwick’s army crosses the Pyrenees and Philip V retires in despair. The duchess of Berry dies in July after her feast at Meudon, and Law, aided by a decree on the coinage, survives a bold attack by the Anti-System and its English backers.",
    },
    {
      slug: "michelet-t17-c11", abbr: "Mich. XVII.11", title: "La Bourse — Les Mississipiens", english: "The Bourse — The Mississippians",
      group: chaptersXVII, pages: "chapitre XI, pp. 211–223",
      summary: "Law, swept up by his triumph, is hemmed in by Stairs and the English, by the tax-farmers, and by the greedy princes and ladies of the court. Michelet sketches the crowd of the rue Quincampoix, from sweeper and lackey to Madame de Tencin, the Savoyard company that wins Dubois over, and Madame de Prie.",
    },
    {
      slug: "michelet-t17-c12", abbr: "Mich. XVII.12", title: "La crise de Law", english: "Law’s Crisis",
      group: chaptersXVII, pages: "chapitre XII, pp. 224–240",
      summary: "Michelet weighs Law’s honour and the utopian plan behind the System, then shows it turned to plunder when the August decree sends the annuitants to the back of the queue. Menaced by Stairs and in thrall to the Condés, Law yields, while the rue Quincampoix rages, the Regent drinks and the colonists are married off in a grim farce.",
    },
    {
      slug: "michelet-t17-c13", abbr: "Mich. XVII.13", title: "Law veut s’enfuir. On le fait contrôleur général", english: "Law Wants to Flee. He Is Made Comptroller General",
      group: chaptersXVII, pages: "chapitre XIII, pp. 241–251",
      summary: "Haunted by the English threat and by the crowd pushing him on, Law thinks of flight, but his wife, his Company’s ships and his reforms of internal trade hold him, and he is converted by Tencin to become comptroller general. Michelet shows the lords bought with shares, the Condé household and the shaky dividend of December.",
    },
    {
      slug: "michelet-t17-c14", abbr: "Mich. XVII.14", title: "La baisse — L’abolition de l’or", english: "The Fall — The Abolition of Gold",
      group: chaptersXVII, pages: "chapitre XIV, pp. 252–262",
      summary: "Appointed comptroller general, Law finds the Tuileries gate shut on him and faces insults, while Dubois, the clergy and Stanhope’s South Sea scheme turn against him. Michelet follows the fusion of Bank and Company, the raids of Conti and M. le Duc on the vaults, the abolition of gold, the closing of the rue Quincampoix and the execution of the murderer Horn.",
    },
    {
      slug: "michelet-t17-c15", abbr: "Mich. XVII.15", title: "Law écrasé — Victoire de la Bourse de Londres", english: "Law Crushed — Victory of the London Exchange",
      group: chaptersXVII, pages: "chapitre XV, pp. 263–270",
      summary: "Dubois, victorious in Rome and in London’s interest, joins d’Argenson in pushing through the edict that reduces shares and notes, and Law signs his own death certificate. Riots, the Parlement’s hatred and Law’s dismissal follow, while Blount’s speculation soars in London.",
    },
    {
      slug: "michelet-t17-c16", abbr: "Mich. XVII.16", title: "La ruine — La peste — La Bulle", english: "The Ruin — The Plague — The Bull",
      group: chaptersXVII, pages: "chapitre XVI, pp. 271–280",
      summary: "In the Place Vendôme the stock-jobbing dies in a camp of booths, while crowds are crushed at the Bank’s doors and plague gathers at Marseilles. The Regent and Law lose their heads, the Parlement makes terms with Dubois and registers the Unigenitus, and Law flees with Madame de Prie’s help.",
    },
    {
      slug: "michelet-t17-c17", abbr: "Mich. XVII.17", title: "La peste", english: "The Plague",
      group: chaptersXVII, pages: "chapitre XVII, pp. 281–296",
      summary: "Michelet follows the plague of Marseilles, born of filth, misery and terror, through Belzunce’s processions, the heroism of Roze and the aldermen, and the reign of the galley convicts. It spreads to Aix, Toulon and Avignon, leaving a France that cares to know nothing of its ravages.",
    },
    {
      slug: "michelet-t17-c18", abbr: "Mich. XVII.18", title: "Le Visa", english: "The Visa",
      group: chaptersXVII, pages: "chapitre XVIII, pp. 297–307",
      summary: "Duverney’s commission at the Louvre reviews the fortunes of a million men, sparing the great stock-jobbing lords while striking the Company and the common people. Michelet shows a frenzied Paris of masked balls and a grotesque, dying Regent buying new mistresses.",
    },
    {
      slug: "michelet-t17-c19", abbr: "Mich. XVII.19", title: "Manon Lescaut — Mort de Watteau", english: "Manon Lescaut — Death of Watteau",
      group: chaptersXVII, pages: "chapitre XIX, pp. 308–320",
      summary: "Michelet pauses over Prévost’s Manon Lescaut, the first great popular book of love, which he reads as the author’s own confession and judges severely for its seminary-bred chevalier and its depraved heroine. He then turns to Watteau, the painter of French grace and movement, and to his melancholy and early death in 1721.",
    },
    {
      slug: "michelet-t17-c20", abbr: "Mich. XVII.20", title: "Rome et les sacriléges — Mariages espagnols", english: "Rome and the Sacrileges — Spanish Marriages",
      group: chaptersXVII, pages: "chapitre XX, pp. 321–332",
      summary: "Dubois’s frenzied pursuit of the cardinal’s hat swallows the policy of France and Europe in 1721, while a wave of sacrilege answers his example. To win Spain for the double marriage, he buys the Jesuit confessor Daubenton, surrenders trade to England and corrupts the queen through her children, until Philip V himself offers his daughter.",
    },
    {
      slug: "michelet-t17-c21", abbr: "Mich. XVII.21", title: "Louis XV — Les méchants — Cartouche", english: "Louis XV — The Wicked — Cartouche",
      group: chaptersXVII, pages: "chapitre XXI, pp. 333–344",
      summary: "The eleven-year-old Louis XV is shown dry, mute and unfeeling, a contrast to his lively mother, with Fleury his only companion; Michelet traces the cruel set of the court around Richelieu. After the king’s illness in 1721 he turns to Cartouche’s thieves and the savage excesses of the great, such as Charolais and M. le Duc.",
    },
    {
      slug: "michelet-t17-c22", abbr: "Mich. XVII.22", title: "Dubois abandonne toute réforme — Approche de la majorité", english: "Dubois Abandons All Reform — Approach of the Majority",
      group: chaptersXVII, pages: "chapitre XXII, pp. 345–352",
      summary: "Michelet judges that Dubois, by letting the System’s papers burn and yielding to the financiers, the nobles and the clergy, abandons Law’s reforms and leaves the field to M. le Duc. As the king nears his majority and Villeroi and Rohan turn against him, Dubois and the Regent plan to seize the young king at Versailles.",
    },
    {
      slug: "michelet-t17-c23", abbr: "Mich. XVII.23", title: "Le roi ramené à Versailles — Enlèvement de Villeroi", english: "The King Brought Back to Versailles — Abduction of Villeroi",
      group: chaptersXVII, pages: "chapitre XXIII, pp. 353–362",
      summary: "Brought back to a decayed Versailles, the child king is surrounded by the Villeroi, whose young scamps scandalize the park by night. Dubois and the Regent, pushed on by M. le Duc, abduct the old governor, and Fleury stages a calculated flight and return.",
    },
    {
      slug: "michelet-t17-c24", abbr: "Mich. XVII.24", title: "Fin de Dubois et du Régent", english: "End of Dubois and of the Regent",
      group: chaptersXVII, pages: "chapitre XXIV, pp. 363–381",
      summary: "Made first minister under English pressure, Dubois plots against M. le Duc with the help of Leblanc and Bellisle while the Spanish match turns to cruelty toward the little French princess. He falls with their disgrace and dies in August 1723, and the Regent follows him in December, dying in the arms of Madame de Falari.",
    },
    {
      slug: "michelet-t17-c25", abbr: "Mich. XVII.25", title: "Montesquieu. Lettres persanes — Voltaire, Henriade", english: "Montesquieu. Persian Letters — Voltaire, Henriade",
      group: chaptersXVII, pages: "chapitre XXV, pp. 382–396",
      summary: "Against Europe’s continuing religious barbarity, Michelet sets the humanization of France: Voltaire’s tender Henriade and Montesquieu, a magistrate imprisoned in the Parlement’s cruelties. He shows how the young president’s patient hatred of the old law bursts out in the Persian Letters, a satire that overturns a creed while seeming to jest.",
    },
    {
      slug: "michelet-t17-contents", abbr: "Mich. XVII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXVII, pages: "pp. 397 ff.", level: "Row",
      summary: "The detailed contents of the volume, the preface and chapters I–XXV, in print order, with the original page references and the printer’s colophon. Each chapter is listed with its dated title and the successive headings of its argument, from the Regency’s first three months to Montesquieu’s Persian Letters.",
    },
  ],
  18: [
    {
      slug: "michelet-t18-front", abbr: "Mich. XVIII Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXVIII, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the eighteenth volume of this revised and enlarged 1876 edition, printed in 1877.",
    },
    {
      slug: "michelet-t18-preface", abbr: "Mich. XVIII Préf.", title: "Préface", english: "Preface",
      group: frontXVIII, pages: "pp. I–XVII",
      summary: "Michelet explains how the court of Fleury and Louis XV, long hidden as a state mystery, is finally opened by d’Argenson’s memoirs and the Journal of M. de Luynes, and how he holds to strict chronology. He praises the eighteenth-century flight of thought, the Encyclopédie and Frederick, and announces action as the century’s creed.",
    },
    {
      slug: "michelet-t18-c1", abbr: "Mich. XVIII.1", title: "Fleury et M. le Duc", english: "Fleury and M. le Duc",
      group: chaptersXVIII, pages: "chapitre I, pp. 19–32",
      summary: "Fleury has a duke made prime minister with a word, and Michelet traces the soft, handsome tutor’s rise through the Jesuits. Under M. le Duc, Duverney and Madame de Prie launch a sweeping reform of finance, towns, pensions and forests that makes them enemies of the whole court.",
    },
    {
      slug: "michelet-t18-c2", abbr: "Mich. XVIII.2", title: "Chute de M. le Duc", english: "Fall of M. le Duc",
      group: chaptersXVIII, pages: "chapitre II, pp. 33–52",
      summary: "Around the lonely boy-king, France’s last hope, the closed circle of Versailles plots against M. le Duc, while the Des Chauffours scandal and Voltaire’s beating shift power to Fleury. Duverney is jailed in the Bastille and Madame de Prie, exiled to Courbépine, takes poison.",
    },
    {
      slug: "michelet-t18-c3", abbr: "Mich. XVIII.3", title: "Esprit guerrier et provocation du clergé — France, Pologne, Espagne", english: "Warlike Spirit and Provocation of the Clergy — France, Poland, Spain",
      group: chaptersXVIII, pages: "chapitre III, pp. 53–67",
      summary: "The clergy, ruling under Cardinal Fleury, pushes persecution at home, while the execution of ten Protestants at Thorn, the madness of the Spanish court and Riperda’s Jacobite scheme threaten the peace of Europe. Michelet shows the crisis dissolving through the domestic interests of kings and queens, with Fleury taking undeserved credit.",
    },
    {
      slug: "michelet-t18-c4", abbr: "Mich. XVIII.4", title: "Chute du siècle — Impuissance des jansénistes et des protestants", english: "Fall of the Century — Impotence of the Jansenists and the Protestants",
      group: chaptersXVIII, pages: "chapitre IV, pp. 68–82",
      summary: "Under Fleury the countryside empties, the Farmers-General plunder and Paris swells in misery. Michelet follows the Jansenist movement from Pâris’s tomb and the Nouvelles ecclésiastiques to the convulsionaries, then the Protestants of Antoine Court, and judges that neither party’s fervent, self-denying Christianity could yield the spirit of the new age.",
    },
    {
      slug: "michelet-t18-c5", abbr: "Mich. XVIII.5", title: "Voltaire et mademoiselle Lecouvreur", english: "Voltaire and Mademoiselle Lecouvreur",
      group: chaptersXVIII, pages: "chapitre V, pp. 83–100",
      summary: "Returning from England, Voltaire lives hidden at Saint-Germain, writes his critique of Pascal’s Pensées and finds his fortune through a lottery and Newton’s science. His friend Adrienne Lecouvreur, patron of the young Maurice of Saxony, is suspected poisoned by the duchess of Bouillon and, refused Christian burial, is dumped in an unmarked grave.",
    },
    {
      slug: "michelet-t18-c6", abbr: "Mich. XVIII.6", title: "Les Marmousets — La Cadière", english: "The Marmousets — The Cadière",
      group: chaptersXVIII, pages: "chapitre VI, pp. 101–115",
      summary: "Under Fleury the clergy imposes the Bull on the Parlement and keeps the young king under its key, while Chauvelin’s Marmousets fail to dislodge the cardinal. Then the Cadière affair, with Father Girard’s convent scandal, makes France laugh and shudder, and Michelet sees in it the wound that ends the clergy’s hope of a tribunal of its own.",
    },
    {
      slug: "michelet-t18-c7", abbr: "Mich. XVIII.7", title: "Zaïre et Charles XII — La guerre", english: "Zaïre and Charles XII — The War",
      group: chaptersXVIII, pages: "chapitre VII, pp. 116–129",
      summary: "France wakes in 1733 with warlike songs, Voltaire’s Charles XII and Zaïre, and the legend of the French pasha Bonneval, while the war party wants a mistress to free the king from Fleury. Fleury himself buys him Madame de Mailly, but Chauvelin turns her to account; Fleury yields, and the treaty of Turin and the Polish election drive France into war.",
    },
    {
      slug: "michelet-t18-c8", abbr: "Mich. XVIII.8", title: "La guerre — Fleury et Walpole", english: "The War — Fleury and Walpole",
      group: chaptersXVIII, pages: "chapitre VIII, pp. 130–143",
      summary: "Fleury and the Walpoles hamper the Polish war: Stanislas is left unsupported at Danzig, the Rhine army does nothing, and only the soldiers in Italy and the Breton Plélo redeem French honour. England then imposes an Austrian peace, and Michelet denounces her false Protestantism, though France wins Lorraine.",
    },
    {
      slug: "michelet-t18-c9", abbr: "Mich. XVIII.9", title: "Voltaire — Le roi ne fait point ses pâques", english: "Voltaire — The King Does Not Make His Easter Duties",
      group: chaptersXVIII, pages: "chapitre IX, pp. 144–157",
      summary: "Voltaire’s English Letters and his refuge with Madame Du Châtelet at Cirey open a new age of the press, while Chauvelin’s fall in 1737 leaves Fleury in power. Madame de Toulouse wins the king’s ear, Mademoiselle de Nesle, brought in by her sister Madame de Mailly, takes him under that sister’s cover, and in April 1739 Louis XV, uneasy at the triple bond, refuses his Easter communion.",
    },
    {
      slug: "michelet-t18-c10", abbr: "Mich. XVIII.10", title: "Guerre d’Autriche — Grandeur et catastrophe de la Nesle", english: "War of Austria — Greatness and Catastrophe of the Nesle",
      group: chaptersXVIII, pages: "chapitre X, pp. 158–178",
      summary: "Michelet sees in Mademoiselle de Nesle the king’s one chance of being remade by love, as Frederick of Prussia seizes Silesia and Bellisle preaches war on Austria. Undermined by the Noailles and the royal family, she dies in September 1741, days after bearing a son and perhaps poisoned, and France halts short of Vienna while Maria Theresa rallies Hungary.",
    },
    {
      slug: "michelet-t18-c11", abbr: "Mich. XVIII.11", title: "La conspiration de famille — La Tournelle — Désastre de Prague", english: "The Family Conspiracy — La Tournelle — Disaster of Prague",
      group: chaptersXVIII, pages: "chapitre XI, pp. 179–193",
      summary: "Around the heavy, devout dauphin the royal family, the clergy and the Spanish-Austrian party form a family conspiracy against the nation, while Richelieu and the Pâris groom rival mistresses for the king. Abandoned by Fleury and Versailles, Bellisle leads the winter retreat from Prague as the king drives out Madame de Mailly to make way for La Tournelle.",
    },
    {
      slug: "michelet-t18-c12", abbr: "Mich. XVIII.12", title: "Frédéric le Grand — Furie de l’Angleterre — La Tournelle — Le roi malade", english: "Frederick the Great — Fury of England — La Tournelle — The King Ill",
      group: chaptersXVIII, pages: "chapitre XII, pp. 194–220",
      summary: "Michelet defends Frederick the Great as France’s loyal and ill-used ally and describes the blind fury driving England and Maria Theresa. He follows the bungled campaigns of 1743–1744, the Family Compact, the king’s fever at Metz, and the fall and death of La Tournelle.",
    },
    {
      slug: "michelet-t18-c13", abbr: "Mich. XVIII.13", title: "La Pompadour et Fontenoy — Voltaire et l’origine de l’Encyclopédie", english: "The Pompadour and Fontenoy — Voltaire and the Origin of the Encyclopédie",
      group: chaptersXVIII, pages: "chapitre XIII, pp. 221–237",
      summary: "Louis XV, quarrelling with the dauphin, takes Mademoiselle Poisson as his mistress and wins the battle of Fontenoy, while Charles Edward’s Highlanders march on London. Michelet sees in the Pompadour a patron of the arts, Voltaire and reform, and traces the Encyclopédie to Diderot’s plan and d’Aguesseau’s protection.",
    },
    {
      slug: "michelet-t18-c14", abbr: "Mich. XVIII.14", title: "Le roi conquis par la famille — Règne de Mme Henriette — Paix de 1748", english: "The King Conquered by the Family — Reign of Madame Henriette — Peace of 1748",
      group: chaptersXVIII, pages: "chapitre XIV, pp. 238–252",
      summary: "Louis XV briefly adopts d’Argenson’s Protestant alliances, then yields to the devout family, led through the gentle Madame Henriette, and dismisses him. Michelet follows the Infanta’s intrigues, Voltaire’s Sémiramis, the Pompadour’s decline, and the shameful peace of Aix-la-Chapelle, which throws away the conquests and expels Charles Edward from Paris.",
    },
    {
      slug: "michelet-t18-c15", abbr: "Mich. XVIII.15", title: "Mme Henriette — Les biens d’Église défendus et sauvés", english: "Madame Henriette — Church Property Defended and Saved",
      group: chaptersXVIII, pages: "chapitre XV, pp. 253–273",
      summary: "Debased and bored, Louis XV abandons Machault’s attempt to tax the Church’s billions, while the Infanta’s visit and the drunken suppers weaken Mesdames. Michelet describes the 1750 child-kidnapping riots in Paris, the dauphin’s admission to the Council, Adélaïde’s rise, the outrage against the Parlement, and Henriette’s death.",
    },
    {
      slug: "michelet-t18-c16", abbr: "Mich. XVIII.16", title: "Madame Adélaïde — Les biens ecclésiastiques sont sauvés", english: "Madame Adélaïde — Ecclesiastical Property Is Saved",
      group: chaptersXVIII, pages: "chapitre XVI, pp. 274–285",
      summary: "Michelet traces the violent, ill-balanced Adélaïde to her mother’s terrors and to her mad devotion to her father, and shows her ruling Fontainebleau in 1752 on behalf of the devout party. Her influence drives the king to exile the Parlement in 1753, leaving France disarmed as war with England opens in America.",
    },
    {
      slug: "michelet-t18-c17", abbr: "Mich. XVIII.17", title: "Suite d’Adélaïde — Fourberie du roi — Déception du Parlement", english: "Sequel of Adélaïde — The King’s Trickery — The Parlement’s Disappointment",
      group: chaptersXVIII, pages: "chapitre XVII, pp. 286–297",
      summary: "Madame Adélaïde moves into the little lodging in Louis XV’s apartment and, as the dauphin’s agent, comes to dominate him, while the Parlement is lulled with words and the clergy keeps its ground. Michelet shows the king’s double game, the Parlement’s hollow victory over the Bull, and the court’s growing unpopularity.",
    },
    {
      slug: "michelet-t18-c18", abbr: "Mich. XVIII.18", title: "Guerre de Sept Ans", english: "Seven Years’ War",
      group: chaptersXVIII, pages: "chapitre XVIII, pp. 298–313",
      summary: "Kaunitz draws a flattered Pompadour and a hesitant Louis XV into the Austrian alliance, while Frederick strikes first in Saxony and Richelieu takes Mahon. Michelet traces how the war abroad lets the king crush the Parlement at home, ending with the bed of justice of December 1756.",
    },
    {
      slug: "michelet-t18-c19", abbr: "Mich. XVIII.19", title: "Damiens", english: "Damiens",
      group: chaptersXVIII, pages: "chapitre XIX, pp. 314–349",
      summary: "In the bitter winter of 1757, with the people starving and the king selling France to Austria, Michelet traces the lackeys’ rising menace and reconstructs Damiens’s life from the printed Trial. He follows the stabbing at Versailles, the Pompadour’s revenge on Argenson and Machault, and the savage execution of 28 March.",
    },
    {
      slug: "michelet-t18-c20", abbr: "Mich. XVIII.20", title: "Frédéric — Rosbach", english: "Frederick — Rosbach",
      group: chaptersXVIII, pages: "chapitre XX, pp. 350–372",
      summary: "In April 1757 all Europe marches against Frederick while a war on free thought is declared at home; Michelet defends the king of Prussia against Napoleon and Voltaire, and follows Prague, Kollin and Kloster-Seven. He sets the corruption of Versailles and its perfumed camp against the Prussian army, which crushes Soubise at Rosbach and Austria at Lissa.",
    },
    {
      slug: "michelet-t18-c21", abbr: "Mich. XVIII.21", title: "Credo du XVIIIe siècle", english: "Creed of the Eighteenth Century",
      group: chaptersXVIII, pages: "chapitre dernier, pp. 373–395",
      summary: "After Rosbach, Voltaire has his own victory in the Essay on Manners, and Michelet retraces the century’s road since 1720: action against Catholic inaction, from Montesquieu and Voltaire through the Stoic Vauvenargues. He then turns to Diderot, the pantophile and Prometheus, the Encyclopédie born at Vincennes, and the advice that launches Rousseau.",
    },
    {
      slug: "michelet-t18-contents", abbr: "Mich. XVIII Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXVIII, pages: "pp. 397 ff.", level: "Row",
      summary: "The detailed contents of the volume, the preface and chapters I–XXI, in print order, with the original page references and the printer’s colophon. Each chapter is listed with its dated title and the successive headings of its argument, from Fleury and M. le Duc in 1724 to the Creed of the Eighteenth Century.",
    },
  ],
  19: [
    {
      slug: "michelet-t19-front", abbr: "Mich. XIX Lim.", title: "Pièces liminaires", english: "Front Matter",
      group: frontXIX, pages: "unnumbered front matter", level: "Row",
      summary: "The title page of the nineteenth volume of this revised and enlarged 1876 edition.",
    },
    {
      slug: "michelet-t19-preface", abbr: "Mich. XIX Préf.", title: "Préface", english: "Preface",
      group: frontXIX, pages: "pp. I–XVI",
      summary: "Michelet announces that the History of France is finished and surveys the volume’s thesis: since Fleury the foreigner has ruled at Versailles, and the Austrian plot, confirmed by Maria Theresa’s letters, shaped Louis XV and Louis XVI. He then names the debts and omissions that remain.",
    },
    {
      slug: "michelet-t19-c1", abbr: "Mich. XIX.1", title: "Chute de Bernis — Avénement de Choiseul", english: "Fall of Bernis — Accession of Choiseul",
      group: chaptersXIX, pages: "chapitre I, pp. 17–25",
      summary: "In 1758 France faces peace or bankruptcy, and the half-mad Bernis, manipulated by the Pompadour’s Lorraine cabal and the Infanta’s schemes against Don Carlos, is pushed out with a cardinal’s hat. Choiseul replaces him and signs a treaty that pays and arms France wholly for Austria’s benefit.",
    },
    {
      slug: "michelet-t19-c2", abbr: "Mich. XIX.2", title: "Choiseul — Son traité autrichien — Ruine et revers", english: "Choiseul — His Austrian Treaty — Ruin and Reverses",
      group: chaptersXIX, pages: "chapitre II, pp. 27–39",
      summary: "Michelet portrays Choiseul as the creature of Lorraine’s ambitious circle and of his masculine sister, Madame de Grammont, who pushes him to continue the war for Austria. His bankruptcy, the failed invasion plan, the lost fleet and colonies, and a stoppage of payments follow, until he diverts the public with a comedy against the philosophers.",
    },
    {
      slug: "michelet-t19-c3", abbr: "Mich. XIX.3", title: "L’éclipse de Voltaire", english: "The Eclipse of Voltaire",
      group: chaptersXIX, pages: "chapitre III, pp. 40–48",
      summary: "Michelet follows Voltaire from his hunted return from Germany to the glory of Les Délices, and then to Ferney, where his niece Madame Denis makes him dependent and he turns from optimism to the doubt of Candide. Meanwhile the age weeps over Diderot and Rousseau, and the moment is ripe to attack the philosophers.",
    },
    {
      slug: "michelet-t19-c4", abbr: "Mich. XIX.4", title: "Rousseau — Nouvelle Héloïse", english: "Rousseau — New Héloïse",
      group: chaptersXIX, pages: "chapitre IV, pp. 49–67",
      summary: "Michelet weighs the immense success of Rousseau’s Julie and traces it to Annecy, Madame de Warens and Madame d’Houdetot, setting the quarrel with the Encyclopedists against the writer’s sudden new language. He then reads the novel as a Christian reaction against reason, with Wolmar as its hateful husband.",
    },
    {
      slug: "michelet-t19-c5", abbr: "Mich. XIX.5", title: "La comédie des philosophes, mai 1760 — Mlle de Romans", english: "The Comedy of the Philosophers, May 1760 — Mademoiselle de Romans",
      group: chaptersXIX, pages: "chapitre V, pp. 68–81",
      summary: "Rousseau, lionized by the Luxembourgs, sees Palissot’s Philosophers staged through the dying Madame de Robecq’s malice and Choiseul’s weakness, then keeps his balance between the parties. Michelet blames Julie for starting the reign of the novel and reverie, and ends with the king’s giantess, Mademoiselle de Romans, who loses her child.",
    },
    {
      slug: "michelet-t19-c6", abbr: "Mich. XIX.6", title: "Pacte de famille — Règne du Parlement — Jésuites condamnés", english: "Family Compact — Reign of the Parlement — Jesuits Condemned",
      group: chaptersXIX, pages: "chapitre VI, pp. 82–92",
      summary: "Choiseul answers the Austrian betrayal with the Family Compact, which only burdens France with a helpless Spain and prolongs the war. To keep the Parlements at his side, and to shield the king’s secret expenditures, he feeds them the Jesuits, whom Pombal’s Portugal, Charles III’s Spain and their own bankruptcy have already ruined.",
    },
    {
      slug: "michelet-t19-c7", abbr: "Mich. XIX.7", title: "Les Calas — Voltaire a affranchi les protestants", english: "The Calas — Voltaire Has Freed the Protestants",
      group: chaptersXIX, pages: "chapitre VII, pp. 93–113",
      summary: "The Protestants of the South, persecuted as sham New Converts, are forgotten by France until Toulouse, in a frenzy of fanaticism, breaks Jean Calas on the wheel for the supposed murder of his son. Voltaire takes up the case, rouses Paris and Europe, and wins the family’s rehabilitation, which Michelet counts as the true liberation of the Protestants.",
    },
    {
      slug: "michelet-t19-c8", abbr: "Mich. XIX.8", title: "L’Europe — La paix", english: "Europe — The Peace",
      group: chaptersXIX, pages: "chapitre VIII, pp. 114–126",
      summary: "Michelet paints Catherine II’s monstrous Russia, hungry for Prussia and Poland, and follows the road to the Peace of 1763, in which France loses India and America. He mourns the mixed civilization that French colonists might have founded, then shows the Parlements, led by Rouen, Toulouse and Malesherbes, nearing revolution before Choiseul disarms them.",
    },
    {
      slug: "michelet-t19-c9", abbr: "Mich. XIX.9", title: "Tyrannie de Choiseul sur le roi — Morts de la Pompadour, du Dauphin, de la Dauphine", english: "Choiseul’s Tyranny over the King — Deaths of the Pompadour, the Dauphin, the Dauphine",
      group: chaptersXIX, pages: "chapitre IX, pp. 127–149",
      summary: "Choiseul holds Louis XV in terror, and Michelet follows the chevalier d’Éon’s London affair, in which the minister’s agents hound the king’s secret agency. The Pompadour, the dauphin and the dauphine die in turn, each death shadowed by rumours of poison, while Choiseul survives.",
    },
    {
      slug: "michelet-t19-c10", abbr: "Mich. XIX.10", title: "Fin des Choiseul", english: "End of the Choiseuls",
      group: chaptersXIX, pages: "chapitre X, pp. 150–159",
      summary: "Anchored to Vienna and Madrid, Choiseul rules through opinion and his sister’s favourite Julie, who brings about Lally’s execution and the surrender of Corsica. His foreign adventures in Poland, Corsica and Turkey fail and the bankruptcy closes in, so that only the Du Barry saves France from his war.",
    },
    {
      slug: "michelet-t19-c11", abbr: "Mich. XIX.11", title: "La Du Barry — Mort de Louis XV", english: "The Du Barry — Death of Louis XV",
      group: chaptersXIX, pages: "chapitre XI, pp. 160–171",
      summary: "Richelieu and a Gascon swindler install the gay, low-born Du Barry beside the failing king, and Michelet paints her as a child of Paris. Choiseul falls in glory, Maupeou breaks the Parlement, and d’Aiguillon and Terray preside over bankruptcy and the humiliation of the Polish partition until Louis XV dies.",
    },
    {
      slug: "michelet-t19-c12", abbr: "Mich. XIX.12", title: "Avénement de Louis XVI", english: "Accession of Louis XVI",
      group: chaptersXIX, pages: "chapitre XII, pp. 172–186",
      summary: "Drawing on the Vienna publications, Michelet reveals the intimate world of the young dauphin and the Austrian dauphine, whom Maria Theresa coaches as her political instrument. Louis XVI inherits the throne and Louis XV’s secret papers, but the queen’s caresses overcome his distrust and Rohan is disgraced.",
    },
    {
      slug: "michelet-t19-c13", abbr: "Mich. XIX.13", title: "Ministère de Turgot", english: "Ministry of Turgot",
      group: chaptersXIX, pages: "chapitre XIII, pp. 187–205",
      summary: "Michelet portrays Turgot as a stoic reformer who frees grain, industry and, in his plan, instruction, against a coalition of the Parlement, the Clergy, the court and Choiseul’s party. Undone by the grain riots and the queen’s demands, he falls in May 1776, while the king remains the true obstacle to progress.",
    },
    {
      slug: "michelet-t19-c14", abbr: "Mich. XIX.14", title: "Transformation des esprits — L’élan pour l’Amérique — La guerre", english: "Transformation of Minds — The Impulse for America — The War",
      group: chaptersXIX, pages: "chapitre XIV, pp. 206–228",
      summary: "Michelet explains how a France remade since 1750 by Rousseau, Raynal and the women of the age is swept into the American cause, with Beaumarchais and Paine as its voices and Franklin as its idol. He follows Necker’s borrowing, the Austrian pressure of Joseph II and Marie-Antoinette, and the war that frees America and leaves France ruined.",
    },
    {
      slug: "michelet-t19-c15", abbr: "Mich. XIX.15", title: "La reine — Calonne et Figaro", english: "The Queen — Calonne and Figaro",
      group: chaptersXIX, pages: "chapitre XV, pp. 229–243",
      summary: "Michelet follows Marie-Antoinette from the artistic intoxication of her first years through her brief dazzlement by Lauzun, her friendship with Lamballe and her bondage to the Polignacs, whose man Calonne she places in power. He then turns to Beaumarchais’s Figaro, its long ban, its triumph in April 1784 and the king’s one-word order, “Saint-Lazare.”",
    },
    {
      slug: "michelet-t19-c16", abbr: "Mich. XIX.16", title: "Montgolfier, Lavoisier — Rohan et la Valois", english: "Montgolfier, Lavoisier — Rohan and the Valois",
      group: chaptersXIX, pages: "chapitre XVI, pp. 244–258",
      summary: "The balloon ascents of 1783 and the chemistry of Lavoisier lift an age of boundless hope, while Mesmer and Cagliostro feed its credulity and Calonne and Joseph II dream of the impossible. Michelet then traces Rohan’s ambitions and the miserable childhood and adventures of Madame de Valois, down to the night hoax in the Versailles park with Oliva.",
    },
    {
      slug: "michelet-t19-c17", abbr: "Mich. XIX.17", title: "Le collier", english: "The Necklace",
      group: chaptersXIX, pages: "chapitre XVII, pp. 259–271",
      summary: "The hoax is prolonged while Calonne and the queen quarrel over Saint-Cloud and Cagliostro gathers a following around Rohan. Michelet argues that the diamond necklace was bought in the queen’s name, follows its small diamonds and the first unpaid instalment, and brings the story to Rohan’s arrest before the assembled court.",
    },
    {
      slug: "michelet-t19-c18", abbr: "Mich. XIX.18", title: "Procès du collier", english: "Trial of the Necklace",
      group: chaptersXIX, pages: "chapitre XVIII, pp. 272–296",
      summary: "While Georgel takes charge of Rohan’s defence, the king and the Parlement shrink from open justice, and Rohan is acquitted amid a delirious crowd. Jeanne de Valois is flogged, branded and sent to the Salpêtrière, then flees to London, where libellers turn her story into a legend against the queen.",
    },
    {
      slug: "michelet-t19-c19", abbr: "Mich. XIX.19", title: "Révolution dans la famille — Mirabeau", english: "Revolution in the Family — Mirabeau",
      group: chaptersXIX, pages: "chapitre XIX, pp. 297–316",
      summary: "Louis XVI’s tearful good nature, his journey to Cherbourg and his protection of paternal despotism lead Michelet to the Mirabeau family, where lettres de cachet turn fathers into jailers. He follows Mirabeau through Vincennes, Sophie, the trials at Pontarlier and Aix, and his fatherhood, to the Genevan financiers and the sword he lends against stockjobbing.",
    },
    {
      slug: "michelet-t19-c20", abbr: "Mich. XIX.20", title: "Calonne — Comédie des Notables", english: "Calonne — Comedy of the Notables",
      group: chaptersXIX, pages: "chapitre XX, pp. 317–336",
      summary: "Michelet shows Calonne as the Polignac clique’s creature, a spendthrift whose Notables are a stage-managed illusion, while the king squanders the treasury and sinks under the queen’s spell. Calonne’s reforms and his attack on Necker fail, and the queen, defending Breteuil, has Calonne dismissed and imposes Brienne.",
    },
    {
      slug: "michelet-t19-c21", abbr: "Mich. XIX.21", title: "La reine et Brienne — Fera-t-on la banqueroute?", english: "The Queen and Brienne — Will There Be a Bankruptcy?",
      group: chaptersXIX, pages: "chapitre XXI, pp. 337–356",
      summary: "The queen breaks with the Polignacs and imposes Brienne, while English intrigue costs France Holland. Brienne tries to trick the Parlement into voting five hundred millions at once, Mirabeau warns it, and the king’s royal session ends in the duke of Orléans’s protest, as the court’s friends urge bankruptcy.",
    },
    {
      slug: "michelet-t19-c22", abbr: "Mich. XIX.22", title: "Le coup d’État — Les résistances de Bretagne, Dauphiné, etc. — Convocation des États généraux", english: "The Coup d’État — The Resistances of Brittany, Dauphiné, etc. — Convocation of the Estates General",
      group: chaptersXIX, pages: "chapitre XXII, pp. 357–387",
      summary: "Backed by the queen, Brienne launches the Plenary Court and the reduction of the Parlements, a stroke that unites nobles, magistrates and people against the court. Michelet follows the revolts of Rennes and above all Grenoble, where women, townsmen and peasants carry the day, until Brienne, cornered, convokes the Estates General.",
    },
    {
      slug: "michelet-t19-c23", abbr: "Mich. XIX.23", title: "Les fusillades de Paris — Necker — Cahiers — Élections — Mirabeau", english: "The Shootings of Paris — Necker — Cahiers — Elections — Mirabeau",
      group: chaptersXIX, pages: "chapitre dernier, pp. 388–418",
      summary: "Necker saves the treasury and wins the king’s reluctant trust while the Paris Guard shoots down the crowds that celebrate Brienne’s fall. Michelet follows the doubling of the Third Estate, the famine winter, the cahiers, and Mirabeau’s rise in Provence, where he quells the riots and is carried to the Estates General.",
    },
    {
      slug: "michelet-t19-contents", abbr: "Mich. XIX Table", title: "Table des matières", english: "Volume Contents",
      group: contentsXIX, pages: "pp. 419 ff.", level: "Row",
      summary: "The detailed contents of the volume, the preface and chapters I–XXIII, in print order, with the original page references and the printer’s colophon. Each chapter is listed with its dated title and the successive headings of its argument, from the fall of Bernis in 1758 to Mirabeau’s triumph in Provence in 1789.",
    },
  ],
};

const michelet = { id: "michelet", title: "Histoire de France", subtitle: "Jules Michelet · Tomes I–XIX" };

export const site: ReaderSite = {
  id: ID, name: "Michelet, Histoire de France", shortName: "Michelet",
  eyebrow: "Jules Michelet · Histoire de France, tomes I–XIX",
  lede: "Read all nineteen volumes complete in French beside an English draft. Click any French word for its lemma, grammar and Wiktionary entry; the opening paragraphs of the 1869 preface and of <i>Celts and Iberians</i> also say what words mean there. Use the note buttons beside the English to read Michelet’s notes and their draft translations.",
  credits: "French: Jules Michelet, <i>Histoire de France</i>, tomes I–XIX, A. Lacroix &amp; Cie, 1876–1877, via Project Gutenberg. Lemmas and morphology: <a href=\"https://lindat.mff.cuni.cz/services/udpipe/\">UDPipe 2</a> (<code>french-gsd-ud-2.17-251125</code>, CC BY-NC-SA 4.0). Dictionary: Wiktionary’s French entries via <a href=\"https://kaikki.org/\">kaikki.org</a> (CC BY-SA 4.0 and GFDL). English: new AI-assisted draft for this reader, awaiting independent human review.",
  corpus: "Michelet’s Histoire de France", searchHint: "Search the drafted volumes in French or English. Accents are optional: try <i>eclair</i> for <i>éclair</i>.",
  searchPlaceholder: "e.g. Juillet, résurrection, Strabon",
  countNote: "Counts use UDPipe 2’s French GSD lemmas, repaired for older spellings and tagger slips, over the French text; headings, notes and figures are not counted. Contractions (<i>du</i> = <i>de</i> + <i>le</i>, <i>aux</i> = <i>à</i> + <i>les</i>) count once for each word. Glosses come from Wiktionary’s French entries.",
  sides: [{ id: "fr", role: "source", label: "French" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [michelet],
  groups: [front, bookI, bookII, contents, frontII, bookIIcontinued, bookIII, bookIV, contentsII, frontIII, bookIVcontinued, bookV, contentsIII, frontIV, bookVcontinued, bookVI, contentsIV, frontV, bookVIend, bookVII, bookVIII, contentsV, frontVI, bookIX, bookX, bookXI, contentsVI, frontVII, bookXIcontinued, bookXII, bookXIII, bookXIV, contentsVII, frontVIII, bookXV, bookXVI, bookXVII, contentsVIII, frontIX, introIX, bookIrenaissance, contentsIX, frontX, chaptersX, contentsX, frontXI, chaptersXI, contentsXI, frontXII, chaptersXII, endXII, contentsXII, frontXIII, chaptersXIII, notesXIII, contentsXIII, frontXIV, chaptersXIV, contentsXIV, frontXV, chaptersXV, notesXV, contentsXV, frontXVI, chaptersXVI, notesXVI, contentsXVI, frontXVII, chaptersXVII, contentsXVII, frontXVIII, chaptersXVIII, contentsXVIII, frontXIX, chaptersXIX, contentsXIX],
  works: tomeNumbers.flatMap(tome => divisions[tome].map(({ pages, level = "Paragraph", ...division }) => ({
    ...division, collection: michelet.id, levels: [{ name: level, list: true, opening: true }],
    sources: { fr: `${edition(tome)} ${roman[tome]}, ${pages}. ${MORPH_NOTE}`, en: english },
  }))),
  notes: { credit: "Michelet, Histoire de France · Draft apparatus", introLabel: "About this division" },
  sourceNotes: {
    e: `<span class="badge" title="Tagged by UDPipe 2 (french-gsd-ud-2.17-251125) and not checked word by word">machine-tagged</span>`,
  },
};
