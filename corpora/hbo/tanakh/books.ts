// The 39 books of the Hebrew Bible in the order of the Jewish Publication Society's 1917 translation, which is the
// order of the printed Hebrew Bible: the Torah, the Prophets (Nevi'im) and the Writings (Ketuvim). Each book is one
// work. `osis` names the book's file in OSHB (wlc/<osis>.xml), `jps` eBible's file of the translation, and `opening`
// the first words as eBible copies the print's small capitals and as the reader prints them (lib/jps.ts).

export type CollectionId = "torah" | "neviim" | "ketuvim";

export interface Book {
  slug: string;
  osis: string;
  jps: string;
  /** Citation abbreviation, as the SBL Handbook of Style gives it. */
  abbr: string;
  title: string;
  /** The Hebrew name, transliterated. */
  hebrew: string;
  collection: CollectionId;
  group: string;
  summary: string;
  opening: readonly [string, string];
}

export const COLLECTIONS: readonly { id: CollectionId; title: string; subtitle: string }[] = [
  { id: "torah", title: "Torah", subtitle: "The Law: the five books of Moses" },
  { id: "neviim", title: "Nevi’im", subtitle: "The Prophets" },
  { id: "ketuvim", title: "Ketuvim", subtitle: "The Writings" },
];

/** Home-page groups in order; each belongs to one collection. */
export const GROUPS = [
  "Torah", "Former Prophets", "Latter Prophets", "The Twelve", "Psalms, Proverbs and Job", "The Five Scrolls",
  "Daniel, Ezra, Nehemiah and Chronicles",
] as const;

type Group = (typeof GROUPS)[number];
const book = (
  slug: string, osis: string, jps: string, abbr: string, title: string, hebrew: string, collection: CollectionId,
  group: Group, opening: readonly [string, string], summary: string,
): Book => ({ slug, osis, jps, abbr, title, hebrew, collection, group, summary, opening });

export const BOOKS: readonly Book[] = [
  book("genesis", "Gen", "02-GENengjps.usfm", "Gen", "Genesis", "Bereshit", "torah", "Torah", ["IN THE", "In the"],
    "Creation, the flood and the nations, and the stories of Abraham, Isaac, Jacob and Joseph, ending with Israel’s " +
    "family in Egypt."),
  book("exodus", "Exod", "03-EXOengjps.usfm", "Exod", "Exodus", "Shemot", "torah", "Torah", ["NOW THESE", "Now these"],
    "Bondage in Egypt, Moses, the plagues and the Passover, the crossing of the sea, the covenant and the Ten " +
    "Commandments at Sinai, the golden calf, and the building of the tabernacle."),
  book("leviticus", "Lev", "04-LEVengjps.usfm", "Lev", "Leviticus", "Vayikra", "torah", "Torah", ["THE LORD", "The LORD"],
    "The offerings, the priesthood, clean and unclean, the Day of Atonement, the holiness code, the festivals and " +
    "the sabbatical and jubilee years."),
  book("numbers", "Num", "05-NUMengjps.usfm", "Num", "Numbers", "Bemidbar", "torah", "Torah",
    ["AND THE LORD", "And the LORD"],
    "The census and the order of the camp, the march from Sinai, the spies and the forty years in the wilderness, " +
    "Korah’s rebellion, Balaam, and the plains of Moab."),
  book("deuteronomy", "Deut", "06-DEUengjps.usfm", "Deut", "Deuteronomy", "Devarim", "torah", "Torah",
    ["THESE ARE", "These are"],
    "Moses’ last speeches in the plains of Moab: the history retold, the Shema, the laws of the covenant, the " +
    "blessings and curses, his song and blessing, and his death."),
  book("joshua", "Josh", "07-JOSengjps.usfm", "Josh", "Joshua", "Yehoshua", "neviim", "Former Prophets",
    ["NOW IT", "Now it"],
    "The crossing of the Jordan, the fall of Jericho and the conquest of Canaan, the division of the land among the " +
    "tribes, and Joshua’s farewell."),
  book("judges", "Judg", "08-JDGengjps.usfm", "Judg", "Judges", "Shofetim", "neviim", "Former Prophets",
    ["AND IT", "And it"],
    "Israel in the land before the kings: Deborah, Gideon, Jephthah and Samson, and the stories of Micah’s idol and " +
    "the outrage at Gibeah."),
  book("1-samuel", "1Sam", "10-1SAengjps.usfm", "1 Sam", "1 Samuel", "Shemuel I", "neviim", "Former Prophets",
    ["NOW THERE", "Now there"],
    "Hannah and the birth of Samuel, the ark among the Philistines, Saul made king and rejected, and the rise of " +
    "David to Saul’s death on Mount Gilboa."),
  book("2-samuel", "2Sam", "11-2SAengjps.usfm", "2 Sam", "2 Samuel", "Shemuel II", "neviim", "Former Prophets",
    ["AND IT", "And it"],
    "David’s reign: Jerusalem and the ark, the promise to his house, Bath-sheba, the revolt of Absalom, and the last " +
    "years."),
  book("1-kings", "1Kgs", "12-1KIengjps.usfm", "1 Kgs", "1 Kings", "Melakhim I", "neviim", "Former Prophets",
    ["NOW KING", "Now king"],
    "Solomon and the temple, the division of the kingdom, the kings of Israel and Judah, and Elijah against Ahab and " +
    "Jezebel."),
  book("2-kings", "2Kgs", "13-2KIengjps.usfm", "2 Kgs", "2 Kings", "Melakhim II", "neviim", "Former Prophets",
    ["AND MOAB", "And Moab"],
    "Elisha, the fall of Samaria to Assyria, Hezekiah and Josiah, and the fall of Jerusalem to Babylon."),
  book("isaiah", "Isa", "24-ISAengjps.usfm", "Isa", "Isaiah", "Yeshayahu", "neviim", "Latter Prophets",
    ["THE VISION", "The vision"],
    "Prophecies against Judah and the nations, the call in the temple, Immanuel, Hezekiah and Sennacherib, and the " +
    "comfort of the exiles and the servant of the LORD."),
  book("jeremiah", "Jer", "25-JERengjps.usfm", "Jer", "Jeremiah", "Yirmeyahu", "neviim", "Latter Prophets",
    ["THE WORDS", "The words"],
    "The prophet’s call, his warnings to Judah before the fall of Jerusalem, his trials and confessions, the new " +
    "covenant, and the oracles against the nations."),
  book("ezekiel", "Ezek", "27-EZKengjps.usfm", "Ezek", "Ezekiel", "Yehezkel", "neviim", "Latter Prophets",
    ["NOW IT", "Now it"],
    "The visions of the prophet among the exiles in Babylon: the chariot, the glory leaving the temple, the valley of " +
    "dry bones, and the restored temple and land."),
  book("hosea", "Hos", "29-HOSengjps.usfm", "Hos", "Hosea", "Hoshea", "neviim", "The Twelve",
    ["THE WORD", "The word"], "The prophet’s marriage as a figure of Israel’s faithlessness, and the LORD’s love."),
  book("joel", "Joel", "30-JOLengjps.usfm", "Joel", "Joel", "Yoel", "neviim", "The Twelve", ["THE WORD", "The word"],
    "The plague of locusts, the call to repent, the spirit poured out, and the day of the LORD."),
  book("amos", "Amos", "31-AMOengjps.usfm", "Amos", "Amos", "Amos", "neviim", "The Twelve", ["THE WORDS", "The words"],
    "The herdsman of Tekoa against the nations and against Israel’s injustice, and his visions."),
  book("obadiah", "Obad", "32-OBAengjps.usfm", "Obad", "Obadiah", "Ovadyah", "neviim", "The Twelve",
    ["THE VISION", "The vision"], "The vision against Edom."),
  book("jonah", "Jonah", "33-JONengjps.usfm", "Jonah", "Jonah", "Yonah", "neviim", "The Twelve",
    ["NOW THE WORD", "Now the word"], "The prophet’s flight, the great fish, and the repentance of Nineveh."),
  book("micah", "Mic", "34-MICengjps.usfm", "Mic", "Micah", "Mikhah", "neviim", "The Twelve",
    ["THE WORD", "The word"], "Judgment on Samaria and Jerusalem, the ruler from Bethlehem, and what the LORD requires."),
  book("nahum", "Nah", "35-NAMengjps.usfm", "Nah", "Nahum", "Nahum", "neviim", "The Twelve",
    ["THE BURDEN", "The burden"], "The fall of Nineveh."),
  book("habakkuk", "Hab", "36-HABengjps.usfm", "Hab", "Habakkuk", "Havakkuk", "neviim", "The Twelve",
    ["THE BURDEN", "The burden"], "The prophet’s complaint and the LORD’s answer, and his prayer."),
  book("zephaniah", "Zeph", "37-ZEPengjps.usfm", "Zeph", "Zephaniah", "Tsefanyah", "neviim", "The Twelve",
    ["THE WORD", "The word"], "The day of the LORD against Judah and the nations, and the remnant."),
  book("haggai", "Hag", "38-HAGengjps.usfm", "Hag", "Haggai", "Haggai", "neviim", "The Twelve",
    ["IN THE", "In the"], "The call to rebuild the temple after the return from Babylon."),
  book("zechariah", "Zech", "39-ZECengjps.usfm", "Zech", "Zechariah", "Zekharyah", "neviim", "The Twelve",
    ["IN THE", "In the"], "The night visions of the returned exiles’ prophet, and the oracles on the coming king."),
  book("malachi", "Mal", "40-MALengjps.usfm", "Mal", "Malachi", "Malakhi", "neviim", "The Twelve",
    ["THE BURDEN", "The burden"], "Disputes with priests and people, and the coming of Elijah."),
  book("psalms", "Ps", "20-PSAengjps.usfm", "Ps", "Psalms", "Tehillim", "ketuvim", "Psalms, Proverbs and Job",
    ["HAPPY IS", "Happy is"], "The hundred and fifty psalms, in five books."),
  book("proverbs", "Prov", "21-PROengjps.usfm", "Prov", "Proverbs", "Mishlei", "ketuvim", "Psalms, Proverbs and Job",
    ["THE PROVERBS", "The proverbs"],
    "A father’s teaching and Wisdom’s call, the proverbs of Solomon, the sayings of the wise, and the woman of valour."),
  book("job", "Job", "19-JOBengjps.usfm", "Job", "Job", "Iyov", "ketuvim", "Psalms, Proverbs and Job",
    ["THERE", "There"],
    "The trial of a righteous man, his debate with his three friends and Elihu, and the LORD’s answer out of the " +
    "whirlwind."),
  book("song-of-songs", "Song", "23-SNGengjps.usfm", "Song", "Song of Songs", "Shir ha-Shirim", "ketuvim",
    "The Five Scrolls", ["THE SONG", "The song"], "Songs of love between the lover and his beloved."),
  book("ruth", "Ruth", "09-RUTengjps.usfm", "Ruth", "Ruth", "Rut", "ketuvim", "The Five Scrolls", ["AND IT", "And it"],
    "The Moabite widow who follows Naomi to Bethlehem and marries Boaz, ancestress of David."),
  book("lamentations", "Lam", "26-LAMengjps.usfm", "Lam", "Lamentations", "Eikhah", "ketuvim", "The Five Scrolls",
    ["HOW DOTH", "How doth"], "Five laments, four of them acrostics, over the fall of Jerusalem."),
  book("ecclesiastes", "Eccl", "22-ECCengjps.usfm", "Eccl", "Ecclesiastes", "Kohelet", "ketuvim", "The Five Scrolls",
    ["THE WORDS OF", "The words of"], "Koheleth’s reflections on vanity, wisdom, toil and death."),
  book("esther", "Esth", "18-ESTengjps.usfm", "Esth", "Esther", "Ester", "ketuvim", "The Five Scrolls",
    ["NOW IT", "Now it"],
    "The Jewish queen of Ahasuerus who, with Mordecai, foils Haman’s plot, and the origin of Purim."),
  book("daniel", "Dan", "28-DANengjps.usfm", "Dan", "Daniel", "Daniyyel", "ketuvim",
    "Daniel, Ezra, Nehemiah and Chronicles", ["IN THE", "In the"],
    "Daniel and his companions at the Babylonian court, the fiery furnace and the lions’ den, and his visions of " +
    "the four kingdoms; chapters 2:4 to 7 are in Aramaic."),
  book("ezra", "Ezra", "16-EZRengjps.usfm", "Ezra", "Ezra", "Ezra", "ketuvim", "Daniel, Ezra, Nehemiah and Chronicles",
    ["NOW IN", "Now in"],
    "The return from Babylon under Cyrus, the rebuilding of the temple, and Ezra’s mission; partly in Aramaic."),
  book("nehemiah", "Neh", "17-NEHengjps.usfm", "Neh", "Nehemiah", "Nehemyah", "ketuvim",
    "Daniel, Ezra, Nehemiah and Chronicles", ["THE WORDS", "The words"],
    "Nehemiah rebuilds the walls of Jerusalem, Ezra reads the law, and the people renew the covenant."),
  book("1-chronicles", "1Chr", "14-1CHengjps.usfm", "1 Chr", "1 Chronicles", "Divrei ha-Yamim I", "ketuvim",
    "Daniel, Ezra, Nehemiah and Chronicles", ["ADAM, SETH,", "Adam, Seth,"],
    "The genealogies from Adam, and the reign of David with his preparations for the temple."),
  book("2-chronicles", "2Chr", "15-2CHengjps.usfm", "2 Chr", "2 Chronicles", "Divrei ha-Yamim II", "ketuvim",
    "Daniel, Ezra, Nehemiah and Chronicles", ["AND SOLOMON", "And Solomon"],
    "Solomon and the temple, the kings of Judah to the exile, and Cyrus’ decree."),
];
