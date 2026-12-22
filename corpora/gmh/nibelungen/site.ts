// Two Middle High German epics. The Nibelungenlied in Bartsch and de Boor's text of manuscript B, lemmatized by
// MHDBDB and tagged by machine, beside George Henry Needler's verse translation, a stanza to a row and a work to each
// of the thirty-nine adventures. Parzival, Books I–VI, as lemmatized by MHDBDB, beside Jessie L. Weston's verse
// translation, thirty lines to a row and a work to each book.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const PARZIVAL = "Parzival, Books I–VI";
const GROUPS = ["Part One: Siegfried’s Death", "Part Two: Kriemhild’s Revenge", PARZIVAL] as const;
const LEVELS = [{ name: "Adventure" }, { name: "Stanza" }] as const;
const SOURCES = {
  gmh: "Bartsch and de Boor, manuscript B, as lemmatized by MHDBDB (CC BY-NC-SA 4.0); grammar machine-tagged",
  en: "George Henry Needler (1904)",
};

/** The adventures' English headings (Needler's) and what happens in each. */
export const ADVENTURES: readonly (readonly [string, string])[] = [
  ["Kriemhild’s Dream", "Kriemhild grows up at Worms under her brothers Gunther, Gernot and Giselher. She dreams of a " +
    "falcon torn by two eagles, and her mother Ute reads it as the husband she will lose."],
  ["Siegfried", "Siegfried, son of Siegmund and Sieglind, grows up at Xanten in the Netherlands and is knighted at a " +
    "great festival."],
  ["How Siegfried Came to Worms", "Siegfried rides to Worms to woo Kriemhild. Hagen knows him by his deeds, the " +
    "Nibelung hoard and the dragon; Siegfried challenges Gunther, is calmed, and stays a year without seeing her."],
  ["How Siegfried Fought with the Saxons", "The Saxons and the Danes declare war on Burgundy. Siegfried leads the " +
    "Burgundians and takes both their kings, Liudeger and Liudegast, prisoner."],
  ["How Siegfried First Saw Kriemhild", "At the feast for the victory Siegfried sees Kriemhild for the first time and " +
    "spends twelve days at her side."],
  ["How Gunther Fared to Isenland to Brunhild", "Gunther resolves to win Brunhild, queen of Iceland, who must be " +
    "beaten in feats of strength. Siegfried agrees to help him for Kriemhild’s hand, and they sail with Hagen and " +
    "Dankwart."],
  ["How Gunther Won Brunhild", "Unseen in his cloak of invisibility, Siegfried throws the spear and the stone for " +
    "Gunther, who seems to win, while Siegfried poses as his vassal. Brunhild agrees to go with Gunther."],
  ["How Siegfried Fared to His Knights, the Nibelungen", "Siegfried sails to the land of the Nibelungs, overcomes the " +
    "giant and the dwarf Alberich who guard his hoard, and brings back a thousand knights."],
  ["How Siegfried Was Sent to Worms", "Gunther sends Siegfried ahead to Worms with the news, and the court makes " +
    "ready to receive the queen."],
  ["How Brunhild Was Received at Worms", "Gunther marries Brunhild and Siegfried Kriemhild. Brunhild hangs Gunther on " +
    "a nail on their wedding night; the next night Siegfried, unseen, subdues her and takes her ring and girdle."],
  ["How Siegfried Came Home with His Wife", "Siegfried takes Kriemhild home to Xanten, where Siegmund gives him the " +
    "crown, and their son is named Gunther."],
  ["How Gunther Bade Siegfried to the Feast", "Brunhild, who resents that a vassal does no service, persuades Gunther " +
    "to invite Siegfried and Kriemhild to Worms."],
  ["How They Fared to the Feast", "Siegfried, Kriemhild and Siegmund travel to Worms and are received with honour."],
  ["How the Queens Berated Each Other", "The queens quarrel over whose husband is the greater. At the minster door " +
    "Kriemhild calls Brunhild Siegfried’s concubine and shows the ring and girdle, and Hagen resolves on Siegfried’s " +
    "death."],
  ["How Siegfried Was Betrayed", "Hagen stages a false war, and Kriemhild, fearing for Siegfried, shows Hagen the one " +
    "place where he can be wounded, marking it with a cross on his clothes."],
  ["How Siegfried Was Slain", "On a hunt in the forest Hagen spears Siegfried in the back as he drinks at a spring."],
  ["How Kriemhild Mourned for Siegfried, and How He Was Buried", "Siegfried’s body is laid at Kriemhild’s door; his " +
    "wounds bleed again when Hagen comes to the bier. Kriemhild mourns and buries him."],
  ["How Siegmund Fared Home Again", "Siegmund returns to the Netherlands, and Kriemhild stays at Worms."],
  ["How the Nibelungen Hoard Was Brought to Worms", "Kriemhild is reconciled with Gunther, and the Nibelung hoard is " +
    "brought to Worms. Hagen, fearing the following her gifts win her, sinks it in the Rhine."],
  ["How King Etzel Sent to Burgundy for Kriemhild", "Etzel, king of the Huns, a widower, sends Margrave Rüdiger to " +
    "woo Kriemhild. She consents when Rüdiger swears to make good any wrong done to her."],
  ["How Kriemhild Fared to the Huns", "Kriemhild travels down the Danube to Etzel’s land, staying with Bishop Pilgrim " +
    "at Passau and with Rüdiger’s wife Gotelind at Bechelaren."],
  ["How Etzel Kept the Wedding-Feast with Kriemhild", "Etzel meets Kriemhild at Tulln, and the wedding is held at " +
    "Vienna with seventeen days of feasting."],
  ["How Kriemhild Thought to Avenge Her Wrong", "Years later Kriemhild, now mother of Etzel’s son Ortlieb, persuades " +
    "Etzel to invite her brothers to his court."],
  ["How Werbel and Schwemmel Brought the Message", "Etzel’s minstrels carry the invitation to Worms, and against " +
    "Hagen’s warning the kings accept."],
  ["How the Knights All Fared to the Huns", "The Burgundians set out. Water-women foretell that only the chaplain will " +
    "return; Hagen kills the ferryman, ferries the army over the Danube and throws the chaplain overboard, who swims " +
    "back."],
  ["How Gelfrat Was Slain by Dankwart", "The Bavarians Gelfrat and Else attack the rearguard by night and Dankwart " +
    "kills Gelfrat; at the border Eckewart warns of Kriemhild’s hatred."],
  ["How They Came to Bechelaren", "Rüdiger hosts the Burgundians at Bechelaren, betroths his daughter to Giselher and " +
    "gives them gifts, among them a shield for Hagen."],
  ["How the Burgundians Came to Etzel’s Castle", "Dietrich of Bern warns the Burgundians that Kriemhild still weeps " +
    "for Siegfried, and Kriemhild greets Giselher alone with a kiss."],
  ["How He Arose Not Before Her", "Hagen and Volker stay seated before Kriemhild, and Hagen, Siegfried’s sword across " +
    "his knees, owns to the killing."],
  ["How They Kept Guard", "Hagen and Volker keep watch over the hall where the Burgundians sleep and turn back the " +
    "armed Huns sent at night."],
  ["How They Went to Mass", "The Burgundians go to mass in armour. At the tournament Volker kills a Hun, and Etzel " +
    "keeps the peace."],
  ["How Bloedel Was Slain", "Bloedel, Etzel’s brother, won by Kriemhild’s promises, attacks the squires’ quarters and " +
    "is killed by Dankwart; the squires are slaughtered, and Dankwart cuts his way to the hall."],
  ["How the Burgundians Fought with the Huns", "Hagen strikes off the head of the boy Ortlieb at the feast, and the " +
    "fighting begins in the hall; Dietrich leads Etzel and Kriemhild out."],
  ["How They Cast Out the Dead", "The Burgundians throw seven thousand dead down the steps of the hall, and Hagen " +
    "taunts Etzel."],
  ["How Iring Was Slain", "Iring of Denmark wounds Hagen and is killed, and with him Irnfried and Hawart."],
  ["How the Queen Bade Set Fire to the Hall", "Kriemhild refuses peace unless Hagen is given up and has the hall set " +
    "on fire; the Burgundians live through the night by drinking the blood of the dead."],
  ["How the Margrave Rüdiger Was Slain", "Bound by his oath to Kriemhild and by his friendship with the Burgundians, " +
    "Rüdiger fights them, and he and Gernot kill each other."],
  ["How All Sir Dietrich’s Knights Were Slain", "Dietrich’s men, led by Hildebrand, fight the Burgundians against his " +
    "orders. All fall but Hildebrand, and of the Burgundians only Gunther and Hagen are left."],
  ["How Gunther and Hagen and Kriemhild Were Slain", "Dietrich overcomes Gunther and Hagen and gives them to " +
    "Kriemhild. Hagen will not tell where the hoard lies; she has Gunther beheaded and kills Hagen with Siegfried’s " +
    "sword, and Hildebrand strikes her down."],
];

/** Parzival's books: Weston's title of each, and what happens in it. */
export const PARZIVAL_BOOKS: readonly { slug: string; title: string; summary: string }[] = (
  [
    ["Gamuret", "Gahmuret of Anjou seeks fame in the East, wins the black queen Belakane, leaves her before their son " +
      "Feirefiz is born, and comes to Spain."],
    ["Herzeleide", "Gahmuret wins the tourney at Kanvoleis and with it Queen Herzeloyde. He is killed in the East, " +
      "and she bears his son Parzival."],
    ["Gurnemanz", "Herzeloyde brings up Parzival in the forest, ignorant of knighthood. He leaves her, shames " +
      "Jeschute, kills the Red Knight Ither at Arthur’s court and is taught chivalry by Gurnemanz."],
    ["Kondwiramur", "Parzival frees Queen Condwiramurs from her besiegers at Pelrapeire and marries her, and then " +
      "sets out to see his mother."],
    ["Anfortas", "At Munsalvaesche Parzival sees the Grail and the suffering of its king and asks no question. The " +
      "castle is empty by morning, and Sigune curses him."],
    ["Arthur", "Arthur’s court finds Parzival lost in thought over three drops of blood on the snow. He joins the " +
      "Round Table, where Cundrie the sorceress denounces him for his silence."],
  ] as const
).map(([title, summary], i) => ({ slug: `parzival-${i + 1}`, title, summary }));

const parzival: WorkInfo[] = PARZIVAL_BOOKS.map(({ slug, title, summary }, i) => ({
  slug, abbr: "Parz.", title: `Parzival, Book ${["I", "II", "III", "IV", "V", "VI"][i]}: ${title}`, english: "",
  summary, collection: "parzival", group: PARZIVAL, levels: [{ name: "Section" }, { name: "Line" }],
  sources: {
    gmh: "Wolfram von Eschenbach, after Leitzmann’s edition, as lemmatized by MHDBDB (CC BY-NC-SA 4.0)",
    en: "Jessie L. Weston (1894)",
  },
}));

// The title carries the heading itself, so the contents drawer lists it; there is no second English title to give.
const works: WorkInfo[] = ADVENTURES.map(([heading, summary], i) => ({
  slug: `adventure-${i + 1}`, abbr: `Nib. ${i + 1}`, title: `Adventure ${i + 1}: ${heading}`, english: "", summary,
  collection: "nibelungenlied", group: GROUPS[i < 19 ? 0 : 1], levels: LEVELS, sources: SOURCES,
}));

export const site: ReaderSite = {
  id: "nibelungen",
  name: "Nibelungenlied and Parzival",
  shortName: "Nibelungen & Parzival",
  eyebrow: "Der Nibelunge nôt · Parzivâl · Middle High German",
  lede: "Two epics of medieval Germany, of about 1200. The Nibelungenlied tells of Siegfried’s wooing of Kriemhild and " +
    "his murder, and of her revenge at the court of Etzel, king of the Huns; each stanza stands beside Needler’s " +
    "English stanza of the same number. Wolfram von Eschenbach’s Parzival, here to the end of its sixth book, follows " +
    "a fatherless youth to Arthur’s court and the castle of the Grail, beside Weston’s translation. Click any word for " +
    "its lemma and the glossary of Wright’s Middle High German Primer.",
  credits: "Middle High German text and lemmas: the Mittelhochdeutsche Begriffsdatenbank (MHDBDB, Salzburg), after " +
    "Karl Bartsch and Helmut de Boor’s edition of manuscript B and Albert Leitzmann’s of Parzival, " +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>: this reader’s Middle High ' +
    "German data may be reused only non-commercially and under the same licence. Grammar: proposed by a tagger " +
    "trained on the Referenzkorpus Mittelhochdeutsch and chosen by a language model, unchecked by hand. English: " +
    "George Henry Needler (1904) and Jessie L. Weston (1894), public domain, via Project Gutenberg. Dictionaries: Joseph Wright, A Middle High " +
    "German Primer (1917), public domain, via Project Gutenberg, and Wiktionary’s Middle High German entries, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the two epics",
  searchHint: "Case, circumflexes and umlauts are optional, and <i>ae</i>, <i>oe</i> match <i>æ</i>, <i>œ</i>: " +
    "<i>kunic</i> finds <i>künic</i>, <i>hochzit</i> finds <i>hôchzît</i>.",
  searchPlaceholder: "e.g. Kriemhilt, “alten maeren”, treasure",
  countNote: "Counts use MHDBDB’s lemmas; for the pronouns and particles it leaves unlemmatized, the lemma follows " +
    "from the word’s tag or its lemma elsewhere. Where the two tagging passes disagree, a word has both " +
    "readings. Glosses come from Wright’s glossary or, for words it lacks, Wiktionary (CC BY-SA 4.0).",
  sides: [{ id: "gmh", role: "source", label: "Middle High German" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [
    { id: "nibelungenlied", title: "Nibelungenlied", subtitle: "Der Nibelunge nôt" },
    {
      id: "parzival",
      title: "Parzival",
      subtitle: "Wolfram von Eschenbach",
      intro: "Wolfram’s romance of the Grail, in rhymed couplets cited by section of thirty lines and line (Parz. " +
        "224.1); the first six of its sixteen books are here. Words have a lemma and word class but no inflection. " +
        "Jessie L. Weston’s translation renders about two of Wolfram’s lines in one; it is set against the German " +
        "section by section by machine, so a line or two of English may stand in the next or last section.",
      notes: { credit: "Jessie L. Weston (1894)", introLabel: "Argument (Weston)" },
      sourceNotes: {
        e: `<span class="badge" title="Lemma and word class from MHDBDB, the class where it allows several as in the tagged Nibelungenlied; no inflection is given">MHDBDB</span>`,
      },
    },
  ],
  groups: GROUPS,
  works: [...works, ...parzival],
  sourceNotes: {
    e: `<span class="badge" title="Lemma from MHDBDB; part of speech and inflection tagged by machine (a tagger trained on ReM proposed, a language model chose) and not checked by hand">machine-tagged</span>`,
  },
  notes: { credit: "Needler’s note", introLabel: "Introduction" },
};
