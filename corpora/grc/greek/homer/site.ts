// Homer: the Iliad and the Odyssey, in Greek (the text Perseus gives, with GLAUx's
// annotation of the same words) and A. T. Murray's English prose, a paragraph or so of the Greek per row (rows.ts). A
// collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const SOURCES = {
  Iliad: {
    grc: "Monro and Allen (1920); annotation: Ancient Greek Dependency Treebank via GLAUx 2.1",
    en: "A. T. Murray, Loeb Classical Library (1924)",
  },
  Odyssey: {
    grc: "A. T. Murray’s Loeb text (1919); annotation: Ancient Greek Dependency Treebank via GLAUx 2.1",
    en: "A. T. Murray, Loeb Classical Library (1919)",
  },
} as const;
const ABBR = { Iliad: "Il.", Odyssey: "Od." } as const;

/** Book `book` of `poem`. */
const book = (poem: "Iliad" | "Odyssey", book: number, english: string, summary: string): WorkInfo => ({
  slug: `${poem.toLowerCase()}-${book}`,
  abbr: `${ABBR[poem]} ${book}`,
  title: `${poem}, book ${book}`,
  english,
  summary,
  collection: "homer",
  group: poem,
  levels: [{ name: "Book" }, { name: "Line" }],
  sources: SOURCES[poem],
});

export const homer: Collection = {
  info: { id: "homer", title: "Homer", subtitle: "Ὅμηρος · Iliad and Odyssey", group: "Epic & Lyric" },
  groups: ["Iliad", "Odyssey"],
  credits: "Homer: Monro and Allen’s Oxford text of the Iliad (1920) and A. T. Murray’s Loeb text of the Odyssey (1919), " +
    "with Murray’s Loeb translation (1924, 1919), public domain, via the Perseus Digital Library; annotation from the " +
    "Ancient Greek Dependency Treebank, Perseus Digital Library, Tufts University, " +
    '<a href="https://creativecommons.org/licenses/by-sa/3.0/us/">CC BY-SA 3.0 US</a>, as corrected in GLAUx 2.1 ' +
    "(Alek Keersmaekers, KU Leuven).",
  works: [
    book("Iliad", 1, "The wrath of Achilles",
      "A plague falls on the Greek camp because Agamemnon has dishonoured Apollo’s priest. The quarrel of " +
      "Agamemnon and Achilles follows, Thetis begs Zeus to honour her son, and the gods quarrel on Olympus."),
    book("Iliad", 2, "The dream, and the catalogue of ships",
      "Zeus sends Agamemnon a false dream of victory. Agamemnon tests the army by bidding it sail home, and it runs " +
      "for the ships until Odysseus turns it back and beats Thersites. The Greeks muster, and the poet names their " +
      "leaders and ships, then the Trojans and their allies."),
    book("Iliad", 3, "The duel of Paris and Menelaus",
      "Paris shrinks from Menelaus until Hector shames him into fighting him for Helen. While the oaths are sworn, " +
      "Helen names the Greek chiefs to Priam from the wall. Menelaus is winning when Aphrodite snatches Paris away " +
      "to his chamber and brings Helen to him."),
    book("Iliad", 4, "The breaking of the oaths",
      "The gods resolve that Troy shall fall, and Athena moves Pandarus to shoot Menelaus in the truce. Machaon tends " +
      "the wound, Agamemnon goes through the ranks rousing the Greek chiefs, and the armies close in battle."),
    book("Iliad", 5, "The deeds of Diomedes",
      "Athena gives Diomedes strength and sight to know the gods. He kills Pandarus, wounds Aeneas and then Aphrodite, " +
      "who carries her son away; Sarpedon kills Tlepolemus, and at last Diomedes, with Athena beside him, wounds Ares."),
    book("Iliad", 6, "Hector and Andromache",
      "Hector goes into Troy to bid the women pray to Athena. On the field Glaucus and Diomedes find they are guest-" +
      "friends and exchange armour. Hector rebukes Paris, takes leave of Andromache and their son at the Scaean gate, " +
      "and goes back to battle with Paris."),
    book("Iliad", 7, "The duel of Hector and Ajax",
      "Hector challenges the best of the Greeks to single combat, and the lot falls on Ajax; night parts them, and " +
      "they exchange gifts. The Trojans offer back Helen’s treasure but not Helen, both sides burn their dead under " +
      "a truce, and the Greeks build a wall and trench before their ships."),
    book("Iliad", 8, "The interrupted battle",
      "Zeus forbids the gods to take part and weighs the fates on Olympus. The Greeks are driven back to their " +
      "wall; Teucer shoots from behind Ajax’s shield until Hector wounds him, Hera and Athena set out and are turned " +
      "back by Iris, and the Trojans camp on the plain by their fires."),
    book("Iliad", 9, "The embassy to Achilles",
      "Agamemnon, despairing, offers to give up the war; on Nestor’s advice he sends Odysseus, Ajax and Phoenix to " +
      "Achilles with promises of rich gifts and Briseis’ return. Achilles refuses them all, and Phoenix tells the tale " +
      "of Meleager’s wrath."),
    book("Iliad", 10, "The night raid",
      "Agamemnon cannot sleep and rouses the chiefs. Diomedes and Odysseus go out to spy on the Trojans by night, " +
      "catch Dolon, who has come out to spy on the Greeks, and learn from him of the Thracian king Rhesus; they kill " +
      "Dolon, slay Rhesus and twelve of his men in their sleep, and drive off his horses."),
    book("Iliad", 11, "The deeds of Agamemnon",
      "Agamemnon drives the Trojans back to their walls until he is wounded and withdraws. Paris wounds Diomedes, " +
      "Odysseus is wounded and rescued, and Machaon is carried from the field; Achilles sends Patroclus to ask after " +
      "him, and Nestor urges Patroclus to win Achilles back or to go out himself in his armour."),
    book("Iliad", 12, "The battle at the wall",
      "The Trojans attack the Greek wall on foot. Hector scorns an omen that Polydamas reads against them, Sarpedon " +
      "tells Glaucus why princes must fight in the front rank and tears down a battlement, and Hector breaks the gate " +
      "with a stone and the Trojans pour in."),
    book("Iliad", 13, "The battle at the ships",
      "While Zeus looks away, Poseidon, in the likeness of Calchas, puts heart into the two Ajaxes and the Greeks. " +
      "Idomeneus and Meriones hold the left, and Idomeneus kills Othryoneus, Asius and Alcathous; Menelaus kills " +
      "Peisander, and Hector, gathering his chiefs on Polydamas’ advice, is defied by Ajax."),
    book("Iliad", 14, "Zeus deceived",
      "Nestor meets the wounded kings, and Odysseus rebukes Agamemnon for proposing flight. Hera borrows Aphrodite’s " +
      "girdle, wins over Sleep, and lulls Zeus to sleep in her arms on Ida; Poseidon leads the Greeks, Ajax fells " +
      "Hector with a stone, and the Trojans are driven back."),
    book("Iliad", 15, "The Trojans at the ships",
      "Zeus wakes, rebukes Hera, and sends Iris to call Poseidon from the battle and Apollo to revive Hector. Apollo " +
      "breaks down the wall, Patroclus hurries to Achilles, and the Trojans reach the ships, where Ajax fights alone " +
      "from the decks as Hector calls for fire."),
    book("Iliad", 16, "Patroclus",
      "Achilles lets Patroclus lead the Myrmidons out in his armour. Patroclus drives the Trojans from the ships and " +
      "kills Sarpedon, son of Zeus, then pursues them to the walls of Troy, where Apollo strikes him, Euphorbus " +
      "wounds him and Hector kills him; dying, he foretells Hector’s death."),
    book("Iliad", 17, "The fight over Patroclus",
      "Menelaus kills Euphorbus, and Hector strips Patroclus of Achilles’ armour and puts it on. Ajax and Menelaus " +
      "defend the body all day, Zeus pities Achilles’ weeping horses, and Antilochus is sent with the news while " +
      "Menelaus and Meriones carry the body off and the two Ajaxes hold back the Trojans."),
    book("Iliad", 18, "The shield of Achilles",
      "Achilles hears of Patroclus’ death and mourns, and Thetis comes from the sea to comfort him. He shouts from " +
      "the trench and the Trojans flee from the body; Hector rejects Polydamas’ counsel to withdraw, and Hephaestus " +
      "makes Achilles new armour and a shield that shows the whole world."),
    book("Iliad", 19, "The end of the wrath",
      "Thetis brings Achilles his new armour. In assembly he renounces his anger and Agamemnon blames Delusion; the " +
      "gifts and Briseis are restored, and Briseis mourns Patroclus. Achilles will not eat until Athena feeds him " +
      "nectar, and as he arms, his horse Xanthus foretells his death."),
    book("Iliad", 20, "The battle of the gods",
      "Zeus lets the gods go down to the battle on either side. Aeneas stands against Achilles and Poseidon snatches " +
      "him away; Apollo hides Hector in mist, and Achilles slaughters the Trojans, among them Priam’s youngest son " +
      "Polydorus."),
    book("Iliad", 21, "The fight at the river",
      "Achilles drives the Trojans into the Scamander and kills Lycaon and Asteropaeus. The river rises against him " +
      "until Hephaestus burns it back; the gods fight among themselves, and Apollo, as Agenor, draws Achilles off " +
      "while the Trojans flee into the city."),
    book("Iliad", 22, "The death of Hector",
      "Hector waits alone outside the Scaean gate, deaf to Priam and Hecuba. As Achilles comes he flees, three times " +
      "around the walls; Zeus weighs their fates, and Athena, as Deiphobus, tricks Hector into standing. Achilles kills " +
      "him and drags the body behind his chariot, and Andromache sees it from the wall."),
    book("Iliad", 23, "The funeral games",
      "The ghost of Patroclus asks Achilles for burial. The Achaeans build the pyre and burn him with twelve Trojan " +
      "captives, and Achilles holds games in his honour: the chariot race, boxing, wrestling, the foot race, the " +
      "armed fight, the throw, archery and the spear."),
    book("Iliad", 24, "The ransom of Hector",
      "Achilles still drags Hector’s body, which the gods keep whole. Zeus bids him give it back, and Priam, guided by " +
      "Hermes, comes by night to his hut with a ransom. Achilles and Priam weep together; Hector is brought home, " +
      "mourned by Andromache, Hecuba and Helen, and buried."),
    book("Odyssey", 1, "The council of the gods, and Telemachus",
      "The Muse is asked to sing of Odysseus, kept by Calypso. The gods meet on Olympus, and Athena, " +
      "in the likeness of Mentes, goes to Ithaca to rouse Telemachus against his mother’s suitors."),
    book("Odyssey", 2, "The assembly in Ithaca",
      "Telemachus calls the Ithacans to assembly and accuses the suitors; Antinous blames Penelope’s trick of the " +
      "web, and the suitors scorn an omen of eagles. Athena, as Mentor, finds him a ship, and he sails for Pylos by " +
      "night, telling only his nurse Eurycleia."),
    book("Odyssey", 3, "Telemachus at Pylos",
      "Telemachus and Athena, still as Mentor, find Nestor sacrificing to Poseidon on the shore. Nestor tells of the " +
      "Greeks’ returns from Troy and of Agamemnon’s murder and Orestes’ revenge, and sends Telemachus on to Sparta by " +
      "chariot with his son Peisistratus."),
    book("Odyssey", 4, "Telemachus at Sparta",
      "Menelaus and Helen receive Telemachus at a wedding feast and tell of Odysseus at Troy. Menelaus tells how " +
      "he caught Proteus in Egypt and learned the fates of the Greeks. In Ithaca the suitors lay an ambush for " +
      "Telemachus, and Athena comforts Penelope with a dream."),
    book("Odyssey", 5, "Calypso, and the raft",
      "Zeus sends Hermes to bid Calypso let Odysseus go. He builds a raft and sails for eighteen days, until Poseidon " +
      "wrecks it in a storm; Ino gives him her veil, and he swims ashore in Scheria and sleeps under the leaves."),
    book("Odyssey", 6, "Nausicaa",
      "Athena sends Nausicaa, daughter of the Phaeacian king, to wash clothes at the river. Odysseus wakes, begs her " +
      "help, and is fed and clothed; she tells him how to come to her father’s palace without scandal."),
    book("Odyssey", 7, "Odysseus in the palace of Alcinous",
      "Athena, as a young girl, leads Odysseus hidden in mist through the town to the palace of Alcinous, with its " +
      "orchard and gardens. He clasps the knees of Queen Arete, is welcomed, and tells how he came from Calypso’s " +
      "island to Scheria."),
    book("Odyssey", 8, "The games of the Phaeacians",
      "Alcinous calls an assembly and a feast. The minstrel Demodocus sings of Odysseus’ quarrel with Achilles, and " +
      "Odysseus weeps; at the games he hurls the discus past all the rest. Demodocus sings of Ares and Aphrodite, " +
      "then of the wooden horse, and Alcinous asks the stranger his name."),
    book("Odyssey", 9, "The Cyclops",
      "Odysseus names himself and begins his tale: the raid on the Cicones, the Lotus-eaters, and the cave of the " +
      "Cyclops Polyphemus, who eats six of his men. Odysseus makes him drunk, blinds him, and escapes beneath the " +
      "rams, and Poseidon’s son calls on his father for vengeance."),
    book("Odyssey", 10, "Aeolus, the Laestrygonians, and Circe",
      "Aeolus gives Odysseus the winds tied in a bag, which his men open in sight of Ithaca. The Laestrygonians " +
      "destroy every ship but his, and on Aeaea Circe turns his men into swine; with Hermes’ herb he masters her, " +
      "stays a year, and is sent to the house of Hades to consult Teiresias."),
    book("Odyssey", 11, "The land of the dead",
      "Odysseus calls up the dead with blood. Elpenor asks for burial, Teiresias foretells his homecoming, and his " +
      "mother tells of Ithaca; he sees famous women, and after a pause in his tale speaks with Agamemnon, Achilles " +
      "and the silent Ajax, and sees Minos, the punished sinners and Heracles."),
    book("Odyssey", 12, "The Sirens, Scylla and Charybdis, and the cattle of the Sun",
      "Back on Aeaea Odysseus buries Elpenor and hears Circe’s counsel. He passes the Sirens bound to the mast and " +
      "loses six men to Scylla; on Thrinacia his men eat the cattle of the Sun, Zeus wrecks the ship, and Odysseus " +
      "alone drifts past Charybdis to Calypso’s island."),
    book("Odyssey", 13, "Odysseus in Ithaca",
      "The Phaeacians bring Odysseus home asleep and leave him on the shore with their gifts, and Poseidon turns their " +
      "ship to stone. Odysseus wakes not knowing his own land; Athena, as a young shepherd and then in her own form, " +
      "plans the suitors’ death with him and disguises him as an old beggar."),
    book("Odyssey", 14, "Odysseus and the swineherd",
      "The swineherd Eumaeus takes in the beggar and tells him how the suitors waste his master’s herds. Odysseus " +
      "tells a false tale of his life as a Cretan and swears that Odysseus will return, and on a cold night wins a " +
      "cloak with a story of Troy."),
    book("Odyssey", 15, "Telemachus comes home",
      "Athena bids Telemachus leave Sparta, and Menelaus and Helen send him off with gifts and an omen. At Pylos he " +
      "takes the seer Theoclymenus aboard; Eumaeus tells Odysseus how he was sold into slavery as a child, and " +
      "Telemachus lands, escaping the ambush, and goes to the swineherd’s hut."),
    book("Odyssey", 16, "Odysseus and Telemachus",
      "Telemachus reaches the swineherd’s hut and sends Eumaeus to his mother. Athena restores Odysseus’ looks, he " +
      "makes himself known to his son, and they plan the suitors’ death; the suitors, whose ambush has failed, plot " +
      "again, and Penelope rebukes Antinous."),
    book("Odyssey", 17, "The beggar in the palace",
      "Telemachus goes to the town and tells Penelope of his journey. Eumaeus brings the beggar to the palace; " +
      "Melanthius the goatherd kicks him on the way, the old dog Argus knows his master and dies, and Antinous " +
      "strikes the beggar with a footstool as he goes round the suitors."),
    book("Odyssey", 18, "Irus, and the suitors’ gifts",
      "The beggar Irus challenges Odysseus, who knocks him down with one blow. Odysseus warns Amphinomus in vain; " +
      "Penelope shows herself to the suitors and draws gifts from them, the maid Melantho mocks the beggar, and " +
      "Eurymachus throws a footstool at him."),
    book("Odyssey", 19, "Penelope and the beggar",
      "Odysseus and Telemachus take the arms from the hall. Penelope questions the beggar, who tells a Cretan tale of " +
      "having seen Odysseus; the old nurse Eurycleia, washing his feet, knows him by the scar of a boar’s tusk, and " +
      "Penelope resolves on the contest of the bow."),
    book("Odyssey", 20, "The eve of vengeance",
      "Odysseus lies awake, angered by the maids, and Athena comforts him; Zeus sends him omens. At the feast " +
      "Ctesippus throws an ox’s hoof at him, and the seer Theoclymenus sees the suitors’ doom while they laugh."),
    book("Odyssey", 21, "The bow",
      "Penelope brings out Odysseus’ bow and offers herself to the suitor who can string it and shoot through twelve " +
      "axes. Telemachus nearly does and the suitors fail; Odysseus makes himself known to Eumaeus and Philoetius, " +
      "takes the bow, strings it, and shoots through the axes."),
    book("Odyssey", 22, "The slaying of the suitors",
      "Odysseus shoots Antinous and names himself. With Telemachus, Eumaeus and Philoetius he fights the suitors, whom " +
      "Melanthius arms from the storeroom, and Athena turns their spears; all die but the minstrel Phemius and the " +
      "herald Medon. The disloyal maids are hanged and Melanthius maimed, and the hall is purified."),
    book("Odyssey", 23, "Penelope knows her husband",
      "Eurycleia wakes Penelope with the news, but she doubts. Odysseus proves himself by the secret of their bed, " +
      "built on an olive stump; they go to bed and tell each other their stories, and in the morning he sets out for " +
      "Laertes’ farm."),
    book("Odyssey", 24, "The peace",
      "Hermes leads the suitors’ ghosts to Hades, where they meet Achilles and Agamemnon. Odysseus makes himself known " +
      "to his father Laertes; the suitors’ kin take arms, Laertes kills Eupeithes, and Athena makes peace."),
  ],
};
