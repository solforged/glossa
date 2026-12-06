// Plutarch: the Parallel Lives, every pair with its comparison where one survives, and the four lives without a pair,
// in Greek (Bernadotte Perrin's Loeb text as Perseus gives it, with GLAUx's annotation of the same words) and Perrin's
// English, one section per row; and from the Moralia, On Isis and Osiris, in Bernardakis's Greek and Babbitt's English,
// one chapter per row. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { CitationLevel, Collection, WorkInfo } from "../../../../src/sites/types";

/** A life, a comparison or an essay, and where Perseus and GLAUx keep it. */
export interface PlutarchWork {
  /** Perseus's work, tlg0007.tlg…: one life, comparison or essay, or two lives in books (Agis and Cleomenes). */
  tlg: string;
  /** The book of the Perseus work that holds the life ("Agis"), when the work holds two. */
  book?: string;
  /** GLAUx's file, 0007-…, when it is not the Perseus work's number. */
  glaux?: string;
  slug: string;
  abbr: string;
  title: string;
  english: string;
  summary: string;
}

/** The Loeb volume of each pair: its year. */
const VOLUMES: Readonly<Record<number, number>> = { 1: 1914, 2: 1914, 3: 1916, 4: 1916, 5: 1917, 6: 1918, 7: 1919, 8: 1919, 9: 1920, 10: 1921, 11: 1926 };

/** The pairs in the order of the manuscripts and of Perseus's numbering, each with its Loeb volume. */
const PAIRS: readonly { group: string; volume: number; lives: readonly PlutarchWork[] }[] = [
  {
    group: "Theseus and Romulus", volume: 1, lives: [
      {
        tlg: "001", slug: "plutarch-theseus", abbr: "Plut. Thes.", title: "Theseus", english: "The founder of Athens",
        summary: "Why Theseus is set beside Romulus. His birth at Troezen, the robbers he clears from the road to Athens, " +
          "the Minotaur and Ariadne, the union of Attica under one city, the Amazons and the rape of Helen; his exile and " +
          "death on Scyros.",
      },
      {
        tlg: "002", slug: "plutarch-romulus", abbr: "Plut. Rom.", title: "Romulus", english: "The founder of Rome",
        summary: "The tales of Rome’s name and founding: the twins and the she-wolf, the killing of Remus, the asylum and " +
          "the rape of the Sabine women, the war with Titus Tatius and the shared kingship. Romulus vanishes in a storm " +
          "and is worshipped as Quirinus.",
      },
      {
        tlg: "003", slug: "plutarch-comparison-theseus-romulus", abbr: "Plut. Comp. Thes. Rom.",
        title: "Comparison of Theseus and Romulus", english: "The two founders weighed",
        summary: "Theseus sought out his labours, Romulus was driven to his; Romulus built a city from nothing, Theseus " +
          "made one of many. Both quarrelled with their people, but Theseus’s abductions of women had no excuse.",
      },
    ],
  },
  {
    group: "Lycurgus and Numa", volume: 1, lives: [
      {
        tlg: "004", slug: "plutarch-lycurgus", abbr: "Plut. Lyc.", title: "Lycurgus", english: "The lawgiver of Sparta",
        summary: "Lycurgus gives up the throne to his nephew, travels, and with Delphi’s blessing gives Sparta its laws: " +
          "the council of elders, the shared land, iron money, the common messes and the training of boys and girls. He " +
          "binds the Spartans to keep them until he returns, and dies abroad.",
      },
      {
        tlg: "005", slug: "plutarch-numa", abbr: "Plut. Num.", title: "Numa", english: "Rome’s second king",
        summary: "The Sabine Numa is called to rule after Romulus. Counselled, it was said, by the nymph Egeria, he founds " +
          "the pontiffs, the Vestal virgins and the Salii, divides the land and the crafts, reforms the calendar, and keeps " +
          "Rome at peace for forty-three years.",
      },
      {
        tlg: "006", slug: "plutarch-comparison-lycurgus-numa", abbr: "Plut. Comp. Lyc. Num.",
        title: "Comparison of Lycurgus and Numa", english: "The two lawgivers weighed",
        summary: "Numa took a kingdom, Lycurgus gave one up. Lycurgus trained soldiers and Numa men of peace; Lycurgus’s " +
          "laws on land, marriage and the young went further, and they lasted five hundred years, where Numa’s peace died " +
          "with him.",
      },
    ],
  },
  {
    group: "Solon and Publicola", volume: 1, lives: [
      {
        tlg: "007", slug: "plutarch-solon", abbr: "Plut. Sol.", title: "Solon", english: "The lawgiver of Athens",
        summary: "Solon wins Salamis back with a poem, frees the Athenians from debt by the Shaking-off of Burdens, and " +
          "gives them new laws and classes of citizens. His travels and his talk with Croesus; in his old age Pisistratus " +
          "makes himself tyrant, and Solon resists him.",
      },
      {
        tlg: "008", slug: "plutarch-publicola", abbr: "Plut. Pub.", title: "Publicola", english: "The friend of the people",
        summary: "Publius Valerius helps drive out the Tarquins. Suspected of aiming at kingship, he pulls down his house " +
          "and lowers the fasces before the people, who name him Publicola. Porsena’s war, Horatius at the bridge and " +
          "Mucius Scaevola; he dies poor and is buried at the city’s cost.",
      },
      {
        tlg: "009", slug: "plutarch-comparison-solon-publicola", abbr: "Plut. Comp. Sol. Pub.",
        title: "Comparison of Solon and Publicola", english: "Lawgiver and consul weighed",
        summary: "Publicola lived the life Solon called happy and took Solon’s laws for his model; Solon was the first and " +
          "bolder lawgiver, Publicola the luckier, whose laws and city outlasted him.",
      },
    ],
  },
  {
    group: "Themistocles and Camillus", volume: 2, lives: [
      {
        tlg: "010", slug: "plutarch-themistocles", abbr: "Plut. Them.", title: "Themistocles", english: "The victor of Salamis",
        summary: "Themistocles, ambitious from boyhood, has the Athenians spend the silver of Laurium on ships and forces " +
          "the battle of Salamis by a trick. He walls Athens in spite of Sparta, is ostracized, flees to the Persian king, " +
          "and dies in honour at Magnesia.",
      },
      {
        tlg: "011", slug: "plutarch-camillus", abbr: "Plut. Cam.", title: "Camillus", english: "The second founder of Rome",
        summary: "Camillus takes Veii after ten years’ siege, wins Falerii by sending its children home, and goes into " +
          "exile. When the Gauls take Rome he is recalled as dictator, drives them out and keeps the Romans from moving to " +
          "Veii; five times dictator, he dies of the plague.",
      },
    ],
  },
  {
    group: "Pericles and Fabius Maximus", volume: 3, lives: [
      {
        tlg: "012", slug: "plutarch-pericles", abbr: "Plut. Per.", title: "Pericles", english: "The first man of Athens",
        summary: "Pericles’ schooling under Anaxagoras and his leadership of the people; the buildings of the Acropolis, " +
          "paid for from the allies’ tribute. Aspasia, the attacks of his enemies, the Samian war, the coming of the " +
          "Peloponnesian War, and his death in the plague.",
      },
      {
        tlg: "013", slug: "plutarch-fabius-maximus", abbr: "Plut. Fab.", title: "Fabius Maximus", english: "The Delayer",
        summary: "Made dictator after Trasimene, Fabius wears Hannibal down by refusing battle and is mocked for it. " +
          "Minucius shares his command and has to be rescued; Cannae proves him right. He retakes Tarentum and opposes " +
          "Scipio’s crossing to Africa.",
      },
      {
        tlg: "014", slug: "plutarch-comparison-pericles-fabius", abbr: "Plut. Comp. Per. Fab.",
        title: "Comparison of Pericles and Fabius Maximus", english: "Two statesmen at war weighed",
        summary: "Pericles led Athens at its height, Fabius saved Rome in its worst danger; Fabius retook Tarentum, but " +
          "Pericles lost no battle, and his buildings outshine all of Rome’s.",
      },
    ],
  },
  {
    group: "Alcibiades and Coriolanus", volume: 4, lives: [
      {
        tlg: "015", slug: "plutarch-alcibiades", abbr: "Plut. Alc.", title: "Alcibiades", english: "Socrates’ friend, Athens’ enemy",
        summary: "Alcibiades’ beauty, wealth and friendship with Socrates. He leads Athens into the Sicilian expedition, is " +
          "recalled over the mutilation of the Herms, and goes over to Sparta and then to Persia. He returns to Athens in " +
          "triumph, is exiled again after Notium, and is murdered in Phrygia.",
      },
      {
        tlg: "016", slug: "plutarch-coriolanus", abbr: "Plut. Cor.", title: "Coriolanus", english: "The general who marched on Rome",
        summary: "Caius Marcius wins his name by taking Corioli. He opposes the plebs over the grain, is condemned and " +
          "exiled, and leads the Volscians against Rome; his mother Volumnia persuades him to withdraw, and the Volscians " +
          "kill him.",
      },
      {
        tlg: "017", slug: "plutarch-comparison-alcibiades-coriolanus", abbr: "Plut. Comp. Alc. Cor.",
        title: "Comparison of Alcibiades and Coriolanus", english: "Two exiles who turned on their cities",
        summary: "Both were great soldiers who made war on their own country. Alcibiades was the abler politician and won " +
          "men over, Coriolanus repelled them by his harshness; but Coriolanus could not be bought.",
      },
    ],
  },
  {
    group: "Timoleon and Aemilius Paulus", volume: 6, lives: [
      {
        tlg: "018", slug: "plutarch-timoleon", abbr: "Plut. Tim.", title: "Timoleon", english: "The liberator of Sicily",
        summary: "Timoleon of Corinth, after the killing of his brother the tyrant, is sent to Syracuse. With a small army " +
          "he drives out Dionysius the Younger, defeats the Carthaginians at the Crimisus, puts down the tyrants of Sicily, " +
          "and ends his life honoured in Syracuse.",
      },
      {
        tlg: "019", slug: "plutarch-aemilius-paulus", abbr: "Plut. Aem.", title: "Aemilius Paulus", english: "The conqueror of Macedonia",
        summary: "Aemilius, of an old house but poor, wins in Spain and Liguria and, consul again near sixty, defeats Perseus " +
          "of Macedon at Pydna. His triumph is darkened by the deaths of his two young sons; he dies honoured and still " +
          "poor.",
      },
      {
        tlg: "020", slug: "plutarch-comparison-timoleon-aemilius", abbr: "Plut. Comp. Tim. Aem.",
        title: "Comparison of Timoleon and Aemilius", english: "Two clean-handed generals",
        summary: "Aemilius came to a well-ordered state, Timoleon brought order to a ruined one; both kept their hands " +
          "clean of gain. Aemilius bore his sorrow better than Timoleon bore his grief for his brother.",
      },
    ],
  },
  {
    group: "Pelopidas and Marcellus", volume: 5, lives: [
      {
        tlg: "021", slug: "plutarch-pelopidas", abbr: "Plut. Pel.", title: "Pelopidas", english: "The liberator of Thebes",
        summary: "Pelopidas and his friend Epaminondas. He leads the exiles who free Thebes from its Spartan garrison, " +
          "commands the Sacred Band at Tegyra and Leuctra, is held prisoner by Alexander of Pherae, and falls at " +
          "Cynoscephalae in the war against him.",
      },
      {
        tlg: "022", slug: "plutarch-marcellus", abbr: "Plut. Marc.", title: "Marcellus", english: "The sword of Rome",
        summary: "Marcellus wins the spoils of honour by killing a Gallic king in single combat, checks Hannibal at Nola, " +
          "and takes Syracuse after its long defence by Archimedes’ engines. Five times consul, he is killed in an ambush " +
          "by Hannibal’s men.",
      },
      {
        tlg: "023", slug: "plutarch-comparison-pelopidas-marcellus", abbr: "Plut. Comp. Pel. Marc.",
        title: "Comparison of Pelopidas and Marcellus", english: "Two generals who died rashly",
        summary: "Both were brave and humane, and both threw their lives away in a reckless charge; Plutarch weighs " +
          "Pelopidas’s victories for Thebes against Marcellus’s stand against Hannibal and his taking of Syracuse.",
      },
    ],
  },
  {
    group: "Aristides and Cato the Elder", volume: 2, lives: [
      {
        tlg: "024", slug: "plutarch-aristides", abbr: "Plut. Arist.", title: "Aristides", english: "The Just",
        summary: "Aristides, Themistocles’ rival, is ostracized for his very justice. Recalled before Salamis, he fights on " +
          "Psyttaleia, leads the Athenians at Plataea and fixes the allies’ tribute fairly; he dies so poor that the city " +
          "gives his daughters their dowries.",
      },
      {
        tlg: "025", slug: "plutarch-cato-the-elder", abbr: "Plut. Cat. Mai.", title: "Cato the Elder", english: "The censor",
        summary: "Marcus Cato, a farmer of Tusculum who rises by his own merit: his frugality, his wars in Spain and at " +
          "Thermopylae, his stern censorship against luxury and Greek learning, and his cry that Carthage must be " +
          "destroyed.",
      },
      {
        tlg: "026", slug: "plutarch-comparison-aristides-cato", abbr: "Plut. Comp. Arist. Cat.",
        title: "Comparison of Aristides and Cato", english: "Poverty and success weighed",
        summary: "Cato rose from obscurity, Aristides among greater rivals; Aristides’ poverty was the nobler, Cato’s " +
          "career in war and government the greater. Cato’s marriage in old age is held against him.",
      },
    ],
  },
  {
    group: "Philopoemen and Flamininus", volume: 10, lives: [
      {
        tlg: "027", slug: "plutarch-philopoemen", abbr: "Plut. Phil.", title: "Philopoemen", english: "The last of the Greeks",
        summary: "Philopoemen of Megalopolis, a soldier from youth, reforms the Achaean cavalry and army, kills the tyrant " +
          "Machanidas at Mantinea and brings Sparta into the League. Captured by the Messenians, he drinks poison in " +
          "prison.",
      },
      {
        tlg: "028", slug: "plutarch-flamininus", abbr: "Plut. Flam.", title: "Titus Flamininus", english: "The liberator of Greece",
        summary: "Titus Quinctius Flamininus defeats Philip V at Cynoscephalae and proclaims the freedom of the Greeks at " +
          "the Isthmian games. He fights Nabis and Antiochus, and his hounding of the old Hannibal to his death mars his " +
          "name.",
      },
      {
        tlg: "029", slug: "plutarch-comparison-philopoemen-flamininus", abbr: "Plut. Comp. Phil. Flam.",
        title: "Comparison of Philopoemen and Titus", english: "Greek patriot and Roman liberator",
        summary: "Titus did Greece the greater good; Philopoemen showed the greater courage and skill, fighting for Greece " +
          "with Greek arms where Titus had the power of Rome behind him.",
      },
    ],
  },
  {
    group: "Pyrrhus and Marius", volume: 9, lives: [
      {
        tlg: "030", slug: "plutarch-pyrrhus", abbr: "Plut. Pyrrh.", title: "Pyrrhus", english: "Victories that ruined him",
        summary: "Pyrrhus of Epirus wins and loses Macedonia, crosses to Italy against Rome, and wins at Heraclea and " +
          "Asculum at ruinous cost. He fights in Sicily, is beaten at Beneventum, and is killed in the streets of Argos " +
          "by a tile an old woman throws.",
      },
      {
        tlg: "031", slug: "plutarch-marius", abbr: "Plut. Mar.", title: "Marius", english: "Seven times consul",
        summary: "Marius, a rough soldier from Arpinum, ends the war with Jugurtha and destroys the Teutones and Cimbri. " +
          "His rivalry with Sulla drives him to hide in the marshes of Minturnae and flee to Africa; he returns to Rome in " +
          "blood and dies in his seventh consulship.",
      },
    ],
  },
  {
    group: "Lysander and Sulla", volume: 4, lives: [
      {
        tlg: "032", slug: "plutarch-lysander", abbr: "Plut. Lys.", title: "Lysander", english: "The admiral who ended the war",
        summary: "Lysander wins Cyrus’s favour, destroys the Athenian fleet at Aegospotami and takes Athens, sets up his " +
          "partisans in the cities and is honoured as a god. Agesilaus, whom he made king, humbles him; he falls at " +
          "Haliartus.",
      },
      {
        tlg: "033", slug: "plutarch-sulla", abbr: "Plut. Sull.", title: "Sulla", english: "The Fortunate",
        summary: "Sulla, a dissolute patrician, takes Jugurtha and quarrels with Marius. He marches on Rome, takes Athens, " +
          "defeats Mithridates’ armies at Chaeronea and Orchomenus, wins the civil war and, as dictator, proscribes his " +
          "enemies; he lays down his power and dies of a loathsome disease.",
      },
      {
        tlg: "034", slug: "plutarch-comparison-lysander-sulla", abbr: "Plut. Comp. Lys. Sull.",
        title: "Comparison of Lysander and Sulla", english: "Two victors in civil strife",
        summary: "Both rose by their own merit. Lysander lived temperately and died poor, Sulla was lawless in his " +
          "pleasures and cruel in power; but Sulla’s victories were the greater.",
      },
    ],
  },
  {
    group: "Cimon and Lucullus", volume: 2, lives: [
      {
        tlg: "035", slug: "plutarch-cimon", abbr: "Plut. Cim.", title: "Cimon", english: "The son of Miltiades",
        summary: "Cimon wins over the allies, brings Theseus’s bones home from Scyros and defeats the Persians at the " +
          "Eurymedon. A friend of Sparta, he is ostracized and recalled, and dies besieging Citium in Cyprus.",
      },
      {
        tlg: "036", slug: "plutarch-lucullus", abbr: "Plut. Luc.", title: "Lucullus", english: "Conqueror and epicure",
        summary: "Lucullus serves under Sulla, drives Mithridates out of Pontus and defeats Tigranes at Tigranocerta; his " +
          "soldiers mutiny and Pompey takes his command. He retires to a life of famous luxury, feasts, gardens and books.",
      },
      {
        tlg: "037", slug: "plutarch-comparison-cimon-lucullus", abbr: "Plut. Comp. Cim. Luc.",
        title: "Comparison of Cimon and Lucullus", english: "Two generals who ended in ease",
        summary: "Both fought the barbarians abroad and loved their pleasures; Plutarch weighs Lucullus’s greater " +
          "conquests against Cimon’s hold on his men, and the ease in which each ended.",
      },
    ],
  },
  {
    group: "Nicias and Crassus", volume: 3, lives: [
      {
        tlg: "038", slug: "plutarch-nicias", abbr: "Plut. Nic.", title: "Nicias", english: "The reluctant general",
        summary: "Nicias, rich, pious and cautious, makes the peace that bears his name and opposes the Sicilian " +
          "expedition, yet is sent to lead it. Held back by an eclipse of the moon, he sees the fleet destroyed at " +
          "Syracuse and is put to death after the surrender.",
      },
      {
        tlg: "039", slug: "plutarch-crassus", abbr: "Plut. Crass.", title: "Crassus", english: "The richest man in Rome",
        summary: "Crassus grows rich on Sulla’s proscriptions and on fires, puts down Spartacus’s revolt, and joins Pompey " +
          "and Caesar. Hungry for glory, he invades Parthia and is defeated and killed at Carrhae.",
      },
      {
        tlg: "040", slug: "plutarch-comparison-nicias-crassus", abbr: "Plut. Comp. Nic. Crass.",
        title: "Comparison of Nicias and Crassus", english: "Two rich men in ruinous wars",
        summary: "Nicias’s wealth was the more honestly got, Crassus’s ambition the more reckless; both died in a disastrous " +
          "campaign, Nicias in one he had opposed, Crassus in one he had sought.",
      },
    ],
  },
  {
    group: "Sertorius and Eumenes", volume: 8, lives: [
      {
        tlg: "042", slug: "plutarch-sertorius", abbr: "Plut. Sert.", title: "Sertorius", english: "The Roman who held Spain",
        summary: "Sertorius, a soldier of Marius’s party, holds Spain against Sulla’s generals for eight years with the " +
          "Lusitanians and a white fawn he says Diana sent him, and baffles Metellus and Pompey, until Perpenna murders him " +
          "at a banquet.",
      },
      {
        tlg: "041", slug: "plutarch-eumenes", abbr: "Plut. Eum.", title: "Eumenes", english: "Alexander’s secretary",
        summary: "Eumenes of Cardia, secretary to Philip and Alexander, holds to the royal house after Alexander’s death, " +
          "defeats Craterus, who falls in the battle, and keeps the Silver Shields against Antigonus until they betray him " +
          "and he is put to death.",
      },
      {
        tlg: "043", slug: "plutarch-comparison-sertorius-eumenes", abbr: "Plut. Comp. Sert. Eum.",
        title: "Comparison of Sertorius and Eumenes", english: "Two exiles in command",
        summary: "Both were strangers who commanded foreign troops and were murdered by their own. Sertorius led willing " +
          "followers, Eumenes rivals who resented him; Sertorius fought for his life, Eumenes for power.",
      },
    ],
  },
  {
    group: "Agesilaus and Pompey", volume: 5, lives: [
      {
        tlg: "044", slug: "plutarch-agesilaus", abbr: "Plut. Ages.", title: "Agesilaus", english: "The king of Sparta",
        summary: "Agesilaus, lame and small, becomes king with Lysander’s help, campaigns in Asia, is recalled to fight at " +
          "Coronea, and holds Sparta together after Leuctra. In old age he serves for pay in Egypt and dies on the way " +
          "home.",
      },
      {
        tlg: "045", slug: "plutarch-pompey", abbr: "Plut. Pomp.", title: "Pompey", english: "The Great",
        summary: "Pompey raises an army for Sulla and triumphs young; he clears the sea of pirates, ends the war with " +
          "Mithridates and settles the East. His alliance with Caesar turns to war, he is defeated at Pharsalus, and is " +
          "murdered as he lands in Egypt.",
      },
      {
        tlg: "046", slug: "plutarch-comparison-agesilaus-pompey", abbr: "Plut. Comp. Ages. Pomp.",
        title: "Comparison of Agesilaus and Pompey", english: "The king and the Great weighed",
        summary: "Pompey came to power more justly and helped his friends without wronging others; Plutarch weighs their " +
          "wars, their dealings with their cities, and their ends in Egypt.",
      },
    ],
  },
  {
    group: "Alexander and Caesar", volume: 7, lives: [
      {
        tlg: "047", slug: "plutarch-alexander", abbr: "Plut. Alex.", title: "Alexander", english: "The king of Macedon",
        summary: "Plutarch writes lives, not histories. Alexander’s birth, Aristotle and Bucephalas; his accession, the " +
          "battles of the Granicus, Issus and Gaugamela, the march through Persia to India, the killing of Cleitus, and his " +
          "death at Babylon.",
      },
      {
        tlg: "048", slug: "plutarch-caesar", abbr: "Plut. Caes.", title: "Caesar", english: "The dictator",
        summary: "Caesar defies Sulla as a youth and rises by debt and popular favour; he conquers Gaul, crosses the " +
          "Rubicon and defeats Pompey at Pharsalus. Master of Rome, he is murdered in the senate on the Ides of March.",
      },
    ],
  },
  {
    group: "Phocion and Cato the Younger", volume: 8, lives: [
      {
        tlg: "049", slug: "plutarch-phocion", abbr: "Plut. Phoc.", title: "Phocion", english: "The Good",
        summary: "Phocion, forty-five times general, a plain and honest Athenian who counsels peace with Macedon. After " +
          "Alexander’s death he deals with Antipater, and in the city’s last troubles the people condemn him to drink the " +
          "hemlock.",
      },
      {
        tlg: "050", slug: "plutarch-cato-the-younger", abbr: "Plut. Cat. Min.", title: "Cato the Younger", english: "The Stoic",
        summary: "Cato, great-grandson of the Censor, a Stoic who will not bend: his quaestorship, his stand against " +
          "Pompey, Crassus and Caesar, his mission to Cyprus. In the civil war he sides with Pompey, and after Thapsus he " +
          "kills himself at Utica.",
      },
    ],
  },
  {
    group: "Agis and Cleomenes, and the Gracchi", volume: 10, lives: [
      {
        tlg: "051", book: "Agis", glaux: "051a", slug: "plutarch-agis", abbr: "Plut. Agis", title: "Agis",
        english: "The reforming king",
        summary: "Agis IV of Sparta sets out to restore the laws of Lycurgus by cancelling debts and sharing out the land. " +
          "His fellow king Leonidas thwarts him, and he is strangled in prison, with his mother and grandmother.",
      },
      {
        tlg: "051", book: "Cleomenes", glaux: "051b", slug: "plutarch-cleomenes", abbr: "Plut. Cleom.", title: "Cleomenes",
        english: "The king who remade Sparta",
        summary: "Cleomenes III, Leonidas’s son and husband of Agis’s widow, kills the ephors and carries out Agis’s " +
          "reforms. He wars with the Achaean League until Antigonus defeats him at Sellasia, and dies in a failed rising at " +
          "Alexandria.",
      },
      {
        tlg: "052", book: "Tiberius", glaux: "052a", slug: "plutarch-tiberius-gracchus", abbr: "Plut. Ti. Gracch.",
        title: "Tiberius Gracchus", english: "The tribune of the land",
        summary: "Tiberius, grandson of Scipio Africanus, proposes as tribune to give the public land to the poor, has his " +
          "colleague Octavius deposed, and seeks a second year; senators led by Scipio Nasica club him to death.",
      },
      {
        tlg: "052", book: "Caius", glaux: "052b", slug: "plutarch-caius-gracchus", abbr: "Plut. C. Gracch.",
        title: "Caius Gracchus", english: "His brother’s avenger",
        summary: "Caius, the more vehement, carries laws on grain, the courts and colonies in two tribunates. The senate " +
          "sets Livius Drusus to outbid him, and after the fighting on the Aventine he has his slave kill him.",
      },
      {
        tlg: "053", slug: "plutarch-comparison-agis-cleomenes-gracchi", abbr: "Plut. Comp. Agis Cleom. Gracch.",
        title: "Comparison of Agis and Cleomenes and the Gracchi", english: "Four reformers weighed",
        summary: "All four sought to relieve the poor and died for it. The Gracchi had the better upbringing and the " +
          "greater fame; Agis was the gentlest, Cleomenes the boldest and the most lawless.",
      },
    ],
  },
  {
    group: "Demosthenes and Cicero", volume: 7, lives: [
      {
        tlg: "054", slug: "plutarch-demosthenes", abbr: "Plut. Dem.", title: "Demosthenes", english: "The orator of Athens",
        summary: "Demosthenes overcomes a weak voice to become the greatest orator of Athens and rallies Greece against " +
          "Philip; he flees from the field at Chaeronea, and after Alexander’s death takes poison at Calauria rather than " +
          "fall to Antipater’s men.",
      },
      {
        tlg: "055", slug: "plutarch-cicero", abbr: "Plut. Cic.", title: "Cicero", english: "The orator of Rome",
        summary: "Cicero, a new man, rises by his eloquence, puts down Catiline’s conspiracy as consul, is exiled by Clodius " +
          "and recalled. After Caesar’s death he attacks Antony, who has him proscribed and killed.",
      },
      {
        tlg: "056", slug: "plutarch-comparison-demosthenes-cicero", abbr: "Plut. Comp. Dem. Cic.",
        title: "Comparison of Demosthenes and Cicero", english: "The two orators weighed",
        summary: "Demosthenes’ oratory was earnest, Cicero’s witty and given to self-praise; Cicero held the greater power, " +
          "and Plutarch weighs their honesty in office, their exiles and their deaths.",
      },
    ],
  },
  {
    group: "Demetrius and Antony", volume: 9, lives: [
      {
        tlg: "057", slug: "plutarch-demetrius", abbr: "Plut. Demetr.", title: "Demetrius", english: "The Besieger",
        summary: "Demetrius, son of Antigonus, frees Athens and is worshipped there, besieges Rhodes with great engines, " +
          "and wins and loses Macedonia. Taken by Seleucus, he drinks himself to death in captivity.",
      },
      {
        tlg: "058", slug: "plutarch-antony", abbr: "Plut. Ant.", title: "Antony", english: "Caesar’s heir and Cleopatra’s lover",
        summary: "Antony, Caesar’s lieutenant, turns the people against the assassins and divides the world with Octavian " +
          "and Lepidus. He meets Cleopatra, fails in Parthia and is beaten at Actium; he kills himself at Alexandria, and " +
          "Cleopatra follows him.",
      },
      {
        tlg: "059", slug: "plutarch-comparison-demetrius-antony", abbr: "Plut. Comp. Demetr. Ant.",
        title: "Comparison of Demetrius and Antony", english: "Two great men undone by excess",
        summary: "Both were men of great gifts ruined by luxury and love; Plutarch weighs their power, their pleasures, " +
          "their faith to their friends and their ends.",
      },
    ],
  },
  {
    group: "Dion and Brutus", volume: 6, lives: [
      {
        tlg: "060", slug: "plutarch-dion", abbr: "Plut. Dion", title: "Dion", english: "Plato’s friend",
        summary: "Dion of Syracuse, Plato’s pupil, tries to make Dionysius the Younger a philosopher king and is exiled. " +
          "He returns with a small force and frees Syracuse, but is murdered by his friend Callippus.",
      },
      {
        tlg: "061", slug: "plutarch-brutus", abbr: "Plut. Brut.", title: "Brutus", english: "The noblest Roman",
        summary: "Marcus Brutus, Cato’s nephew and a student of philosophy, is pardoned by Caesar after Pharsalus, joins " +
          "Cassius against him, and goes east. He sees his evil genius before Philippi, and after the defeat kills himself.",
      },
      {
        tlg: "062", slug: "plutarch-comparison-dion-brutus", abbr: "Plut. Comp. Dion Brut.",
        title: "Comparison of Dion and Brutus", english: "Two enemies of tyrants",
        summary: "Both were philosophers who rose against a tyrant and died by treachery or their own hand. Dion fought a " +
          "harsher tyrant, but Brutus acted without private grievance and struck a man who had pardoned him.",
      },
    ],
  },
  {
    group: "Lives without a pair", volume: 11, lives: [
      {
        tlg: "063", slug: "plutarch-aratus", abbr: "Plut. Arat.", title: "Aratus", english: "The general of the Achaean League",
        summary: "Aratus frees Sicyon from its tyrant at twenty, makes the Achaean League a power and takes Acrocorinth from " +
          "the Macedonians. Fearing Cleomenes, he brings Antigonus back into the Peloponnese, and dies, it was said, " +
          "poisoned by Philip V.",
      },
      {
        tlg: "064", slug: "plutarch-artaxerxes", abbr: "Plut. Art.", title: "Artaxerxes", english: "The Great King",
        summary: "Artaxerxes II of Persia and his mother Parysatis: the revolt of his brother Cyrus and his death at " +
          "Cunaxa, the queen mother’s revenge, his long reign and the plots of his sons.",
      },
      {
        tlg: "065", slug: "plutarch-galba", abbr: "Plut. Galb.", title: "Galba", english: "Emperor for seven months",
        summary: "Nero falls, and the old Galba, proclaimed in Spain, comes to Rome. His meanness loses him the soldiers, " +
          "he adopts Piso, and he is killed in the Forum when Otho buys the guard.",
      },
      {
        tlg: "066", slug: "plutarch-otho", abbr: "Plut. Oth.", title: "Otho", english: "Emperor for three months",
        summary: "Otho, once Nero’s companion, rules briefly and well; when the legions of Vitellius march on Italy his army " +
          "is beaten at Bedriacum, and he kills himself to spare Rome more civil war.",
      },
    ],
  },
];

/** From the Moralia: Bernardakis's Teubner text (1889) and Babbitt's Loeb English (vol. 5, 1936), cited by chapter. */
const MORALIA: readonly PlutarchWork[] = [
  {
    tlg: "089", slug: "plutarch-isis-and-osiris", abbr: "Plut. De Is. et Os.", title: "On Isis and Osiris",
    english: "The myth of Osiris and its meaning",
    summary: "Plutarch writes for Clea, a priestess at Delphi: why the Egyptian priests keep their rules of purity, and " +
      "how their wisdom speaks in riddles (1–11). The myth: Osiris’s reign, his murder by Typhon, Isis’s search and " +
      "Horus’s revenge (12–20). Its readings: as the deeds of kings or of demigods, as the Nile and the sea, the sun and " +
      "the moon (21–44); and best, as the strife of a good power and an evil that the Persians and Plato also teach, " +
      "Isis being the nature that receives the good (45–64). Last, against making the gods crops and seasons, why the " +
      "Egyptians worship animals, and the robes of Isis and Osiris and the incense kyphi (65–80).",
  },
];

/** Every work in order: the lives and comparisons, then the Moralia. */
export const WORKS: readonly PlutarchWork[] = [...PAIRS.flatMap((pair) => pair.lives), ...MORALIA];

const info = ({ slug, abbr, title, english, summary }: PlutarchWork, group: string, levels: readonly CitationLevel[],
  sources: WorkInfo["sources"]): WorkInfo => ({ slug, abbr, title, english, summary, collection: "plutarch", group, levels, sources });

export const plutarch: Collection = {
  info: {
    id: "plutarch",
    title: "Plutarch",
    subtitle: "Πλούταρχος · Βίοι Παράλληλοι · Περὶ Ἴσιδος καὶ Ὀσίριδος · the Parallel Lives and On Isis and Osiris",
    notes: {
      credit: "The translator’s note (Loeb Classical Library): Bernadotte Perrin’s to the Lives (1914–1926), Frank Cole " +
        "Babbitt’s to On Isis and Osiris (1936); via the Perseus Digital Library.",
      introLabel: "Introduction",
    },
    group: "History & Biography",
  },
  groups: [...PAIRS.map((pair) => pair.group), "Moralia"],
  credits: "Plutarch: Bernadotte Perrin’s Loeb text and translation of the Lives (1914–1926), and Gregorios Bernardakis’s " +
    "text (1889) and Frank Cole Babbitt’s Loeb translation (1936) of On Isis and Osiris, public domain, via the Perseus " +
    'Digital Library; annotation from GLAUx 2.1, partly by hand for the Lives, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [
    ...PAIRS.flatMap(({ group, volume, lives }) => lives.map((life) => info(life, group,
      [{ name: "Chapter", list: true, opening: true }, { name: "Section" }], {
        grc: `Bernadotte Perrin, Loeb Classical Library, vol. ${volume} (${VOLUMES[volume]}); annotation: GLAUx 2.1, partly by hand (CC BY-SA 4.0)`,
        en: `Bernadotte Perrin, Loeb Classical Library, vol. ${volume} (${VOLUMES[volume]})`,
      }))),
    ...MORALIA.map((essay) => info(essay, "Moralia", [{ name: "Chapter", list: true, opening: true }], {
      grc: "Gregorios Bernardakis, Moralia, vol. 2 (Teubner, 1889); annotation: GLAUx 2.1, automatic, repaired by hand where its text differs (CC BY-SA 4.0)",
      en: "Frank Cole Babbitt, Loeb Classical Library, Moralia, vol. 5 (1936)",
    })),
  ],
};
