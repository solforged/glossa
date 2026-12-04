// The books of the Vulgate in the Douay-Rheims's order, which is the Clementine's: the reader's code (PROIEL's citation
// code where the treebank has the book, eBible's in the Old Testament, which it lacks), eBible's book code (in the
// Douay-Rheims and Clementine files), the Vulgate's title in the treebank's spelling (Mattheus, Iohannes, Iosue), and
// the reader's abbreviation, English name and home-page group. The Old Testament's names and abbreviations are the
// Douay-Rheims's, which follow the Vulgate's (3 Kings is 1 Kings, 1 Paralipomenon 1 Chronicles); its slugs are the
// usual English ones, as in the Hebrew Bible edition.

export interface VulgateBook {
  slug: string;
  /** PROIEL's code, which starts the treebank's citations ("MATT"), or for a book the treebank lacks eBible's ("GEN"). */
  code: string;
  /** eBible's code in the verse-per-line files: "MAT". */
  ebible: string;
  /** Citation abbreviation after "Vulg.": "Mt". */
  abbr: string;
  /** The Vulgate's title: "Secundum Mattheum". */
  title: string;
  english: string;
  group: Group;
  summary: string;
}

export const OLD_TESTAMENT = ["Pentateuch", "Historical Books", "Wisdom Books", "Prophets", "Machabees"] as const;
export const NEW_TESTAMENT = ["Gospels", "Acts", "Epistles of Paul", "Catholic Epistles", "Apocalypse"] as const;
export const GROUPS = [...OLD_TESTAMENT, ...NEW_TESTAMENT] as const;
export type Group = (typeof GROUPS)[number];

export const COLLECTIONS = [
  {
    id: "old-testament",
    title: "Vetus Testamentum",
    subtitle: "The Old Testament of the Vulgate",
    sourceNotes: {
      e: `<span class="badge" title="Tagged by UDPipe 2 (trained on PROIEL Latin) and not reviewed word by word; about one word in ten may be wrong">machine-tagged</span>`,
    },
  },
  { id: "new-testament", title: "Novum Testamentum", subtitle: "The New Testament of the Vulgate" },
] as const;

/** The collection of a book of the group. */
export const collectionOf = (group: Group): (typeof COLLECTIONS)[number]["id"] =>
  (OLD_TESTAMENT as readonly string[]).includes(group) ? "old-testament" : "new-testament";

const book = (slug: string, code: string, ebible: string, abbr: string, title: string, english: string, group: Group,
  summary: string): VulgateBook => ({ slug, code, ebible, abbr, title, english, group, summary });
/** A book of the Old Testament, which the treebank lacks: its code is eBible's. */
const old = (slug: string, ebible: string, abbr: string, title: string, english: string, group: Group, summary: string) =>
  book(slug, ebible, ebible, abbr, title, english, group, summary);

export const BOOKS: readonly VulgateBook[] = [
  old("genesis", "GEN", "Gen", "Genesis", "Genesis", "Pentateuch",
    "The creation, the fall and the flood, and the patriarchs Abraham, Isaac, Jacob and Joseph."),
  old("exodus", "EXO", "Ex", "Exodus", "Exodus", "Pentateuch",
    "Moses, the plagues of Egypt, the crossing of the Red Sea and the Law given on Sinai."),
  old("leviticus", "LEV", "Lev", "Leviticus", "Leviticus", "Pentateuch",
    "The laws of sacrifice and of the priesthood, of clean and unclean, and of the holy days."),
  old("numbers", "NUM", "Num", "Numeri", "Numbers", "Pentateuch",
    "The numbering of Israel and its forty years in the wilderness, from Sinai to the plains of Moab."),
  old("deuteronomy", "DEU", "Deut", "Deuteronomium", "Deuteronomy", "Pentateuch",
    "Moses’ last discourses on the Law beyond the Jordan, his canticle and his death."),
  old("joshua", "JOS", "Jos", "Iosue", "Josue (Joshua)", "Historical Books",
    "The conquest of Chanaan under Josue: Jericho, the sun standing still, the division of the land."),
  old("judges", "JDG", "Judg", "Iudicum", "Judges", "Historical Books",
    "Israel’s deliverers between Josue and the kings: Debbora, Gedeon, Jephte and Samson."),
  old("ruth", "RUT", "Ruth", "Ruth", "Ruth", "Historical Books",
    "The Moabite widow who follows Noemi to Bethlehem and marries Booz: the great-grandmother of David."),
  old("1-samuel", "1SA", "1 Kgs", "Regum I", "1 Kings (1 Samuel)", "Historical Books",
    "Samuel, the anointing of Saul, and David and Goliath."),
  old("2-samuel", "2SA", "2 Kgs", "Regum II", "2 Kings (2 Samuel)", "Historical Books",
    "The reign of David: Jerusalem, Bethsabee, and the rebellion of Absalom."),
  old("1-kings", "1KI", "3 Kgs", "Regum III", "3 Kings (1 Kings)", "Historical Books",
    "Solomon and his Temple, the kingdom divided, and the prophet Elias."),
  old("2-kings", "2KI", "4 Kgs", "Regum IV", "4 Kings (2 Kings)", "Historical Books",
    "Eliseus, the fall of Samaria and of Jerusalem, and the exile to Babylon."),
  old("1-chronicles", "1CH", "1 Par", "Paralipomenon I", "1 Paralipomenon (1 Chronicles)", "Historical Books",
    "The genealogies from Adam, and the reign of David told again."),
  old("2-chronicles", "2CH", "2 Par", "Paralipomenon II", "2 Paralipomenon (2 Chronicles)", "Historical Books",
    "Solomon and the kings of Juda told again, to the edict of Cyrus."),
  old("ezra", "EZR", "1 Esd", "Esdrae", "1 Esdras (Ezra)", "Historical Books",
    "The return from Babylon and the rebuilding of the Temple."),
  old("nehemiah", "NEH", "2 Esd", "Nehemiae", "2 Esdras (Nehemiah)", "Historical Books",
    "Nehemias rebuilds the walls of Jerusalem, and Esdras reads the Law to the people."),
  old("tobit", "TOB", "Tob", "Tobiae", "Tobias (Tobit)", "Historical Books",
    "The blind Tobias, his son’s journey with the angel Raphael, and Sara freed from the devil."),
  old("judith", "JDT", "Jdt", "Iudith", "Judith", "Historical Books",
    "The widow of Bethulia who saves her city by beheading Holofernes."),
  old("esther", "EST", "Esth", "Esther", "Esther", "Historical Books",
    "The queen of Assuerus who saves her people from Aman, with the Greek additions at the end."),
  old("job", "JOB", "Job", "Iob", "Job", "Wisdom Books",
    "The just man tried by suffering, his friends’ counsel, and God’s answer out of the whirlwind."),
  old("psalms", "PSA", "Ps", "Psalmi", "Psalms", "Wisdom Books",
    "The hundred and fifty psalms in Jerome’s Gallican Psalter, numbered as in the Greek: Dominus regit me is the 22nd."),
  old("proverbs", "PRO", "Prov", "Proverbia", "Proverbs", "Wisdom Books",
    "The sayings of Solomon: the fear of the Lord is the beginning of wisdom."),
  old("ecclesiastes", "ECC", "Eccles", "Ecclesiastes", "Ecclesiastes", "Wisdom Books",
    "Vanity of vanities: the Preacher on all things that pass under the sun."),
  old("song-of-songs", "SOL", "Cant", "Canticum Canticorum", "Canticle of Canticles (Song of Songs)", "Wisdom Books",
    "The songs of the bride and the bridegroom."),
  old("wisdom", "WIS", "Wis", "Sapientia", "Wisdom", "Wisdom Books",
    "Solomon’s praise of Wisdom, the vapour of the power of God, and the lot of the just and of the wicked."),
  old("sirach", "SIR", "Ecclus", "Ecclesiasticus", "Ecclesiasticus (Sirach)", "Wisdom Books",
    "The wisdom of Jesus the son of Sirach, ending in the praise of the famous men of Israel."),
  old("isaiah", "ISA", "Is", "Isaias", "Isaias (Isaiah)", "Prophets",
    "The prophet of Juda: Ecce virgo concipiet, the comfort of Israel and the suffering servant."),
  old("jeremiah", "JER", "Jer", "Ieremias", "Jeremias (Jeremiah)", "Prophets",
    "The prophet of Jerusalem’s last years: the new covenant and the fall of the city."),
  old("lamentations", "LAM", "Lam", "Lamentationes", "Lamentations", "Prophets",
    "Laments over fallen Jerusalem, their verses headed by the letters of the Hebrew alphabet."),
  old("baruch", "BAR", "Bar", "Baruch", "Baruch", "Prophets",
    "The confession of the exiles in Babylon, and the letter of Jeremias against idols."),
  old("ezekiel", "EZE", "Ezech", "Ezechiel", "Ezechiel (Ezekiel)", "Prophets",
    "The prophet of the exile: the chariot of God, the valley of dry bones and the new Temple."),
  old("daniel", "DAN", "Dan", "Daniel", "Daniel", "Prophets",
    "Daniel in Babylon: the fiery furnace and the canticle of the three children, the lions’ den, the visions, " +
      "Susanna and Bel."),
  old("hosea", "HOS", "Os", "Osee", "Osee (Hosea)", "Prophets",
    "The prophet’s unfaithful wife as unfaithful Israel, whom God loves still."),
  old("joel", "JOE", "Joel", "Ioel", "Joel", "Prophets",
    "The plague of locusts, and the spirit poured out upon all flesh."),
  old("amos", "AMO", "Amos", "Amos", "Amos", "Prophets",
    "The herdsman of Thecue against the injustice of Israel."),
  old("obadiah", "OBA", "Abd", "Abdias", "Abdias (Obadiah)", "Prophets",
    "The shortest book of the Old Testament: a prophecy against Edom."),
  old("jonah", "JON", "Jon", "Ionas", "Jonas (Jonah)", "Prophets",
    "The prophet who flees by sea, is swallowed by the fish, and preaches to Ninive."),
  old("micah", "MIC", "Mich", "Michaeas", "Micheas (Micah)", "Prophets",
    "Judgment on Samaria and Jerusalem, and the ruler to come out of Bethlehem."),
  old("nahum", "NAH", "Nah", "Nahum", "Nahum", "Prophets",
    "The fall of Ninive."),
  old("habakkuk", "HAB", "Hab", "Habacuc", "Habacuc (Habakkuk)", "Prophets",
    "The prophet’s complaint and God’s answer: the just shall live in his faith."),
  old("zephaniah", "ZEP", "Soph", "Sophonias", "Sophonias (Zephaniah)", "Prophets",
    "The day of the Lord: dies irae, dies illa."),
  old("haggai", "HAG", "Agg", "Aggaeus", "Aggeus (Haggai)", "Prophets",
    "The call to rebuild the Temple after the exile."),
  old("zechariah", "ZEC", "Zach", "Zacharias", "Zacharias (Zechariah)", "Prophets",
    "Visions of Jerusalem restored, and the king who comes riding upon an ass."),
  old("malachi", "MAL", "Mal", "Malachias", "Malachias (Malachi)", "Prophets",
    "The last of the prophets: the clean oblation among the Gentiles, and Elias who is to come."),
  old("1-maccabees", "1MA", "1 Mach", "Machabaeorum I", "1 Machabees (1 Maccabees)", "Machabees",
    "The revolt of Mathathias and his sons against Antiochus Epiphanes, and the cleansing of the Temple."),
  old("2-maccabees", "2MA", "2 Mach", "Machabaeorum II", "2 Machabees (2 Maccabees)", "Machabees",
    "The persecution under Antiochus, the martyrs, and the victories of Judas Machabeus."),
  book("matthew", "MATT", "MAT", "Mt", "Secundum Mattheum", "The Gospel according to Matthew", "Gospels",
    "The genealogy and birth of Jesus, the Sermon on the Mount, the parables of the kingdom, the Passion and the " +
      "Resurrection."),
  book("mark", "MARK", "MAR", "Mk", "Secundum Marcum", "The Gospel according to Mark", "Gospels",
    "The shortest Gospel: from John the Baptist to the empty tomb."),
  book("luke", "LUKE", "LUK", "Lk", "Secundum Lucam", "The Gospel according to Luke", "Gospels",
    "The Magnificat and the Nativity, the Good Samaritan and the Prodigal Son, the road to Emmaus."),
  book("john", "JOHN", "JOH", "Jn", "Secundum Iohannem", "The Gospel according to John", "Gospels",
    "In principio erat Verbum: the signs, the discourses at the Last Supper, the Passion and the Resurrection."),
  book("acts", "ACTS", "ACT", "Acts", "Actus Apostolorum", "The Acts of the Apostles", "Acts",
    "Pentecost, the church in Jerusalem, the conversion of Paul and his journeys as far as Rome."),
  book("romans", "ROM", "ROM", "Rom", "Ad Romanos", "Romans", "Epistles of Paul",
    "Paul’s fullest statement of justification by faith, written to a church he had not yet visited."),
  book("1-corinthians", "1COR", "1CO", "1 Cor", "Ad Corinthios I", "1 Corinthians", "Epistles of Paul",
    "Factions, marriage, the Lord’s Supper, the gifts of the Spirit, the hymn to charity and the resurrection."),
  book("2-corinthians", "2COR", "2CO", "2 Cor", "Ad Corinthios II", "2 Corinthians", "Epistles of Paul",
    "Paul defends his ministry: strength made perfect in weakness."),
  book("galatians", "GAL", "GAL", "Gal", "Ad Galatas", "Galatians", "Epistles of Paul",
    "Against those who would bind the Gentiles to the Law: freedom in Christ."),
  book("ephesians", "EPH", "EPH", "Eph", "Ad Ephesios", "Ephesians", "Epistles of Paul",
    "The mystery of the Church as the body of Christ, and the armour of God."),
  book("philippians", "PHIL", "PHI", "Phil", "Ad Philippenses", "Philippians", "Epistles of Paul",
    "A letter of joy from prison, with the hymn of Christ who emptied himself."),
  book("colossians", "COL", "COL", "Col", "Ad Colossenses", "Colossians", "Epistles of Paul",
    "Christ the image of the invisible God, head of the body, against the worship of angels."),
  book("1-thessalonians", "1THESS", "1TH", "1 Thess", "Ad Thessalonicenses I", "1 Thessalonians", "Epistles of Paul",
    "Paul’s earliest letter: thanks, encouragement and the coming of the Lord."),
  book("2-thessalonians", "2THESS", "2TH", "2 Thess", "Ad Thessalonicenses II", "2 Thessalonians", "Epistles of Paul",
    "The man of sin who must come first, and a warning to the idle."),
  book("1-timothy", "1TIM", "1TI", "1 Tim", "Ad Timotheum I", "1 Timothy", "Epistles of Paul",
    "Instructions to Timothy on doctrine, prayer and the bishops, deacons and widows of the church."),
  book("2-timothy", "2TIM", "2TI", "2 Tim", "Ad Timotheum II", "2 Timothy", "Epistles of Paul",
    "Paul’s last charge to Timothy: I have fought a good fight, I have finished my course."),
  book("titus", "TIT", "TIT", "Tit", "Ad Titum", "Titus", "Epistles of Paul",
    "Instructions to Titus for the churches of Crete."),
  book("philemon", "PHILEM", "PHM", "Phlm", "Ad Philemonem", "Philemon", "Epistles of Paul",
    "Paul sends the runaway slave Onesimus back to his master as a brother."),
  book("hebrews", "HEB", "HEB", "Heb", "Ad Hebraeos", "Hebrews", "Epistles of Paul",
    "Christ the high priest of a better covenant, and the cloud of witnesses of faith."),
  book("james", "JAS", "JAM", "Jas", "Epistula Iacobi", "James", "Catholic Epistles",
    "Faith without works is dead; the tongue a fire."),
  book("1-peter", "1PET", "1PE", "1 Pet", "Epistula Petri I", "1 Peter", "Catholic Epistles",
    "To the scattered churches of Asia Minor: hope and patience in suffering."),
  book("2-peter", "2PET", "2PE", "2 Pet", "Epistula Petri II", "2 Peter", "Catholic Epistles",
    "Against false teachers, and on the day of the Lord that comes as a thief."),
  book("1-john", "1JOHN", "1JO", "1 Jn", "Epistula Iohannis I", "1 John", "Catholic Epistles",
    "God is light; God is love."),
  book("2-john", "2JOHN", "2JO", "2 Jn", "Epistula Iohannis II", "2 John", "Catholic Epistles",
    "The elder to the elect lady: walk in love, beware of deceivers."),
  book("3-john", "3JOHN", "3JO", "3 Jn", "Epistula Iohannis III", "3 John", "Catholic Epistles",
    "The elder to Gaius, on hospitality."),
  book("jude", "JUDE", "JUD", "Jude", "Epistula Iudae", "Jude", "Catholic Epistles",
    "Contend for the faith once delivered to the saints."),
  book("apocalypse", "REV", "REV", "Apoc", "Apocalypsis Iohannis", "The Apocalypse (Revelation)", "Apocalypse",
    "John’s vision on Patmos: the seven churches, the seals and trumpets, the beast and the new Jerusalem."),
];
