// Contents for works whose rows would list bare numbers: a poem's episodes and stories by the line each begins at, a
// prose book's events and topics by the chapter (Work.outline).
import { sourceUnits, type Work } from "../../../scripts/core/types";

/** [the line or chapter a part begins at, what the contents say of it], in order. */
type Headings = readonly (readonly [at: number, title: string])[];

const BY_LINE: Readonly<Record<string, Headings>> = {
  "aeneid-1": [
    [1, "Proem: Juno’s anger"], [34, "Juno has Aeolus loose the winds"], [124, "Neptune calms the storm"],
    [157, "Landfall in Africa"], [223, "Venus and Jupiter: the promise of Rome"], [305, "Aeneas meets his mother in the woods"],
    [418, "Carthage rising; the pictures in Juno’s temple"], [494, "Dido hears the Trojan envoys"],
    [579, "Aeneas appears; Dido’s welcome"], [657, "Venus sends Cupid as Ascanius"], [695, "The banquet"],
  ],
  "aeneid-2": [
    [1, "Aeneas begins the tale of Troy’s fall"], [13, "The wooden horse; Laocoon’s warning"], [57, "Sinon’s story"],
    [199, "The serpents kill Laocoon"], [234, "The horse is drawn into the city"], [268, "Hector’s ghost"],
    [298, "Aeneas takes up arms"], [402, "The fight for Cassandra"], [438, "The palace stormed"], [506, "The death of Priam"],
    [559, "Venus shows the gods destroying Troy"], [634, "Anchises and the omen"], [705, "Flight from Troy; Creusa lost"],
  ],
  "aeneid-3": [
    [1, "Setting sail"], [13, "Thrace: the ghost of Polydorus"], [69, "Delos: Apollo’s oracle"], [121, "Crete and the plague"],
    [192, "The Harpies"], [278, "Games at Actium"], [294, "Andromache and Helenus in Epirus"], [374, "Helenus’ prophecy"],
    [472, "Farewell to Epirus"], [506, "First sight of Italy"], [548, "Charybdis and Etna"],
    [588, "Achaemenides and the Cyclopes"], [692, "Round Sicily; the death of Anchises"],
  ],
  "aeneid-4": [
    [1, "Dido confesses her love to Anna"], [54, "Dido consumed by love"], [90, "Juno and Venus plan the marriage"],
    [129, "The hunt and the cave"], [173, "Rumor spreads the news"], [198, "Iarbas prays to Jupiter"],
    [219, "Mercury orders Aeneas to leave"], [296, "Dido and Aeneas quarrel"], [393, "The fleet made ready; Anna’s errand"],
    [450, "Dido resolves to die"], [504, "The pyre and the magic rites"], [553, "The fleet sails by night"],
    [584, "Dido’s curse"], [642, "Dido’s death"],
  ],
  "aeneid-5": [
    [1, "Back to Sicily"], [42, "The anniversary of Anchises"], [104, "The ship race"], [286, "The foot race"],
    [362, "The boxing match"], [485, "The archery contest"], [545, "The riding display of the boys"],
    [604, "The women set fire to the ships"], [700, "Anchises appears in a dream"], [779, "Venus and Neptune; Palinurus lost"],
  ],
  "aeneid-6": [
    [1, "Cumae: the temple and the Sibyl"], [42, "The Sibyl’s prophecy"], [124, "The golden bough"], [156, "The burial of Misenus"],
    [236, "The descent"], [295, "Charon and the Styx; Palinurus"], [384, "Across the river"], [426, "The fields of mourning; Dido"],
    [477, "The warriors; Deiphobus"], [548, "Tartarus"], [628, "Elysium and Anchises"], [703, "The souls by Lethe"],
    [756, "The pageant of Roman heroes"], [854, "Marcellus; the gates of sleep"],
  ],
  "aeneid-7": [
    [1, "Arrival at the Tiber"], [37, "Latium and King Latinus"], [107, "The omen of the tables"], [148, "Envoys to Latinus"],
    [286, "Juno summons Allecto"], [341, "Allecto maddens Amata"], [406, "Allecto rouses Turnus"],
    [475, "Ascanius’ stag and the first blood"], [540, "War forced on Latinus"], [641, "The catalogue of the Italians"],
  ],
  "aeneid-8": [
    [1, "The Tiber’s advice"], [102, "Evander welcomes Aeneas"], [184, "Hercules and Cacus"], [280, "The rites of Hercules"],
    [306, "A walk over the site of Rome"], [370, "Venus asks Vulcan for arms"], [454, "Evander sends Pallas with Aeneas"],
    [520, "The sign from Venus"], [608, "The shield of Aeneas"],
  ],
  "aeneid-9": [
    [1, "Iris rouses Turnus"], [77, "The ships become nymphs"], [123, "The camp besieged"], [176, "Nisus and Euryalus"],
    [314, "The night raid and its end"], [473, "The mother of Euryalus"], [503, "The assault on the camp"],
    [590, "Ascanius’ first kill"], [672, "Turnus inside the walls"],
  ],
  "aeneid-10": [
    [1, "The council of the gods"], [118, "The siege goes on"], [146, "Aeneas returns with allies"],
    [215, "The nymphs warn Aeneas"], [260, "The landing"], [362, "Pallas in battle"], [439, "Turnus kills Pallas"],
    [510, "Aeneas’ fury"], [606, "Juno saves Turnus"], [689, "Mezentius in battle"], [769, "The deaths of Lausus and Mezentius"],
  ],
  "aeneid-11": [
    [1, "Mourning for Pallas"], [100, "A truce to bury the dead"], [182, "The funeral pyres"], [225, "Diomedes refuses help"],
    [296, "The council of the Latins"], [445, "Turnus prepares for battle"], [498, "Camilla joins Turnus"],
    [532, "Diana tells Camilla’s story"], [597, "The cavalry battle"], [759, "The death of Camilla"], [836, "Opis avenges her"],
  ],
  "aeneid-12": [
    [1, "Turnus offers single combat"], [81, "The champions arm"], [134, "Juno prompts Juturna"], [161, "The treaty sworn"],
    [216, "The treaty broken"], [311, "Aeneas wounded"], [383, "Venus heals Aeneas"], [441, "Aeneas returns to the fight"],
    [554, "The assault on the city"], [593, "The death of Amata"], [614, "Turnus turns to meet Aeneas"], [697, "The duel"],
    [791, "Jupiter and Juno reconciled"], [843, "The Fury and Juturna"], [887, "The death of Turnus"],
  ],
  "metamorphoses-6": [
    [1, "Arachne"], [146, "Niobe"], [313, "The Lycian peasants"], [382, "Marsyas; Pelops"],
    [412, "Tereus, Procne and Philomela"], [675, "Boreas and Orithyia"],
  ],
  "metamorphoses-7": [
    [1, "Jason and Medea"], [159, "Aeson made young"], [294, "The death of Pelias"], [350, "Medea’s flight"],
    [404, "Theseus and the poisoned cup"], [456, "Minos and Aeacus"], [517, "The plague on Aegina"], [614, "The Myrmidons"],
    [661, "Cephalus and Procris"],
  ],
  "metamorphoses-9": [
    [1, "Achelous fights Hercules"], [98, "Nessus and Deianira"], [134, "The death of Hercules"], [273, "The birth of Hercules"],
    [324, "Dryope"], [394, "Iolaus made young"], [447, "Byblis"], [666, "Iphis"],
  ],
  "metamorphoses-10": [
    [1, "Orpheus and Eurydice"], [86, "The trees gather; Cyparissus"], [143, "Ganymede and Hyacinthus"],
    [220, "The Cerastae and Propoetides"], [243, "Pygmalion"], [298, "Myrrha"], [503, "The birth of Adonis"],
    [560, "Atalanta and Hippomenes"], [708, "The death of Adonis"],
  ],
  "metamorphoses-11": [
    [1, "The death of Orpheus"], [85, "Midas’ golden touch"], [146, "Midas’ ears"], [194, "The walls of Troy"],
    [221, "Peleus and Thetis"], [266, "Peleus at Trachis; Daedalion"], [346, "The wolf"], [410, "Ceyx goes to sea"],
    [474, "The storm"], [573, "The house of Sleep"], [650, "Alcyone’s dream"], [710, "Ceyx and Alcyone become birds"],
    [749, "Aesacus"],
  ],
  "metamorphoses-14": [
    [1, "Glaucus, Circe and Scylla"], [75, "Aeneas sails for Italy"], [101, "The Sibyl"], [154, "Achaemenides"],
    [223, "Macareus on Circe"], [320, "Picus and Canens"], [441, "War in Latium"], [512, "The wild olive; the ships"],
    [566, "Aeneas becomes a god"], [609, "The Alban kings"], [623, "Pomona and Vertumnus"], [698, "Iphis and Anaxarete"],
    [772, "Romulus"], [805, "Romulus and Hersilia become gods"],
  ],
};

const BY_CHAPTER: Readonly<Record<string, Headings>> = {
  "eclogues": [
    [1, "Tityrus and Meliboeus: the seized farms"], [2, "Corydon’s love for Alexis"], [3, "A singing match"],
    [4, "The child of the golden age"], [5, "Daphnis mourned and made a god"], [6, "The song of Silenus"],
    [7, "Corydon against Thyrsis"], [8, "The songs of Damon and Alphesiboeus"], [9, "Moeris and the lost farm"],
    [10, "Gallus dying of love"],
  ],
  "gallic-war-1": [
    [1, "The three parts of Gaul"], [2, "Orgetorix’s plot"], [5, "The Helvetians prepare to migrate"],
    [7, "Caesar bars the way at Geneva"], [10, "Caesar brings up his legions"], [11, "The Aedui ask for help"],
    [12, "The Tigurini cut down at the Saône"], [13, "Divico’s embassy"], [15, "The pursuit"], [16, "The missing grain"],
    [18, "Dumnorix’s intrigues"], [21, "A chance missed"], [23, "The battle near Bibracte"], [27, "The Helvetians surrender"],
    [30, "The Gauls complain of Ariovistus"], [34, "Messages to and from Ariovistus"], [37, "The race to Vesontio"],
    [39, "Panic in the army"], [40, "Caesar’s speech to his officers"], [42, "The parley with Ariovistus"],
    [47, "Caesar’s envoys seized"], [48, "Maneuvers before the camps"], [51, "The defeat of the Germans"],
    [54, "Winter quarters"],
  ],
  "catiline": [
    [1, "Mind, body and the writing of history"], [5, "Catiline’s character"], [6, "Early Rome and its virtue"],
    [10, "The decline of Rome"], [14, "Catiline’s followers"], [17, "The conspirators meet"], [18, "An earlier conspiracy"],
    [20, "Catiline’s speech"], [23, "The plot leaks out"], [24, "Cicero elected consul"], [25, "Sempronia"],
    [26, "Catiline fails again at the elections"], [29, "The emergency decree"], [31, "Catiline leaves Rome"],
    [36, "The mood of the people"], [39, "Party strife"], [40, "The Allobroges approached"], [44, "The letters"],
    [45, "Arrest at the Mulvian bridge"], [46, "The arrests in the city"], [50, "The senate debates"], [51, "Caesar’s speech"],
    [52, "Cato’s speech"], [53, "What made Rome great"], [54, "Caesar and Cato compared"], [55, "The executions"],
    [56, "Catiline’s army"], [58, "Catiline’s last speech"], [59, "The battle"], [61, "The field after the battle"],
  ],
  "agricola": [
    [1, "Writing lives in bad times"], [4, "Birth and education"], [5, "First service in Britain"], [6, "Marriage and offices"],
    [9, "Aquitania and the consulship"], [10, "Britain: the land"], [11, "Its peoples"], [13, "The conquest so far"],
    [18, "Agricola’s first campaign"], [19, "His reforms"], [21, "Roman ways for the Britons"], [24, "A look toward Ireland"],
    [25, "Into Caledonia"], [28, "The mutiny of the Usipi"], [29, "Toward Mons Graupius"], [30, "Calgacus’ speech"],
    [33, "Agricola’s speech"], [35, "The battle"], [38, "After the victory"], [39, "Domitian’s jealousy"],
    [40, "Recall and retirement"], [43, "His death"], [44, "His life weighed"], [46, "Farewell"],
  ],
  "germania": [
    [1, "The bounds of Germany"], [2, "Origins and names"], [3, "Hercules, war chants and Ulysses"], [4, "A people apart"],
    [5, "The land and its wealth"], [6, "Arms and warfare"], [7, "Kings, leaders and priests"], [8, "The women"], [9, "Gods"],
    [10, "Divination"], [11, "Assemblies"], [12, "Justice"], [13, "War bands and their chiefs"], [15, "In peacetime"],
    [16, "Dwellings"], [17, "Dress"], [18, "Marriage"], [20, "Children and heirs"], [21, "Feuds and hospitality"],
    [22, "Daily life and drinking"], [23, "Food and drink"], [24, "Shows and gambling"], [25, "Slaves and freedmen"],
    [26, "Farming"], [27, "Funerals"], [28, "Peoples of the Rhine"], [30, "The Chatti"], [32, "The Usipi and Tencteri"],
    [33, "The Bructeri destroyed"], [34, "The Frisii and their neighbors"], [35, "The Chauci"], [36, "The Cherusci"],
    [37, "The Cimbri and Rome’s German wars"], [38, "The Suebi"], [39, "The Semnones"], [40, "The goddess Nerthus"],
    [41, "Peoples along the Danube"], [43, "Beyond the mountains"], [44, "The Suiones"], [45, "The northern sea and amber"],
    [46, "The furthest peoples"],
  ],
  "dialogus": [
    [1, "Why has eloquence declined?"], [2, "A visit to Maternus"], [5, "Aper praises oratory over poetry"],
    [11, "Maternus defends poetry"], [14, "Messalla arrives"], [16, "Aper: who counts as ancient?"],
    [19, "The old style and the new"], [25, "Messalla: the ancients were greater"], [28, "How children were once raised"],
    [30, "Cicero’s training"], [34, "Learning in the forum"], [35, "The schools of rhetoric"],
    [36, "Maternus: great eloquence needs turbulent times"], [42, "The company parts"],
  ],
};

/** The contents written for a work, or undefined for one whose rows give their own. */
export function contentsOf(work: Work): Work["outline"] {
  const lines = BY_LINE[work.slug];
  if (lines) {
    const starts = work.rows.flatMap((row) => {
      const first = sourceUnits(row, "la")[0];
      return first?.firstLine === undefined ? [] : [{ id: row.id, line: first.firstLine }];
    });
    const last = sourceUnits(work.rows.at(-1)!, "la").at(-1)!;
    const end = last.firstLine! + last.lines.length - 1;
    let before = -1;
    return lines.map(([line, text], i) => {
      // The part opens at the paragraph that holds its first line.
      const at = starts.findLastIndex((row) => row.line <= line);
      if (at <= before || line > end) throw new Error(`${work.slug}: no paragraph of its own at line ${line}, "${text}"`);
      before = at;
      return { cite: starts[at]!.id, num: `${line}–${(lines[i + 1]?.[0] ?? end + 1) - 1}`, text };
    });
  }
  return BY_CHAPTER[work.slug]?.map(([chapter, text]) => {
    const row = work.rows.find(({ id }) => id.split(".")[0] === String(chapter));
    if (!row) throw new Error(`${work.slug}: no chapter ${chapter}, "${text}"`);
    return { cite: row.id, num: String(chapter), text };
  });
}
