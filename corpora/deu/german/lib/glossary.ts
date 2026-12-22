// Corpus glossary for the German classics reader: characters, places, literary/folkloric allusions, and archaic
// terms in Goethe's Faust I that Wiktionary either omits or does not gloss in their Faustian sense.
import { join } from "node:path";
import { type GlossaryItem, readGlossaryJsonl } from "../../../../scripts/core/glossary";

const HAND: readonly GlossaryItem[] = [
  // Principal figures & spirits
  {
    head: "Faust",
    pos: "proper noun",
    gloss: "Heinrich Faust, the restless scholar of the sixteenth-century German legend whom Goethe makes the tragic seeker of infinite experience",
  },
  {
    head: "Mephistopheles",
    pos: "proper noun",
    gloss: "the devil who makes a wager with the Lord in Heaven and binds himself to serve Faust on earth in hopes of winning his soul; self-described as ‘a part of that power which ever wills the bad and ever works the good’",
  },
  {
    head: "Mephisto",
    pos: "proper noun",
    gloss: "shortened name for Mephistopheles",
  },
  {
    head: "Gretchen",
    pos: "proper noun",
    gloss: "diminutive of Margarete; the young townswoman whom Faust loves and brings to ruin",
  },
  {
    head: "Margarete",
    pos: "proper noun",
    gloss: "Gretchen, the heroine of the love tragedy in Faust I",
  },
  {
    head: "Wagner",
    pos: "proper noun",
    gloss: "Faust’s pedantic assistant (Famulus), content with bookish learning and rhetoric",
  },
  {
    head: "Marthe",
    pos: "proper noun",
    gloss: "Marthe Schwerdtlein, Gretchen’s worldly neighbor whose absent husband Mephistopheles falsely reports dead in Padua",
  },
  {
    head: "Schwerdtlein",
    pos: "proper noun",
    gloss: "surname of Marthe Schwerdtlein and her missing husband",
  },
  {
    head: "Valentin",
    pos: "proper noun",
    gloss: "Gretchen’s brother, a soldier who returns to avenge his sister’s honor and is slain by Faust with Mephistopheles’ aid",
  },
  {
    head: "Lieschen",
    pos: "proper noun",
    gloss: "a young townswoman who gossips with Gretchen at the fountain about Bärbelchen’s disgrace",
  },
  {
    head: "Bärbelchen",
    pos: "proper noun",
    gloss: "a village girl mocked by Lieschen at the fountain for becoming pregnant out of wedlock, foreshadowing Gretchen’s own fate",
  },
  {
    head: "Frosch",
    pos: "proper noun",
    gloss: "one of the four carousing students in Auerbach’s Cellar in Leipzig",
  },
  {
    head: "Brander",
    pos: "proper noun",
    gloss: "one of the carousing students in Auerbach’s Cellar, singer of the ‘Song of the Rat’",
  },
  {
    head: "Siebel",
    pos: "proper noun",
    gloss: "one of the carousing students in Auerbach’s Cellar, lovesick and hot-tempered",
  },
  {
    head: "Altmayer",
    pos: "proper noun",
    gloss: "one of the carousing students in Auerbach’s Cellar",
  },
  {
    head: "Erdgeist",
    pos: "noun, masculine",
    gloss: "the Earth Spirit, embodiment of terrestrial nature’s ceaseless birth and destruction, conjured by Faust in Nacht and rejecting him (‘Du gleichst dem Geist, den du begreifst, nicht mir!’)",
  },
  {
    head: "Makrokosmus",
    pos: "noun, masculine",
    gloss: "the Macrocosm: the harmonious universe as a whole, whose emblem Faust contemplates in Nostradamus’s book before turning to the Earth Spirit",
  },
  {
    head: "Nostradamus",
    pos: "proper noun",
    gloss: "Michel de Nostredame (1503–1566), French physician and astrologer, whose ‘mysterious book’ Faust opens to summon the Macrocosm and the Earth Spirit",
  },
  // Places, folklore, and Walpurgis Night allusions
  {
    head: "Auerbach",
    pos: "proper noun",
    gloss: "Auerbachs Keller, historic wine tavern in Leipzig (est. 1525) famous in the Faust legend for murals depicting Faust riding out on a wine cask",
  },
  {
    head: "Brocken",
    pos: "proper noun",
    gloss: "the highest peak of the Harz Mountains (1,141 m), also called the Blocksberg, legendary gathering place of witches on Walpurgis Night",
  },
  {
    head: "Blocksberg",
    pos: "proper noun",
    gloss: "popular folkloric name for the Brocken peak in the Harz Mountains, site of the witches’ sabbath on Walpurgis Night",
  },
  {
    head: "Walpurgisnacht",
    pos: "noun, feminine",
    gloss: "Walpurgis Night (the eve of May 1, feast of St. Walburga), when witches gather on the Brocken in the Harz Mountains",
  },
  {
    head: "Walpurgisnachtstraum",
    pos: "noun, masculine",
    gloss: "‘Walpurgis Night’s Dream’, the satirical intermezzo of epigrammatic quatrains staged on the Brocken (subtitled ‘Oberon and Titania’s Golden Wedding’)",
  },
  {
    head: "Schierke",
    pos: "proper noun",
    gloss: "a mountain village on the slopes of the Brocken in the Harz, starting point of Faust and Mephistopheles’ nocturnal climb",
  },
  {
    head: "Elend",
    pos: "noun / proper noun",
    gloss: "misery, exile; in Walpurgisnacht also the Harz village of Elend near Schierke below the Brocken",
  },
  {
    head: "Ilsenstein",
    pos: "proper noun",
    gloss: "a granite crag rising above the Ilse valley on the northern flank of the Brocken in the Harz",
  },
  {
    head: "Thule",
    pos: "proper noun",
    gloss: "the fabled northernmost land of ancient geography, setting of Gretchen’s ballad ‘Es war ein König in Thule’",
  },
  {
    head: "Rippach",
    pos: "proper noun",
    gloss: "a village near Leipzig; ‘Hans von Rippach’ was a Leipzig student joke for an imaginary rustic bumpkin",
  },
  {
    head: "Baubo",
    pos: "proper noun",
    gloss: "in Greek myth, the bawdy old nurse of Demeter; in Walpurgisnacht she leads the witches’ procession riding a sow",
  },
  {
    head: "Lilith",
    pos: "proper noun",
    gloss: "in rabbinic folklore, Adam’s first wife, warned against by Mephistopheles during the Walpurgis Night revels for the snare of her hair",
  },
  {
    head: "Proktophantasmist",
    pos: "noun, masculine",
    gloss: "‘rump-visionary’: Goethe’s satirical caricature in Walpurgisnacht of the Enlightenment rationalist Friedrich Nicolai (1733–1811), who cured his own hallucinations with leeches applied to his backside",
  },
  {
    head: "Mieding",
    pos: "proper noun",
    gloss: "Johann Martin Mieding (1725–1782), longtime master stage-carpenter of the Weimar court theatre, celebrated by Goethe",
  },
  {
    head: "Oberon",
    pos: "proper noun",
    gloss: "king of the fairies (from Shakespeare’s A Midsummer Night’s Dream and Wieland’s Oberon), celebrating his golden wedding in the Intermezzo",
  },
  {
    head: "Titania",
    pos: "proper noun",
    gloss: "queen of the fairies, reconciled with Oberon in the Walpurgis Night’s Dream intermezzo",
  },
  {
    head: "Puck",
    pos: "proper noun",
    gloss: "mischievous sprite of fairy lore (Shakespeare’s Robin Goodfellow)",
  },
  {
    head: "Ariel",
    pos: "proper noun",
    gloss: "airy spirit (from Shakespeare’s The Tempest) who sings in the Walpurgis Night’s Dream",
  },
  {
    head: "Servibilis",
    pos: "proper noun",
    gloss: "a bustling theatrical stagehand (‘ever-ready’) who announces the Intermezzo at the end of Walpurgisnacht",
  },
  {
    head: "Urian",
    pos: "proper noun",
    gloss: "‘Herr Urian’: traditional German nickname for the Devil as lord of the witches’ sabbath",
  },
  {
    head: "Voland",
    pos: "proper noun",
    gloss: "‘Junker Voland’: old German name for the Devil (Middle High German vâlant, ‘fiend’)",
  },
  {
    head: "Mammon",
    pos: "proper noun",
    gloss: "personification of wealth and underground treasure, whose palace illuminates the Brocken mountain",
  },
  {
    head: "Hennings",
    pos: "proper noun",
    gloss: "August von Hennings (1746–1826), literary critic and editor of the journal Der Genius der Zeit, satirized in the Intermezzo",
  },
  {
    head: "Musaget",
    pos: "noun, masculine",
    gloss: "‘leader of the Muses’ (Greek Μουσαγέτης): title of Hennings’s journal Der Musaget, mocked in Walpurgisnachtstraum",
  },
  {
    head: "Lavater",
    pos: "proper noun",
    gloss: "Johann Caspar Lavater (1741–1801), Swiss pastor and physiognomist, alluded to as the ‘Crane’ (Kranich) in the Intermezzo",
  },
  // Magic, alchemy, and period terms
  {
    head: "Famulus",
    pos: "noun, masculine",
    gloss: "academic assistant or attendant to a university professor (Wagner’s role to Faust)",
  },
  {
    head: "Drudenfuß",
    pos: "noun, masculine",
    gloss: "‘witch’s foot’, pentagram drawn on a threshold as an apotropaic charm against evil spirits",
  },
  {
    head: "Pentagramma",
    pos: "noun, neuter",
    gloss: "pentagram (Drudenfuß); the flaw in its outer angle lets Mephistopheles enter Faust’s study but prevents him from leaving",
  },
  {
    head: "Einmaleins",
    pos: "noun, neuter",
    gloss: "Hexen-Einmaleins (‘witch’s multiplication table’): the nonsense numeric incantation declaimed by the Witch in Hexenküche (lines 2540–2552)",
  },
  {
    head: "Rabenstein",
    pos: "noun, masculine",
    gloss: "‘raven-stone’: elevated stone execution platform (scaffold) outside a town where witches gather in Nacht. Offen Feld.",
  },
  {
    head: "Zwinger",
    pos: "noun, masculine",
    gloss: "the narrow fortified ward or alley between inner and outer town walls, where Gretchen prays before a shrine of the Mater Dolorosa",
  },
  {
    head: "Scholastikus",
    pos: "noun, masculine",
    gloss: "wandering scholar (fahrender Scholastikus), the disguise Mephistopheles wears when emerging from behind the stove",
  },
  {
    head: "Skolast",
    pos: "noun, masculine",
    gloss: "variant of Scholastikus, wandering scholar",
  },
  {
    head: "Latwerge",
    pos: "noun, feminine",
    gloss: "electuary: a thick medicinal paste or herbal confection mixed with honey or syrup, used by Faust and his father during the plague",
  },
  {
    head: "Salomonis",
    pos: "proper noun, genitive",
    gloss: "Salomonis Schlüssel (Clavicula Salomonis), a famous Renaissance grimoire of spirit conjuration (Studierzimmer, line 1258)",
  },
  {
    head: "Äolsharfe",
    pos: "noun, feminine",
    gloss: "Aeolian harp, a stringed instrument sounded by the wind (Zueignung, line 28)",
  },
  {
    head: "Venerabile",
    pos: "noun, neuter",
    gloss: "the consecrated Host carried in Catholic procession (Vor dem Tor, line 1021)",
  },
  {
    head: "Runda",
    pos: "noun, neuter",
    gloss: "a boisterous student drinking-song chorus sung around the table (Auerbachs Keller)",
  },
  {
    head: "Buhle",
    pos: "noun, masculine/feminine",
    gloss: "archaic/poetic: beloved, sweetheart (in the King of Thule ballad, line 2762)",
  },
  {
    head: "Zueignung",
    pos: "noun, feminine",
    gloss: "dedication: the opening four ottava rima stanzas in which Goethe addresses the returning figures of his youth",
  },
  {
    head: "Trödelhexe",
    pos: "noun, feminine",
    gloss: "huckster-witch / junk-peddling witch selling daggers, poison goblets, and tarnished jewels on the Brocken",
  },
  {
    head: "Wechselgesang",
    pos: "noun, masculine",
    gloss: "alternating song sung in turn by several voices (Faust, Mephistopheles, and the Will-o’-the-Wisp in Walpurgisnacht)",
  },
  // Recurring poetic, folk, and archaic vocabulary in Faust I
  {
    head: "juchhe",
    pos: "interjection",
    gloss: "hurrah! hey-ho! an exuberant shout of revelry and dancing (peasant dance in Vor dem Tor; Auerbachs Keller)",
  },
  {
    head: "juchheisa",
    pos: "interjection",
    gloss: "hey-nonny! playful extended form of juchhe in the peasants’ linden-tree song (Vor dem Tor)",
  },
  {
    head: "bravo",
    pos: "interjection",
    gloss: "bravo! well done!",
  },
  {
    head: "ennuyieren",
    pos: "verb",
    gloss: "to bore, weary (from French ennuyer; used by the fashionable guests in Walpurgisnacht)",
  },
  {
    head: "umwittern",
    pos: "verb",
    gloss: "to breathe around, surround like a scent or aura (Zueignung, line 8: ‘Vom Zauberhauch, der euren Zug umwittert’)",
  },
  {
    head: "Schmerzenreiche",
    pos: "noun, feminine",
    gloss: "‘O Thou of many sorrows’ (Mater Dolorosa), addressed by Gretchen in her prayer at the shrine in Zwinger (line 3588)",
  },
  {
    head: "Schuhu",
    pos: "noun, masculine",
    gloss: "dialect/poetic form of Uhu, eagle owl (in Walpurgisnacht)",
  },
  {
    head: "Fliegenschnauz",
    pos: "noun, masculine",
    gloss: "‘fly-snout’: whimsical insect musician in the Walpurgis Night’s Dream orchestra",
  },
  {
    head: "Mückennas",
    pos: "noun, feminine",
    gloss: "‘mosquito-nose’: whimsical insect musician paired with Fliegenschnauz in the Walpurgis Night’s Dream orchestra",
  },
  {
    head: "Erdensohn",
    pos: "noun, masculine",
    gloss: "son of earth, mortal man",
  },
  {
    head: "Geisterreich",
    pos: "noun, neuter",
    gloss: "realm of spirits (Zueignung, line 26: ‘Nach jenem stillen, ernsten Geisterreich’)",
  },
  {
    head: "Erquickung",
    pos: "noun, feminine",
    gloss: "refreshment, solace, restoration (classic Goethean term)",
  },
  {
    head: "Fiedelbogen",
    pos: "noun, masculine",
    gloss: "fiddle-bow",
  },
  {
    head: "göttergleich",
    pos: "adjective",
    gloss: "godlike, equal to the gods",
  },
  {
    head: "Vorwelt",
    pos: "noun, feminine",
    gloss: "primeval world, ancient bygone ages",
  },
  {
    head: "unwillig",
    pos: "adjective",
    gloss: "indignant, impatient, unwilling",
  },
  {
    head: "hinterdrein",
    pos: "adverb",
    gloss: "behind, after, afterwards",
  },
  {
    head: "ausspüren",
    pos: "verb",
    gloss: "to track down, scent out, spy out",
  },
];

/** The reader's own terms above, and the words of Faust that Wiktionary lacks (glossary.jsonl). */
export const GLOSSARY: readonly GlossaryItem[] = [...HAND, ...readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl"))];
