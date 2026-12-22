// One lemma for one word. The editions' lemmatizers spell some words in several ways (Rahlfs Μωυσῆς, Tischendorf
// Μωϋσῆς, AGDT προίημι beside GLAUx's προΐημι), and the glossary and the concordance, which count by lemma across
// both Greek readers, would show one entry for each. Both readers' builds list every spelling under one.

/** A word without its diaeresis and vowel length. */
const unmarked = (word: string): string => word.normalize("NFD").replace(/[\u0304\u0306\u0308]/gu, "").normalize("NFC");

/** A word's letters without any accent, breathing or mark, in its own case. */
export const letters = (word: string): string => word.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");

/**
 * Words the texts' lemmas spell with and without diaeresis or length marks: each in the spelling they are listed under.
 * δαίς "feast" and δαΐς "torch" are two words, and are not here.
 */
const SPELLINGS: ReadonlyMap<string, string> = new Map((
  "Αϊα Αμεσσαϊ Αἰγεΐδης Γάϊος Γαῗος Γραϊκός Διϊπετής Εδραϊ Εὐβοϊκός Ζαραϊ Κάϊκος Καΰστριος Κόϊντος Λίουϊος " +
  "Λητοΐδης Μάϊος Μωϋσῆς Οἰνεΐδης Οὐΐνδικα Οὐΐνδικος Παπρῆμϊς Πηλεΐδης Πτολεμαΐς Πτολεμαϊκός Σάϊς Σαΐτης Σαμαϊ " +
  "Τάναϊς Φυλεΐδης Χαλδαϊκός δαΐζω διΐημι διΐστημι διϊκνέομαι διϊσχυρίζομαι διοϊστεύω διπλοΐς διϋλίζω εἰσαΐσσω " +
  "εὐΐππος εὐποιΐα εὐφυΐα εὔϊππος θυΐσκη καταπραΰνω κυΐσκομαι κώλυσις ληΐζομαι μεγαλοφυΐα μεταΐζω παιδοποιΐα " +
  "παρηΐς περιΐζομαι περιΐστημι πολυάϊξ προΐημι προΐστημι προϋπάρχω προϋπαντάω προϋφίστημι πρωΐ πρωΐα πρωΐθεν " +
  "πρωϊνός πρόϊμος πρώϊος πυρκαϊά τεκνοποιΐα ἀΐδιος ἀΐσσω ἀΐω ἀϊδιότης ἀϊδνός ἀϊστόω ἀνδριαντοποιΐα ἀστεΐζομαι " +
  "ἄϊδρις ἄϊστος Ἀΐδης Ἀγβάτανος Ἀχαΐα Ἀχαιϊκός ἐλάϊνος ἐπαΐσσω ἐπαΐω ἐϋκτίμενος ἐϋμμελίης ἐϋπλοκαμίς ἠΰτε ἤϊος " +
  "Ἠϊών ἰουδαΐζω ἰσοϋψής Ἰουδαϊκός ὀϊστός ὀψοποιϊκός ὡραϊσμός Ὠϊδεῖον ῥοΐσκος Ῥωμαϊκός"
).split(" ").map((word) => [unmarked(word), word]));

/** Spellings that differ by more than marks, or that a lemmatizer left without them. */
const VARIANTS: Readonly<Record<string, string>> = {
  "Μωσῆς": "Μωϋσῆς", "Σαλωμων": "Σολομών", "Ἐζεκίας": "Ἑζεκίας", "Πυρρος": "Πύρρος", "Πεισιστρατος": "Πεισίστρατος",
};

/** The lemma a word is listed under. */
export function lemmaSpelling(lemma: string): string {
  const word = VARIANTS[lemma] ?? lemma;
  return SPELLINGS.get(unmarked(word)) ?? word;
}
