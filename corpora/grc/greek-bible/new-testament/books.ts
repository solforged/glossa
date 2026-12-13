// The 27 books of the Greek New Testament in the order of the English Bible: each one's slug, PROIEL's and
// scripts/core/kjv.ts's code, the file of the Tischendorf edition that holds it, its citation abbreviation (the SBL
// Handbook of Style's, as the Hebrew Bible edition's), its English and Greek titles, home-page group and summary.
export const GROUPS = ["Gospels and Acts", "Epistles of Paul", "Hebrews and the General Epistles", "Revelation"] as const;

export interface Book {
  slug: string;
  /** PROIEL's code of the book, as scripts/core/kjv.ts names it: "MATT". */
  code: string;
  /** The book's file in the Tischendorf edition's word-per-line text (Online Bible names): "MT". */
  file: string;
  abbr: string;
  title: string;
  /** The book's title in Greek, as editions head it. */
  greek: string;
  group: (typeof GROUPS)[number];
  summary: string;
}

const book = (
  slug: string, code: string, file: string, abbr: string, title: string, greek: string, group: Book["group"], summary: string,
): Book => ({ slug, code, file, abbr, title, greek, group, summary });

export const BOOKS: readonly Book[] = [
  book("matthew", "MATT", "MT", "Matt", "Matthew", "Κατὰ Μαθθαῖον", "Gospels and Acts",
    "The genealogy and birth of Jesus, the Sermon on the Mount, the parables of the kingdom, the Passion and the " +
      "Resurrection."),
  book("mark", "MARK", "MR", "Mark", "Mark", "Κατὰ Μᾶρκον", "Gospels and Acts",
    "The shortest Gospel, from John the Baptist in the wilderness to the empty tomb."),
  book("luke", "LUKE", "LU", "Luke", "Luke", "Κατὰ Λουκᾶν", "Gospels and Acts",
    "The births of John and Jesus, the parables of the Good Samaritan and the Prodigal Son, the journey to Jerusalem " +
      "and the road to Emmaus."),
  book("john", "JOHN", "JOH", "John", "John", "Κατὰ Ἰωάννην", "Gospels and Acts",
    "The Word made flesh, the signs, the discourses of the Last Supper, the Passion and the appearances of the risen " +
      "Jesus."),
  book("acts", "ACTS", "AC", "Acts", "Acts of the Apostles", "Πράξεις Ἀποστόλων", "Gospels and Acts",
    "Pentecost and the church in Jerusalem, the conversion of Paul and his journeys, ending with Paul a prisoner in " +
      "Rome."),
  book("romans", "ROM", "RO", "Rom", "Romans", "Πρὸς Ῥωμαίους", "Epistles of Paul",
    "Paul’s longest letter, to a church he had not yet visited: sin, faith and justification, Israel, and life in " +
      "the church."),
  book("1-corinthians", "1COR", "1CO", "1 Cor", "1 Corinthians", "Πρὸς Κορινθίους αʹ", "Epistles of Paul",
    "Divisions in the church, marriage, food offered to idols, worship and spiritual gifts, the chapter on love, and " +
      "the resurrection."),
  book("2-corinthians", "2COR", "2CO", "2 Cor", "2 Corinthians", "Πρὸς Κορινθίους βʹ", "Epistles of Paul",
    "Paul’s defence of his ministry, the collection for Jerusalem, and his boasting in weakness."),
  book("galatians", "GAL", "GA", "Gal", "Galatians", "Πρὸς Γαλάτας", "Epistles of Paul",
    "Against circumcising Gentile believers: Paul’s call, his clash with Peter at Antioch, and freedom in Christ."),
  book("ephesians", "EPH", "EPH", "Eph", "Ephesians", "Πρὸς Ἐφεσίους", "Epistles of Paul",
    "The church as the body of Christ, the duties of the household, and the armour of God."),
  book("philippians", "PHIL", "PHP", "Phil", "Philippians", "Πρὸς Φιλιππησίους", "Epistles of Paul",
    "A letter from prison: the hymn of Christ who emptied himself, and joy."),
  book("colossians", "COL", "COL", "Col", "Colossians", "Πρὸς Κολοσσαεῖς", "Epistles of Paul",
    "Christ the image of the invisible God, against a philosophy of observances."),
  book("1-thessalonians", "1THESS", "1TH", "1 Thess", "1 Thessalonians", "Πρὸς Θεσσαλονικεῖς αʹ", "Epistles of Paul",
    "Thanksgiving for a young church, and the coming of the Lord."),
  book("2-thessalonians", "2THESS", "2TH", "2 Thess", "2 Thessalonians", "Πρὸς Θεσσαλονικεῖς βʹ", "Epistles of Paul",
    "The day of the Lord is not yet come: the man of sin, and a warning against idleness."),
  book("1-timothy", "1TIM", "1TI", "1 Tim", "1 Timothy", "Πρὸς Τιμόθεον αʹ", "Epistles of Paul",
    "Instructions for a church: false teachers, prayer, bishops, deacons and widows."),
  book("2-timothy", "2TIM", "2TI", "2 Tim", "2 Timothy", "Πρὸς Τιμόθεον βʹ", "Epistles of Paul",
    "Paul’s farewell from prison: “I have fought a good fight.”"),
  book("titus", "TIT", "TIT", "Titus", "Titus", "Πρὸς Τίτον", "Epistles of Paul",
    "Appointing elders in Crete, and the conduct of a Christian household."),
  book("philemon", "PHILEM", "PHM", "Phlm", "Philemon", "Πρὸς Φιλήμονα", "Epistles of Paul",
    "A short letter to Philemon on behalf of Onesimus, his slave."),
  book("hebrews", "HEB", "HEB", "Heb", "Hebrews", "Πρὸς Ἑβραίους", "Hebrews and the General Epistles",
    "A sermon on Christ the high priest, the new covenant, and the faith of the fathers."),
  book("james", "JAS", "JAS", "Jas", "James", "Ἰακώβου", "Hebrews and the General Epistles",
    "Wisdom on trials, the tongue, rich and poor, and faith without works."),
  book("1-peter", "1PET", "1PE", "1 Pet", "1 Peter", "Πέτρου αʹ", "Hebrews and the General Epistles",
    "To the Christians scattered through Asia Minor: suffering, hope, and conduct among the Gentiles."),
  book("2-peter", "2PET", "2PE", "2 Pet", "2 Peter", "Πέτρου βʹ", "Hebrews and the General Epistles",
    "Against false teachers, and on why the Lord’s coming tarries."),
  book("1-john", "1JOHN", "1JO", "1 John", "1 John", "Ἰωάννου αʹ", "Hebrews and the General Epistles",
    "God is light and God is love: walking in the light and loving one another."),
  book("2-john", "2JOHN", "2JO", "2 John", "2 John", "Ἰωάννου βʹ", "Hebrews and the General Epistles",
    "A short letter to “the elect lady and her children”."),
  book("3-john", "3JOHN", "3JO", "3 John", "3 John", "Ἰωάννου γʹ", "Hebrews and the General Epistles",
    "A short letter to Gaius, praising him and censuring Diotrephes."),
  book("jude", "JUDE", "JUDE", "Jude", "Jude", "Ἰούδα", "Hebrews and the General Epistles",
    "A warning against ungodly men who have crept in, citing the prophecy of Enoch."),
  book("revelation", "REV", "RE", "Rev", "Revelation", "Ἀποκάλυψις Ἰωάννου", "Revelation",
    "John’s vision on Patmos: the letters to the seven churches, the seals, trumpets and vials, and the new " +
      "Jerusalem."),
];
