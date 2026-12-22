// Corpus-specific philosophical, political, and historical glossary for the Conservative Revolution edition: covers
// Weimar-era concepts, authorial coinages, and compounds across Moeller van den Bruck, Jünger, Freyer, and Spengler.
import { join } from "node:path";
import { type GlossaryItem, readGlossaryJsonl } from "../../../../scripts/core/glossary";

const HAND: readonly GlossaryItem[] = [
  // Moeller van den Bruck — Der preußische Stil & Das dritte Reich
  {
    head: "Preußentum",
    pos: "noun",
    gloss: "Prussianism / Prussian ethos: in Moeller van den Bruck, the austere, state-forming principle of discipline, duty, and political realism contrasted with German romantic myth",
  },
  {
    head: "Deutschtum",
    pos: "noun",
    gloss: "Germanness / German character: in Moeller, the creative, mythic, and romantic cultural vitality of the German people that Prussia sought to bind into state form",
  },
  {
    head: "Kulturvolk",
    pos: "noun",
    gloss: "culture-people: a nation defined primarily by artistic and spiritual creation (Moeller’s archetype: the ancient Greeks), contrasted with a Staatsvolk",
  },
  {
    head: "Staatsvolk",
    pos: "noun",
    gloss: "state-people: a nation defined primarily by political and imperial mastery (Moeller’s archetype: the Romans), contrasted with a Kulturvolk",
  },
  {
    head: "Sachlichkeit",
    pos: "noun",
    gloss: "objectivity, matter-of-factness, devotion to the concrete task (Sache) rather than ornament, illusion, or romantic display",
  },
  {
    head: "Zwieschaft",
    pos: "noun",
    gloss: "internal division, schism, split (archaic/Moellerian coinage alongside Zwiespalt, denoting the self-rending divisions of German history)",
  },
  {
    head: "ghibellinisch",
    pos: "adjective",
    gloss: "Ghibelline: pertaining to the medieval imperial party (Hohenstaufen universal empire in Italy and the East), used by Moeller for Germany’s romantic universalist ambitions",
  },
  {
    head: "Krümpersystem",
    pos: "noun",
    gloss: "Krümper system: Scharnhorst’s Prussian military reform (1808–1812) rotating short-term conscripts through active service to build a trained reserve despite Napoleon’s troop ceiling",
  },
  {
    head: "Blachfeld",
    pos: "noun",
    gloss: "open plain, flat expanse of land (archaic/literary German for the flat North German lowlands)",
  },
  {
    head: "Junkertum",
    pos: "noun",
    gloss: "Junkerdom: the East-Elbian Prussian landed nobility, viewed by Moeller as a pioneering frontier aristocracy",
  },
  {
    head: "Landherrentum",
    pos: "noun",
    gloss: "landed lordship: the clearing and colonizing rural aristocracy of eastern Brandenburg and Prussia",
  },
  {
    head: "Paladinenadel",
    pos: "noun",
    gloss: "paladin nobility: the older imperial knightly nobility of the medieval Holy Roman Empire",
  },
  {
    head: "Preußentragödie",
    pos: "noun",
    gloss: "Prussian tragedy: Moeller’s label for Heinrich von Kleist’s Michael Kohlhaas—a realist tragedy of outraged justice, duty, and objectivity",
  },
  {
    head: "Sonderlingshaftigkeit",
    pos: "noun",
    gloss: "eccentricity, crankish individualism (characteristic of Berlin’s romantic salons in Moeller’s portrait)",
  },
  {
    head: "Völkererfahrung",
    pos: "noun",
    gloss: "historical experience of peoples: the recurring pattern by which political ascent of a creative nation is accompanied by cultural form",
  },
  {
    head: "Formenbau",
    pos: "noun",
    gloss: "architecture of forms, unified formal edifice (the coherent visual and spiritual structure of a style)",
  },
  {
    head: "Parteiüberwindung",
    pos: "noun",
    gloss: "overcoming of party politics: the Jungkonservative goal of transcending Weimar’s parliamentary party divisions",
  },
  {
    head: "Parteibevormundung",
    pos: "noun",
    gloss: "tutelage / guardianship of political parties over the nation",
  },
  {
    head: "Parteideutsche",
    pos: "noun",
    gloss: "party-German: Moeller’s pejorative term for citizens who identify with a partisan faction rather than the nation as a whole",
  },
  {
    head: "Sprechort",
    pos: "noun",
    gloss: "place of talk (literally “speaking-place”, echoing Parlement/parler), contrasted by Moeller with Tatort (“place of action”)",
  },
  {
    head: "Weltanschauungsgedanke",
    pos: "noun",
    gloss: "worldview-idea: an overarching metaphysical or ideological vision that transcends immediate political reality",
  },
  {
    head: "Wirklichkeitsgedanke",
    pos: "noun",
    gloss: "reality-idea: a political conception grounded soberly in historical and geopolitical actuality rather than utopian illusion",
  },
  {
    head: "Erfüllungspolitik",
    pos: "noun",
    gloss: "policy of fulfillment: the Weimar government’s post-1921 strategy of complying with Versailles reparations to prove their unworkability and win revision",
  },
  {
    head: "Ruhreinbruch",
    pos: "noun",
    gloss: "Ruhr invasion: the January 1923 Franco-Belgian military occupation of the industrial Ruhr valley over German reparations defaults",
  },
  {
    head: "Ruhrkampf",
    pos: "noun",
    gloss: "Ruhr struggle: the German passive resistance campaign against the 1923 Franco-Belgian occupation of the Ruhr",
  },
  {
    head: "Erziehungskrieg",
    pos: "noun",
    gloss: "war of education / formative war: Moeller’s phrase for the hope that the First World War would politically mature the German nation",
  },
  // Ernst Jünger — Sizilischer Brief an den Mann im Mond
  {
    head: "stereoskopisch",
    pos: "adjective",
    gloss: "stereoscopic: Jünger’s key aesthetic concept of perceiving an object simultaneously through scientific clarity and mythic/magical depth so a third dimension of meaning emerges",
  },
  {
    head: "Verstandesrausch",
    pos: "noun",
    gloss: "intoxication of the intellect / frenzy of reason: the impassioned radicalism of Enlightenment analysis pushed to its limit",
  },
  {
    head: "Zweifall",
    pos: "noun",
    gloss: "forked fall / bifurcation (Jünger’s pun on Zweifel “doubt”, stressing its etymological root in zwei “two”)",
  },
  {
    head: "Geisterschwert",
    pos: "noun",
    gloss: "spirit-sword / ghostly blade: the transfixing beam of moonlight in Jünger’s childhood recollection",
  },
  {
    head: "Minierstollen",
    pos: "noun",
    gloss: "sapper gallery, mining tunnel: underground siege tunnel dug beneath enemy fortifications in First World War trench warfare",
  },
  {
    head: "Schützenkunst",
    pos: "noun",
    gloss: "marksmanship, art of sighting and aiming (used metaphorically by Jünger for exact analogical comparison)",
  },
  {
    head: "Ursprache",
    pos: "noun",
    gloss: "primordial language, originary speech (in Jünger, the silent ground of meaning beneath speed and human tongues)",
  },
  {
    head: "Elementargeist",
    pos: "noun",
    gloss: "elemental spirit: raw natural vitality breaking through conventional boundaries",
  },
  {
    head: "Sarazenenfrühling",
    pos: "noun",
    gloss: "Saracen spring: Jünger’s image for the vivid red and yellow blossoms of Sicily’s Arab-Norman Mediterranean heritage",
  },
  {
    head: "Opuntie",
    pos: "noun",
    gloss: "prickly pear cactus (genus Opuntia), ubiquitous along Sicilian stone walls",
  },
  {
    head: "Mitwisser",
    pos: "noun",
    gloss: "confidant, co-knower, sharer of secret knowledge (in Jünger’s opening address to the Man in the Moon)",
  },
  {
    head: "Gradnetz",
    pos: "noun",
    gloss: "graticule, grid of degrees (latitude and longitude lines across a map; Jünger’s metaphor for abstract language)",
  },
  {
    head: "Nordlicht",
    pos: "noun",
    gloss: "aurora borealis / northern light: in Jünger’s Sizilischer Brief, emblem of the cold, dazzling incandescence of Enlightenment rationalism",
  },
  {
    head: "Bannstrahl",
    pos: "noun",
    gloss: "thunderbolt of the ban / decree (literally “ray of excommunication”, fusing beam of light and sovereign spell)",
  },
  {
    head: "Urschrift",
    pos: "noun",
    gloss: "primal script, original runic writing of nature and myth",
  },
  {
    head: "Spiralgang",
    pos: "noun",
    gloss: "spiral path / helical course (of a drill or fuller’s screw, echoing Heraclitus fr. B 59)",
  },
  // Hans Freyer — Soziologie als Wirklichkeitswissenschaft
  {
    head: "Wirklichkeitswissenschaft",
    pos: "noun",
    gloss: "science of reality: Freyer’s central category for sociology as a concrete, historically engaged science whose observer stands inside the evolving social reality being studied (contrasted with Logoswissenschaft)",
  },
  {
    head: "Beziehungsgeflecht",
    pos: "noun",
    gloss: "web / network of relations: the formalist object of Georg Simmel and Leopold von Wiese’s relational sociology",
  },
  {
    head: "Sinndeutung",
    pos: "noun",
    gloss: "interpretation of meaning: hermeneutic understanding of historical and cultural significance",
  },
  {
    head: "Erkenntniswille",
    pos: "noun",
    gloss: "will to knowledge, cognitive intention: the guiding existential stance that constitutes a discipline out of raw facts",
  },
  {
    head: "Erkenntnishaltung",
    pos: "noun",
    gloss: "cognitive stance, epistemological attitude toward an object of inquiry",
  },
  {
    head: "Wissenschaftstheorie",
    pos: "noun",
    gloss: "philosophy of science, theory of scientific knowledge and disciplinary foundations",
  },
  {
    head: "Hochkapitalismus",
    pos: "noun",
    gloss: "high capitalism: the mature industrial class-society phase of European capitalism (Werner Sombart’s periodization)",
  },
  {
    head: "Dreistadiengesetz",
    pos: "noun",
    gloss: "law of three stages: the positivist philosophy of history (formulated by Turgot and Comte) progressing through theological, metaphysical, and positive epochs",
  },
  {
    head: "aufhebungsfähig",
    pos: "adjective",
    gloss: "capable of sublation / supersession (in Hegel’s sense of Aufhebung: overcoming while preserving within a higher historical stage)",
  },
  {
    head: "aufhebungsbedürftig",
    pos: "adjective",
    gloss: "standing in need of sublation / historical supersession",
  },
  {
    head: "junghegelsch",
    pos: "adjective",
    gloss: "Young Hegelian: belonging to the radical post-Hegelian generation (e.g., Feuerbach, Marx, Lorenz von Stein) that turned Hegel’s dialectic into social critique",
  },
  {
    head: "Linsengericht",
    pos: "noun",
    gloss: "mess of pottage (biblical allusion to Esau selling his birthright, Genesis 25:34)",
  },
  {
    head: "eigengesetzlich",
    pos: "adjective",
    gloss: "autonomous, following its own immanent laws (Freyer’s characterization of modern bourgeois society relative to the state)",
  },
  {
    head: "Gesellschaftsbildung",
    pos: "noun",
    gloss: "societal formation: a historically distinct social order within a succession of epochs",
  },
  {
    head: "Staatswissenschaft",
    pos: "noun",
    gloss: "science of the state (traditional German political, administrative, and legal science, distinct from sociology)",
  },
  {
    head: "Geisteswissenschaft",
    pos: "noun",
    gloss: "human science / humanities (Dilthey’s broad category for sciences of historical, spiritual, and cultural life, contrasted with Naturwissenschaft)",
  },
  {
    head: "Kulturwissenschaft",
    pos: "noun",
    gloss: "cultural science (Neo-Kantian term for historical-interpretive disciplines studying value-laden cultural phenomena)",
  },
  {
    head: "Verhaltungsweise",
    pos: "noun",
    gloss: "mode of behavior / conduct (older variant of Verhaltensweise, contrasted by Freyer with soziale Gebilde)",
  },
  // Oswald Spengler — Urfragen (I. Flamme)
  {
    head: "Urphänomen",
    pos: "noun",
    gloss: "primordial phenomenon (Goethean term adopted by Spengler): an irreducible, directly intuited living archetype behind empirical appearances",
  },
  {
    head: "Ursymbol",
    pos: "noun",
    gloss: "primordial symbol: in Spengler’s morphology, the foundational spatial/cosmic image expressing a culture’s or life-form’s deepest essence",
  },
  {
    head: "Kulturmensch",
    pos: "noun",
    gloss: "cultured human being, person shaped by a high culture (Hochkultur)",
  },
  {
    head: "All-Leben",
    pos: "noun",
    gloss: "pan-life / universal cosmic life: the notion Spengler rejects that terrestrial organic life is a universal property of the cosmos",
  },
  {
    head: "Weltweben",
    pos: "noun",
    gloss: "world-weaving: the living cosmic flux and rhythmic becoming underlying all appearances (echoing Goethe’s Faust)",
  },
  {
    head: "Erdverbundenheit",
    pos: "noun",
    gloss: "earth-boundedness, rooted attachment of organic life to the planetary crust",
  },
  {
    head: "Allnatur",
    pos: "noun",
    gloss: "all-nature, the encompassing cosmic nature against which every living organism struggles to assert itself",
  },
  {
    head: "pettern",
    pos: "verb",
    gloss: "to play with fire, poke at embers (North/Central German dialectal verb, e.g., Harz/Lower Saxony, cited by Spengler for children’s fascination with flame)",
  },
  {
    head: "Oxydationsprozeß",
    pos: "noun",
    gloss: "oxidation process: pre-1996 spelling of Oxidationsprozess, cited by Spengler as a merely conceptual scientific reduction of the living phenomenon of flame",
  },
  {
    head: "Feuerzone",
    pos: "noun",
    gloss: "fire-zone: Spengler’s metaphor for human civilizations and historical arenas organized around vital heat and passion",
  },
  {
    head: "Augenwelt",
    pos: "noun",
    gloss: "eye-world: Spengler’s term for the visible world of light and spatial sight, contrasted with the tactile world",
  },
  {
    head: "meteorisch",
    pos: "adjective",
    gloss: "meteoric (in the classical Greek sense of ta meteora: governed by celestial and upper-air cosmic forces, contrasted with Darwin’s Milieu)",
  },
  {
    head: "Vaterrecht",
    pos: "noun",
    gloss: "father-right / patriarchal law (ethnological term after J. J. Bachofen for patrilineal social order)",
  },
  {
    head: "Weltbrand",
    pos: "noun",
    gloss: "world-conflagration (Heraclitean ekpyrosis and Germanic Ragnarök / Götterdämmerung)",
  },
  {
    head: "Infusor",
    pos: "noun",
    gloss: "infusorian: older zoological term for microscopic unicellular aquatic organisms (ciliates and protozoa)",
  },
  {
    head: "Urverwandtschaft",
    pos: "noun",
    gloss: "primordial kinship: deep pre-conceptual affinity felt directly between living soul and flame",
  },
  // High-frequency philosophical, political & historical concepts across the corpus
  {
    head: "Gesellschaftsordnung",
    pos: "noun",
    gloss: "social order: the historically concrete institutional and class order of a society (Freyer’s central object of sociology)",
  },
  {
    head: "Geschichtsphilosophie",
    pos: "noun",
    gloss: "philosophy of history: systematic interpretation of the meaning, epochs, and trajectory of world history (Hegel, Comte, Saint-Simon)",
  },
  {
    head: "geschichtsphilosophisch",
    pos: "adjective",
    gloss: "pertaining to the philosophy of history",
  },
  {
    head: "Parlamentarismus",
    pos: "noun",
    gloss: "parliamentarism: parliamentary party government, central target of Moeller van den Bruck’s Weimar critique",
  },
  {
    head: "Staatlichkeit",
    pos: "noun",
    gloss: "statehood, state-building capacity, political form (contrasted by Moeller with pure cultural vitality)",
  },
  {
    head: "Überschwang",
    pos: "noun",
    gloss: "exuberance, rapturous excess, overflowing vitality",
  },
  {
    head: "Schöpfertum",
    pos: "noun",
    gloss: "creative genius, creative power",
  },
  {
    head: "Mythe",
    pos: "noun",
    gloss: "myth (older feminine variant of Mythos, used by Moeller for Germany’s romantic-mythic heritage)",
  },
  {
    head: "kantisch",
    pos: "adjective",
    gloss: "Kantian: pertaining to the critical philosophy of Immanuel Kant",
  },
  {
    head: "wissenschaftstheoretisch",
    pos: "adjective",
    gloss: "pertaining to the philosophy or theory of science (Wissenschaftstheorie)",
  },
  {
    head: "Denkform",
    pos: "noun",
    gloss: "form of thought, conceptual structure characteristic of a discipline or epoch",
  },
  {
    head: "Bewegungsgesetz",
    pos: "noun",
    gloss: "law of motion (in Marx, Stein, and Freyer, the dynamic structural laws driving a historical social order)",
  },
  {
    head: "Parteiprogramm",
    pos: "noun",
    gloss: "party platform, political party manifesto",
  },
  {
    head: "Hechtsprung",
    pos: "noun",
    gloss: "headlong dive, pike dive (Freyer’s ironic metaphor for unreflective empiricists diving straight into “facts”)",
  },
  {
    head: "Einzelleben",
    pos: "noun",
    gloss: "individual life, the singular living organism as a microcosm of planetary life",
  },
  {
    head: "erdhaft",
    pos: "adjective",
    gloss: "earthbound, rooted in the earth, telluric",
  },
  {
    head: "Urmacht",
    pos: "noun",
    gloss: "primordial power, originary cosmic force (Spengler’s metaphysical designation for life/flame)",
  },
  {
    head: "Abendröte",
    pos: "noun",
    gloss: "evening glow, red twilight sky",
  },
  {
    head: "Kritizismus",
    pos: "noun",
    gloss: "critical philosophy / criticism (Kantian critical discipline applied to thought and statecraft)",
  },
  {
    head: "Phänomenologie",
    pos: "noun",
    gloss: "phenomenology (here Hegel’s Phänomenologie des Geistes, 1807)",
  },
  {
    head: "Klassengesellschaft",
    pos: "noun",
    gloss: "class society (specifically European high-capitalist industrial society in Freyer)",
  },
  {
    head: "Stereoskop",
    pos: "noun",
    gloss: "stereoscope: optical device fusing two flat images into a single three-dimensional depth image (Jünger’s governing metaphor)",
  },
  {
    head: "Hohenzollern",
    pos: "noun",
    gloss: "Hohenzollern: the dynastic house that ruled Brandenburg-Prussia (1415–1918) and the German Empire (1871–1918)",
  },
  {
    head: "Wandelgang",
    pos: "noun",
    gloss: "corridor, parliamentary lobby (literally “strolling gallery” in the Reichstag)",
  },
  {
    head: "Parteityp",
    pos: "noun",
    gloss: "party type: the psychological and ideological character-type produced by each Weimar party faction",
  },
  {
    head: "Unkraft",
    pos: "noun",
    gloss: "powerlessness, lack of political vitality or force",
  },
  {
    head: "Unwirklichkeit",
    pos: "noun",
    gloss: "unreality, detachment from concrete political actuality",
  },
  {
    head: "Versonnenheit",
    pos: "noun",
    gloss: "dreamy musing, inward reverie",
  },
  {
    head: "Volksbuch",
    pos: "noun",
    gloss: "chapbook, popular early-modern German folk-book (e.g., Faust, Till Eulenspiegel)",
  },
  {
    head: "Skapulier",
    pos: "noun",
    gloss: "scapular: sleeveless monastic apron worn over the habit (black over white in the Cistercian order)",
  },
  {
    head: "Schematismus",
    pos: "noun",
    gloss: "schematism, rigid mechanical adherence to a conceptual schema",
  },
  {
    head: "Korrelat",
    pos: "noun",
    gloss: "correlate, corresponding counterpart",
  },
  // Wave 2 — Moeller van den Bruck (Vineta & Revolutionär)
  {
    head: "Wendentum",
    pos: "noun",
    gloss: "Wendishness / Wendish peoplehood: the historical West Slavic population of the Elbe-Oder-Baltic lowlands before and during the medieval German Ostsiedlung",
  },
  {
    head: "Wendenreich",
    pos: "noun",
    gloss: "Wendish realm: the early medieval West Slavic polities between the Elbe, Oder, and Baltic coast",
  },
  {
    head: "Fennentum",
    pos: "noun",
    gloss: "Fennic / Finnic pre-Slavic stratum (Moeller’s historical-ethnographic term for the early Finno-Ugric / Baltic-coast substratum)",
  },
  {
    head: "fennisch",
    pos: "adjective",
    gloss: "Fennic, Finnic (in Moeller, referring to the pre-Germanic / pre-Slavic northern coastal substratum)",
  },
  {
    head: "turanisch",
    pos: "adjective",
    gloss: "Turanian: early-20th-century ethnographic term for Ural-Altaic / Eurasian steppe peoples",
  },
  {
    head: "Slaventum",
    pos: "noun",
    gloss: "Slavdom, the Slavic world and peoples (1922 spelling for Slawentum)",
  },
  {
    head: "Slavenchronik",
    pos: "noun",
    gloss: "Chronicle of the Slavs (Chronica Slavorum): 12th-century Latin chronicle by Helmold of Bosau (continued by Arnold of Lübeck) documenting the Christianization and settlement of the Elbe-Baltic lands",
  },
  {
    head: "Askanier",
    pos: "noun",
    gloss: "Ascanians: German noble dynasty (notably Albert the Bear) who founded and expanded the Margraviate of Brandenburg in the 12th–14th centuries",
  },
  {
    head: "Obotriten",
    pos: "noun",
    gloss: "Obotrites (Abodrites): medieval West Slavic tribal confederation in Mecklenburg and eastern Holstein",
  },
  {
    head: "Kietze",
    pos: "noun",
    gloss: "Kietz: medieval East Elbian service or fishing settlement (often originally Wendish) adjoining a German castle or town",
  },
  {
    head: "Kolonisation",
    pos: "noun",
    gloss: "colonization, settlement (in Moeller, especially the medieval German eastward settlement across the Elbe and Oder)",
  },
  {
    head: "Blutmischung",
    pos: "noun",
    gloss: "admixture of blood, ethnic/ancestral mingling",
  },
  {
    head: "Revolutionärtum",
    pos: "noun",
    gloss: "revolutionism / revolutionary spirit (in Moeller, genuine historical rupture contrasted with mere party revolt)",
  },
  {
    head: "Revolutionsrepublikaner",
    pos: "noun",
    gloss: "revolutionary republican: Moeller’s polemical term for the German republicans of November 1918",
  },
  {
    head: "wilhelminisch",
    pos: "adjective",
    gloss: "Wilhelmine: pertaining to the reign of Kaiser Wilhelm II (1888–1918), its imperial culture, and its political style",
  },
  {
    head: "Entente",
    pos: "noun",
    gloss: "the Entente: the World War I Allied coalition (Britain, France, Russia, and later associated powers)",
  },
  {
    head: "Politisierung",
    pos: "noun",
    gloss: "politicization: drawing a people, culture, or institution into active political consciousness and struggle",
  },
  {
    head: "Menschenalter",
    pos: "noun",
    gloss: "a human lifetime, a generation (roughly thirty years)",
  },
  {
    head: "Selbsthilfe",
    pos: "noun",
    gloss: "self-help, taking one’s fate into one’s own hands without awaiting external rescue",
  },
  {
    head: "Anwartschaft",
    pos: "noun",
    gloss: "expectancy, reversionary claim, historical entitlement",
  },
  {
    head: "Entschlusskraft",
    pos: "noun",
    gloss: "decisiveness, power of resolution (1922 spelling: Entschlußkraft)",
  },
  {
    head: "Vertrauensseligkeit",
    pos: "noun",
    gloss: "guileless credulity, blind over-trustfulness",
  },
  {
    head: "Geistesverfassung",
    pos: "noun",
    gloss: "mental constitution, cast of mind, spiritual disposition",
  },
  {
    head: "Geschichtsauffassung",
    pos: "noun",
    gloss: "conception or philosophy of history",
  },
  {
    head: "weltpolitisch",
    pos: "adjective",
    gloss: "world-political, pertaining to global great-power politics",
  },
  {
    head: "katastrophisch",
    pos: "adjective",
    gloss: "catastrophic, tending toward sudden crisis or rupture",
  },
  {
    head: "Nichtgenie",
    pos: "noun",
    gloss: "non-genius: one who lacks creative political or historical genius",
  },
  // Wave 2 — Ernst Jünger (Das abenteuerliche Herz, 2nd ed.)
  {
    head: "Tastwert",
    pos: "noun",
    gloss: "tactile value: Berensonian/art-critical term adopted by Jünger for the palpable, textural presence of a visual or culinary object",
  },
  {
    head: "Topographie",
    pos: "noun",
    gloss: "topography: exact description of terrain and spatial relief (in Jünger, the cool cartographic layer of the stereoscopic gaze)",
  },
  // Wave 2 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft, Ch. I §§ 1–2)
  {
    head: "Logoswissenschaft",
    pos: "noun",
    gloss: "science of logos: in Freyer, a cultural/human science that treats spiritual creations as timeless, self-contained structures of meaning rather than living historical reality",
  },
  {
    head: "Logos",
    pos: "noun",
    gloss: "logos: objective rational order, meaning-structure, or articulated sense (contrasted in Freyer with Psyche / living process)",
  },
  {
    head: "Sinnzusammenhang",
    pos: "noun",
    gloss: "nexus of meaning, coherent meaning-context (central Dilthey/Freyer category for structured cultural forms)",
  },
  {
    head: "Sinngehalt",
    pos: "noun",
    gloss: "meaning-content, objective significance embodied in a cultural form or act",
  },
  {
    head: "Sinngebiet",
    pos: "noun",
    gloss: "domain of meaning, distinct sphere of objective culture (e.g., art, law, religion, language)",
  },
  {
    head: "Sinnbezirk",
    pos: "noun",
    gloss: "province or precinct of meaning within objective spirit",
  },
  {
    head: "Sinnbereich",
    pos: "noun",
    gloss: "realm or sphere of meaning",
  },
  {
    head: "Sinngebilde",
    pos: "noun",
    gloss: "meaning-formation, structured cultural construct carrying objective sense",
  },
  {
    head: "sinnhaltig",
    pos: "adjective",
    gloss: "meaning-laden, imbued with objective meaning",
  },
  {
    head: "Zweiseitigkeit",
    pos: "noun",
    gloss: "two-sidedness: Freyer’s phenomenological starting point—spiritual reality is simultaneously objective meaning-structure (Logos) and living temporal enactment (Leben/Psyche)",
  },
  {
    head: "Ethos",
    pos: "noun",
    gloss: "ethos: the underlying moral-epistemic attitude or posture demanded by a science or way of life",
  },
  {
    head: "Betrachtungsweise",
    pos: "noun",
    gloss: "mode of consideration, analytical perspective or point of view",
  },
  {
    head: "Erkenntnisaufgabe",
    pos: "noun",
    gloss: "cognitive task, defining epistemological mission of a discipline",
  },
  {
    head: "Erkenntnisziel",
    pos: "noun",
    gloss: "epistemic goal, aim of knowledge",
  },
  {
    head: "Einzelwissenschaft",
    pos: "noun",
    gloss: "special science, individual empirical discipline (contrasted with philosophy)",
  },
  {
    head: "einzelwissenschaftlich",
    pos: "adjective",
    gloss: "pertaining to a special or individual empirical science",
  },
  {
    head: "Kulturphilosophie",
    pos: "noun",
    gloss: "philosophy of culture",
  },
  {
    head: "kulturphilosophisch",
    pos: "adjective",
    gloss: "pertaining to the philosophy of culture",
  },
  {
    head: "Strukturgesetz",
    pos: "noun",
    gloss: "structural law, immanent law governing the organization of a social or cultural whole",
  },
  {
    head: "Strukturlehre",
    pos: "noun",
    gloss: "theory of structure (especially Dilthey’s structural doctrine of spiritual-historical reality)",
  },
  {
    head: "geistesgeschichtlich",
    pos: "adjective",
    gloss: "pertaining to intellectual history / history of ideas (Geistesgeschichte)",
  },
  {
    head: "Wissenschaftssystematik",
    pos: "noun",
    gloss: "systematics of the sciences, logical classification and architecture of scholarly disciplines",
  },
  {
    head: "Wissenschaftsbegriff",
    pos: "noun",
    gloss: "concept of science, foundational definition of a scholarly discipline",
  },
  {
    head: "Kultursystem",
    pos: "noun",
    gloss: "cultural system: Dilthey’s term for an enduring, purposive domain of culture such as law, religion, art, or economy",
  },
  {
    head: "Bedeutungsgehalt",
    pos: "noun",
    gloss: "content of significance, semantic/cultural meaning-content",
  },
  {
    head: "Bedeutungszusammenhang",
    pos: "noun",
    gloss: "nexus of significance, meaningful interconnection of cultural expressions",
  },
  {
    head: "Wirkungszusammenhang",
    pos: "noun",
    gloss: "nexus of effects / dynamic system of interaction (Dilthey’s term for living historical wholes that generate values and purposes)",
  },
  {
    head: "Gestaltenreich",
    pos: "noun",
    gloss: "realm of forms/figures (Freyer’s characterization of Dilthey’s and Hegel’s timeless world of completed cultural forms)",
  },
  {
    head: "Formenwelt",
    pos: "noun",
    gloss: "world of forms, structured realm of cultural shapes",
  },
  {
    head: "formgeworden",
    pos: "adjective",
    gloss: "having taken form, crystallized into objective shape",
  },
  {
    head: "Psychologismus",
    pos: "noun",
    gloss: "psychologism: the reduction of logical, normative, or cultural structures to subjective psychological processes",
  },
  {
    head: "Verwebung",
    pos: "noun",
    gloss: "interweaving, interwoven texture",
  },
  {
    head: "intentional",
    pos: "adjective",
    gloss: "intentional: directed toward an objective meaning or object (phenomenological sense, following Brentano and Husserl)",
  },
  {
    head: "Gliederungsprinzip",
    pos: "noun",
    gloss: "principle of division or articulation",
  },
  {
    head: "Denksystem",
    pos: "noun",
    gloss: "system of thought, philosophical or theoretical system",
  },
  {
    head: "Geistesphilosophie",
    pos: "noun",
    gloss: "philosophy of spirit (especially Hegelian philosophy of objective and absolute spirit)",
  },
  {
    head: "Systemform",
    pos: "noun",
    gloss: "systematic form, architectural structure of a science",
  },
  {
    head: "Perfektum",
    pos: "noun",
    gloss: "perfect tense: in Freyer, grammatical metaphor for Dilthey’s and Hegel’s historical world as already completed, achieved form rather than open present decision",
  },
  {
    head: "objektivieren",
    pos: "verb",
    gloss: "to objectify, to externalize subjective life into enduring objective cultural forms",
  },
  {
    head: "nachkantisch",
    pos: "adjective",
    gloss: "post-Kantian (especially German Idealism: Fichte, Schelling, Hegel)",
  },
  {
    head: "Gesetzlichkeit",
    pos: "noun",
    gloss: "lawfulness, immanent regularity or governing law",
  },
  {
    head: "begrifflich",
    pos: "adjective",
    gloss: "conceptual, belonging to concepts rather than immediate intuition",
  },
  // Wave 2 — Oswald Spengler (Urfragen I. Flamme, Fr. 29–111)
  {
    head: "Makrokosmos",
    pos: "noun",
    gloss: "macrocosm: in Spengler, the surrounding cosmic world-all in polar tension with the free-moving animal microcosm",
  },
  {
    head: "Seelenleben",
    pos: "noun",
    gloss: "life of the soul, inner psychic life arising from the tension between microcosm and macrocosm",
  },
  {
    head: "Wachsein",
    pos: "noun",
    gloss: "waking-being / waking consciousness: Spengler’s core category (from Der Untergang des Abendlandes and Urfragen) for the outward-directed, light-guided awareness of free-moving animals and humans, contrasted with vegetative Dasein",
  },
  {
    head: "Eigenbewegung",
    pos: "noun",
    gloss: "self-motion, autonomous locomotion (distinguishing the animal microcosm from rooted plant life)",
  },
  {
    head: "freibeweglich",
    pos: "adjective",
    gloss: "free-moving, freely mobile (Spengler’s defining trait of animal life detached from the earth)",
  },
  {
    head: "Eros",
    pos: "noun",
    gloss: "Eros: cosmic life-drive and longing (cited by Spengler in dialogue with Ludwig Klages’s Kosmogonischer Eros)",
  },
  {
    head: "Lichtwelt",
    pos: "noun",
    gloss: "world of light: the visual cosmos opened to waking consciousness by sun and eye",
  },
  {
    head: "Sichvollenden",
    pos: "noun",
    gloss: "self-fulfillment, reaching organic completion (nominalized verb in Spengler’s morphology of life)",
  },
  {
    head: "Sichwandeln",
    pos: "noun",
    gloss: "self-transformation, perpetual becoming and flux",
  },
  {
    head: "Glutball",
    pos: "noun",
    gloss: "ball of incandescent fire, molten globe (Spengler’s image of the primordial earth)",
  },
  {
    head: "Sonnenwärme",
    pos: "noun",
    gloss: "solar warmth, heat of the sun",
  },
  {
    head: "Systematiker",
    pos: "noun",
    gloss: "systematizer: in Spengler, a conceptual thinker who freezes living becoming into static abstract categories",
  },
  // Wave 3 — Moeller van den Bruck (Der preußische Stil III & Das dritte Reich II)
  {
    head: "Märkertum",
    pos: "noun",
    gloss: "Brandenburg character / ethos of the Mark: the sober, colonizing East-Elbian temper that Moeller treats as the medieval precursor of Prussianism",
  },
  {
    head: "Brandenburgertum",
    pos: "noun",
    gloss: "Brandenburg character: the austere, pioneering spirit of the Mark Brandenburg prior to the rise of the Prussian monarchy",
  },
  {
    head: "Backsteinbau",
    pos: "noun",
    gloss: "brick architecture (specifically North German Brick Gothic, Backsteingotik, from Bruges and Lübeck through Brandenburg to Marienburg and Reval)",
  },
  {
    head: "Formstein",
    pos: "noun",
    gloss: "molded brick, shaped terracotta architectural brick used for portals, friezes, and tracery in North German Gothic",
  },
  {
    head: "Haustein",
    pos: "noun",
    gloss: "hewn stone, dressed ashlar masonry (contrasted with brick and erratic fieldstone boulders in medieval Brandenburg)",
  },
  {
    head: "Kolonialstil",
    pos: "noun",
    gloss: "colonial style: in Moeller, the austere, disciplined architectural idiom forged in the German East Elbian settlement lands",
  },
  {
    head: "kolonisatorisch",
    pos: "adjective",
    gloss: "colonizing, pertaining to the medieval German eastward settlement (Ostsiedlung)",
  },
  {
    head: "Ordensland",
    pos: "noun",
    gloss: "Teutonic Order’s lands (Ordensstaat): the medieval monastic state of the Teutonic Knights in Prussia and Livonia",
  },
  {
    head: "blutlich",
    pos: "adjective",
    gloss: "by blood, pertaining to lineage or descent (common Weimar-era cultural-historical adjective)",
  },
  {
    head: "Entschwärmung",
    pos: "noun",
    gloss: "rapturous dispersal, Romantic outward flight (Moeller’s coinage for the Ghibelline imperial longing toward Italy, contrasted with Guelph realism)",
  },
  {
    head: "Tatmenschentum",
    pos: "noun",
    gloss: "breed of men of action, active practical ethos",
  },
  {
    head: "Paladinenstil",
    pos: "noun",
    gloss: "paladin style: Moeller’s term for the austere, fortified Ottonian marcher architecture of early Brandenburg",
  },
  {
    head: "Wieckhaus",
    pos: "noun",
    gloss: "defensive wall-house (Wieckhaus): small half-timbered tower-houses built directly into the medieval ring wall of Neubrandenburg",
  },
  {
    head: "Glastklinker",
    pos: "noun",
    gloss: "glazed / lustrous clinker brick (from archaic Glast, “luster, glaze”), alternating with red brick on St. Catherine’s Church in Brandenburg",
  },
  {
    head: "kameralistisch",
    pos: "adjective",
    gloss: "cameralist: pertaining to Cameralism, the early modern German science of state administration, fiscal discipline, and public economy",
  },
  {
    head: "Soldatenkönig",
    pos: "noun",
    gloss: "the Soldier King: sobriquet of King Frederick William I of Prussia (r. 1713–1740), architect of the Prussian army and bureaucracy",
  },
  {
    head: "Kammergericht",
    pos: "noun",
    gloss: "Chamber Court: the supreme court of Brandenburg-Prussia in Berlin, symbol of Prussian judicial independence",
  },
  {
    head: "Schwanenorden",
    pos: "noun",
    gloss: "Order of the Swan: chivalric-religious brotherhood founded by Elector Frederick II of Brandenburg in 1440",
  },
  {
    head: "Remter",
    pos: "noun",
    gloss: "refectory, great vaulted dining and assembly hall of a monastery or Teutonic Order castle (especially at Marienburg)",
  },
  {
    head: "Geschichtsanschauung",
    pos: "noun",
    gloss: "conception or view of history (especially Marx’s materialistische Geschichtsanschauung, the materialist conception of history)",
  },
  {
    head: "Bevölkerungsproblem",
    pos: "noun",
    gloss: "population problem: in Moeller’s Das dritte Reich II, the demographic crisis of an overcrowded, land-constrained industrial nation",
  },
  {
    head: "Bevölkerungsgesetz",
    pos: "noun",
    gloss: "law of population (Malthus’s demographic principle and Marx’s reinterpretation via the “industrial reserve army”)",
  },
  {
    head: "Übervölkerungsproblem",
    pos: "noun",
    gloss: "problem of overpopulation (central to Moeller’s argument against Marxism and Versailles)",
  },
  {
    head: "übervölkernd",
    pos: "adjective",
    gloss: "overpopulating, rapidly outgrowing its territorial carrying capacity",
  },
  {
    head: "übervölkert",
    pos: "adjective",
    gloss: "overpopulated, overcrowded",
  },
  {
    head: "Neumalthusianismus",
    pos: "noun",
    gloss: "Neo-Malthusianism: advocacy of deliberate birth control to limit population growth (attacked by Moeller in Das dritte Reich II)",
  },
  {
    head: "Entwirtschaftung",
    pos: "noun",
    gloss: "de-economization: freeing social and political life from the primacy of economic calculation (contrasted by Moeller with Verwirtschaftung)",
  },
  {
    head: "Verwirtschaftung",
    pos: "noun",
    gloss: "economization: the subordination of all political, moral, and spiritual life to economic categories",
  },
  {
    head: "Wirtschaftsordnung",
    pos: "noun",
    gloss: "economic order, structural organization of an economy",
  },
  {
    head: "Wirtschaftmensch",
    pos: "noun",
    gloss: "economic man (homo oeconomicus): a human type reduced to material production and commercial calculation",
  },
  {
    head: "Ernährungsbasis",
    pos: "noun",
    gloss: "food-supply base, agricultural subsistence base of a nation",
  },
  {
    head: "Völkerbesitz",
    pos: "noun",
    gloss: "territorial and material patrimony of peoples (contrasted by Moeller with private property, Privatbesitz)",
  },
  {
    head: "Völkergegensatz",
    pos: "noun",
    gloss: "antagonism between peoples/nations (which Moeller argues overrides international class solidarity)",
  },
  {
    head: "Arbeiterschaft",
    pos: "noun",
    gloss: "the working class, workforce as a collective body",
  },
  {
    head: "Antimilitarismus",
    pos: "noun",
    gloss: "antimilitarism, political opposition to standing armies and military ethos",
  },
  {
    head: "katilinarisch",
    pos: "adjective",
    gloss: "Catilinarian: reckless, rootless, conspiratorially destructive (after the Roman conspirator Catiline, popularized in German politics by Bismarck’s phrase “Catilinarian existences”)",
  },
  {
    head: "Aufklärer",
    pos: "noun",
    gloss: "Enlightenment thinker, rationalist philosophe",
  },
  {
    head: "rationalistisch",
    pos: "adjective",
    gloss: "rationalistic, relying solely on abstract reason and logical construction",
  },
  {
    head: "dualistisch",
    pos: "adjective",
    gloss: "dualistic, structured by an irreducible polarity of two opposing principles",
  },
  {
    head: "Materialist",
    pos: "noun",
    gloss: "materialist: adherent of philosophical or historical materialism",
  },
  {
    head: "Stofflichkeit",
    pos: "noun",
    gloss: "materiality, crass material substance or matter",
  },
  {
    head: "Folgerichtigkeit",
    pos: "noun",
    gloss: "logical consistency, inner necessity and rigor of development",
  },
  {
    head: "Bedingtheit",
    pos: "noun",
    gloss: "conditionedness, historical or material dependence on circumstances",
  },
  {
    head: "Geschichtlichkeit",
    pos: "noun",
    gloss: "historicity, concrete rootedness in historical time",
  },
  {
    head: "Staatskunst",
    pos: "noun",
    gloss: "statecraft, the art of governing and shaping a state",
  },
  {
    head: "korporativ",
    pos: "adjective",
    gloss: "corporatist, organized through vocational estates or guilds rather than parliamentary parties",
  },
  {
    head: "Diesseitigkeit",
    pos: "noun",
    gloss: "this-worldliness, confinement to purely earthly, immanent existence",
  },
  {
    head: "Exploitation",
    pos: "noun",
    gloss: "exploitation (19th-century Marxian loanword for Ausbeutung)",
  },
  {
    head: "Klassengegensatz",
    pos: "noun",
    gloss: "class antagonism, structural opposition between social classes",
  },
  {
    head: "Zerdenker",
    pos: "noun",
    gloss: "one who thinks something to pieces, destructive hyper-analyst (Moeller’s epithet for Marx)",
  },
  {
    head: "Fesseler",
    pos: "noun",
    gloss: "shackler, binder, one who puts a nation in chains",
  },
  {
    head: "subaltern",
    pos: "adjective",
    gloss: "subaltern, subordinate, petty-mindedly bureaucratic",
  },
  {
    head: "tagfällig",
    pos: "adjective",
    gloss: "ephemeral, belonging merely to the passing day",
  },
  {
    head: "Wägbarkeit",
    pos: "noun",
    gloss: "ponderability, calculable/measurable factor (contrast Bismarck’s Imponderabilien)",
  },
  {
    head: "Rechenexempel",
    pos: "noun",
    gloss: "arithmetic exercise, bloodless calculation",
  },
  {
    head: "gleichviel",
    pos: "conjunction",
    gloss: "no matter whether, regardless, all the same",
  },
  // Wave 3 — Ernst Jünger (Das abenteuerliche Herz, 2. Fassung, Pieces 19–33)
  {
    head: "Oberförster",
    pos: "noun",
    gloss: "Chief Ranger / Head Forester: recurring sinister archetype in Jünger’s dream-piece (1938) and novel Auf den Marmorklippen (1939), embodying chthonic terror and tyrannical forest power",
  },
  {
    head: "Beschwerdebuch",
    pos: "noun",
    gloss: "complaint book, ledger of grievances",
  },
  {
    head: "Zweiteilung",
    pos: "noun",
    gloss: "bipartition, division into two halves",
  },
  {
    head: "Vielteilung",
    pos: "noun",
    gloss: "multiple division, subdivision into many parts",
  },
  {
    head: "Sperrknoten",
    pos: "noun",
    gloss: "stopper knot, locking knot in a snare or cord",
  },
  {
    head: "Einflüsterung",
    pos: "noun",
    gloss: "insinuation, whispered prompting or temptation",
  },
  {
    head: "phosphorisch",
    pos: "adjective",
    gloss: "phosphorescent, glowing with ghostly pale luminescence",
  },
  {
    head: "allzubald",
    pos: "adverb",
    gloss: "all too soon, prematurely",
  },
  {
    head: "metalogisch",
    pos: "adjective",
    gloss: "metalogical: transcending ordinary formal logic (Jünger’s term for Nigromontanus’s hidden figures of order)",
  },
  {
    head: "Guckkasten",
    pos: "noun",
    gloss: "peep-show box, optical viewing box showing miniature illuminated scenes",
  },
  {
    head: "Stanhopea",
    pos: "noun",
    gloss: "Stanhopea: genus of fragrant, pendulous tropical orchids admired by Jünger in the Dahlem greenhouses and in Naples",
  },
  {
    head: "Vanda",
    pos: "noun",
    gloss: "Vanda: genus of tropical Asian orchids with vivid blue or spotted blooms",
  },
  {
    head: "Dohne",
    pos: "noun",
    gloss: "springe, horsehair bird-snare hung in woods",
  },
  {
    head: "fängisch",
    pos: "adjective",
    gloss: "cocked, set to catch (hunting term for a live trap or snare)",
  },
  {
    head: "blatten",
    pos: "verb",
    gloss: "to call a roebuck by whistling on a beech leaf or reed (hunting term, Blattjagd)",
  },
  {
    head: "Urzeugung",
    pos: "noun",
    gloss: "spontaneous generation, primordial self-origination of life",
  },
  // Wave 3 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft I, §§ 3–5)
  {
    head: "logoswissenschaftlich",
    pos: "adjective",
    gloss: "pertaining to a science of logos (Logoswissenschaft): treating cultural or social phenomena as timeless structures of objective meaning rather than historical reality",
  },
  {
    head: "Vergesellschaftung",
    pos: "noun",
    gloss: "sociation (Georg Simmel’s core category): the recurring forms of reciprocal interaction through which individuals constitute society",
  },
  {
    head: "Begriffsbildung",
    pos: "noun",
    gloss: "concept formation, the logical construction of scientific concepts",
  },
  {
    head: "Formbegriff",
    pos: "noun",
    gloss: "concept of form (specifically Simmel’s sociological abstraction separating timeless “forms” of sociation from historical “contents”)",
  },
  {
    head: "Formanalyse",
    pos: "noun",
    gloss: "formal analysis, morphological dissection of social forms",
  },
  {
    head: "Formwandel",
    pos: "noun",
    gloss: "transformation of form, morphological change over time",
  },
  {
    head: "Erkenntnisideal",
    pos: "noun",
    gloss: "ideal of knowledge, epistemological standard governing a science",
  },
  {
    head: "Abstraktionsweise",
    pos: "noun",
    gloss: "mode of abstraction, methodological procedure of isolating formal features",
  },
  {
    head: "Bildungsgesetz",
    pos: "noun",
    gloss: "law of formation, immanent structural principle generating a social or cultural form",
  },
  {
    head: "Bündigkeit",
    pos: "noun",
    gloss: "cogency, concise logical rigor and conclusiveness",
  },
  {
    head: "Ideenbildung",
    pos: "noun",
    gloss: "formation of ideas, generation of intellectual or ideological systems",
  },
  {
    head: "Verbandsleben",
    pos: "noun",
    gloss: "associational / corporate life (Dilthey’s sphere of social associations and institutions)",
  },
  {
    head: "Wirklichkeitscharakter",
    pos: "noun",
    gloss: "character of reality: in Freyer, the irreducibly temporal, existential actuality of social structures",
  },
  {
    head: "Zweckzusammenhang",
    pos: "noun",
    gloss: "purposive nexus (Dilthey): a cultural or institutional system organized around a shared objective purpose",
  },
  {
    head: "Gesellschaftswissenschaft",
    pos: "noun",
    gloss: "science of society, social science (19th-century German term used by Stein, Mohl, and Dilthey)",
  },
  {
    head: "Systemwissenschaft",
    pos: "noun",
    gloss: "systematic science (as opposed to narrative history)",
  },
  {
    head: "Kunstwissenschaft",
    pos: "noun",
    gloss: "science of art, systematic art history and aesthetics",
  },
  {
    head: "Wissenschaftslehre",
    pos: "noun",
    gloss: "theory of science, methodology and epistemology of the sciences (used by Fichte, Dilthey, and Max Weber)",
  },
  {
    head: "Wechselwirkungsform",
    pos: "noun",
    gloss: "form of reciprocal interaction (Simmel’s sociological unit of analysis)",
  },
  {
    head: "Lebensvorgang",
    pos: "noun",
    gloss: "life-process, living historical event or activity",
  },
  {
    head: "Geschehensseite",
    pos: "noun",
    gloss: "processual / event-side of spiritual reality (contrasted with its objective meaning-side)",
  },
  {
    head: "Gesamtkultur",
    pos: "noun",
    gloss: "total culture, the comprehensive cultural whole of an epoch",
  },
  {
    head: "Naturrecht",
    pos: "noun",
    gloss: "natural law, rationalist doctrine of universal pre-political rights and social contract",
  },
  {
    head: "naturrechtlich",
    pos: "adjective",
    gloss: "pertaining to natural-law theory",
  },
  {
    head: "allererst",
    pos: "adverb",
    gloss: "first and foremost, only then, in the very first place",
  },
  {
    head: "aufweisbar",
    pos: "adjective",
    gloss: "demonstrable, empirically or phenomenologically exhibitable",
  },
  {
    head: "ressortmäßig",
    pos: "adjective",
    gloss: "departmental, divided merely by administrative or disciplinary jurisdiction",
  },
  {
    head: "typologisch",
    pos: "adjective",
    gloss: "typological, classifying by ideal or recurring structural types",
  },
  {
    head: "dienstbar",
    pos: "adjective",
    gloss: "subservient, pressed into service as an auxiliary tool",
  },
  {
    head: "rekurrieren",
    pos: "verb",
    gloss: "to have recourse to, to refer back to",
  },
  {
    head: "entwirklichen",
    pos: "verb",
    gloss: "to derealize, to strip a historical structure of its concrete existential reality",
  },
  {
    head: "entzeitlichen",
    pos: "verb",
    gloss: "to detemporalize, to lift a historical phenomenon out of irreversible concrete time",
  },
  {
    head: "d.h.",
    pos: "adverb",
    gloss: "das heißt — that is, i.e.",
  },
  // Wave 3 — Oswald Spengler (Urfragen II. Erwachen — Wachsein / Ich und Welt)
  {
    head: "Physiognomik",
    pos: "noun",
    gloss: "physiognomics: in Spengler, intuitive, holistic understanding of living forms as expressions of destiny, opposed to analytical Systematik",
  },
  {
    head: "Urtatsache",
    pos: "noun",
    gloss: "primordial fact: an irreducible, pre-conceptual datum of living existence (such as Sum, world, or microcosm–macrocosm polarity)",
  },
  {
    head: "Grundtatsache",
    pos: "noun",
    gloss: "fundamental fact, foundational datum",
  },
  {
    head: "Sinnenwelt",
    pos: "noun",
    gloss: "sensory world, the shared outer world disclosed through the senses",
  },
  {
    head: "Sinnenleben",
    pos: "noun",
    gloss: "sensory life, living activity of the senses (preferred by Spengler over the static noun Sinne)",
  },
  {
    head: "Leibesleben",
    pos: "noun",
    gloss: "bodily life, the body conceived as living process rather than static object",
  },
  {
    head: "Kleinwelt",
    pos: "noun",
    gloss: "little world: Spengler’s German rendering of Mikrokosmos, set in polar tension against the surrounding Umwelt / Makrokosmos",
  },
  {
    head: "Einzelwesen",
    pos: "noun",
    gloss: "individual creature, singular living organism",
  },
  {
    head: "Bewusstseinsstufe",
    pos: "noun",
    gloss: "level or stage of consciousness (Spengler distinguishes primary waking-being from secondary reflective noticing, Bemerken)",
  },
  {
    head: "Sichbesinnen",
    pos: "noun",
    gloss: "coming to oneself, reflective recollection upon awakening",
  },
  {
    head: "Wortdenken",
    pos: "noun",
    gloss: "word-bound thinking, conceptual thought mediated by human language",
  },
  {
    head: "Wortsprechen",
    pos: "noun",
    gloss: "verbal speech, articulate word-language",
  },
  {
    head: "Sternenwelt",
    pos: "noun",
    gloss: "stellar universe: in Spengler, the mathematical construct of modern astronomy, contrasted with the lived starry sky (Sternenhimmel)",
  },
  {
    head: "zeithaft",
    pos: "adjective",
    gloss: "temporal, belonging to irreversible lived time and becoming (as opposed to spatial extension)",
  },
  {
    head: "Naturforscher",
    pos: "noun",
    gloss: "natural scientist, investigator of nature",
  },
  {
    head: "Wirkungswelt",
    pos: "noun",
    gloss: "effectual world (after Jakob von Uexküll’s Wirkwelt): the sphere of action paired with an organism’s perceptual world (Merkwelt)",
  },
  {
    head: "Ignorabismus",
    pos: "noun",
    gloss: "Ignorabismus (Spengler’s printed form of Emil du Bois-Reymond’s 1872 dictum Ignorabimus, “we shall not know”): assertion of absolute limits to conceptual knowledge",
  },
  {
    head: "zerdenken",
    pos: "verb",
    gloss: "to think to pieces, to dissolve living unity through hyper-analytical reflection",
  },
  {
    head: "Großstädter",
    pos: "noun",
    gloss: "megalopolitan, inhabitant of the late-civilizational world-city (Spengler’s type of detached intellectual consciousness)",
  },
  {
    head: "Konstruktionsbezeichnung",
    pos: "noun",
    gloss: "structural specification / schematic notation (Spengler’s printed reading in Fr. 13, contrasted with a living cathedral)",
  },
  // Additional high-frequency cross-corpus terms (Wave 3)
  {
    head: "Bewegungsfreiheit",
    pos: "noun",
    gloss: "freedom of movement, geopolitical and demographic room for maneuver",
  },
  {
    head: "Lebensverhältnis",
    pos: "noun",
    gloss: "condition or relation of life (Marx’s materielle Lebensverhältnisse, material conditions of life)",
  },
  {
    head: "Klages",
    pos: "proper noun",
    gloss: "Ludwig Klages (1872–1956), German Lebensphilosophie thinker (Der Geist als Widersacher der Seele; Vom kosmogonischen Eros), engaged by Spengler in Urfragen",
  },
  {
    head: "rückschauend",
    pos: "adjective",
    gloss: "retrospective, backward-looking",
  },
  {
    head: "planvoll",
    pos: "adjective",
    gloss: "methodical, deliberately planned",
  },
  {
    head: "Hochentwicklung",
    pos: "noun",
    gloss: "high development, advanced stage of cultural or artistic maturity",
  },
  {
    head: "kenntlich",
    pos: "adjective",
    gloss: "recognizable, distinctly marked",
  },
  {
    head: "stimmungsmäßig",
    pos: "adjective",
    gloss: "mood-driven, pertaining to atmosphere or affective disposition",
  },
  {
    head: "weltwirtschaftlich",
    pos: "adjective",
    gloss: "pertaining to the world economy, global-economic",
  },
  {
    head: "wahrmachen",
    pos: "verb",
    gloss: "to make true, to fulfill or realize in deed",
  },
  {
    head: "nahebringen",
    pos: "verb",
    gloss: "to bring close, to convey vividly to understanding",
  },
  {
    head: "Durchdringung",
    pos: "noun",
    gloss: "interpenetration, thorough permeation",
  },
  {
    head: "Capri",
    pos: "proper noun",
    gloss: "Capri (Italian island in the Bay of Naples; also the dry white wine of Capri served with squid in Jünger’s Frutti di mare)",
  },
  {
    head: "unverhüllt",
    pos: "adjective",
    gloss: "unveiled, undisguised, nakedly revealed",
  },
  {
    head: "Entwicklungstendenz",
    pos: "noun",
    gloss: "developmental tendency, historical trajectory",
  },
  {
    head: "Einzelwille",
    pos: "noun",
    gloss: "individual will (Dilthey’s term for personal wills bound together into collective associations, Willensverbände)",
  },
  {
    head: "Triglav",
    pos: "proper noun",
    gloss: "Triglav: three-headed Slavic deity worshipped by the Wends at Brandenburg (Brennabor) and Stettin before Christianization",
  },
  {
    head: "winklig",
    pos: "adjective",
    gloss: "angular, winding, full of nooks and crannies",
  },
  // Wave 4 — Moeller van den Bruck (Königsberg & Liberal)
  {
    head: "Preußenkönig",
    pos: "noun",
    gloss: "King in/of Prussia (especially Frederick I, crowned at Königsberg in 1701, and his successors)",
  },
  {
    head: "Deutschheit",
    pos: "noun",
    gloss: "Germanness, the inner German character and ethos",
  },
  {
    head: "Deutschorden",
    pos: "noun",
    gloss: "the Teutonic Order (Deutscher Orden), the crusading military-monastic order that founded the Prussian Ordensstaat",
  },
  {
    head: "Königlichkeit",
    pos: "noun",
    gloss: "kingship, royal dignity (in Moeller, Prussia’s 1701 elevation to royal status at Königsberg)",
  },
  {
    head: "Sonderbewusstsein",
    pos: "noun",
    gloss: "distinctive/separate consciousness (in Moeller, Prussianism crystallizing as a distinct consciousness within Germandom)",
  },
  {
    head: "Sonderbildung",
    pos: "noun",
    gloss: "distinctive formation, special historical development",
  },
  {
    head: "Gnadentum",
    pos: "noun",
    gloss: "kingship by divine grace, sense of dynastic election",
  },
  {
    head: "Habsburger",
    pos: "noun",
    gloss: "Habsburg: member of the imperial Austrian ruling house (contrasted by Moeller with Brandenburg-Prussia)",
  },
  {
    head: "Anschauungswelt",
    pos: "noun",
    gloss: "world of outlook / worldview-sphere, cohesive imaginative and political horizon",
  },
  {
    head: "Freimaurertum",
    pos: "noun",
    gloss: "Freemasonry (attacked by Moeller in Das dritte Reich III as an anonymous Enlightenment network aligned with Western liberalism)",
  },
  {
    head: "freimaurerisch",
    pos: "adjective",
    gloss: "Masonic, pertaining to Freemasonry",
  },
  {
    head: "Hochloge",
    pos: "noun",
    gloss: "Grand Lodge / high lodge in Freemasonry",
  },
  {
    head: "Sophist",
    pos: "noun",
    gloss: "Sophist: Greek teacher of rhetoric and relativism (Protagoras, Gorgias), cast by Moeller as the ancient prototype of the liberal man",
  },
  {
    head: "aufklärerisch",
    pos: "adjective",
    gloss: "Enlightenment-minded, rationalist-enlightening (often pejorative in Moeller)",
  },
  {
    head: "unliberal",
    pos: "adjective",
    gloss: "illiberal, anti-liberal, standing outside liberal categories",
  },
  {
    head: "Menschenrechtler",
    pos: "noun",
    gloss: "partisan or doctrinaire advocate of the universal “Rights of Man” (1789)",
  },
  {
    head: "Menschheitsgedanke",
    pos: "noun",
    gloss: "idea of universal “humanity” (critiqued by Moeller when deployed as an ideological weapon by Western powers)",
  },
  {
    head: "Freiheitsbegriff",
    pos: "noun",
    gloss: "concept of freedom (contrasting liberal “freedom from bonds” with conservative creative freedom within bonds)",
  },
  {
    head: "Machtstellung",
    pos: "noun",
    gloss: "position of power, geopolitical or institutional power base",
  },
  {
    head: "Lebensführung",
    pos: "noun",
    gloss: "conduct of life, disciplined personal and ethical bearing",
  },
  {
    head: "Jesuitismus",
    pos: "noun",
    gloss: "Jesuitism, casuistical moral reasoning (paired by Moeller with liberal double-dealing)",
  },
  {
    head: "Revolutionsgewinn",
    pos: "noun",
    gloss: "gain or positive fruit won from revolution",
  },
  {
    head: "Schutzform",
    pos: "noun",
    gloss: "protective form, institutional shell shielding partisan or private self-interest",
  },
  {
    head: "Selbstüberwindung",
    pos: "noun",
    gloss: "self-overcoming, mastery over one’s own ego or weakness",
  },
  {
    head: "Unfolgerichtigkeit",
    pos: "noun",
    gloss: "inconsistency, lack of logical or political consequence",
  },
  {
    head: "unfolgerichtig",
    pos: "adjective",
    gloss: "inconsistent, inconsequent",
  },
  {
    head: "volklich",
    pos: "adjective",
    gloss: "pertaining to the people (Volk), folk-grounded, national-communal",
  },
  {
    head: "Volklichkeit",
    pos: "noun",
    gloss: "peoplehood, rootedness in the concrete life of a Volk",
  },
  {
    head: "westlerisch",
    pos: "adjective",
    gloss: "Westernizing, oriented toward Anglo-French liberal civilization",
  },
  {
    head: "Westlertum",
    pos: "noun",
    gloss: "Westernism: uncritical imitation of Western European liberal-parliamentary political forms",
  },
  {
    head: "Demokratentum",
    pos: "noun",
    gloss: "parliamentary democratism, the party ethos of Weimar democrats",
  },
  {
    head: "Einkreisungspolitik",
    pos: "noun",
    gloss: "policy of encirclement: pre-1914 Entente diplomatic encirclement of the German Empire",
  },
  {
    head: "Grundsatzreiterei",
    pos: "noun",
    gloss: "doctrinaire stickling for abstract principles without political instinct",
  },
  {
    head: "Parteikonservativismus",
    pos: "noun",
    gloss: "party conservatism: stagnant parliamentary-dynastic conservatism contrasted with living conservative thought",
  },
  {
    head: "Parteiführer",
    pos: "noun",
    gloss: "party leader, parliamentary faction boss",
  },
  {
    head: "Parteileben",
    pos: "noun",
    gloss: "party life, parliamentary party politics",
  },
  {
    head: "Schiedsrichtertum",
    pos: "noun",
    gloss: "self-appointed arbitership (specifically Woodrow Wilson’s role at Versailles)",
  },
  {
    head: "Klüngelwesen",
    pos: "noun",
    gloss: "cliquishness, politics run by self-serving coteries and networks",
  },
  {
    head: "Wigh",
    pos: "noun",
    gloss: "Whig (Moeller’s 1931 spelling): the historic English liberal-parliamentary party",
  },
  {
    head: "Tory",
    pos: "noun",
    gloss: "Tory: the historic English conservative party (e.g., Edmund Burke)",
  },
  {
    head: "Nationalphilosophie",
    pos: "noun",
    gloss: "national philosophy (in Moeller, utilitarianism as England’s de facto national philosophy)",
  },
  {
    head: "Machiavellismus",
    pos: "noun",
    gloss: "Machiavellianism, cynical power-political calculation",
  },
  {
    head: "Kompromisspolitik",
    pos: "noun",
    gloss: "politics of compromise",
  },
  {
    head: "Weltbloßstellung",
    pos: "noun",
    gloss: "worldwide exposure or unmasking before global opinion",
  },
  {
    head: "Weltgerechtigkeit",
    pos: "noun",
    gloss: "world justice (specifically Wilson’s proclaimed ideal of global justice)",
  },
  {
    head: "weltanschauungsmäßig",
    pos: "adjective",
    gloss: "ideological, pertaining to worldview (Weltanschauung)",
  },
  {
    head: "Standpunktlosigkeit",
    pos: "noun",
    gloss: "lack of any fixed standpoint, unprincipled opportunism",
  },
  {
    head: "Umtrieb",
    pos: "noun",
    gloss: "intrigue, machination, subversive plotting (usually plural: Umtriebe)",
  },
  {
    head: "Vorspiegelung",
    pos: "noun",
    gloss: "pretense, deceptive illusion, sham",
  },
  {
    head: "Vortäuschung",
    pos: "noun",
    gloss: "simulation, feigning, deceptive pretense",
  },
  {
    head: "Unduldsamkeit",
    pos: "noun",
    gloss: "intolerance",
  },
  {
    head: "Rückständigkeit",
    pos: "noun",
    gloss: "backwardness",
  },
  {
    head: "Verweichlichung",
    pos: "noun",
    gloss: "softening, enervation, loss of rigor",
  },
  {
    head: "Rechtlichkeit",
    pos: "noun",
    gloss: "uprightness, probity, sense of fairness",
  },
  {
    head: "Wohlhabenheit",
    pos: "noun",
    gloss: "prosperity, comfortable affluence",
  },
  {
    head: "Selbstgefühl",
    pos: "noun",
    gloss: "self-assurance, sense of self-worth, pride",
  },
  {
    head: "Scheingefecht",
    pos: "noun",
    gloss: "mock battle, sham fight",
  },
  {
    head: "Interessengegensatz",
    pos: "noun",
    gloss: "conflict of interests",
  },
  {
    head: "Staatsauffassung",
    pos: "noun",
    gloss: "conception of the state",
  },
  {
    head: "Friedensbedingung",
    pos: "noun",
    gloss: "peace term, condition of peace",
  },
  {
    head: "Machtbereich",
    pos: "noun",
    gloss: "sphere of power, domain of rule",
  },
  {
    head: "Irreführung",
    pos: "noun",
    gloss: "misleading, deliberate deception",
  },
  {
    head: "Eigenliebe",
    pos: "noun",
    gloss: "self-love (amour-propre / Benthamite self-interest)",
  },
  {
    head: "nationalpolitisch",
    pos: "adjective",
    gloss: "pertaining to national politics",
  },
  {
    head: "Fortschrittsglaube",
    pos: "noun",
    gloss: "faith in progress, Enlightenment belief in linear historical betterment",
  },
  {
    head: "Klassenkampfgedanke",
    pos: "noun",
    gloss: "idea of class struggle",
  },
  {
    head: "Sechzigmillionenvolk",
    pos: "noun",
    gloss: "a people of sixty million (Germany’s post-1918 population)",
  },
  {
    head: "Generationswechsel",
    pos: "noun",
    gloss: "generational turnover, passing of the torch to a new generation",
  },
  // Wave 4 — Ernst Jünger (Das abenteuerliche Herz III, Pieces 34–47)
  {
    head: "Désinvolture",
    pos: "noun",
    gloss: "Désinvolture (French, from Spanish desenvoltura): in Jünger’s celebrated Piece 46, godlike ease and unselfconscious poise—“the innocence of power”",
  },
  {
    head: "Abzucht",
    pos: "noun",
    gloss: "Abzucht: the canalized stream (< Low German Agetocht < Latin aquaeductus) flowing through Goslar past the Wasserburg",
  },
  {
    head: "Posaunist",
    pos: "noun",
    gloss: "trumpeter / trombonist: Jünger’s type of loud, optimistic booster paired against the anxious Skrupulant (Piece 44)",
  },
  {
    head: "Skrupulant",
    pos: "noun",
    gloss: "scrupulant: Jünger’s type of microscopic, hyper-anxious brooder obsessed with hidden impurities or sins (Piece 44)",
  },
  {
    head: "kristallisch",
    pos: "adjective",
    gloss: "crystalline: geometric, faceted, diamond-hard clarity of form (Jünger’s recurring optical-mineralogical ideal)",
  },
  {
    head: "Gegenfarbe",
    pos: "noun",
    gloss: "complementary/counter-color (Goethean color theory: the balancing retinal afterimage evoked by staring at a color)",
  },
  {
    head: "Zinnia",
    pos: "noun",
    gloss: "zinnia: Mexican aster-family flower whose glowing mineral petals anchor Jünger’s Piece 41",
  },
  {
    head: "Urrasse",
    pos: "noun",
    gloss: "primal race, archaic human stratum surfacing in extreme moments",
  },
  {
    head: "sammetrot",
    pos: "adjective",
    gloss: "velvet-red (archaic Sammet = velvet)",
  },
  {
    head: "Firneis",
    pos: "noun",
    gloss: "glacial névé / old alpine firn-ice",
  },
  {
    head: "Ronde",
    pos: "noun",
    gloss: "military round of inspection, sentry patrol",
  },
  {
    head: "Schauopfer",
    pos: "noun",
    gloss: "ceremonial/spectacular sacrifice offered in full view",
  },
  {
    head: "Rummelplatz",
    pos: "noun",
    gloss: "fairground, carnival midway",
  },
  {
    head: "Lebensmacht",
    pos: "noun",
    gloss: "vital power, elemental force of life",
  },
  {
    head: "unbewegt",
    pos: "adjective",
    gloss: "unmoved, motionless, imperturbable",
  },
  {
    head: "vergittert",
    pos: "adjective",
    gloss: "barred, latticed, fitted with iron grilles",
  },
  {
    head: "Unverletzbarkeit",
    pos: "noun",
    gloss: "invulnerability, inviolability (of the detached spirit amid chaos)",
  },
  {
    head: "sinnreich",
    pos: "adjective",
    gloss: "ingenious, richly meaningful",
  },
  {
    head: "wohlgefällig",
    pos: "adjective",
    gloss: "complacent, pleased with oneself, well-pleasing",
  },
  {
    head: "wütig",
    pos: "adjective",
    gloss: "furious, raging",
  },
  {
    head: "Mäzenas",
    pos: "proper noun",
    gloss: "Gaius Maecenas (c. 70–8 BC), Roman statesman and archetype of munificent aristocratic patronage",
  },
  {
    head: "Adept",
    pos: "noun",
    gloss: "adept, initiate in an esoteric art or secret discipline",
  },
  {
    head: "Beängstigung",
    pos: "noun",
    gloss: "anguish, oppressive dread",
  },
  // Wave 4 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft, Ch. I §§ 6–7)
  {
    head: "Simmel",
    pos: "proper noun",
    gloss: "Georg Simmel (1858–1918), founder of German formal sociology (Soziologie, 1908), analyzed by Freyer in Ch. I §§ 5–6",
  },
  {
    head: "Gesellschaftsbegriff",
    pos: "noun",
    gloss: "concept of society (formal vs. substantive vs. historical-actual in Freyer’s critique)",
  },
  {
    head: "Gesellschaftslehre",
    pos: "noun",
    gloss: "theory of society (also Othmar Spann’s major treatise, Gesellschaftslehre)",
  },
  {
    head: "Gesellschaftsphilosophie",
    pos: "noun",
    gloss: "social philosophy (specifically Othmar Spann’s Gesellschaftsphilosophie, 1928)",
  },
  {
    head: "Ausgliederung",
    pos: "noun",
    gloss: "organic articulation / differentiation: Othmar Spann’s master concept for how a spiritual totality unfolds into subordinate members and estates",
  },
  {
    head: "ausgliedern",
    pos: "verb",
    gloss: "to articulate organically, to differentiate out from a spiritual whole (Spann’s technical verb)",
  },
  {
    head: "ausgegliedert",
    pos: "adjective",
    gloss: "organically articulated, differentiated out from a totality",
  },
  {
    head: "Ausgliederungsordnung",
    pos: "noun",
    gloss: "order of organic articulation: Spann’s hierarchical structure through which spirit unfolds into society",
  },
  {
    head: "Umgliederung",
    pos: "noun",
    gloss: "re-articulation: in Spann, empirical-historical reshaping of an underlying timeless order of articulation",
  },
  {
    head: "Fehlausgliederung",
    pos: "noun",
    gloss: "mal-articulation, defective or degenerate social unfolding (Spann’s category for historical decline)",
  },
  {
    head: "Emanatismus",
    pos: "noun",
    gloss: "emanationism: metaphysical system deriving concrete reality by timeless outflow from an absolute center (Freyer’s diagnosis of Spann)",
  },
  {
    head: "Deduktion",
    pos: "noun",
    gloss: "deduction, systematic derivation from first principles",
  },
  {
    head: "Beziehungswissenschaft",
    pos: "noun",
    gloss: "science of relations (relational sociology): Leopold von Wiese’s formal-sociological system reducing social life to distances of approach and withdrawal",
  },
  {
    head: "Beziehungslehre",
    pos: "noun",
    gloss: "theory of relations: Leopold von Wiese’s Allgemeine Soziologie / Beziehungslehre",
  },
  {
    head: "Beziehungsform",
    pos: "noun",
    gloss: "form of social relation (in Simmel and von Wiese)",
  },
  {
    head: "Mischbeziehung",
    pos: "noun",
    gloss: "mixed relation combining tendencies of binding and loosening (von Wiese)",
  },
  {
    head: "Gezweiung",
    pos: "noun",
    gloss: "dyadic union / spiritual pairing: Othmar Spann’s coinage for the primordial reciprocal relation in which human spirit exists",
  },
  {
    head: "Gliedhaftigkeit",
    pos: "noun",
    gloss: "memberhood, being-a-member: Spann’s category for the individual’s embeddedness inside a spiritual totality",
  },
  {
    head: "Universalismus",
    pos: "noun",
    gloss: "universalism: Othmar Spann’s holistic anti-individualist social philosophy grounding society in metaphysical totality",
  },
  {
    head: "universalistisch",
    pos: "adjective",
    gloss: "universalist, pertaining to Othmar Spann’s holistic social philosophy",
  },
  {
    head: "spannsch",
    pos: "adjective",
    gloss: "Spannian, pertaining to the sociologist and philosopher Othmar Spann (1878–1950)",
  },
  {
    head: "Teilgruppe",
    pos: "noun",
    gloss: "subgroup, partial social group within a larger society",
  },
  {
    head: "Sozialform",
    pos: "noun",
    gloss: "social form, structural type of human association",
  },
  {
    head: "Sozialgebilde",
    pos: "noun",
    gloss: "social formation, enduring structured social entity",
  },
  {
    head: "wirklichkeitswissenschaftlich",
    pos: "adjective",
    gloss: "pertaining to a science of reality (Wirklichkeitswissenschaft)",
  },
  {
    head: "verstehbar",
    pos: "adjective",
    gloss: "understandable, intelligible through hermeneutic Verstehen",
  },
  {
    head: "Aufeinanderfolge",
    pos: "noun",
    gloss: "temporal succession, historical sequence",
  },
  {
    head: "Existenzbedingung",
    pos: "noun",
    gloss: "condition of existence",
  },
  {
    head: "Realbedingung",
    pos: "noun",
    gloss: "real/material condition (contrasted with purely ideal logical derivation)",
  },
  {
    head: "Vorrangverhältnis",
    pos: "noun",
    gloss: "relation of logical or metaphysical priority (Vorrang in Spann)",
  },
  {
    head: "Elementarkonstruktion",
    pos: "noun",
    gloss: "construction from elementary units",
  },
  {
    head: "Begriffssystem",
    pos: "noun",
    gloss: "conceptual system",
  },
  {
    head: "Begriffsnetz",
    pos: "noun",
    gloss: "conceptual grid or network",
  },
  {
    head: "Gestaltbegriff",
    pos: "noun",
    gloss: "concept of form/Gestalt",
  },
  {
    head: "Gestaltwandel",
    pos: "noun",
    gloss: "transformation of form, metamorphosis",
  },
  {
    head: "Ineinssetzung",
    pos: "noun",
    gloss: "identification, equating into one (e.g., Spann’s equating of Logos and social reality)",
  },
  {
    head: "Geistursprüngliche",
    pos: "noun",
    gloss: "that which is primordial in spirit (Spann’s absolute spiritual center)",
  },
  {
    head: "behaviouristisch",
    pos: "adjective",
    gloss: "behaviorist (1930 British-influenced German spelling)",
  },
  {
    head: "systematisierbar",
    pos: "adjective",
    gloss: "systematizable, amenable to systematic classification",
  },
  {
    head: "präformieren",
    pos: "verb",
    gloss: "to preform, to predetermine in advance within an ideal blueprint",
  },
  {
    head: "rubrizieren",
    pos: "verb",
    gloss: "to pigeonhole, to classify under fixed rubrics",
  },
  {
    head: "Wirklichkeitsteil",
    pos: "noun",
    gloss: "part of historical reality (contrasted by Freyer with a timeless Sinngebilde)",
  },
  {
    head: "Zeitgebundenheit",
    pos: "noun",
    gloss: "time-boundedness, historical situatedness",
  },
  {
    head: "überindividuell",
    pos: "adjective",
    gloss: "supraindividual, transcending the isolated individual",
  },
  {
    head: "überzeitlich",
    pos: "adjective",
    gloss: "supratemporal, timeless",
  },
  {
    head: "ungeschichtlich",
    pos: "adjective",
    gloss: "ahistorical, devoid of genuine historical temporality",
  },
  {
    head: "gebildehaft",
    pos: "adjective",
    gloss: "formation-like, possessing the character of a structured social Gebilde",
  },
  {
    head: "Stammestum",
    pos: "noun",
    gloss: "tribal heritage / regional ethnic stock (Stamm, between Heimatkreis and Volkstum)",
  },
  {
    head: "Lebenskreis",
    pos: "noun",
    gloss: "circle of life, concentric social sphere (from individual and homeland up to culture-circle)",
  },
  {
    head: "Organon",
    pos: "noun",
    gloss: "organon: foundational logical instrument of a science (after Aristotle)",
  },
  {
    head: "Linnésche",
    pos: "adjective",
    gloss: "Linnaean: taxonomic classification on the model of Carl Linnaeus (Freyer’s characterization of von Wiese’s table of relations)",
  },
  {
    head: "Allgemeingültigkeit",
    pos: "noun",
    gloss: "universal validity",
  },
  {
    head: "Vorbildhaftigkeit",
    pos: "noun",
    gloss: "exemplariness, character of serving as a normative model",
  },
  {
    head: "psychologistisch",
    pos: "adjective",
    gloss: "psychologistic",
  },
  {
    head: "isolierbar",
    pos: "adjective",
    gloss: "isolable, separable by analytical abstraction",
  },
  {
    head: "nachverstehen",
    pos: "verb",
    gloss: "to re-understand, to grasp hermeneutically after the fact",
  },
  {
    head: "Aufweis",
    pos: "noun",
    gloss: "exhibition, phenomenological demonstration",
  },
  {
    head: "ausfalten",
    pos: "verb",
    gloss: "to unfold, to explicate out of a central principle",
  },
  {
    head: "Anknüpfung",
    pos: "noun",
    gloss: "linking up, historical or doctrinal connection",
  },
  {
    head: "Stufung",
    pos: "noun",
    gloss: "gradation, hierarchical layering",
  },
  // Wave 4 — Oswald Spengler (Urfragen III: Wissen und Glauben / Sprechen und Denken)
  {
    head: "Urfrage",
    pos: "noun",
    gloss: "primordial question: an ultimate, unanswerable question of destiny, life, and soul that reveals the character of the questioner (title concept of Spengler’s Urfragen)",
  },
  {
    head: "Erkennende",
    pos: "noun",
    gloss: "the knower, the cognizing subject",
  },
  {
    head: "Erkennenwollen",
    pos: "noun",
    gloss: "will to know / urge to cognize (contrasted by Spengler with living Erleben and Schauen)",
  },
  {
    head: "Verstehenwollen",
    pos: "noun",
    gloss: "will to understand, restless analytical curiosity",
  },
  {
    head: "Tunwollen",
    pos: "noun",
    gloss: "will to act / practical drive to do",
  },
  {
    head: "raumhaft",
    pos: "adjective",
    gloss: "spatial, space-bound (in Spengler, belonging to causal systematics and finished things, opposite of zeithaft)",
  },
  {
    head: "Besitzergreifen",
    pos: "noun",
    gloss: "taking possession, spiritual appropriation of the world through cognition and form",
  },
  {
    head: "Denkzwang",
    pos: "noun",
    gloss: "compulsion of thought: the inescapable morphological mold imposed by a culture on its thinkers",
  },
  {
    head: "Aussagesatz",
    pos: "noun",
    gloss: "declarative sentence / proposition (critiqued by Spengler as derivative from practical command, question, and answer)",
  },
  {
    head: "Atomistik",
    pos: "noun",
    gloss: "atomism (ancient Democritean or modern mechanistic-individualist reduction of wholes to atoms)",
  },
  {
    head: "Gesetzeswissenschaft",
    pos: "noun",
    gloss: "nomothetic science of universal laws (contrasted by Spengler with history and physiognomics)",
  },
  {
    head: "Kinderfrage",
    pos: "noun",
    gloss: "child’s “why?” question: earliest awakening of causal intellect",
  },
  {
    head: "Einzelseele",
    pos: "noun",
    gloss: "individual soul",
  },
  {
    head: "Lebensstrom",
    pos: "noun",
    gloss: "stream of life, unbroken generational vitality",
  },
  {
    head: "Lebensflamme",
    pos: "noun",
    gloss: "flame of life",
  },
  {
    head: "Lebensbewegung",
    pos: "noun",
    gloss: "movement of life, vital motion",
  },
  {
    head: "Lebensgesetz",
    pos: "noun",
    gloss: "law of life",
  },
  {
    head: "Lebensauffassung",
    pos: "noun",
    gloss: "conception of life",
  },
  {
    head: "Lebensgeschichte",
    pos: "noun",
    gloss: "life history, biography",
  },
  {
    head: "Lebensmöglichkeit",
    pos: "noun",
    gloss: "possibility of life, existential viability",
  },
  {
    head: "Lebensnotwendigkeit",
    pos: "noun",
    gloss: "vital necessity",
  },
  {
    head: "Lebendigsein",
    pos: "noun",
    gloss: "being alive, livingness",
  },
  {
    head: "Überzeugtsein",
    pos: "noun",
    gloss: "being convinced, inner certainty of conviction",
  },
  {
    head: "Fürsichsein",
    pos: "noun",
    gloss: "being-for-itself (Hegelian/Spenglerian self-contained existence)",
  },
  {
    head: "Menschenverachtung",
    pos: "noun",
    gloss: "contempt for humanity (distinguished by Spengler from ideological Menschenhaß, misanthropy)",
  },
  {
    head: "Menschengeschichte",
    pos: "noun",
    gloss: "human history",
  },
  {
    head: "Tatmensch",
    pos: "noun",
    gloss: "person of action / doer (contrasted with the ideologue and closet scholar)",
  },
  {
    head: "Stubengelehrter",
    pos: "noun",
    gloss: "closet scholar, desk-bound academic (Spengler’s recurring foil to practical men of action)",
  },
  {
    head: "dialogisch",
    pos: "adjective",
    gloss: "dialogic, arising from reciprocal speech between speaker and respondent",
  },
  {
    head: "monologisch",
    pos: "adjective",
    gloss: "monologic, solitary self-address",
  },
  {
    head: "wortgebunden",
    pos: "adjective",
    gloss: "word-bound, tethered to verbal concepts",
  },
  {
    head: "verstandesmäßig",
    pos: "adjective",
    gloss: "intellectual, governed by analytical understanding (Verstand)",
  },
  {
    head: "Anamnesis",
    pos: "noun",
    gloss: "anamnesis (Greek ἀνάμνησις): Platonic recollection, reinterpreted by Spengler as breaking through to innate truths of one’s own essence",
  },
  {
    head: "krinein",
    pos: "verb",
    gloss: "krinein (Greek κρίνειν, “to separate, cut, divide”): cited by Spengler as the root of critical, dissecting thought",
  },
  {
    head: "Lichttheorie",
    pos: "noun",
    gloss: "theory of light (in physics)",
  },
  {
    head: "Denkfolge",
    pos: "noun",
    gloss: "train or sequence of thought",
  },
  {
    head: "Denkschritt",
    pos: "noun",
    gloss: "step of thought, conceptual transition",
  },
  {
    head: "Welttendenz",
    pos: "noun",
    gloss: "world-tendency, global historical drift",
  },
  {
    head: "Weltvorgang",
    pos: "noun",
    gloss: "cosmic or world-historical process",
  },
  {
    head: "Räumlichkeit",
    pos: "noun",
    gloss: "spatiality",
  },
  {
    head: "Sinneneindruck",
    pos: "noun",
    gloss: "sense impression",
  },
  {
    head: "erlebnishaft",
    pos: "adjective",
    gloss: "experiential, rooted in lived experience (Erlebnis)",
  },
  {
    head: "Wandelbarkeit",
    pos: "noun",
    gloss: "mutability, capacity for transformation",
  },
  {
    head: "Empfundene",
    pos: "noun",
    gloss: "what is sensed or felt",
  },
  {
    head: "Verstandene",
    pos: "noun",
    gloss: "the understood (object or person grasped by understanding)",
  },
  {
    head: "Sichbewegen",
    pos: "noun",
    gloss: "self-motion, moving oneself",
  },
  // Additional high-frequency cross-corpus common terms (Wave 4)
  {
    head: "Lebendigkeit",
    pos: "noun",
    gloss: "vitality, aliveness, living immediacy",
  },
  {
    head: "obenan",
    pos: "adverb",
    gloss: "at the very top, foremost",
  },
  {
    head: "unfertig",
    pos: "adjective",
    gloss: "unfinished, incomplete, still in the making",
  },
  {
    head: "unterbauen",
    pos: "verb",
    gloss: "to underpin, to provide a foundation beneath",
  },
  {
    head: "unverlierbar",
    pos: "adjective",
    gloss: "inalienable, impossible to lose",
  },
  {
    head: "vorzeichnen",
    pos: "verb",
    gloss: "to trace out in advance, to prefigure or chart",
  },
  {
    head: "weitertreiben",
    pos: "verb",
    gloss: "to drive further, to push onward",
  },
  {
    head: "widerspruchsvoll",
    pos: "adjective",
    gloss: "full of contradictions, self-contradictory",
  },
  {
    head: "irgendwelch",
    pos: "determiner",
    gloss: "some kind of, any sort of (inflected: irgendwelche, irgendwelchen)",
  },
  {
    head: "de",
    pos: "preposition",
    gloss: "of, from, about (French/Latin preposition in phrases such as faute de mieux, Paul de Lagarde, Rio de Janeiro, De omnibus dubitandum)",
  },
  {
    head: "III",
    pos: "numeral",
    gloss: "Roman numeral three (3)",
  },
  {
    head: "VII",
    pos: "numeral",
    gloss: "Roman numeral seven (7)",
  },
  {
    head: "VIII",
    pos: "numeral",
    gloss: "Roman numeral eight (8)",
  },
  // Waves 5–6 — Moeller van den Bruck (Schlüter, Zopf, Demokratisch, Proletarisch)
  {
    head: "Schlüter",
    pos: "noun",
    gloss: "Andreas Schlüter (c. 1660–1714): Prussian Baroque sculptor and architect of the Berlin Royal Palace, equestrian Great Elector, and Zeughaus Masks of Dying Warriors; central figure of Der preußische Stil Ch. V",
  },
  {
    head: "Palladianismus",
    pos: "noun",
    gloss: "Palladianism: Renaissance/classicist architectural style derived from Andrea Palladio (1508–1580), stressing measured proportion and civic restraint over Baroque excess",
  },
  {
    head: "palladian",
    pos: "adjective",
    gloss: "Palladian: in the restrained classical architectural manner of Andrea Palladio",
  },
  {
    head: "Vitruvianismus",
    pos: "noun",
    gloss: "Vitruvianism: academic adherence to the classical architectural canons of the Roman theorist Vitruvius",
  },
  {
    head: "Einform",
    pos: "noun",
    gloss: "unitary form / uniform type: Moeller’s term for the austere, standardized architectural and military form imposed by Frederick William I (contrasted with Baroque variety)",
  },
  {
    head: "Zopfstil",
    pos: "noun",
    gloss: "Pigtail style (literally “queue style”, after the Prussian military hair-queue introduced by Frederick William I): the plain, sober, disciplined transitional style between Baroque and Neoclassicism celebrated by Moeller in Ch. VI",
  },
  {
    head: "Raummächtigkeit",
    pos: "noun",
    gloss: "spatial power / grandeur of massed space (Moeller’s characterization of Schlüter’s monumental Baroque architecture)",
  },
  {
    head: "Formgebung",
    pos: "noun",
    gloss: "form-giving, shaping, artistic or political design",
  },
  {
    head: "Hofgesellschaft",
    pos: "noun",
    gloss: "court society: the aristocratic courtly milieu of absolutist Europe",
  },
  {
    head: "Beamtentum",
    pos: "noun",
    gloss: "civil service / officialdom: the disciplined Prussian administrative corps created under Frederick William I",
  },
  {
    head: "Soldatentum",
    pos: "noun",
    gloss: "soldierdom, military ethos and vocation",
  },
  {
    head: "stabilieren",
    pos: "verb",
    gloss: "to establish firmly, stabilize (18th-century German/French verb famously used by Frederick William I: “die Souveränität stabilieren wie einen rocher de bronze”)",
  },
  {
    head: "antikisch",
    pos: "adjective",
    gloss: "antique-like, imitating classical Greco-Roman forms",
  },
  {
    head: "Weltrevolution",
    pos: "noun",
    gloss: "world revolution: the Marxist-Bolshevik goal of international proletarian revolution, analyzed and rejected by Moeller in Das dritte Reich Ch. V",
  },
  {
    head: "Revolutionsdemokratie",
    pos: "noun",
    gloss: "revolutionary democracy: Moeller’s label for the Weimar Republic founded out of the November 1918 collapse",
  },
  {
    head: "Volksstaat",
    pos: "noun",
    gloss: "people’s state: a polity grounded in the nation as an organic whole rather than partisan or dynastic faction",
  },
  {
    head: "Ständestaat",
    pos: "noun",
    gloss: "corporate / estates state: a polity structured by vocational estates and self-governing corporations rather than parliamentary parties",
  },
  {
    head: "Körperschaftsgedanke",
    pos: "noun",
    gloss: "corporative idea: the political principle of organizing society through vocational bodies, guilds, and local self-government",
  },
  {
    head: "körperschaftlich",
    pos: "adjective",
    gloss: "corporative, organized by corporate bodies or estates",
  },
  {
    head: "Parlamentsstaat",
    pos: "noun",
    gloss: "parliamentary state (Moeller’s pejorative term for a state subordinated to parliamentary party bargaining)",
  },
  {
    head: "Parteiherrschaft",
    pos: "noun",
    gloss: "party rule, domination of the state by competing political parties",
  },
  {
    head: "Selbstverwaltung",
    pos: "noun",
    gloss: "self-government, local and municipal self-administration (Stein’s 1808 Prussian reform tradition)",
  },
  {
    head: "Leistungsgemeinschaft",
    pos: "noun",
    gloss: "community of achievement / productive community uniting employers and workers in shared national output",
  },
  {
    head: "Betriebsfamilie",
    pos: "noun",
    gloss: "enterprise-family: Moeller’s vision of the industrial workplace as an organic cooperative community rather than a site of class warfare",
  },
  {
    head: "Erbweisheit",
    pos: "noun",
    gloss: "inherited wisdom, accumulated traditional statecraft passed down across generations",
  },
  {
    head: "Schwatzbude",
    pos: "noun",
    gloss: "talking-shop, chatter-booth (pejorative anti-parliamentary epithet for the Reichstag)",
  },
  {
    head: "Mehrheitssozialist",
    pos: "noun",
    gloss: "Majority Socialist (MSPD): the moderate main wing of German Social Democracy that supported the 1914 war credits and led the 1918–1919 Weimar coalition, contrasted with the Independent Socialists (USPD)",
  },
  {
    head: "Betriebswert",
    pos: "noun",
    gloss: "operational / enterprise value: Moeller’s counter-concept to Marx’s surplus value, crediting management, organization, and collective enterprise alongside manual labor",
  },
  {
    head: "Führerdaimonion",
    pos: "noun",
    gloss: "leader’s daimonion: the innate, fateful inner calling of a true political leader (combining Führer with Socrates’ daimonion)",
  },
  {
    head: "Führerschaft",
    pos: "noun",
    gloss: "leadership, body or principle of political leaders",
  },
  {
    head: "Wirklichkeitsreich",
    pos: "noun",
    gloss: "realm of reality: a political empire grounded in concrete historical necessity rather than utopian doctrine",
  },
  {
    head: "dazuhälterisch",
    pos: "adjective",
    gloss: "holding-fast, thriftily conserving, preserving one’s substance (Moeller’s coinage for the conservative temperament)",
  },
  {
    head: "bevölkerungspolitisch",
    pos: "adjective",
    gloss: "pertaining to population policy or demographic politics (central to Moeller’s thesis on Germany’s “overpopulation” crisis)",
  },
  {
    head: "monarchisch",
    pos: "adjective",
    gloss: "monarchical, pertaining to monarchy",
  },
  {
    head: "klassenkämpferisch",
    pos: "adjective",
    gloss: "class-warfare, militantly oriented toward class struggle",
  },
  {
    head: "nichtproletarisch",
    pos: "adjective",
    gloss: "non-proletarian",
  },
  {
    head: "proletarisiert",
    pos: "adjective",
    gloss: "proletarianized, reduced to propertyless wage-dependent status",
  },
  {
    head: "Klassenstaat",
    pos: "noun",
    gloss: "class state: a state organized around or captured by the dominance of one social class",
  },
  {
    head: "Verelendungstheorie",
    pos: "noun",
    gloss: "immiseration theory: the Marxist doctrine that capitalism inevitably drives the working class into ever deeper poverty",
  },
  {
    head: "Konstitutionalismus",
    pos: "noun",
    gloss: "constitutionalism: government limited by a written constitution and representative chambers",
  },
  {
    head: "konstitutionell",
    pos: "adjective",
    gloss: "constitutional",
  },
  {
    head: "Internationalist",
    pos: "noun",
    gloss: "internationalist: advocate of transnational class or humanitarian solidarity over the nation-state",
  },
  {
    head: "Arbeiterregierung",
    pos: "noun",
    gloss: "workers’ government, labor administration",
  },
  {
    head: "Weltdemokratie",
    pos: "noun",
    gloss: "world democracy: the Wilsonian/Allied ideological project of universalizing Western parliamentary democracy",
  },
  {
    head: "Weltlage",
    pos: "noun",
    gloss: "world situation, global geopolitical conjuncture",
  },
  {
    head: "Mittelmäßigkeit",
    pos: "noun",
    gloss: "mediocrity, average level without distinction",
  },
  {
    head: "Wirtschaftsform",
    pos: "noun",
    gloss: "economic form, mode of economic organization",
  },
  {
    head: "Teilhaftigkeit",
    pos: "noun",
    gloss: "participation, having a share or stake in something",
  },
  {
    head: "überlieferungsmäßig",
    pos: "adjective",
    gloss: "traditional, rooted in historical transmission and custom",
  },
  {
    head: "Machtmittel",
    pos: "noun",
    gloss: "instrument or means of power",
  },
  {
    head: "Machtaufrichtung",
    pos: "noun",
    gloss: "erection or establishment of political power",
  },
  {
    head: "Werbekraft",
    pos: "noun",
    gloss: "recruiting power, persuasive appeal, attractiveness of a movement or idea",
  },
  {
    head: "Vertreterschaft",
    pos: "noun",
    gloss: "body of representatives, representative delegation",
  },
  {
    head: "Ebenbürtigkeit",
    pos: "noun",
    gloss: "equal rank, peerage, equality of standing",
  },
  {
    head: "Rationalist",
    pos: "noun",
    gloss: "rationalist: adherent of abstract reason divorced from tradition or organic life",
  },
  {
    head: "syndikalistisch",
    pos: "adjective",
    gloss: "syndicalist: pertaining to revolutionary trade-union direct action and producer self-management",
  },
  {
    head: "Produktionsverhältnis",
    pos: "noun",
    gloss: "relation of production (Marxist term for the social and property relations structuring economic production)",
  },
  {
    head: "Schicksalsverbundenheit",
    pos: "noun",
    gloss: "community of destiny, shared binding fate",
  },
  {
    head: "Umschichtung",
    pos: "noun",
    gloss: "social restratification, shifting of class strata",
  },
  {
    head: "Daseinsrecht",
    pos: "noun",
    gloss: "right to exist, legitimacy of existence",
  },
  {
    head: "Befreiungskrieg",
    pos: "noun",
    gloss: "War of Liberation (especially the 1813–1815 German uprising against Napoleon)",
  },
  {
    head: "Aussauger",
    pos: "noun",
    gloss: "exploiter, bloodsucker, one who drains another dry",
  },
  {
    head: "Arbeitsgelegenheit",
    pos: "noun",
    gloss: "opportunity for work, employment availability",
  },
  {
    head: "Einebnung",
    pos: "noun",
    gloss: "leveling, flattening out of social or cultural distinctions",
  },
  {
    head: "Wertgefühl",
    pos: "noun",
    gloss: "sense of value, moral-aesthetic valuation",
  },
  {
    head: "Bevölkerungsverhältnis",
    pos: "noun",
    gloss: "demographic ratio, population condition",
  },
  {
    head: "Bevölkerungszunahme",
    pos: "noun",
    gloss: "population growth, demographic increase",
  },
  {
    head: "Handarbeiter",
    pos: "noun",
    gloss: "manual laborer, blue-collar worker",
  },
  {
    head: "Bedenkenlosigkeit",
    pos: "noun",
    gloss: "unscrupulousness, recklessness, freedom from hesitation",
  },
  {
    head: "Bedrängung",
    pos: "noun",
    gloss: "harassment, pressure, distress, straitening",
  },
  {
    head: "Bravheit",
    pos: "noun",
    gloss: "stolid honesty, dutiful respectability (often mildly ironic: worthy plainness)",
  },
  {
    head: "Unbegreiflichkeit",
    pos: "noun",
    gloss: "incomprehensibility, unfathomable mystery",
  },
  {
    head: "Ratlosigkeit",
    pos: "noun",
    gloss: "helplessness, perplexity, being at a loss",
  },
  {
    head: "Massivität",
    pos: "noun",
    gloss: "massiveness, heavy monumental solidity",
  },
  {
    head: "Menschenkraft",
    pos: "noun",
    gloss: "human strength, manpower, human vital energy",
  },
  {
    head: "unschöpferisch",
    pos: "adjective",
    gloss: "uncreative, barren, merely imitative",
  },
  {
    head: "lebensgeschichtlich",
    pos: "adjective",
    gloss: "biographical, pertaining to a lived historical course",
  },
  {
    head: "spartakistisch",
    pos: "adjective",
    gloss: "Spartacist: pertaining to the revolutionary Marxist Spartakusbund (Rosa Luxemburg, Karl Liebknecht) of 1918–1919",
  },
  {
    head: "manchesterlich",
    pos: "adjective",
    gloss: "Manchester-liberal: pertaining to laissez-faire free-market capitalism",
  },
  {
    head: "staatspolitisch",
    pos: "adjective",
    gloss: "pertaining to statecraft and the politics of the state",
  },
  {
    head: "parteimäßig",
    pos: "adjective",
    gloss: "partisan, organized along political-party lines",
  },
  {
    head: "geistespolitisch",
    pos: "adjective",
    gloss: "ideological-cultural, pertaining to the politics of spirit and intellect",
  },
  {
    head: "residenzlich",
    pos: "adjective",
    gloss: "characteristic of a princely residence city (Residenzstadt)",
  },
  {
    head: "allzumenschlich",
    pos: "adjective",
    gloss: "all-too-human (Nietzschean echo: Menschliches, Allzumenschliches)",
  },
  {
    head: "cäsarisch",
    pos: "adjective",
    gloss: "Caesarean, imperial, commanding in the Roman manner",
  },
  {
    head: "klötzern",
    pos: "adjective",
    gloss: "wooden, blockish, clumsy and crude (rare adjective from Klotz “block”, parallel to hölzern)",
  },
  // Waves 5–6 — Ernst Jünger (Das abenteuerliche Herz, 2. Fassung, Parts IV–V)
  {
    head: "Symbolkreis",
    pos: "noun",
    gloss: "circle of symbols: in Jünger’s late Capriccios, a closed constellation of emblematic figures and correspondences governed by an underlying mythic law",
  },
  {
    head: "Zeichenkreis",
    pos: "noun",
    gloss: "circle of signs: a finite web of emblems and omens decipherable by symbolic intuition",
  },
  {
    head: "Vexierbild",
    pos: "noun",
    gloss: "puzzle picture, hidden-figure drawing: Jünger’s metaphor (attributed to Nigromontanus) for a visible scene in which a second, occult order suddenly snaps into view",
  },
  {
    head: "Lebensblindheit",
    pos: "noun",
    gloss: "life-blindness: Jünger’s term for the existential numbness that fails to register the presence of living creatures or danger until death breaks the spell",
  },
  {
    head: "Kothurn",
    pos: "noun",
    gloss: "cothurnus / buskin: thick-soled boot worn by ancient tragic actors, used figuratively for elevated tragic grandeur",
  },
  {
    head: "Tapetum",
    pos: "noun",
    gloss: "tapetum (Latin, specifically tapetum nigrum / lucidum): dark pigmented or light-reflecting membrane at the back of the eye",
  },
  {
    head: "Torvet",
    pos: "noun",
    gloss: "Torget / Torvet (Norwegian, “the market square”): the famous harbourside fish market in Bergen, Norway, setting of Jünger’s Der schwarze Sey",
  },
  {
    head: "Fama",
    pos: "noun",
    gloss: "Fama (Latin): rumor, public renown, personified goddess of fame and report",
  },
  {
    head: "Assignatenwirtschaft",
    pos: "noun",
    gloss: "assignat economy: inflationary paper-money regime (after the French Revolutionary assignats), Jünger’s metaphor for debased modern currency and spiritual value",
  },
  {
    head: "Capriccio",
    pos: "noun",
    gloss: "capriccio: brief, whimsical yet incisive imaginative sketch or fantasy piece (subtitle of Das abenteuerliche Herz, 2nd ed.)",
  },
  {
    head: "horoskopisch",
    pos: "adjective",
    gloss: "horoscopic, reading fate and hidden correspondences from constellations of signs",
  },
  {
    head: "Traumbild",
    pos: "noun",
    gloss: "dream-image, visionary apparition",
  },
  {
    head: "Gradeinteilung",
    pos: "noun",
    gloss: "graduation, division into degrees or calibrated scale marks",
  },
  {
    head: "Nachtschlaf",
    pos: "noun",
    gloss: "night’s sleep, nocturnal slumber",
  },
  {
    head: "Menschenauge",
    pos: "noun",
    gloss: "human eye",
  },
  {
    head: "Kampfplatz",
    pos: "noun",
    gloss: "battleground, arena of combat",
  },
  {
    head: "Grundmotiv",
    pos: "noun",
    gloss: "basic motif, underlying theme",
  },
  {
    head: "Gesamteindruck",
    pos: "noun",
    gloss: "overall impression, total visual or atmospheric effect",
  },
  {
    head: "Puppenspiel",
    pos: "noun",
    gloss: "puppet play, marionette theater",
  },
  {
    head: "Gegenspiel",
    pos: "noun",
    gloss: "counterplay, opposing movement or foil",
  },
  {
    head: "Perpetuum",
    pos: "noun",
    gloss: "perpetuum (in Perpetuum mobile): perpetual motion machine or endless self-sustaining cycle",
  },
  {
    head: "Daimon",
    pos: "noun",
    gloss: "daimon (Greek δαίμων): guiding tutelary spirit, indwelling genius or destiny",
  },
  {
    head: "Dombau",
    pos: "noun",
    gloss: "cathedral building, monumental church architecture",
  },
  {
    head: "Frauenkirche",
    pos: "noun",
    gloss: "Church of Our Lady (notably George Bähr’s Baroque Frauenkirche in Dresden)",
  },
  {
    head: "unvermerkt",
    pos: "adjective",
    gloss: "unnoticed, imperceptibly, without attracting attention",
  },
  {
    head: "landsknechthaft",
    pos: "adjective",
    gloss: "swashbuckling, in the manner of Renaissance mercenary soldiers (Landsknechte)",
  },
  {
    head: "gequadert",
    pos: "adjective",
    gloss: "dressed in ashlar blocks, checkered or squared in stonework",
  },
  {
    head: "gekörnt",
    pos: "adjective",
    gloss: "grained, granular, finely textured",
  },
  {
    head: "schattenlos",
    pos: "adjective",
    gloss: "shadowless, casting no shadow",
  },
  {
    head: "schonungslos",
    pos: "adjective",
    gloss: "merciless, unsparing, ruthless",
  },
  {
    head: "ruhmlos",
    pos: "adjective",
    gloss: "inglorious, without fame or renown",
  },
  {
    head: "durchglühen",
    pos: "verb",
    gloss: "to glow through, imbue with incandescent heat or passion",
  },
  {
    head: "durchgeistigen",
    pos: "verb",
    gloss: "to intellectualize, infuse or permeate with waking mind/intellect",
  },
  {
    head: "durchgeistigt",
    pos: "adjective",
    gloss: "intellectualized, mind-infused (permeated by articulate waking mind/Geist, contrasted in Spengler with Seele)",
  },
  {
    head: "bewachsen",
    pos: "adjective",
    gloss: "overgrown, covered with vegetation",
  },
  {
    head: "ausgebrannt",
    pos: "adjective",
    gloss: "burned out, gutted, exhausted of flame",
  },
  {
    head: "anheim",
    pos: "particle",
    gloss: "separable verbal prefix/particle in anheimfallen (“to fall prey to”) and anheimgeben/anheimstellen (“to leave to someone’s discretion”)",
  },
  // Waves 5–6 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft I §§ 8–9 & Anm., II §§ 1–3)
  {
    head: "Rechtsphilosophie",
    pos: "noun",
    gloss: "Philosophy of Right: specifically G. W. F. Hegel’s Grundlinien der Philosophie des Rechts (1821), Freyer’s touchstone for the emergence of modern civil society",
  },
  {
    head: "Comte",
    pos: "noun",
    gloss: "Auguste Comte (1798–1857): French founder of positivism and sociology, author of the law of three stages and social statics/dynamics",
  },
  {
    head: "Kultursoziologie",
    pos: "noun",
    gloss: "sociology of culture: Alfred Weber’s historical-sociological program distinguishing social process, civilization process, and cultural movement (analyzed in Ch. II § 3)",
  },
  {
    head: "Geschichtssoziologie",
    pos: "noun",
    gloss: "historical sociology: Alfred Weber’s alternative name for his Kultursoziologie, analyzing historical wholes (Geschichtskörper) rather than abstract laws",
  },
  {
    head: "Wissenssoziologie",
    pos: "noun",
    gloss: "sociology of knowledge (Max Scheler, Karl Mannheim): inquiry into the existential/social rootedness (Seinsgebundenheit) of ideas and thought-styles",
  },
  {
    head: "Ideologienlehre",
    pos: "noun",
    gloss: "theory of ideology: Marxist and post-Marxist analysis of ideas as expressions or masks of social class location (Freyer’s Anmerkung to Ch. I)",
  },
  {
    head: "Realsoziologie",
    pos: "noun",
    gloss: "sociology of real factors (Max Scheler’s term): study of material drives (blood, power, economy) conditioning the realization of ideal culture",
  },
  {
    head: "Realdialektik",
    pos: "noun",
    gloss: "real dialectic: Marx and Stein’s historical dialectic driven by concrete social forces and class tensions rather than pure concepts (contrasted with Idealdialektik)",
  },
  {
    head: "realdialektisch",
    pos: "adjective",
    gloss: "real-dialectical, operating through concrete historical contradictions rather than logical concepts alone",
  },
  {
    head: "Idealdialektik",
    pos: "noun",
    gloss: "ideal dialectic: purely conceptual or spiritual dialectic (as in Hegel’s system of Idea), contrasted by Freyer with Realdialektik",
  },
  {
    head: "Ethoswissenschaft",
    pos: "noun",
    gloss: "science of ethos: a discipline grounded in practical existential commitment and historical responsibility rather than detached contemplation",
  },
  {
    head: "Seinslage",
    pos: "noun",
    gloss: "existential / social location: an actor’s or thinker’s concrete position within a historical social structure (key term in Mannheim and Freyer’s ideology discussion)",
  },
  {
    head: "Seinsgebundenheit",
    pos: "noun",
    gloss: "existential determination / rootedness in being: Karl Mannheim’s central category for how all social thought is bound to a concrete historical standpoint",
  },
  {
    head: "Unbündigkeit",
    pos: "noun",
    gloss: "non-bindingness, lack of authoritative validity (Freyer’s term for thought reduced to mere ideology without existential commitment)",
  },
  {
    head: "Gesellschaftsprozess",
    pos: "noun",
    gloss: "social process (Gesellschaftsprozeß): in Alfred Weber, the vital, instinctual-volitional structuring of concrete societies; in Franz Oppenheimer, the causal dynamics of group action",
  },
  {
    head: "Zivilisationsprozess",
    pos: "noun",
    gloss: "civilization process (Zivilisationsprozeß): in Alfred Weber’s three-sphere model, the cumulative, universally transferable progress of science, technology, and rational organization",
  },
  {
    head: "Kulturprozess",
    pos: "noun",
    gloss: "cultural process (Kulturprozeß): in Alfred Weber, the unique, non-cumulative, soul-expressive creations of art, religion, and philosophy within each historical body",
  },
  {
    head: "Zivilisationsbewegung",
    pos: "noun",
    gloss: "movement of civilization: Alfred Weber’s term for the unilinear advance of technical-scientific rationality across history",
  },
  {
    head: "zivilisatorisch",
    pos: "adjective",
    gloss: "civilizational, pertaining to technical-rational civilization (as opposed to creative culture)",
  },
  {
    head: "Geschichtskörper",
    pos: "noun",
    gloss: "historical body: Alfred Weber’s term for a distinct, bounded historical civilization-whole (e.g. ancient Egypt, Babylonia, Greece, the West)",
  },
  {
    head: "Gesellschaftskörper",
    pos: "noun",
    gloss: "social body, society conceived as a living structural whole",
  },
  {
    head: "Gesellschaftsklasse",
    pos: "noun",
    gloss: "social class",
  },
  {
    head: "Gesellschaftsentwicklung",
    pos: "noun",
    gloss: "social development, historical evolution of society",
  },
  {
    head: "Consensus",
    pos: "noun",
    gloss: "consensus (Latin; Comte’s consensus universel and Oppenheimer’s social cohesion): mutual agreement and functional harmony binding social parts into a whole",
  },
  {
    head: "Dissensus",
    pos: "noun",
    gloss: "dissensus (Latin): structural discord, conflict, or breakdown of social consensus",
  },
  {
    head: "Imperfektum",
    pos: "noun",
    gloss: "imperfect tense (contrasted by Freyer with Perfektum): emblem of ongoing, unfinished historical becoming in which sociology stands",
  },
  {
    head: "Umsprung",
    pos: "noun",
    gloss: "sudden qualitative leap / dialectical reversal (Umschlag / Umsprung from one historical stage or category into another)",
  },
  {
    head: "umspringen",
    pos: "verb",
    gloss: "to flip over, leap suddenly into its opposite (dialectical reversal)",
  },
  {
    head: "weitertreibend",
    pos: "adjective",
    gloss: "driving onward, propelling historical development forward",
  },
  {
    head: "Gegenbewegung",
    pos: "noun",
    gloss: "counter-movement, opposing historical or aesthetic current",
  },
  {
    head: "Gegenkraft",
    pos: "noun",
    gloss: "counter-force, opposing power",
  },
  {
    head: "Gleichgewichtslage",
    pos: "noun",
    gloss: "state of equilibrium, point of balance in a social or physical system",
  },
  {
    head: "Zeitfolge",
    pos: "noun",
    gloss: "temporal sequence, irreversible chronological succession",
  },
  {
    head: "Geschichtsdenken",
    pos: "noun",
    gloss: "historical thinking, consciousness of historical becoming",
  },
  {
    head: "Gebundenheit",
    pos: "noun",
    gloss: "boundedness, tie, existential or structural commitment",
  },
  {
    head: "kategorial",
    pos: "adjective",
    gloss: "categorial, pertaining to fundamental logical or ontological categories",
  },
  {
    head: "unwegdenkbar",
    pos: "adjective",
    gloss: "impossible to think away, conceptually indispensable",
  },
  {
    head: "Freiheitsstufe",
    pos: "noun",
    gloss: "stage of freedom (in Hegel’s philosophy of history, successive epochs of realized freedom)",
  },
  {
    head: "Menschennatur",
    pos: "noun",
    gloss: "human nature",
  },
  {
    head: "Strukturbegriff",
    pos: "noun",
    gloss: "structural concept: a sociological concept capturing a concrete historical structure rather than an ahistorical universal",
  },
  {
    head: "Lebenseinheit",
    pos: "noun",
    gloss: "living unity, organic unit of life or society",
  },
  {
    head: "Statik",
    pos: "noun",
    gloss: "statics: study of equilibrium and stable structures (in Comte and Oppenheimer, social statics contrasted with social dynamics)",
  },
  {
    head: "Rückwirkung",
    pos: "noun",
    gloss: "retroactive effect, reciprocal feedback impact",
  },
  {
    head: "Entwicklungsgesetz",
    pos: "noun",
    gloss: "law of development, evolutionary law governing historical stages",
  },
  {
    head: "Entwicklungsmechanik",
    pos: "noun",
    gloss: "developmental mechanics (borrowed from Wilhelm Roux’s embryology for causal-mechanical theories of social evolution)",
  },
  {
    head: "Entwicklungsprodukt",
    pos: "noun",
    gloss: "product of development, evolved historical result",
  },
  {
    head: "Erkenntnisform",
    pos: "noun",
    gloss: "form of cognition, mode of knowing",
  },
  {
    head: "Erkenntnisobjekt",
    pos: "noun",
    gloss: "object of knowledge, epistemic object",
  },
  {
    head: "Gruppenhandeln",
    pos: "noun",
    gloss: "group action, collective social conduct (Franz Oppenheimer’s basic unit of sociological analysis)",
  },
  {
    head: "Gruppeninteresse",
    pos: "noun",
    gloss: "group interest, shared material or political aim of a social group",
  },
  {
    head: "Historisierung",
    pos: "noun",
    gloss: "historicization: reframing supposedly timeless forms or ideas as products of historical time",
  },
  {
    head: "Umdenkung",
    pos: "noun",
    gloss: "rethinking, conceptual transformation or reinterpretation",
  },
  {
    head: "Ideenlage",
    pos: "noun",
    gloss: "constellation of ideas, intellectual situation of an epoch",
  },
  {
    head: "Kulturschöpfung",
    pos: "noun",
    gloss: "cultural creation, spiritual work of a culture",
  },
  {
    head: "Lebenswirklichkeit",
    pos: "noun",
    gloss: "living reality, concrete reality of lived human existence",
  },
  {
    head: "Logoslehre",
    pos: "noun",
    gloss: "doctrine of Logos, theory treating cultural creations purely as timeless meaning-structures",
  },
  {
    head: "Prägnanz",
    pos: "noun",
    gloss: "concision, incisive clarity, sharp expressive precision",
  },
  {
    head: "Naturalismus",
    pos: "noun",
    gloss: "naturalism: philosophical reduction of historical/spiritual phenomena to natural-scientific causes, or lifelike realism in art",
  },
  {
    head: "Ausmünzung",
    pos: "noun",
    gloss: "minting, coining into currency (figuratively: working out or exploiting an idea in detail)",
  },
  {
    head: "Enzyklopädist",
    pos: "noun",
    gloss: "Encyclopédiste: French Enlightenment philosopher associated with Diderot and d’Alembert’s Encyclopédie",
  },
  {
    head: "Gedankenmasse",
    pos: "noun",
    gloss: "body or mass of thought, accumulated stock of ideas",
  },
  {
    head: "Gesamtanlage",
    pos: "noun",
    gloss: "overall layout, general architectural or systematic plan",
  },
  {
    head: "Eigengesetzlichkeit",
    pos: "noun",
    gloss: "autonomy, governance by immanent laws of its own sphere",
  },
  {
    head: "Begriffswelt",
    pos: "noun",
    gloss: "conceptual world, universe of concepts",
  },
  {
    head: "Bewusstseinsphilosophie",
    pos: "noun",
    gloss: "philosophy of consciousness (Bewußtseinsphilosophie): modern epistemological tradition taking the knowing subject as primary",
  },
  {
    head: "Antithesis",
    pos: "noun",
    gloss: "antithesis (dialectical negation opposing a thesis)",
  },
  {
    head: "Anschauungsweise",
    pos: "noun",
    gloss: "way of viewing, mode of intuition or outlook",
  },
  {
    head: "Abstraktionsrichtung",
    pos: "noun",
    gloss: "direction of abstraction, line along which a science abstracts concepts from concrete reality",
  },
  {
    head: "Akademieabhandlung",
    pos: "noun",
    gloss: "Academy treatise / memoir (published in the proceedings of a royal academy of sciences)",
  },
  {
    head: "Aufhellung",
    pos: "noun",
    gloss: "elucidation, clarification, illumination of an obscure phenomenon",
  },
  {
    head: "Denkmittel",
    pos: "noun",
    gloss: "instrument of thought, conceptual tool",
  },
  {
    head: "Denkrichtung",
    pos: "noun",
    gloss: "school or direction of thought",
  },
  {
    head: "Durchbildung",
    pos: "noun",
    gloss: "thorough formation, complete artistic or conceptual working-out",
  },
  {
    head: "Durchforschung",
    pos: "noun",
    gloss: "thorough investigation, systematic exploration",
  },
  {
    head: "Einengung",
    pos: "noun",
    gloss: "narrowing, constriction, restriction of scope",
  },
  {
    head: "zeitgebunden",
    pos: "adjective",
    gloss: "time-bound, tied to a specific historical epoch",
  },
  {
    head: "naturhaft",
    pos: "adjective",
    gloss: "natural, elemental, rooted in raw nature",
  },
  {
    head: "naturgesetzlich",
    pos: "adjective",
    gloss: "governed by laws of nature, nomothetic",
  },
  {
    head: "willensmäßig",
    pos: "adjective",
    gloss: "volitional, pertaining to the will",
  },
  {
    head: "wesenhaft",
    pos: "adjective",
    gloss: "essential, grounded in inner essence (Wesen)",
  },
  {
    head: "beschreibbar",
    pos: "adjective",
    gloss: "describable, amenable to empirical description",
  },
  {
    head: "auflösbar",
    pos: "adjective",
    gloss: "resolvable, reducible into constituent elements",
  },
  {
    head: "erklärbar",
    pos: "adjective",
    gloss: "explicable, open to causal explanation",
  },
  {
    head: "unerklärbar",
    pos: "adjective",
    gloss: "inexplicable, resisting causal explanation",
  },
  {
    head: "konstruierbar",
    pos: "adjective",
    gloss: "constructible, capable of systematic rational construction",
  },
  {
    head: "freischwebend",
    pos: "adjective",
    gloss: "free-floating (Alfred Weber & Karl Mannheim’s famous freischwebende Intelligenz: socially unattached intelligentsia)",
  },
  {
    head: "historisierend",
    pos: "adjective",
    gloss: "historicizing, viewing phenomena through historical relativity",
  },
  {
    head: "kausalwissenschaftlich",
    pos: "adjective",
    gloss: "causal-scientific, explaining phenomena strictly via natural cause-and-effect laws",
  },
  {
    head: "sinndeutend",
    pos: "adjective",
    gloss: "meaning-interpreting, hermeneutic",
  },
  {
    head: "systembildend",
    pos: "adjective",
    gloss: "system-forming, architectonic",
  },
  {
    head: "seinsmäßig",
    pos: "adjective",
    gloss: "ontological / existential, pertaining to concrete social being (Sein)",
  },
  {
    head: "hegelisch",
    pos: "adjective",
    gloss: "Hegelian, belonging to the philosophy of G. W. F. Hegel",
  },
  {
    head: "geschichtsbildend",
    pos: "adjective",
    gloss: "history-forming, actively shaping historical reality",
  },
  {
    head: "terminologisch",
    pos: "adjective",
    gloss: "terminological, pertaining to technical vocabulary",
  },
  {
    head: "auseinanderlegen",
    pos: "verb",
    gloss: "to lay apart, analyze systematically into component parts",
  },
  {
    head: "umstülpen",
    pos: "verb",
    gloss: "to turn inside out / upside down (echoing Marx’s famous claim to invert Hegel’s dialectic)",
  },
  {
    head: "ineinssetzen",
    pos: "verb",
    gloss: "to identify, equate, fuse into one",
  },
  {
    head: "historisieren",
    pos: "verb",
    gloss: "to historicize, place within irreversible historical time",
  },
  {
    head: "logisieren",
    pos: "verb",
    gloss: "to logicize, reduce living reality to timeless logical relations",
  },
  {
    head: "rezipieren",
    pos: "verb",
    gloss: "to receive, adopt intellectually (from an earlier thinker or tradition)",
  },
  {
    head: "nachkonstruieren",
    pos: "verb",
    gloss: "to reconstruct conceptually after the fact",
  },
  // Waves 5–6 — Oswald Spengler (Urfragen IV. Bewegung und Zeitgefühl & V. Individuum und Generation)
  {
    head: "Ortsveränderung",
    pos: "noun",
    gloss: "change of place, spatial locomotion: Spengler’s name for the spatialized, dead abstraction by which physics tries—and fails—to grasp living movement",
  },
  {
    head: "tierhaft",
    pos: "adjective",
    gloss: "animal-like, pertaining to mobile animal existence (contrasted by Spengler with pflanzenhaft “plant-like”)",
  },
  {
    head: "pflanzenhaft",
    pos: "adjective",
    gloss: "plant-like, rooted, cosmic-vegetative: Spengler’s category for grounded, cyclical, unselfconscious life",
  },
  {
    head: "körperhaft",
    pos: "adjective",
    gloss: "bodily, corporeal, having solid spatial mass",
  },
  {
    head: "sonnenhaft",
    pos: "adjective",
    gloss: "sun-like (echoing Goethe’s “Wär’ nicht das Auge sonnenhaft”): sharing the solar nature of light",
  },
  {
    head: "erdverbunden",
    pos: "adjective",
    gloss: "earthbound, rooted in the earth and landscape",
  },
  {
    head: "Sehbild",
    pos: "noun",
    gloss: "visual image: the immediate optical picture given to the eye, distinct from the conceptual world-picture",
  },
  {
    head: "Sehraum",
    pos: "noun",
    gloss: "visual space: the luminous depth-space opened by sight, contrasted by Spengler with Tastraum (tactile space) and Denkraum (thought-space)",
  },
  {
    head: "Tastraum",
    pos: "noun",
    gloss: "tactile space: immediate bodily resistance-space experienced by touch and hand",
  },
  {
    head: "Denkraum",
    pos: "noun",
    gloss: "thought-space: abstract mathematical/conceptual space constructed by human reason",
  },
  {
    head: "Uhrenzeit",
    pos: "noun",
    gloss: "clock time: mechanically measured, spatialized time, contrasted by Spengler with lived sense of time (Zeitgefühl)",
  },
  {
    head: "Bewegungsproblem",
    pos: "noun",
    gloss: "problem of movement: the central aporia of Urfragen Ch. IV—how directed living motion defies Eleatic and mechanical spatial concepts",
  },
  {
    head: "Bewegtwerden",
    pos: "noun",
    gloss: "being-moved: passive motion imparted from outside, contrasted with active self-motion (Sichbewegen)",
  },
  {
    head: "Bewegungsform",
    pos: "noun",
    gloss: "form of movement, characteristic kinetic pattern of a living species or culture",
  },
  {
    head: "Erbmasse",
    pos: "noun",
    gloss: "hereditary substance, genetic endowment transmitted along the chain of generations",
  },
  {
    head: "Idioplasma",
    pos: "noun",
    gloss: "idioplasm: Carl Nägeli’s 19th-century biological term for the hereditary protoplasmic substance carrying species traits",
  },
  {
    head: "Generationskette",
    pos: "noun",
    gloss: "chain of generations: in Spengler’s Urfragen Ch. V, the true primary living stream of which individual organisms are transient nodes",
  },
  {
    head: "Generationsfolge",
    pos: "noun",
    gloss: "succession of generations, generational sequence",
  },
  {
    head: "Geschlechterkette",
    pos: "noun",
    gloss: "chain of lineages / generations",
  },
  {
    head: "Daseinsstrom",
    pos: "noun",
    gloss: "stream of existence: the continuous, trans-individual river of organic life",
  },
  {
    head: "Wirseele",
    pos: "noun",
    gloss: "We-soul: Spengler’s term for collective, group-bound soulfulness (herd, family, people, culture), contrasted with the solitary Ichseele",
  },
  {
    head: "Ichseele",
    pos: "noun",
    gloss: "I-soul: individualized personal soulfulness emerging out of the collective Wirseele",
  },
  {
    head: "Mengenseele",
    pos: "noun",
    gloss: "mass-soul / swarm-soul: the unified collective psyche of an animal herd, insect swarm, or human crowd",
  },
  {
    head: "Kulturseele",
    pos: "noun",
    gloss: "culture-soul: the overarching living spiritual organism animating each of Spengler’s high cultures",
  },
  {
    head: "Gerousia",
    pos: "noun",
    gloss: "Gerousia (Greek γερουσία): Spartan council of elders, cited by Spengler as an emblem of generational authority",
  },
  {
    head: "Lichtwiderstand",
    pos: "noun",
    gloss: "light-resistance: Spengler’s term for the tactile opacity of bodies that reflect light and make visual perception possible",
  },
  {
    head: "Wachseinsverbindung",
    pos: "noun",
    gloss: "waking-being bond: conscious communicative link between separate waking-beings (as opposed to unconscious cosmic kinship)",
  },
  {
    head: "Numen",
    pos: "noun",
    gloss: "numen (Latin): uncanny indwelling divine power felt directly in places, phenomena, or fate",
  },
  {
    head: "Stadtmensch",
    pos: "noun",
    gloss: "city-dweller, metropolitan human type uprooted from rural landscape",
  },
  {
    head: "Religiosität",
    pos: "noun",
    gloss: "religiosity, deep religious sensibility",
  },
  {
    head: "Lebenszug",
    pos: "noun",
    gloss: "vital trait, characteristic sweep or current of life",
  },
  {
    head: "Eigenleben",
    pos: "noun",
    gloss: "independent life, autonomous inner existence",
  },
  {
    head: "Gesamtwesen",
    pos: "noun",
    gloss: "total being, whole organism or collective entity",
  },
  {
    head: "Begriffene",
    pos: "noun",
    gloss: "that which is grasped or comprehended conceptually",
  },
  {
    head: "Darübernachdenken",
    pos: "noun",
    gloss: "reflecting upon something, discursive pondering after the fact",
  },
  {
    head: "Albernheit",
    pos: "noun",
    gloss: "silliness, foolishness, triviality",
  },
  {
    head: "dagewesen",
    pos: "adjective",
    gloss: "having existed before, past and previously experienced",
  },
  {
    head: "unindividuell",
    pos: "adjective",
    gloss: "non-individual, impersonal, collective",
  },
  {
    head: "rassenmäßig",
    pos: "adjective",
    gloss: "pertaining to breed, stock, or lineage (Rasse in Spengler’s cosmic-vital sense)",
  },
  {
    head: "lebensfremd",
    pos: "adjective",
    gloss: "alien to life, divorced from living reality",
  },
  {
    head: "b-d",
    pos: "abbreviation",
    gloss: "stages b through d (Spengler’s typological notation in Urfragen for evolutionary stages of waking-being)",
  },
  // High-frequency cross-corpus common words & scholarly abbreviations (Waves 5–6)
  {
    head: "d.",
    pos: "abbreviation",
    gloss: "German abbreviation for der / die / das / des (“the”) or das heißt (d. h., “that is”)",
  },
  {
    head: "ff",
    pos: "abbreviation",
    gloss: "and following pages/sections (ff. = folgende)",
  },
  {
    head: "T.",
    pos: "abbreviation",
    gloss: "abbreviation for Teil (“part”; e.g. z. T. = zum Teil “in part”)",
  },
  {
    head: "Innerste",
    pos: "noun",
    gloss: "innermost core, deepest interior or heart",
  },
  {
    head: "erfaßbar",
    pos: "adjective",
    gloss: "graspable, comprehensible, perceptible (post-1996: erfassbar)",
  },
  {
    head: "vordem",
    pos: "adverb",
    gloss: "formerly, previously, before that time (literary/archaic)",
  },
  {
    head: "langehin",
    pos: "adverb",
    gloss: "for a long while, over a long stretch of time",
  },
  {
    head: "leibhaft",
    pos: "adjective",
    gloss: "embodied, incarnate, in the flesh",
  },
  {
    head: "ebendarum",
    pos: "adverb",
    gloss: "for that very reason, precisely therefore",
  },
  {
    head: "ebensosehr",
    pos: "adverb",
    gloss: "just as much, equally",
  },
  {
    head: "ebensoviel",
    pos: "determiner",
    gloss: "just as much / just as many",
  },
  {
    head: "ebensowohl",
    pos: "adverb",
    gloss: "just as well, equally well",
  },
  {
    head: "Zusammenwirken",
    pos: "noun",
    gloss: "cooperation, interplay, concerted working together",
  },
  {
    head: "hinabsinken",
    pos: "verb",
    gloss: "to sink down, subside into a lower state",
  },
  {
    head: "entringen",
    pos: "verb",
    gloss: "to wrest from, wring out of (literary)",
  },
  {
    head: "hineintragen",
    pos: "verb",
    gloss: "to carry into, introduce or project into",
  },
  {
    head: "ausspielen",
    pos: "verb",
    gloss: "to play out, play off against one another",
  },
  {
    head: "einmünden",
    pos: "verb",
    gloss: "to flow into, merge or issue into",
  },
  {
    head: "hinausheben",
    pos: "verb",
    gloss: "to lift out above, elevate beyond",
  },
  {
    head: "hinausweisen",
    pos: "verb",
    gloss: "to point beyond, gesture past present limits",
  },
  {
    head: "hindrängen",
    pos: "verb",
    gloss: "to press toward, drive insistently toward",
  },
  {
    head: "hineinlegen",
    pos: "verb",
    gloss: "to place into, read or project meaning into",
  },
  {
    head: "hinwegnehmen",
    pos: "verb",
    gloss: "to take away, remove from sight or existence",
  },
  {
    head: "überschütten",
    pos: "verb",
    gloss: "to shower, overwhelm, heap upon",
  },
  {
    head: "vorspiegeln",
    pos: "verb",
    gloss: "to dangle an illusion before, feign, simulate falsely",
  },
  {
    head: "ausersehen",
    pos: "verb",
    gloss: "to single out, destine, choose in advance",
  },
  {
    head: "auspreisen",
    pos: "verb",
    gloss: "to extol, praise aloud, tout",
  },
  {
    head: "ausstreuen",
    pos: "verb",
    gloss: "to scatter, strew abroad, disseminate",
  },
  {
    head: "durchbilden",
    pos: "verb",
    gloss: "to form thoroughly, develop to formal completion",
  },
  {
    head: "durchgebildet",
    pos: "adjective",
    gloss: "thoroughly formed, maturely worked out",
  },
  {
    head: "durchfluten",
    pos: "verb",
    gloss: "to flood through, stream through",
  },
  {
    head: "durchgleiten",
    pos: "verb",
    gloss: "to glide through",
  },
  {
    head: "einzeichnen",
    pos: "verb",
    gloss: "to draw in, inscribe or plot upon",
  },
  {
    head: "heranschleppen",
    pos: "verb",
    gloss: "to drag up, haul along",
  },
  {
    head: "herausarbeiten",
    pos: "verb",
    gloss: "to work out clearly, carve or bring into relief",
  },
  {
    head: "hervortreiben",
    pos: "verb",
    gloss: "to push forth, put out shoots, bring forth",
  },
  {
    head: "hinausführen",
    pos: "verb",
    gloss: "to lead out beyond",
  },
  {
    head: "hinausgreifen",
    pos: "verb",
    gloss: "to reach out beyond",
  },
  {
    head: "hinübergehen",
    pos: "verb",
    gloss: "to cross over, pass into",
  },
  {
    head: "instrumentieren",
    pos: "verb",
    gloss: "to orchestrate, score for instruments (also figuratively)",
  },
  {
    head: "mitschaffen",
    pos: "verb",
    gloss: "to co-create, help build or shape",
  },
  {
    head: "niederkämpfen",
    pos: "verb",
    gloss: "to fight down, overpower, subdue",
  },
  {
    head: "verwurzeln",
    pos: "verb",
    gloss: "to root deeply, take firm root",
  },
  {
    head: "vorleben",
    pos: "verb",
    gloss: "to exemplify in one’s own life, live as a model before others",
  },
  {
    head: "vorübergleiten",
    pos: "verb",
    gloss: "to glide past",
  },
  {
    head: "widerklingen",
    pos: "verb",
    gloss: "to resound, echo back",
  },
  {
    head: "zurückschauen",
    pos: "verb",
    gloss: "to look back",
  },
  {
    head: "zurückwerfen",
    pos: "verb",
    gloss: "to throw back, hurl back, reflect",
  },
  {
    head: "zusammenballen",
    pos: "verb",
    gloss: "to clench together, mass densely, concentrate",
  },
  {
    head: "dahintreiben",
    pos: "verb",
    gloss: "to drift along",
  },
  {
    head: "Aneinanderreihen",
    pos: "noun",
    gloss: "stringing together, lining up in series",
  },
  {
    head: "erringbar",
    pos: "adjective",
    gloss: "attainable by struggle, achievable",
  },
  {
    head: "unbegriffen",
    pos: "adjective",
    gloss: "uncomprehended, not yet grasped by thought",
  },
  {
    head: "unbereit",
    pos: "adjective",
    gloss: "unready, unprepared",
  },
  {
    head: "unbezogen",
    pos: "adjective",
    gloss: "unrelated, detached from relation",
  },
  {
    head: "unverdorben",
    pos: "adjective",
    gloss: "unspoiled, uncorrupted",
  },
  {
    head: "querköpfig",
    pos: "adjective",
    gloss: "pigheaded, contrarian, cross-grained",
  },
  {
    head: "mittätig",
    pos: "adjective",
    gloss: "actively participating, co-active",
  },
  {
    head: "handarbeitend",
    pos: "adjective",
    gloss: "working with one’s hands, manual-laboring",
  },
  {
    head: "absichtsvoll",
    pos: "adjective",
    gloss: "purposeful, deliberate, full of intention",
  },
  {
    head: "Betrogene",
    pos: "noun",
    gloss: "the deceived, one who has been betrayed or cheated",
  },
  {
    head: "Bahnbrecher",
    pos: "noun",
    gloss: "trailblazer, pioneer, pathbreaker",
  },
  {
    head: "Ausschließlichkeit",
    pos: "noun",
    gloss: "exclusivity, uncompromising singleness",
  },
  {
    head: "Grundgedanke",
    pos: "noun",
    gloss: "fundamental idea, guiding principle, core thought",
  },
  {
    head: "zusammenfinden",
    pos: "verb",
    gloss: "to come together, find one another, converge",
  },
  {
    head: "unlebendig",
    pos: "adjective",
    gloss: "lifeless, inanimate, devoid of living vitality",
  },
  {
    head: "hinüberwechseln",
    pos: "verb",
    gloss: "to cross over, pass across to the other side",
  },
  // Waves 7–8 — Moeller van den Bruck (Potsdam, Stil, Gilly, Reaktionär, Konservativ)
  {
    head: "Klassizität",
    pos: "noun",
    gloss: "classicality: timeless formal clarity and rigor (Moeller’s ideal of authentic northern classicality, explicitly contrasted with academic classicism / Klassizismus)",
  },
  {
    head: "Gesellschaft",
    pos: "noun",
    gloss: "society: in Tönnies and Freyer, an associational, rule-structured social order contrasted with organic Gemeinschaft (community)",
  },
  {
    head: "Dienstbarkeit",
    pos: "noun",
    gloss: "subservience, serviceability, willingness to serve (in Moeller’s Prussian ethos, service to the whole rather than legal servitude)",
  },
  {
    head: "Stand",
    pos: "noun",
    gloss: "estate, social order or rank (in Freyer and Moeller, a historically grounded social estate as opposed to an economic class)",
  },
  {
    head: "Palladio",
    pos: "noun",
    gloss: "Andrea Palladio (1508–1580), Venetian Renaissance architect whose classical temple fronts and harmonic proportions profoundly shaped Prussian architecture from Knobelsdorff to Gilly",
  },
  {
    head: "Gontard",
    pos: "noun",
    gloss: "Carl von Gontard (1731–1791), Prussian court architect under Frederick the Great who designed Potsdam’s Communs, town houses, and Berlin’s Gendarmenmarkt domes",
  },
  {
    head: "Zierat",
    pos: "noun",
    gloss: "ornament, decorative embellishment (contrasted by Moeller and Gentz with structural architectural necessity)",
  },
  {
    head: "idealisch",
    pos: "adjective",
    gloss: "ideal, elevated toward classical or spiritual perfection (archaic/Goethean form of ideal, favored by Moeller)",
  },
  {
    head: "Glume",
    pos: "noun",
    gloss: "Johann Georg Glume (1679–1765) and his son Friedrich Christian Glume (1714–1752), Prussian sculptors of the Frederician era in Berlin and Potsdam",
  },
  {
    head: "Schauseite",
    pos: "noun",
    gloss: "show-front, display façade of a building (contrasted with its structural interior or utilitarian sides)",
  },
  {
    head: "fritzisch",
    pos: "adjective",
    gloss: "Frederician, devoted to or characteristic of Frederick the Great (“der Alte Fritz”)",
  },
  {
    head: "Palladianer",
    pos: "noun",
    gloss: "Palladian, architect or theorist following the classical proportions of Andrea Palladio",
  },
  {
    head: "Monumentalität",
    pos: "noun",
    gloss: "monumentality, architectural grandeur and enduring mass",
  },
  {
    head: "Zeitgeschmack",
    pos: "noun",
    gloss: "taste of the age, prevailing aesthetic fashion of a historical period",
  },
  {
    head: "Ornamentik",
    pos: "noun",
    gloss: "ornamentation, system of decorative motifs in architecture and applied art",
  },
  {
    head: "Nahl",
    pos: "noun",
    gloss: "Johann August Nahl the Elder (1710–1781), sculptor and master of Frederician Rococo interior decoration at Sanssouci, Charlottenburg, and the Potsdam City Palace",
  },
  {
    head: "Landstadt",
    pos: "noun",
    gloss: "country town, provincial agrarian town of the Mark Brandenburg",
  },
  {
    head: "Vitruvianer",
    pos: "noun",
    gloss: "Vitruvian, architect adhering strictly to the classical canons of Vitruvius",
  },
  {
    head: "Baugedanke",
    pos: "noun",
    gloss: "architectural idea, guiding structural conception of a building",
  },
  {
    head: "Ortsgeist",
    pos: "noun",
    gloss: "spirit of place (genius loci), local historical and atmospheric character",
  },
  {
    head: "Grenadier",
    pos: "noun",
    gloss: "grenadier, elite Prussian infantryman (especially the tall “Lange Kerls” of Frederick William I’s Potsdam regiment)",
  },
  {
    head: "Bauzweck",
    pos: "noun",
    gloss: "building purpose, practical function governing architectural form",
  },
  {
    head: "potsdamisch",
    pos: "adjective",
    gloss: "Potsdamian, characteristic of Potsdam’s austere Frederician soldier-city style",
  },
  {
    head: "Soldatenstadt",
    pos: "noun",
    gloss: "soldier-city, Moeller’s epithet for Potsdam as forged under Frederick William I and Frederick the Great",
  },
  {
    head: "Watteau",
    pos: "noun",
    gloss: "Antoine Watteau (1684–1721), French Rococo painter whose fêtes galantes Frederick the Great collected passionately at Sanssouci",
  },
  {
    head: "Vedute",
    pos: "noun",
    gloss: "veduta, detailed architectural or urban landscape painting or engraving",
  },
  {
    head: "Pilaster",
    pos: "noun",
    gloss: "pilaster, flat rectangular ornamental column projecting slightly from a wall",
  },
  {
    head: "zopfig",
    pos: "adjective",
    gloss: "pigtail-styled, stiffly austere or pedantic (pertaining to Prussian Zopfstil)",
  },
  {
    head: "Dachfirst",
    pos: "noun",
    gloss: "roof ridge, topmost horizontal line of a pitched roof",
  },
  {
    head: "Großheit",
    pos: "noun",
    gloss: "grandeur, sublime simplicity and monumental breadth (Winckelmannian aesthetic term)",
  },
  {
    head: "Zeitstil",
    pos: "noun",
    gloss: "period style, formal idiom characteristic of a specific historical epoch",
  },
  {
    head: "Kronprinzenzeit",
    pos: "noun",
    gloss: "crown-prince years, specifically Frederick the Great’s formative years at Rheinsberg (1736–1740)",
  },
  {
    head: "Marly",
    pos: "noun",
    gloss: "Château de Marly (Louis XIV’s pavilion retreat) and Frederick William I’s austere “Marly” kitchen-garden at Potsdam",
  },
  {
    head: "Gillykreis",
    pos: "noun",
    gloss: "Gilly circle, the generation of Berlin classicist architects around Friedrich Gilly (including Gentz and Schinkel)",
  },
  {
    head: "Gillymotiv",
    pos: "noun",
    gloss: "Gilly motif, signature cubical or arched architectural motif pioneered by Friedrich Gilly",
  },
  {
    head: "Siegestor",
    pos: "noun",
    gloss: "triumphal gate, victory arch (such as Gilly’s projected monument to Frederick the Great)",
  },
  {
    head: "friederizianisch",
    pos: "adjective",
    gloss: "Frederician, pertaining to the reign, art, and culture of Frederick II of Prussia (1740–1786)",
  },
  {
    head: "Soldatenstil",
    pos: "noun",
    gloss: "soldier-style, Moeller’s term for Potsdam’s stripped, disciplined urban architecture",
  },
  {
    head: "Putzbau",
    pos: "noun",
    gloss: "plastered masonry building (stuccoed brick architecture typical of Brandenburg-Prussia)",
  },
  {
    head: "Propretät",
    pos: "noun",
    gloss: "neatness, trim cleanliness and orderly finish (18th-century Prussian civic ideal, from French propreté)",
  },
  {
    head: "Tafelrunde",
    pos: "noun",
    gloss: "Round Table, especially Frederick the Great’s philosophical dinner circle at Sanssouci",
  },
  {
    head: "rokokohaft",
    pos: "adjective",
    gloss: "rococo-like, playful and curved in the manner of 18th-century Rococo",
  },
  {
    head: "Regence",
    pos: "noun",
    gloss: "Régence style, French transitional decorative style between Baroque and Rococo (1715–1723)",
  },
  {
    head: "Palladeske",
    pos: "noun",
    gloss: "Palladian manner or form, classical architectural idiom derived from Palladio",
  },
  {
    head: "Palladiomotiv",
    pos: "noun",
    gloss: "Palladian motif (Serlian arch: a central semicircular arch flanked by two lintelled side openings)",
  },
  {
    head: "Schinkelstil",
    pos: "noun",
    gloss: "Schinkel style, Karl Friedrich Schinkel’s austere Berlin neoclassicism",
  },
  {
    head: "Marmorpalais",
    pos: "noun",
    gloss: "Marble Palace, early neoclassical royal palace on the Heiliger See in Potsdam (built 1787–1792 under Gontard and Langhans)",
  },
  {
    head: "akropolisch",
    pos: "adjective",
    gloss: "acropolis-like, evoking the elevated temple architecture of the Athenian Acropolis",
  },
  {
    head: "Stabwerk",
    pos: "noun",
    gloss: "tracery, slender decorative stone or wood barwork and moldings",
  },
  {
    head: "spartiatisch",
    pos: "adjective",
    gloss: "Spartan, sternly disciplined and austere in the manner of ancient Sparta",
  },
  {
    head: "Zopfhaus",
    pos: "noun",
    gloss: "Zopfstil house, plain and orderly 18th-century Prussian burgher house",
  },
  {
    head: "Baugesetz",
    pos: "noun",
    gloss: "law of building, governing structural and proportional principle of architecture",
  },
  {
    head: "Heerwesen",
    pos: "noun",
    gloss: "military system, army organization and institutions",
  },
  {
    head: "Selbstzucht",
    pos: "noun",
    gloss: "self-discipline, austere mastery over oneself",
  },
  {
    head: "Führergedanke",
    pos: "noun",
    gloss: "leadership idea, principle of personal political leadership (contrasted by Moeller with parliamentary party rule)",
  },
  {
    head: "Staatsgedanke",
    pos: "noun",
    gloss: "state idea, overarching political conception of the state and its historical mission",
  },
  {
    head: "Sowjetstaat",
    pos: "noun",
    gloss: "Soviet state, Bolshevist Russia after 1917",
  },
  {
    head: "Fortschrittsgedanke",
    pos: "noun",
    gloss: "idea of progress, Enlightenment-liberal faith in linear historical improvement",
  },
  {
    head: "Wiederanknüpfung",
    pos: "noun",
    gloss: "reconnection, re-linking a broken historical continuity to enduring national traditions",
  },
  {
    head: "Konservativität",
    pos: "noun",
    gloss: "conservativeness, cautious inclination to preserve existing conditions (distinguished by Moeller from creative Konservativismus)",
  },
  {
    head: "Reaktionärtum",
    pos: "noun",
    gloss: "reactionary mindset, sterile clinging to vanished political forms (contrasted by Moeller with true conservatism)",
  },
  {
    head: "Rückgängigmachung",
    pos: "noun",
    gloss: "undoing, attempted reversal of accomplished historical events",
  },
  {
    head: "Freiheitskrieg",
    pos: "noun",
    gloss: "War of Liberation (specifically the German Befreiungskriege of 1813–1815 against Napoleon)",
  },
  {
    head: "Abwehrkampf",
    pos: "noun",
    gloss: "defensive struggle (especially German post-1918 defense against Versailles and the Ruhr occupation)",
  },
  {
    head: "raumpolitisch",
    pos: "adjective",
    gloss: "geopolitical, spatial-political, concerning territorial space and continental power",
  },
  {
    head: "Staatsbegriff",
    pos: "noun",
    gloss: "concept of the state",
  },
  {
    head: "Staatslehre",
    pos: "noun",
    gloss: "theory or doctrine of the state (political-constitutional jurisprudence)",
  },
  {
    head: "Tragekraft",
    pos: "noun",
    gloss: "load-bearing capacity, sustaining strength (variant of Tragkraft)",
  },
  {
    head: "Revolutionsdemokrat",
    pos: "noun",
    gloss: "revolutionary democrat (Moeller’s label for the Weimar founders of 1918–1919)",
  },
  {
    head: "Rätegedanke",
    pos: "noun",
    gloss: "council idea, workers’ and soldiers’ councils (Räte) model of political representation",
  },
  {
    head: "Massenzeitalter",
    pos: "noun",
    gloss: "age of the masses, modern epoch of mass politics and industrial urbanization",
  },
  {
    head: "Ententekapitalismus",
    pos: "noun",
    gloss: "Entente capitalism, Western Allied financial and industrial power imposing Versailles reparations",
  },
  {
    head: "schwarzrotgelb",
    pos: "adjective",
    gloss: "black-red-gold (rendered polemically by Moeller as “black-red-yellow”), colors of the Weimar Republic",
  },
  {
    head: "führerlos",
    pos: "adjective",
    gloss: "leaderless, lacking decisive political direction",
  },
  {
    head: "Volksteil",
    pos: "noun",
    gloss: "segment or portion of the people or nation",
  },
  {
    head: "Kampfstellung",
    pos: "noun",
    gloss: "battle position, militant stance",
  },
  {
    head: "Proletarisierung",
    pos: "noun",
    gloss: "proletarianization, reduction of broader social strata to propertyless wage labor",
  },
  {
    head: "weltrevolutionär",
    pos: "adjective",
    gloss: "world-revolutionary, aiming at global social upheaval",
  },
  {
    head: "Unbedingtheit",
    pos: "noun",
    gloss: "unconditionality, absolute uncompromising resolve",
  },
  {
    head: "Heiligung",
    pos: "noun",
    gloss: "sanctification, hallowing",
  },
  {
    head: "Überhebung",
    pos: "noun",
    gloss: "hubris, arrogant presumption",
  },
  {
    head: "Unernst",
    pos: "noun",
    gloss: "lack of seriousness, frivolity",
  },
  {
    head: "Rückgefühl",
    pos: "noun",
    gloss: "backward-looking sentiment, nostalgia for a vanished past",
  },
  {
    head: "Folgeerscheinung",
    pos: "noun",
    gloss: "secondary phenomenon, consequence (contrasted by Moeller with Ursprungserscheinung)",
  },
  {
    head: "Vorbestimmung",
    pos: "noun",
    gloss: "predetermination, historical destiny",
  },
  {
    head: "Grundsätzlichkeit",
    pos: "noun",
    gloss: "principledness, insistence on fundamental principles",
  },
  {
    head: "Primitivität",
    pos: "noun",
    gloss: "primitiveness, elemental simplicity and unspoiled formal directness",
  },
  // Waves 7–8 — Ernst Jünger (Das abenteuerliche Herz, 1. Fassung, I–II)
  {
    head: "Stereoskopie",
    pos: "noun",
    gloss: "stereoscopy, Jünger’s aesthetic method of dual vision combining exact empirical precision with magical depth",
  },
  {
    head: "Gastrosophie",
    pos: "noun",
    gloss: "gastrosophy, philosophical connoisseurship of food, wine, and sensual refinement (after Eugen Baron von Vaerst)",
  },
  {
    head: "Nachtseite",
    pos: "noun",
    gloss: "night-side, the nocturnal, dreamlike, unconscious realm of existence (echoing Romantic Nachtseite der Naturwissenschaft, contrasted with Tagseite)",
  },
  {
    head: "Tagseite",
    pos: "noun",
    gloss: "day-side, the waking, rational, visible aspect of life (contrasted with Nachtseite)",
  },
  {
    head: "Merkzeichen",
    pos: "noun",
    gloss: "distinctive mark, telltale sign, cipher revealing hidden significance",
  },
  {
    head: "orphisch",
    pos: "adjective",
    gloss: "Orphic, pertaining to Orpheus or to dark, initiatory, mythic poetry and insight",
  },
  {
    head: "Innigkeit",
    pos: "noun",
    gloss: "inwardness, deep heartfelt intimacy and spiritual fervor",
  },
  {
    head: "Sindbad",
    pos: "noun",
    gloss: "Sinbad the Sailor, legendary voyager of the Arabian Nights invoked by Jünger as archetype of adventure",
  },
  {
    head: "Nachtstunde",
    pos: "noun",
    gloss: "night hour, nocturnal vigil",
  },
  {
    head: "Kaminfeuer",
    pos: "noun",
    gloss: "hearth fire, open fireplace blaze",
  },
  {
    head: "strohgedeckt",
    pos: "adjective",
    gloss: "thatch-roofed, covered with straw thatch",
  },
  {
    head: "Entäußerung",
    pos: "noun",
    gloss: "externalization, self-divestment, pouring outward of inward spirit",
  },
  {
    head: "Vergeistigung",
    pos: "noun",
    gloss: "spiritualization, sublimation of material or sensory life into spirit",
  },
  {
    head: "Unerträglichkeit",
    pos: "noun",
    gloss: "unbearability, intolerable extremity",
  },
  // Waves 7–8 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft, Ch. II §§ 4–9)
  {
    head: "Idealtypus",
    pos: "noun",
    gloss: "ideal type: Max Weber’s heuristic conceptual construct formed by one-sidedly accentuating rational or historical traits to compare against concrete social reality",
  },
  {
    head: "idealtypisch",
    pos: "adjective",
    gloss: "ideal-typical, constructed as or pertaining to a Weberian Idealtypus",
  },
  {
    head: "Rationalisierung",
    pos: "noun",
    gloss: "rationalization: in Max Weber and Freyer, the modern historical process of disenchantment and systematic calculation across economy, administration, and conduct",
  },
  {
    head: "Wertfreiheit",
    pos: "noun",
    gloss: "value-freedom: Max Weber’s methodological postulate separating empirical social science from normative value-judgments (critiqued by Freyer in Ch. II § 9)",
  },
  {
    head: "wertmäßig",
    pos: "adjective",
    gloss: "value-related, in terms of values or evaluative criteria",
  },
  {
    head: "Wesenwille",
    pos: "noun",
    gloss: "essential will / natural will: Ferdinand Tönnies’s foundational concept for the organic, affective will grounding Gemeinschaft (contrasted with Kürwille)",
  },
  {
    head: "Troeltsch",
    pos: "noun",
    gloss: "Ernst Troeltsch (1865–1923), German Protestant theologian, philosopher of history, and sociologist of religion closely linked with Max Weber",
  },
  {
    head: "Windelband",
    pos: "noun",
    gloss: "Wilhelm Windelband (1848–1915), Neo-Kantian founder of the Baden school who distinguished nomothetic natural sciences from idiographic historical sciences",
  },
  {
    head: "geschichtswissenschaftlich",
    pos: "adjective",
    gloss: "pertaining to historical science or historiography",
  },
  {
    head: "kulturwissenschaftlich",
    pos: "adjective",
    gloss: "pertaining to the cultural sciences (Kulturwissenschaften)",
  },
  {
    head: "Bildungsprinzip",
    pos: "noun",
    gloss: "formative principle, structural principle governing concept formation or historical development",
  },
  {
    head: "Gesetzesbegriff",
    pos: "noun",
    gloss: "law-concept, generalizing nomothetic concept formulating universal regularities (contrasted with Individualbegriff)",
  },
  {
    head: "Individualbegriff",
    pos: "noun",
    gloss: "individual concept, idiographic historical concept capturing a unique configuration (Windelband-Rickert methodology)",
  },
  {
    head: "Geschichtsbild",
    pos: "noun",
    gloss: "picture or conception of history",
  },
  {
    head: "formallogisch",
    pos: "adjective",
    gloss: "formal-logical, adhering purely to abstract formal logic apart from historical content",
  },
  {
    head: "Totalität",
    pos: "noun",
    gloss: "totality, concrete historical whole (key dialectical category in Hegel, Marx, and Freyer)",
  },
  {
    head: "Typologie",
    pos: "noun",
    gloss: "typology, systematic classification of social or historical types",
  },
  {
    head: "Gemeinschaftserlebnis",
    pos: "noun",
    gloss: "experience of community, lived inner sense of communal belonging (Alfred Vierkandt)",
  },
  {
    head: "Kulturleben",
    pos: "noun",
    gloss: "cultural life, the concrete totality of cultural creation",
  },
  {
    head: "Gesamtform",
    pos: "noun",
    gloss: "overall form, encompassing structural configuration",
  },
  {
    head: "Willensform",
    pos: "noun",
    gloss: "form of will, structured mode of human willing (Tönnies’s Wesenwille and Kürwille)",
  },
  {
    head: "Universalwissenschaft",
    pos: "noun",
    gloss: "universal science, overarching science claiming to unify all domains of social or historical knowledge",
  },
  {
    head: "Wissenschaftsgeschichte",
    pos: "noun",
    gloss: "history of science or scholarship",
  },
  {
    head: "Handlungsform",
    pos: "noun",
    gloss: "form of action, structured pattern of social conduct",
  },
  {
    head: "Existenzweise",
    pos: "noun",
    gloss: "mode of existence, concrete way of being in historical reality",
  },
  {
    head: "gegenstandsgerecht",
    pos: "adjective",
    gloss: "true to the subject matter, methodologically adequate to its object",
  },
  {
    head: "wesensmäßig",
    pos: "adjective",
    gloss: "essential, pertaining to inner essence or nature",
  },
  {
    head: "zeitentrückt",
    pos: "adjective",
    gloss: "removed from time, timeless, abstracted from historical flux",
  },
  {
    head: "Gegenwartswissenschaft",
    pos: "noun",
    gloss: "science of the present, Freyer’s characterization of sociology as anchored in contemporary historical reality",
  },
  {
    head: "Gesellschaftsgestaltung",
    pos: "noun",
    gloss: "shaping or formation of society",
  },
  {
    head: "Kulturwirklichkeit",
    pos: "noun",
    gloss: "cultural reality, historically concrete world of culture",
  },
  {
    head: "Geschichtsbetrachtung",
    pos: "noun",
    gloss: "historical contemplation, way of viewing history",
  },
  {
    head: "Generalisation",
    pos: "noun",
    gloss: "generalization, abstraction from individual cases to universal concepts",
  },
  {
    head: "Kulturwertung",
    pos: "noun",
    gloss: "cultural valuation, evaluative reference to prevailing cultural values (Rickert and Max Weber)",
  },
  {
    head: "Grundintention",
    pos: "noun",
    gloss: "fundamental intention, guiding cognitive aim of a thinker or discipline",
  },
  {
    head: "Ordnungsprinzip",
    pos: "noun",
    gloss: "ordering principle, organizing criterion of a conceptual system",
  },
  {
    head: "Religionssoziologie",
    pos: "noun",
    gloss: "sociology of religion (notably Max Weber’s comparative studies of world religions and economic ethics)",
  },
  {
    head: "Begriffspaar",
    pos: "noun",
    gloss: "conceptual pair, antithetical dyad (such as Tönnies’s Gemeinschaft and Gesellschaft)",
  },
  {
    head: "Übereinstimmungswille",
    pos: "noun",
    gloss: "will to concord or agreement, shared communal consensus-will",
  },
  {
    head: "Herrschaftsgefüge",
    pos: "noun",
    gloss: "structure of domination or rule, concrete institutional fabric of authority",
  },
  {
    head: "Klassenbegriff",
    pos: "noun",
    gloss: "concept of class (both logical class-concept and sociological social class)",
  },
  {
    head: "Lebensbezug",
    pos: "noun",
    gloss: "relation to life, existential embeddedness of thought in lived reality",
  },
  {
    head: "Richtigkeitstypus",
    pos: "noun",
    gloss: "type of objective correctness or rationality (Max Weber’s benchmark of rationally optimal action)",
  },
  {
    head: "zweckrational",
    pos: "adjective",
    gloss: "instrumentally rational, oriented by deliberate calculation of means and ends (Max Weber)",
  },
  {
    head: "Zurechnung",
    pos: "noun",
    gloss: "causal imputation or attribution (Max Weber’s method for assessing historical causation)",
  },
  {
    head: "Wertsetzung",
    pos: "noun",
    gloss: "positing of values, normative act of establishing values",
  },
  {
    head: "Wertentscheidung",
    pos: "noun",
    gloss: "value decision, existential commitment beyond purely empirical proof",
  },
  {
    head: "Tatsachenurteil",
    pos: "noun",
    gloss: "judgment of fact, empirical assertion (contrasted with Werturteil)",
  },
  {
    head: "Gesellschaftsphänomen",
    pos: "noun",
    gloss: "social phenomenon",
  },
  {
    head: "Strukturprinzip",
    pos: "noun",
    gloss: "structural principle",
  },
  {
    head: "Kulturwert",
    pos: "noun",
    gloss: "cultural value (Rickert and Weber’s criterion of historical relevance)",
  },
  {
    head: "Herrschaftsform",
    pos: "noun",
    gloss: "form of domination or political rule",
  },
  {
    head: "sozialpsychologisch",
    pos: "adjective",
    gloss: "social-psychological",
  },
  {
    head: "sozialpsychisch",
    pos: "adjective",
    gloss: "socio-psychic, pertaining to collective psychic bonds",
  },
  {
    head: "Gemeinschaftsverhältnis",
    pos: "noun",
    gloss: "communal relationship, bond of Gemeinschaft",
  },
  {
    head: "Willensgehalt",
    pos: "noun",
    gloss: "volitional content, substance of will embedded in a social formation",
  },
  {
    head: "Willensrichtung",
    pos: "noun",
    gloss: "direction of will, guiding volitional orientation",
  },
  {
    head: "tatsachenmäßig",
    pos: "adjective",
    gloss: "factual, grounded in empirical facts",
  },
  {
    head: "Generalisierbarkeit",
    pos: "noun",
    gloss: "generalizability, capacity to be abstracted into universal laws",
  },
  {
    head: "Begriffsinhalt",
    pos: "noun",
    gloss: "conceptual content, intension of a concept",
  },
  {
    head: "Lebensordnung",
    pos: "noun",
    gloss: "order of life, overarching institutional and ethical pattern of living",
  },
  {
    head: "Gesellschaftsleben",
    pos: "noun",
    gloss: "social life",
  },
  {
    head: "Allgemeinbegriff",
    pos: "noun",
    gloss: "general concept, universal class-concept",
  },
  {
    head: "Grundanschauung",
    pos: "noun",
    gloss: "fundamental view, basic worldview or intuition",
  },
  {
    head: "sozialwissenschaftlich",
    pos: "adjective",
    gloss: "social-scientific",
  },
  {
    head: "empiristisch",
    pos: "adjective",
    gloss: "empiricist, relying solely on sense-experience and induction",
  },
  {
    head: "Doppelseitigkeit",
    pos: "noun",
    gloss: "two-sidedness, dual aspect",
  },
  {
    head: "Existenzgrund",
    pos: "noun",
    gloss: "ground of existence",
  },
  {
    head: "Begriffsgebäude",
    pos: "noun",
    gloss: "conceptual edifice, theoretical system",
  },
  {
    head: "menschenbindend",
    pos: "adjective",
    gloss: "binding people together, socially cohesive",
  },
  {
    head: "menschentrennend",
    pos: "adjective",
    gloss: "separating people, socially dividing",
  },
  {
    head: "generalisierend",
    pos: "adjective",
    gloss: "generalizing, seeking universal laws",
  },
  {
    head: "individualisierend",
    pos: "adjective",
    gloss: "individualizing, focusing on singular historical phenomena",
  },
  // Waves 7–8 — Oswald Spengler (Urfragen VI. Seele und Leib, VII. Instinkt, Trieb, Wille)
  {
    head: "Gerichtetsein",
    pos: "noun",
    gloss: "directedness: Spengler’s key temporal category for irreversible organic orientation toward time and destiny",
  },
  {
    head: "Entzweiung",
    pos: "noun",
    gloss: "sundering, primal split (especially the tragic separation of microcosm from macrocosm, and spirit from blood)",
  },
  {
    head: "seelenhaft",
    pos: "adjective",
    gloss: "soullike, imbued with soul-quality and living inwardness",
  },
  {
    head: "Nestbau",
    pos: "noun",
    gloss: "nest-building (Spengler’s stock example of species-instinct operating through the individual animal)",
  },
  {
    head: "sensorisch",
    pos: "adjective",
    gloss: "sensory, pertaining to sense-reception and the animal “shell”",
  },
  {
    head: "Machttrieb",
    pos: "noun",
    gloss: "power-drive, vital impulse to assert oneself and prevail",
  },
  {
    head: "mikrokosmisch",
    pos: "adjective",
    gloss: "microcosmic, pertaining to the freely mobile individual organism set over against the macrocosm",
  },
  {
    head: "sprachgebunden",
    pos: "adjective",
    gloss: "language-bound, tied to articulate words and conceptual thought (stage c–d humanity)",
  },
  {
    head: "Massenseele",
    pos: "noun",
    gloss: "mass-soul / crowd-soul, collective psychic contagion overriding individual traits",
  },
  {
    head: "Durchgeistigung",
    pos: "noun",
    gloss: "intellectualization, permeation of vital drives and feelings by articulate mind/intellect (Spengler’s Geist, contrasted with Seele)",
  },
  {
    head: "pathisch",
    pos: "adjective",
    gloss: "pathic, passively undergoing or suffering impressions (Ludwig Klages’s term, contested by Spengler)",
  },
  {
    head: "Wahlfreiheit",
    pos: "noun",
    gloss: "freedom of choice, the animal microcosm’s capacity to choose responses rather than react mechanically",
  },
  {
    head: "Sichfühlen",
    pos: "noun",
    gloss: "feeling oneself, Spengler’s definition of primordial soul-awareness",
  },
  {
    head: "gattungsmäßig",
    pos: "adjective",
    gloss: "pertaining to the species (Gattung), collective or species-typical rather than individual",
  },
  {
    head: "Experimentator",
    pos: "noun",
    gloss: "experimenter, laboratory scientist (contrasted disparagingly by Spengler with the true observer of wild life)",
  },
  {
    head: "Zweckdenken",
    pos: "noun",
    gloss: "purposive thinking, language-bound calculation of means and ends (contrasted with instinctive Triebziel)",
  },
  {
    head: "Vorwirken",
    pos: "noun",
    gloss: "fore-effect, anticipatory working of future destiny within present streaming life (paired with Nachwirken)",
  },
  {
    head: "Erberfahrung",
    pos: "noun",
    gloss: "inherited experience, species-wide experiential sureness embedded in instinct",
  },
  {
    head: "Gattungsinstinkt",
    pos: "noun",
    gloss: "species-instinct (or genus-instinct when paired with Artinstinkt): species-level instinctive pattern of understanding and action",
  },
  {
    head: "Instinktleben",
    pos: "noun",
    gloss: "instinct-life, the life of organic instincts",
  },
  {
    head: "Artinstinkt",
    pos: "noun",
    gloss: "species-instinct",
  },
  {
    head: "zweckbewußt",
    pos: "adjective",
    gloss: "purpose-conscious, acting from a deliberately conceived aim",
  },
  {
    head: "Willenstrieb",
    pos: "noun",
    gloss: "will-drive, directed vital urge prior to intellectual calculation",
  },
  {
    head: "Triebgefühl",
    pos: "noun",
    gloss: "drive-feeling, inner felt pressure of an active instinct",
  },
  {
    head: "Sichdurchsetzen",
    pos: "noun",
    gloss: "self-assertion, prevailing in the struggle of life",
  },
  {
    head: "Lebensdrang",
    pos: "noun",
    gloss: "life-urge, elemental vital impulsion",
  },
  {
    head: "Getriebensein",
    pos: "noun",
    gloss: "being driven, state of passive compulsion by drives (Klages)",
  },
  {
    head: "Ahnenreihe",
    pos: "noun",
    gloss: "ancestral series, phylogenetic lineage (Haeckel’s biogenetic law, critiqued via Uexküll and Baer)",
  },
  {
    head: "Instinkturteil",
    pos: "noun",
    gloss: "instinct-judgment, immediate wordless judgment of the active human being (contrasted with Begriffsurteil)",
  },
  {
    head: "Vorahnen",
    pos: "noun",
    gloss: "foreboding, presentiment of what has not yet occurred (also pl. forebears)",
  },
  {
    head: "Weltrhythmus",
    pos: "noun",
    gloss: "world-rhythm, cosmic periodicity governing organic life",
  },
  {
    head: "raumfremd",
    pos: "adjective",
    gloss: "alien to space, non-spatial (Spengler’s attribute of pure soul and lived time)",
  },
  {
    head: "Pflanzenleben",
    pos: "noun",
    gloss: "plant life, vegetative existence bound mechanically to its environment",
  },
  {
    head: "Tierseele",
    pos: "noun",
    gloss: "animal soul",
  },
  {
    head: "Seelenart",
    pos: "noun",
    gloss: "soul-kind, distinctive historical or biological type of soul",
  },
  {
    head: "Ortssinn",
    pos: "noun",
    gloss: "sense of place, spatial homing instinct",
  },
  {
    head: "Gesamtseele",
    pos: "noun",
    gloss: "collective soul, shared soul across generations of a people or Culture",
  },
  {
    head: "Lebenstendenz",
    pos: "noun",
    gloss: "life-tendency, directed vital striving of a species or organism",
  },
  {
    head: "Zeitbewußtsein",
    pos: "noun",
    gloss: "consciousness of time, reflective awareness of past and future",
  },
  {
    head: "Leidenmüssen",
    pos: "noun",
    gloss: "having to suffer, inescapable passive exposure to stronger powers",
  },
  {
    head: "instinktlos",
    pos: "adjective",
    gloss: "instinctless, stripped of instinctive sureness",
  },
  {
    head: "dünnblütig",
    pos: "adjective",
    gloss: "thin-blooded, bloodlessly intellectual, lacking vital force",
  },
  {
    head: "zielvoll",
    pos: "adjective",
    gloss: "goal-directed, purposeful in organic orientation",
  },
  {
    head: "wahlfrei",
    pos: "adjective",
    gloss: "having freedom of choice, capable of voluntary decision",
  },
  {
    head: "zeitfremd",
    pos: "adjective",
    gloss: "alien to time, timeless, purely spatial or mechanical",
  },
  {
    head: "kurzlebend",
    pos: "adjective",
    gloss: "short-lived, ephemeral",
  },
  {
    head: "Niewieder",
    pos: "noun",
    gloss: "the Nevermore, poignant awareness of irreversibly lost past",
  },
  {
    head: "Individuation",
    pos: "noun",
    gloss: "individuation, emergence of distinct individual microcosms from the species-stream",
  },
  {
    head: "Frühkultur",
    pos: "noun",
    gloss: "early Culture, formative springtime phase of a high Culture",
  },
  {
    head: "Allrhythmus",
    pos: "noun",
    gloss: "cosmic rhythm, beat of the All",
  },
  {
    head: "beziehungsgebend",
    pos: "adjective",
    gloss: "relation-giving, establishing living relatedness",
  },
  {
    head: "Körperkraft",
    pos: "noun",
    gloss: "bodily strength, physical force",
  },
  {
    head: "Bewegungsorgan",
    pos: "noun",
    gloss: "organ of movement, motor organ belonging to the animal core",
  },
  {
    head: "Tierleib",
    pos: "noun",
    gloss: "animal body",
  },
  {
    head: "Weltsehnsucht",
    pos: "noun",
    gloss: "world-longing, primal yearning of the soul toward cosmic unity",
  },
  {
    head: "Pflanzenseele",
    pos: "noun",
    gloss: "plant-soul",
  },
  {
    head: "Seelenbild",
    pos: "noun",
    gloss: "image of the soul",
  },
  {
    head: "Gesamtleben",
    pos: "noun",
    gloss: "collective life, totality of living existence",
  },
  // High-frequency general literary & philosophical vocabulary across Waves 1–8
  {
    head: "Wesenheit",
    pos: "noun",
    gloss: "essence, essential being, entity",
  },
  {
    head: "ungeistig",
    pos: "adjective",
    gloss: "unspiritual, devoid of spirit or intellect",
  },
  {
    head: "mitschleppen",
    pos: "verb",
    gloss: "to drag along, carry along as dead weight",
  },
  {
    head: "vollgültig",
    pos: "adjective",
    gloss: "fully valid, full-fledged, of full worth",
  },
  {
    head: "zurückfinden",
    pos: "verb",
    gloss: "to find one’s way back",
  },
  {
    head: "hineinwachsen",
    pos: "verb",
    gloss: "to grow into",
  },
  {
    head: "Grundzug",
    pos: "noun",
    gloss: "basic trait, fundamental feature",
  },
  {
    head: "hinzielen",
    pos: "verb",
    gloss: "to aim at, point toward",
  },
  {
    head: "nachrücken",
    pos: "verb",
    gloss: "to move up behind, follow on in succession",
  },
  {
    head: "ahmen",
    pos: "verb",
    gloss: "to imitate, emulate (archaic/literary simplex of nachahmen)",
  },
  {
    head: "Vorform",
    pos: "noun",
    gloss: "precursor form, preliminary stage of a later form",
  },
  {
    head: "Lieblichkeit",
    pos: "noun",
    gloss: "loveliness, charm, sweetness",
  },
  {
    head: "Insignien",
    pos: "noun",
    gloss: "insignia, emblems of sovereign office and rank",
  },
  {
    head: "vielgewandt",
    pos: "adjective",
    gloss: "versatile, resourceful, many-turned (echoing Homeric polytropos)",
  },
  {
    head: "unverständig",
    pos: "adjective",
    gloss: "uncomprehending, lacking discernment",
  },
  {
    head: "Ästhetiker",
    pos: "noun",
    gloss: "aesthetician, theorist of art and beauty",
  },
  {
    head: "unansehnlich",
    pos: "adjective",
    gloss: "unimposing, plain, inconspicuous",
  },
  {
    head: "nachschaffen",
    pos: "verb",
    gloss: "to re-create, reproduce creatively after a model",
  },
  {
    head: "volkswirtschaftlich",
    pos: "adjective",
    gloss: "pertaining to national or political economy",
  },
  {
    head: "naherücken",
    pos: "verb",
    gloss: "to draw close, move near",
  },
  {
    head: "Urform",
    pos: "noun",
    gloss: "primordial form, archetype",
  },
  {
    head: "zweckvoll",
    pos: "adjective",
    gloss: "purposeful, well-adapted to an end",
  },
  {
    head: "verquicken",
    pos: "verb",
    gloss: "to amalgamate, intertwine, blend together",
  },
  {
    head: "ureigen",
    pos: "adjective",
    gloss: "most deeply one’s own, intrinsically native",
  },
  {
    head: "gegensätzlich",
    pos: "adjective",
    gloss: "antithetical, opposed, contrasting",
  },
  {
    head: "zuteil",
    pos: "adverb",
    gloss: "allotted, bestowed (in zuteil werden: to fall to one’s lot)",
  },
  {
    head: "schicksalsmäßig",
    pos: "adjective",
    gloss: "fateful, ordained by destiny",
  },
  {
    head: "hinübergreifen",
    pos: "verb",
    gloss: "to reach across, extend over into another domain",
  },
  {
    head: "Erreichbarkeit",
    pos: "noun",
    gloss: "attainability, reachability",
  },
  {
    head: "Lieblingsvorstellung",
    pos: "noun",
    gloss: "favorite notion, pet idea",
  },
  {
    head: "hinstreben",
    pos: "verb",
    gloss: "to strive toward, tend toward",
  },
  {
    head: "Weltalter",
    pos: "noun",
    gloss: "world-age, great historical epoch",
  },
  {
    head: "leichthin",
    pos: "adverb",
    gloss: "lightly, casually, effortlessly",
  },
  {
    head: "vorbeisehen",
    pos: "verb",
    gloss: "to look past, overlook",
  },
  {
    head: "Unvollkommenheit",
    pos: "noun",
    gloss: "imperfection, incompleteness",
  },
  {
    head: "Lebenserscheinung",
    pos: "noun",
    gloss: "phenomenon of life",
  },
  {
    head: "Kulturform",
    pos: "noun",
    gloss: "cultural form",
  },
  {
    head: "Urtrieb",
    pos: "noun",
    gloss: "primal drive, primordial instinct",
  },
  {
    head: "Fischerdorf",
    pos: "noun",
    gloss: "fishing village",
  },
  {
    head: "Blickpunkt",
    pos: "noun",
    gloss: "viewpoint, focal point of perspective",
  },
  {
    head: "hinuntertreiben",
    pos: "verb",
    gloss: "to drive down, force downward",
  },
  {
    head: "Betrachtende",
    pos: "noun",
    gloss: "the beholder, observer, contemplator",
  },
  {
    head: "vollwertig",
    pos: "adjective",
    gloss: "full-valued, fully worthy, first-rate",
  },
  {
    head: "unausgeglichen",
    pos: "adjective",
    gloss: "unbalanced, unresolved, uneven",
  },
  {
    head: "unschwer",
    pos: "adjective",
    gloss: "without difficulty, easily",
  },
  {
    head: "heranbrausend",
    pos: "adjective",
    gloss: "roaring onward, surging forward",
  },
  {
    head: "Surrogat",
    pos: "noun",
    gloss: "surrogate, artificial substitute",
  },
  // Wave 9 — Moeller van den Bruck (Monumentalität, Berlin, Das dritte Reich VIII)
  {
    head: "Schinkel",
    pos: "noun",
    gloss: "Karl Friedrich Schinkel (1781–1841), chief Prussian neoclassical architect and painter whose Neue Wache, Schauspielhaus, and Altes Museum gave Berlin its classical face",
  },
  {
    head: "Schadow",
    pos: "noun",
    gloss: "Johann Gottfried Schadow (1764–1850), Prussian neoclassical sculptor (Quadriga on the Brandenburg Gate, Princesses Luise and Friederike, busts of Kant and Gilly)",
  },
  {
    head: "Kleist",
    pos: "noun",
    gloss: "Heinrich von Kleist (1777–1811), Prussian dramatist and novella writer (Penthesilea, Prinz Friedrich von Homburg, Michael Kohlhaas), Moeller’s supreme literary voice of Prussia",
  },
  {
    head: "Klassizist",
    pos: "noun",
    gloss: "classicist, architect or artist working in the neoclassical idiom",
  },
  {
    head: "Eklektiker",
    pos: "noun",
    gloss: "eclectic, artist or thinker borrowing surface motifs across historical styles without organic necessity",
  },
  {
    head: "Gillystil",
    pos: "noun",
    gloss: "Gilly style, the austere early Berlin classicism inaugurated by Friedrich Gilly",
  },
  {
    head: "Schauspielhaus",
    pos: "noun",
    gloss: "playhouse, specifically Schinkel’s neoclassical Royal Playhouse on Berlin’s Gendarmenmarkt (1818–1821)",
  },
  {
    head: "Nutzbau",
    pos: "noun",
    gloss: "utilitarian building, functional civic or industrial architecture stripped of decorative pretext",
  },
  {
    head: "Architekturstil",
    pos: "noun",
    gloss: "architectural style",
  },
  {
    head: "Idealität",
    pos: "noun",
    gloss: "ideality, spiritual elevation toward timeless form",
  },
  {
    head: "Stämmigkeit",
    pos: "noun",
    gloss: "sturdiness, stocky rooted strength",
  },
  {
    head: "Schönheitssinn",
    pos: "noun",
    gloss: "sense of beauty, aesthetic discernment",
  },
  {
    head: "pompejanisch",
    pos: "adjective",
    gloss: "Pompeian, pertaining to the ancient wall-painting and decorative styles uncovered at Pompeii",
  },
  {
    head: "arkadisch",
    pos: "adjective",
    gloss: "Arcadian, evocatively pastoral or classical-idyllic",
  },
  {
    head: "Urpoesie",
    pos: "noun",
    gloss: "primordial poetry, archaic mythic song arising before learned literary convention (Hamann, Herder, Kleist)",
  },
  {
    head: "Wurzelung",
    pos: "noun",
    gloss: "rootedness, historical grounding in native soil and tradition",
  },
  {
    head: "bismarcksch",
    pos: "adjective",
    gloss: "Bismarckian, pertaining to Otto von Bismarck’s Second Reich (1871–1918) and statecraft",
  },
  {
    head: "Wertungsgemeinschaft",
    pos: "noun",
    gloss: "community of valuation: Moeller’s definition of a nation united by shared historical and spiritual values",
  },
  {
    head: "Wertungsbewußtsein",
    pos: "noun",
    gloss: "consciousness of valuation, a people’s awareness of its distinctive spiritual values and historical rank",
  },
  {
    head: "Selbstauffassung",
    pos: "noun",
    gloss: "self-conception, a nation’s or epoch’s understanding of its own essence",
  },
  {
    head: "föderalistisch",
    pos: "adjective",
    gloss: "federalist, affirming regional and tribal autonomy within a wider Reich",
  },
  {
    head: "Reichsrecht",
    pos: "noun",
    gloss: "imperial law, constitutional law of the Reich",
  },
  {
    head: "Partikularismus",
    pos: "noun",
    gloss: "particularism, German regional and dynastic separatism resisting national unity",
  },
  {
    head: "Nationwerdung",
    pos: "noun",
    gloss: "becoming a nation, the historical forging of a people into a self-conscious political nation",
  },
  {
    head: "Friedensgedanke",
    pos: "noun",
    gloss: "idea of peace (in Moeller, contrasted between abstract pacifism and an order won through strength)",
  },
  {
    head: "Lakaiengeist",
    pos: "noun",
    gloss: "lackey spirit, servile political obsequiousness",
  },
  {
    head: "Großmachtstellung",
    pos: "noun",
    gloss: "great-power status, position as a sovereign European great power",
  },
  {
    head: "erhaltenswert",
    pos: "adjective",
    gloss: "worth preserving (central to Moeller’s definition of conservatism as creating things worth preserving)",
  },
  {
    head: "Welfe",
    pos: "noun",
    gloss: "Guelph (Welf), member of the medieval German anti-imperial party paired with the Hohenstaufen Ghibellines",
  },
  {
    head: "Metope",
    pos: "noun",
    gloss: "metope, rectangular architectural panel between triglyphs in a Doric frieze",
  },
  {
    head: "Oikos",
    pos: "noun",
    gloss: "oikos, ancient Greek household and self-contained family economy",
  },
  // Wave 9 — Ernst Jünger (Das abenteuerliche Herz, 1. Fassung, Part III)
  {
    head: "Stendhal",
    pos: "noun",
    gloss: "Stendhal (Marie-Henri Beyle, 1783–1842), French novelist of psychological lucidity and energy admired by Jünger (La Chartreuse de Parme)",
  },
  {
    head: "Loligo",
    pos: "noun",
    gloss: "Loligo (specifically Loligo media), small Mediterranean squid studied by Jünger at the Naples Zoological Station for its shifting chromatophores",
  },
  {
    head: "Zeitungsschreiber",
    pos: "noun",
    gloss: "newspaper scribbler, hack journalist",
  },
  {
    head: "Lebensuhr",
    pos: "noun",
    gloss: "clock of life, organic measure of vital duration (echoing the deathwatch beetle’s ticking in dead wood)",
  },
  {
    head: "Wachstumspunkt",
    pos: "noun",
    gloss: "point of growth, vital germinating center",
  },
  {
    head: "Rangunterschied",
    pos: "noun",
    gloss: "difference of rank, qualitative hierarchy",
  },
  {
    head: "Strandlinie",
    pos: "noun",
    gloss: "shoreline, tideline where sea life washes up",
  },
  {
    head: "Schmerzlosigkeit",
    pos: "noun",
    gloss: "painlessness, insensibility to pain",
  },
  {
    head: "Unbarmherzigkeit",
    pos: "noun",
    gloss: "mercilessness, pitiless severity",
  },
  {
    head: "Schulterwehr",
    pos: "noun",
    gloss: "traverse / epaulement, protective earthen shoulder-wall shielding a trench against enfilading fire",
  },
  {
    head: "Gefühlswert",
    pos: "noun",
    gloss: "emotional value, affective resonance of an experience",
  },
  {
    head: "Fischzug",
    pos: "noun",
    gloss: "catch of fish, haul drawn from the depths (used figuratively for poetic or spiritual discovery)",
  },
  {
    head: "Bildfläche",
    pos: "noun",
    gloss: "picture plane, field of vision, scene of appearance",
  },
  {
    head: "Eihaut",
    pos: "noun",
    gloss: "egg membrane, thin enclosing skin stretched by an emerging life-form",
  },
  {
    head: "Flutung",
    pos: "noun",
    gloss: "flooding, surging high tide of elemental vitality",
  },
  {
    head: "Uradel",
    pos: "noun",
    gloss: "ancient nobility, immemorial aristocracy",
  },
  {
    head: "Mazarin",
    pos: "noun",
    gloss: "Cardinal Jules Mazarin (1602–1661), French chief minister cited in Condé’s cold battlefield quip after Freiburg",
  },
  // Wave 9 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft, Ch. III §§ 1–3)
  {
    head: "Strukturgehalt",
    pos: "noun",
    gloss: "structural content, underlying social structure abstracted from raw chronological events",
  },
  {
    head: "Wortbedeutung",
    pos: "noun",
    gloss: "word meaning, pre-scientific semantic range of a term in natural language",
  },
  {
    head: "Logismus",
    pos: "noun",
    gloss: "logism, over-logical systematization reducing real historical dialectic to pure conceptual logic (Freyer’s critique of Hegel)",
  },
  {
    head: "Begriffsgefüge",
    pos: "noun",
    gloss: "conceptual structure, interlocking fabric of a discipline’s core concepts",
  },
  {
    head: "Sozialmotiv",
    pos: "noun",
    gloss: "social motif, recurrent formative principle operating within social structures",
  },
  {
    head: "Grundform",
    pos: "noun",
    gloss: "basic form, fundamental structural type of social life",
  },
  {
    head: "Entwicklungsstufe",
    pos: "noun",
    gloss: "stage of development, successive historical epoch in a real-dialectical sequence",
  },
  {
    head: "Gesellschaftszustand",
    pos: "noun",
    gloss: "state or condition of society, concrete historical configuration of a society",
  },
  {
    head: "Verwirklichungsfall",
    pos: "noun",
    gloss: "case of realization, concrete historical instance embodying a structural type",
  },
  {
    head: "vorlagern",
    pos: "verb",
    gloss: "to lie ahead of or precede temporally/structurally (e.g., Gemeinschaft preceding Gesellschaft)",
  },
  {
    head: "Gesamtzustand",
    pos: "noun",
    gloss: "total condition, overall social state of an epoch",
  },
  {
    head: "Stufenwert",
    pos: "noun",
    gloss: "stage-value: Freyer’s category for a social principle’s place as a successive historical epoch (paired with Schichtenwert)",
  },
  {
    head: "Schichtenwert",
    pos: "noun",
    gloss: "layer-value: Freyer’s category for a social principle’s enduring presence as a structural stratum within every historical present (paired with Stufenwert)",
  },
  {
    head: "Sozialkörper",
    pos: "noun",
    gloss: "social body, concrete collective social organism or historical society",
  },
  {
    head: "Vergemeinschaftung",
    pos: "noun",
    gloss: "communalization, process of forming an organic community (Gemeinschaft)",
  },
  {
    head: "Bildungsmotiv",
    pos: "noun",
    gloss: "formative motif, structural principle shaping a social body",
  },
  {
    head: "Gesellschaftsgebilde",
    pos: "noun",
    gloss: "societal formation, concrete social structure",
  },
  {
    head: "Strukturgerüst",
    pos: "noun",
    gloss: "structural framework, skeletal architecture of a social epoch or process",
  },
  {
    head: "Hauptkategorie",
    pos: "noun",
    gloss: "principal category, main structural concept of the sociological system",
  },
  {
    head: "Gesamtsituation",
    pos: "noun",
    gloss: "total situation, concrete overarching historical conjuncture",
  },
  {
    head: "klassenmäßig",
    pos: "adjective",
    gloss: "class-based, structured along social class divisions",
  },
  {
    head: "Gestaltungsmotiv",
    pos: "noun",
    gloss: "shaping motif, formative structural principle of social life",
  },
  {
    head: "vorwissenschaftlich",
    pos: "adjective",
    gloss: "pre-scientific, belonging to everyday usage prior to systematic conceptualization",
  },
  {
    head: "Herrschaftsspannung",
    pos: "noun",
    gloss: "tension of domination: Freyer’s defining essence of Gesellschaft as a dialectical unity held together by rule between heterogeneous subgroups",
  },
  {
    head: "Herrschaftsbeziehung",
    pos: "noun",
    gloss: "relation of domination or rule binding unequal subgroups into a societal whole",
  },
  {
    head: "Zweckverband",
    pos: "noun",
    gloss: "purposive association, functional body organized for a specific collective purpose",
  },
  {
    head: "Auseinanderhervorgehen",
    pos: "noun",
    gloss: "emerging out of one another, dialectical generation of one historical stage from its predecessor",
  },
  {
    head: "realiter",
    pos: "adverb",
    gloss: "in reality, actually and historically (Latin, contrasted with purely logical or conceptual sequence)",
  },
  // Wave 9 — Oswald Spengler (Urfragen VIII. Pflanze und Tier)
  {
    head: "Pflanzendecke",
    pos: "noun",
    gloss: "plant cover, the continuous vegetative mantle clothing the earth’s crust",
  },
  {
    head: "Erbseele",
    pos: "noun",
    gloss: "hereditary soul, inborn soul-character transmitted across the stream of generations",
  },
  {
    head: "Lebensgestaltung",
    pos: "noun",
    gloss: "shaping or formation of life, organic self-forming tendency across plant and animal realms",
  },
  {
    head: "Erdperiode",
    pos: "noun",
    gloss: "geological period, epoch of earth history punctuated by planetary catastrophes",
  },
  {
    head: "Landtier",
    pos: "noun",
    gloss: "land animal, terrestrial animal freed from aquatic immersion",
  },
  {
    head: "erdgebunden",
    pos: "adjective",
    gloss: "earth-bound, rooted to the soil (Spengler’s defining trait of plant existence)",
  },
  {
    head: "Tierleben",
    pos: "noun",
    gloss: "animal life, freely mobile microcosmic existence",
  },
  {
    head: "Kreislauforgan",
    pos: "noun",
    gloss: "organ of circulation (nutrition, blood, reproduction), belonging to the vegetative core",
  },
  {
    head: "Tierheer",
    pos: "noun",
    gloss: "animal host, teeming swarms of freely mobile life roaming above the plant mantle",
  },
  {
    head: "unorganisch",
    pos: "adjective",
    gloss: "inorganic, non-living (older variant of anorganisch)",
  },
  {
    head: "Bewegungsgliederung",
    pos: "noun",
    gloss: "articulation of movement, structural limb-organization enabling locomotion",
  },
  {
    head: "Verstoßung",
    pos: "noun",
    gloss: "expulsion, banishment (Spengler’s image for the microcosm’s separation from cosmic unity in the All)",
  },
  {
    head: "Gestaltungstrieb",
    pos: "noun",
    gloss: "formative drive, inner organic impulse generating living form and outward expression",
  },
  {
    head: "Gegenwelt",
    pos: "noun",
    gloss: "counter-world, the outer macrocosm and landscape confronting the individual soul",
  },
  {
    head: "Unform",
    pos: "noun",
    gloss: "formlessness, non-form (inorganic rock or unshaped mass contrasted with living Form)",
  },
  {
    head: "Monere",
    pos: "noun",
    gloss: "moneran, primitive unicellular organism (Haeckel’s Monera, sitting on the borderline between plant and animal)",
  },
  // Wave 10 — Moeller van den Bruck (Der preußische Stil XII–XIV: Idylle, Deutschland, Das preußische Schicksal)
  {
    head: "Schinkelschule",
    pos: "noun",
    gloss: "the Schinkel school: the generation of Berlin architects trained under Karl Friedrich Schinkel (Stüler, Strack, Persius, Hesse)",
  },
  {
    head: "Entpreußung",
    pos: "noun",
    gloss: "de-Prussianization: in Moeller, the Wilhelmine and Gründerzeit abandonment of austere Prussian style and discipline",
  },
  {
    head: "Preußenkunst",
    pos: "noun",
    gloss: "Prussian art, specifically the austere neoclassical and idyll-landscape art of Gilly and Schinkel",
  },
  {
    head: "Gründerjahr",
    pos: "noun",
    gloss: "Founders’ Year (usually plural Gründerjahre): the speculative boom years following German unification in 1871",
  },
  {
    head: "Motivkunst",
    pos: "noun",
    gloss: "motif-art, historicist eclecticism assembling borrowed architectural motifs without an inner structural law",
  },
  {
    head: "Bauaufgabe",
    pos: "noun",
    gloss: "building task, architectural commission",
  },
  {
    head: "Baublock",
    pos: "noun",
    gloss: "city block, unified monumental urban building mass",
  },
  {
    head: "Hallenkirche",
    pos: "noun",
    gloss: "hall church: church whose nave and side aisles are of equal height, characteristic of North German Brick Gothic",
  },
  {
    head: "Bauakademie",
    pos: "noun",
    gloss: "Building Academy (Schinkel’s landmark red-brick Bauakademie in Berlin, 1832–1836)",
  },
  {
    head: "Staatsgesinnung",
    pos: "noun",
    gloss: "civic/state-minded ethos, devotion to the state as ethical duty",
  },
  {
    head: "Miethaus",
    pos: "noun",
    gloss: "apartment house, urban tenement building",
  },
  {
    head: "Bildhauerschule",
    pos: "noun",
    gloss: "school of sculpture (specifically the Berlin neoclassical school around Schadow and Christian Rauch)",
  },
  {
    head: "Frühklassizismus",
    pos: "noun",
    gloss: "early Neoclassicism (late 18th-century transition from Rococo to severe classical form)",
  },
  {
    head: "Reichsgründung",
    pos: "noun",
    gloss: "founding of the German Empire (Bismarck’s creation of the Second Reich in 1871)",
  },
  {
    head: "Kirchenbau",
    pos: "noun",
    gloss: "church architecture, church building",
  },
  {
    head: "Fachwerkbau",
    pos: "noun",
    gloss: "half-timbered construction",
  },
  {
    head: "Kolonisator",
    pos: "noun",
    gloss: "colonizer, settler-builder (in Moeller, the original austere East Elbian Prussian type contrasted with the Gründerzeit parvenu)",
  },
  {
    head: "unpreußisch",
    pos: "adjective",
    gloss: "un-Prussian, alien to Prussian restraint and objectivity",
  },
  {
    head: "bismärckisch",
    pos: "adjective",
    gloss: "Bismarckian, pertaining to Otto von Bismarck’s statecraft and 1871 Reich",
  },
  {
    head: "Hallenbau",
    pos: "noun",
    gloss: "hall building, monumental industrial or civic hall architecture (e.g., Peter Behrens’s factory halls)",
  },
  {
    head: "Raumkunst",
    pos: "noun",
    gloss: "spatial art, architectural mastery of interior and urban space",
  },
  {
    head: "Klitterung",
    pos: "noun",
    gloss: "patchwork, cobbled-together mixture of disparate stylistic elements",
  },
  {
    head: "Rahmung",
    pos: "noun",
    gloss: "framing, architectural surround of windows, doors, or portals",
  },
  {
    head: "Artung",
    pos: "noun",
    gloss: "innate kind, distinctive ethnic or stylistic character",
  },
  {
    head: "branstig",
    pos: "adjective",
    gloss: "scorched, burnt-smelling or dingy burnt-brown (rare regional adjective used by Moeller for Gründerzeit brickwork)",
  },
  {
    head: "Lustick",
    pos: "noun",
    gloss: "merrymaker, little wag or buffoon (Prussian-German adaptation of French loustic)",
  },
  {
    head: "Ostraum",
    pos: "noun",
    gloss: "eastern region, East Elbian German lands (often archaic dative Ostraume)",
  },
  {
    head: "ornamental",
    pos: "adjective",
    gloss: "ornamental, decorative rather than structurally tectonic",
  },
  {
    head: "Genialität",
    pos: "noun",
    gloss: "genius, creative brilliance",
  },
  {
    head: "Formlosigkeit",
    pos: "noun",
    gloss: "formlessness, absence of binding aesthetic or political form",
  },
  {
    head: "nachgeboren",
    pos: "adjective",
    gloss: "later-born, epigonal",
  },
  {
    head: "Gespött",
    pos: "noun",
    gloss: "mockery, laughingstock, object of derision (also archaic Gespötte)",
  },
  {
    head: "korinthisch",
    pos: "adjective",
    gloss: "Corinthian (architectural order of ornate acanthus-leaf capitals)",
  },
  {
    head: "Pergola",
    pos: "noun",
    gloss: "pergola, shaded garden arbor supported by columns",
  },
  {
    head: "Madonna",
    pos: "noun",
    gloss: "Madonna, image of the Virgin Mary",
  },
  // Wave 10 — Ernst Jünger (Das abenteuerliche Herz, 1. Fassung, Part IV: Entries 22–25)
  {
    head: "Maskenschnitzer",
    pos: "noun",
    gloss: "mask-carver (central dream-like figure in Jünger’s Entry 23 who claims every man possesses his own devil)",
  },
  {
    head: "Maskenzug",
    pos: "noun",
    gloss: "procession of masks, masquerade",
  },
  {
    head: "Septembriseur",
    pos: "noun",
    gloss: "Septembriseur: participant in the French Revolution’s September Massacres of 1792 (Jünger’s image for Marquis de Sade’s prose)",
  },
  {
    head: "Bestialismus",
    pos: "noun",
    gloss: "bestialism, coldly cultivated animalistic cruelty",
  },
  {
    head: "Despotie",
    pos: "noun",
    gloss: "despotism, absolute arbitrary dominion",
  },
  {
    head: "Stimmungslage",
    pos: "noun",
    gloss: "mood-state, prevailing affective climate",
  },
  {
    head: "Schuldverhältnis",
    pos: "noun",
    gloss: "relation of guilt or culpability (discussed by Jünger in connection with Viktor von Weizsäcker’s medical anthropology)",
  },
  {
    head: "nervosanguinisch",
    pos: "adjective",
    gloss: "nervo-sanguine, blending high-strung nervous sensibility with hot-blooded vitality",
  },
  {
    head: "Limbus",
    pos: "noun",
    gloss: "Limbo, threshold realm (Jünger’s image for the secret brotherhood sustained by solitary sacrifice)",
  },
  {
    head: "Kultstätte",
    pos: "noun",
    gloss: "cult site, sacred precinct",
  },
  {
    head: "Foliant",
    pos: "noun",
    gloss: "folio volume, heavy oversized book",
  },
  {
    head: "Treffsicherheit",
    pos: "noun",
    gloss: "unerring accuracy, marksmanship of aim or judgment",
  },
  {
    head: "Sturmangriff",
    pos: "noun",
    gloss: "assault, storm attack",
  },
  {
    head: "Luftkampf",
    pos: "noun",
    gloss: "aerial combat, dogfight",
  },
  {
    head: "Straßenbahnpassagier",
    pos: "noun",
    gloss: "streetcar passenger (Jünger’s emblem of the unheroic modern bourgeois commuter)",
  },
  {
    head: "Caféhausspießer",
    pos: "noun",
    gloss: "coffeehouse philistine (Jünger’s counterpart to Flaubert’s Bouvard and Pécuchet)",
  },
  {
    head: "Grundmaß",
    pos: "noun",
    gloss: "fundamental measure, basic proportion or standard",
  },
  {
    head: "Höchstmaß",
    pos: "noun",
    gloss: "maximum degree, highest possible measure",
  },
  {
    head: "nachtwandlerisch",
    pos: "adjective",
    gloss: "somnambulistic, sleepwalking with uncanny certainty",
  },
  {
    head: "zyklopisch",
    pos: "adjective",
    gloss: "Cyclopean, massive and primeval",
  },
  {
    head: "Unbilden",
    pos: "noun",
    gloss: "hardships, harsh rigors (of weather, war, or fate)",
  },
  {
    head: "Heraufkunft",
    pos: "noun",
    gloss: "advent, rising arrival of a historical epoch or force (Nietzschean term)",
  },
  {
    head: "Eindringlichkeit",
    pos: "noun",
    gloss: "insistence, urgent penetrating intensity",
  },
  {
    head: "Peripherie",
    pos: "noun",
    gloss: "periphery, outer circumference of a circle or order",
  },
  {
    head: "Spannholz",
    pos: "noun",
    gloss: "gambrel, wooden spreader bar used by butchers to hang a carcass by the hind legs",
  },
  {
    head: "Stichdegen",
    pos: "noun",
    gloss: "smallsword, thrusting rapier of the 18th-century cavalier",
  },
  {
    head: "Fleischhunger",
    pos: "noun",
    gloss: "carnivorous hunger, ravenous craving for flesh",
  },
  {
    head: "drangeben",
    pos: "verb",
    gloss: "to give up, to sacrifice or surrender something for a higher end",
  },
  {
    head: "herunterreißen",
    pos: "verb",
    gloss: "to tear down, to rip off",
  },
  {
    head: "rückhaltslos",
    pos: "adjective",
    gloss: "unreserved, without holding anything back",
  },
  // Wave 10 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft III §§ 4–6: Gemeinschaft, Dialektik, Stände)
  {
    head: "Schicksalsraum",
    pos: "noun",
    gloss: "space of destiny: in Freyer, the bounded, concrete physical space that binds a Gemeinschaft into an inescapable shared fate",
  },
  {
    head: "Schicksalswelt",
    pos: "noun",
    gloss: "world of destiny: the closed, shared horizon of meanings, language, and fate inhabited by a community",
  },
  {
    head: "Gesellschaftsbau",
    pos: "noun",
    gloss: "social edifice, stratified architectural structure of a society",
  },
  {
    head: "Ehrbegriff",
    pos: "noun",
    gloss: "concept or code of honor (constitutive marker of a Stand / estate in Freyer and Max Weber)",
  },
  {
    head: "Herrschaftssituation",
    pos: "noun",
    gloss: "situation of domination, the concrete historical tension between rulers and ruled that generates society",
  },
  {
    head: "Gemeinschaftsform",
    pos: "noun",
    gloss: "form of community, concrete communal structure (family, neighborhood, kin-group)",
  },
  {
    head: "Gemeinschaftsbegriff",
    pos: "noun",
    gloss: "concept of community (rescued by Freyer from Weimar ideological vagueness as a strict structural category)",
  },
  {
    head: "Gemeinschaftsbildung",
    pos: "noun",
    gloss: "community formation, concrete crystallization of a communal bond",
  },
  {
    head: "Gemeinschaftswelt",
    pos: "noun",
    gloss: "communal world, shared spiritual and practical universe of a Gemeinschaft",
  },
  {
    head: "Gemeinschaftskörper",
    pos: "noun",
    gloss: "communal body, the organically articulated collective whole of a community",
  },
  {
    head: "Gemeinschaftsleben",
    pos: "noun",
    gloss: "communal life",
  },
  {
    head: "Gemeinschaftsgrundlage",
    pos: "noun",
    gloss: "communal foundation, underlying community stratum supporting a larger polity",
  },
  {
    head: "Weltbesitz",
    pos: "noun",
    gloss: "shared possession of a world (in Freyer, the common stock of language, myth, and custom owned in full by every member of a community)",
  },
  {
    head: "Hausgemeinschaft",
    pos: "noun",
    gloss: "household community (Max Weber’s primary communal unit)",
  },
  {
    head: "Nachbarschaftsgemeinschaft",
    pos: "noun",
    gloss: "neighborhood community (Weber’s localized mutual-aid community)",
  },
  {
    head: "Abstammungsgemeinschaft",
    pos: "noun",
    gloss: "community of descent, kinship or blood-lineage group",
  },
  {
    head: "Sprachgemeinschaft",
    pos: "noun",
    gloss: "speech community, linguistic community (Freyer’s archetype of an indivisible communal world)",
  },
  {
    head: "Gesellschaftsteil",
    pos: "noun",
    gloss: "part or segment of society, distinct social stratum or subgroup",
  },
  {
    head: "Gesellschaftsform",
    pos: "noun",
    gloss: "form of society, historical type of societal organization",
  },
  {
    head: "Ständegesellschaft",
    pos: "noun",
    gloss: "estate-based society, stratified society ordered into hereditary or status-bound estates (Stände)",
  },
  {
    head: "Ständekampf",
    pos: "noun",
    gloss: "struggle of the estates, conflict between rival estates within an estate society",
  },
  {
    head: "Einschichtung",
    pos: "noun",
    gloss: "layering-in, structural incorporation of an earlier social principle (such as community) as a stratum inside a larger society",
  },
  {
    head: "einschichten",
    pos: "verb",
    gloss: "to layer in, to embed one social structural principle within another",
  },
  {
    head: "gemeinschaftbildend",
    pos: "adjective",
    gloss: "community-forming, generating communal bonds",
  },
  {
    head: "gesellschaftbildend",
    pos: "adjective",
    gloss: "society-forming, generating stratified societal structures",
  },
  {
    head: "herrschaftlich",
    pos: "adjective",
    gloss: "dominative, structured by rule and subordination (Herrschaft)",
  },
  {
    head: "Herrschaftsgründung",
    pos: "noun",
    gloss: "founding of domination, historical establishment of rule by one group over another",
  },
  {
    head: "Herrschaftsverhältnis",
    pos: "noun",
    gloss: "relation of domination, ruler-subject power relationship",
  },
  {
    head: "Herrschaftsgebilde",
    pos: "noun",
    gloss: "formation of domination, social body held together by political rule",
  },
  {
    head: "Herrschaftsstab",
    pos: "noun",
    gloss: "ruling/administrative staff (Max Weber’s term for the retainers and officials exercising appropriated powers of command)",
  },
  {
    head: "Herrschaftssystem",
    pos: "noun",
    gloss: "system of domination, institutionalized structure of rule",
  },
  {
    head: "Herrenstand",
    pos: "noun",
    gloss: "ruling estate, aristocratic stratum exercising domination",
  },
  {
    head: "Erwerbschance",
    pos: "noun",
    gloss: "economic earning opportunity (Max Weber’s criterion for class situation)",
  },
  {
    head: "Monopolisierung",
    pos: "noun",
    gloss: "monopolization, exclusive closure of offices, goods, or cultural privileges by an estate",
  },
  {
    head: "Appropriation",
    pos: "noun",
    gloss: "appropriation (Max Weber’s technical term for the closure of economic opportunities or powers of command to specific persons or staffs)",
  },
  {
    head: "Objektivation",
    pos: "noun",
    gloss: "objectivation, crystallization of living spirit into autonomous objective cultural works (art, science, law)",
  },
  {
    head: "Individuationsform",
    pos: "noun",
    gloss: "form of individuation, characteristic way an individual stands out within a social structure (e.g., authority in Gemeinschaft)",
  },
  {
    head: "Binnenphänomen",
    pos: "noun",
    gloss: "internal phenomenon, enclave operating inside an overarching alien social order",
  },
  {
    head: "Sonderwelt",
    pos: "noun",
    gloss: "separate/special world, closed cultural or status sphere of a particular estate or circle",
  },
  {
    head: "Sondergebilde",
    pos: "noun",
    gloss: "special/separate formation, self-contained subgroup set apart from its surrounding society",
  },
  {
    head: "Sonderbesitz",
    pos: "noun",
    gloss: "exclusive possession, monopolized spiritual or material privilege of a ruling stratum",
  },
  {
    head: "Besitzstück",
    pos: "noun",
    gloss: "piece of property, specific asset or holding",
  },
  {
    head: "Klassenlage",
    pos: "noun",
    gloss: "class situation (Max Weber’s term for shared economic position in goods and labor markets)",
  },
  {
    head: "Aufstiegsprozess",
    pos: "noun",
    gloss: "process of social ascent, upward mobility into a higher estate",
  },
  {
    head: "Gesamtaufbau",
    pos: "noun",
    gloss: "total architecture, overarching structural composition of a social body",
  },
  {
    head: "Gesamtgebilde",
    pos: "noun",
    gloss: "total formation, encompassing social whole",
  },
  {
    head: "Gesamtstruktur",
    pos: "noun",
    gloss: "total structure, overall configuration of a society",
  },
  {
    head: "Gesamtordnung",
    pos: "noun",
    gloss: "total order, comprehensive social arrangement",
  },
  {
    head: "Teilgebilde",
    pos: "noun",
    gloss: "partial formation, subordinate unit within a larger social structure",
  },
  {
    head: "Teilphänomen",
    pos: "noun",
    gloss: "partial phenomenon, subordinate or secondary social manifestation",
  },
  {
    head: "Unterform",
    pos: "noun",
    gloss: "subform, subordinate variant of a basic sociological structure",
  },
  {
    head: "außergeschichtlich",
    pos: "adjective",
    gloss: "extra-historical, standing outside irreversible historical change (Freyer’s characterization of pure Gemeinschaft)",
  },
  {
    head: "undialektisch",
    pos: "adjective",
    gloss: "undialectical, lacking inner historical tension or transformative motion",
  },
  {
    head: "Versittlichung",
    pos: "noun",
    gloss: "ethicalization, elevation of private self-interest into shared ethical life (Hegel’s corporation)",
  },
  {
    head: "prätendieren",
    pos: "verb",
    gloss: "to lay claim to, to assert status or entitlement to",
  },
  {
    head: "Disqualifizierung",
    pos: "noun",
    gloss: "disqualification, status-based exclusion of manual or commercial work from an estate’s honor code",
  },
  {
    head: "Schicksalsbedingung",
    pos: "noun",
    gloss: "condition of destiny, shared existential constraint binding a community",
  },
  {
    head: "Bedingungszusammenhang",
    pos: "noun",
    gloss: "nexus of conditions, interlocking set of circumstances",
  },
  {
    head: "Lebenszusammenhang",
    pos: "noun",
    gloss: "nexus of life, concrete lived interconnection",
  },
  {
    head: "Gültigkeitsanspruch",
    pos: "noun",
    gloss: "claim to validity, normative authority asserted by objective cultural works",
  },
  {
    head: "Menschentypus",
    pos: "noun",
    gloss: "human type, distinctive character forged and bred by an estate’s discipline",
  },
  {
    head: "Entwicklungsgang",
    pos: "noun",
    gloss: "course of development, historical trajectory",
  },
  {
    head: "Selbstdeutung",
    pos: "noun",
    gloss: "self-interpretation, a society’s ideological account of its own order",
  },
  {
    head: "Systemcharakter",
    pos: "noun",
    gloss: "systematic character, coherent interlocking unity",
  },
  {
    head: "Erscheinungswelt",
    pos: "noun",
    gloss: "phenomenal world, realm of manifest appearances",
  },
  {
    head: "Vorstellungswelt",
    pos: "noun",
    gloss: "imaginative/conceptual world, shared stock of representations",
  },
  {
    head: "Grundlinie",
    pos: "noun",
    gloss: "fundamental outline, basic structural line",
  },
  {
    head: "Ansatzpunkt",
    pos: "noun",
    gloss: "point of departure, theoretical or empirical starting point",
  },
  {
    head: "Inhaltsfülle",
    pos: "noun",
    gloss: "richness of content, concrete substantive fullness",
  },
  {
    head: "Kriegertum",
    pos: "noun",
    gloss: "warrior estate, martial aristocracy",
  },
  {
    head: "Spartiat",
    pos: "noun",
    gloss: "Spartiate, full aristocratic warrior-citizen of ancient Sparta",
  },
  {
    head: "Geschlossenheit",
    pos: "noun",
    gloss: "closure, self-contained cohesion and exclusivity of an estate",
  },
  {
    head: "Exklusivität",
    pos: "noun",
    gloss: "exclusivity, strict social closure against outsiders",
  },
  {
    head: "Repräsentanz",
    pos: "noun",
    gloss: "representation, embodiment of a collective estate in each individual member",
  },
  {
    head: "Destruktion",
    pos: "noun",
    gloss: "destruction, ideological dismantling of a ruling estate’s spiritual authority",
  },
  {
    head: "Hegelianer",
    pos: "noun",
    gloss: "Hegelian, follower of G. W. F. Hegel’s philosophy",
  },
  {
    head: "Individualist",
    pos: "noun",
    gloss: "individualist, person detached from collective communal or historical bonds",
  },
  {
    head: "Gradmesser",
    pos: "noun",
    gloss: "gauge, barometer, reliable measure",
  },
  {
    head: "Kulturwesen",
    pos: "noun",
    gloss: "cultural being, human being as bearer and creator of culture",
  },
  {
    head: "Kulturstufe",
    pos: "noun",
    gloss: "stage of culture, historical phase of cultural development",
  },
  {
    head: "sektenhaft",
    pos: "adjective",
    gloss: "sect-like, sharing the closed communal character of religious sects (Troeltsch)",
  },
  {
    head: "vielspältig",
    pos: "adjective",
    gloss: "many-cleft, internally divided into numerous strata or fissures",
  },
  {
    head: "kulturhaft",
    pos: "adjective",
    gloss: "cultural, shaped by cultural and historical formation",
  },
  {
    head: "verschiedenwertig",
    pos: "adjective",
    gloss: "of unequal rank or value",
  },
  {
    head: "entwicklungsmäßig",
    pos: "adjective",
    gloss: "developmental, pertaining to stages of historical evolution",
  },
  {
    head: "zweckhaft",
    pos: "adjective",
    gloss: "purposive, organized instrumentally around an external goal",
  },
  {
    head: "voraussetzungslos",
    pos: "adjective",
    gloss: "presuppositionless, stripped of prior historical assumptions",
  },
  {
    head: "überpersönlich",
    pos: "adjective",
    gloss: "suprapersonal, transcending individual persons",
  },
  {
    head: "traditional",
    pos: "adjective",
    gloss: "traditional (Max Weber’s type of authority grounded in hallowed custom)",
  },
  {
    head: "naturgegeben",
    pos: "adjective",
    gloss: "given by nature, innate or naturally ordained",
  },
  // Wave 10 — Oswald Spengler (Urfragen IX. Leib und Organ)
  {
    head: "Periodizität",
    pos: "noun",
    gloss: "periodicity: in Spengler, the cosmic rhythm and pulse of lived time and destiny, opposed to spatial polarity and causality",
  },
  {
    head: "Vitalität",
    pos: "noun",
    gloss: "vitality, raw living force",
  },
  {
    head: "Merkwelt",
    pos: "noun",
    gloss: "perceptual world (Jakob von Uexküll’s term): the sensory world of signs and impressions paired with an organism’s Wirkungswelt",
  },
  {
    head: "Fernsinn",
    pos: "noun",
    gloss: "distance sense (sight, hearing, smell — contrasted with contact/near senses like touch)",
  },
  {
    head: "Urorgan",
    pos: "noun",
    gloss: "primordial organ: the undivided living boundary (skin, light- and heat-sensitive surface) prior to specialized sense organs",
  },
  {
    head: "Kleinnatur",
    pos: "noun",
    gloss: "Little-Nature: Spengler’s German rendering of Mikrokosmos, set against Allnatur (Macrocosm)",
  },
  {
    head: "Außennatur",
    pos: "noun",
    gloss: "outer nature, the surrounding macrocosm corresponding to inner organic life",
  },
  {
    head: "Anderssein",
    pos: "noun",
    gloss: "other-being, the alien outside across the microcosm’s boundary",
  },
  {
    head: "Bewegungsrichtung",
    pos: "noun",
    gloss: "direction of movement (which establishes front–back and left–right symmetry in mobile animals)",
  },
  {
    head: "Wortbegriff",
    pos: "noun",
    gloss: "verbal concept, abstract conceptual noun abstracted from lived sensory experience",
  },
  {
    head: "Ursinn",
    pos: "noun",
    gloss: "primordial sense: touch / bodily sensation (Getast) as the undifferentiated root of all specialized senses",
  },
  {
    head: "Sehwelt",
    pos: "noun",
    gloss: "visual world, world constituted by the sense of sight",
  },
  {
    head: "Hörwelt",
    pos: "noun",
    gloss: "auditory world, world constituted by hearing",
  },
  {
    head: "Hörraum",
    pos: "noun",
    gloss: "auditory space, spatial orientation constituted by sound",
  },
  {
    head: "Sehding",
    pos: "noun",
    gloss: "visual thing, object constituted within the visual world (contrasted with Hörding)",
  },
  {
    head: "Hörding",
    pos: "noun",
    gloss: "auditory thing, object constituted within an animal’s hearing world",
  },
  {
    head: "Ausdrucksbewegung",
    pos: "noun",
    gloss: "expressive movement, bodily gesture or vocal utterance radiating inner soul outward",
  },
  {
    head: "Ausdrucksorgan",
    pos: "noun",
    gloss: "organ of expression (face, larynx, hand — contrasted with Eindrucksorgan, organ of impression)",
  },
  {
    head: "Tastorgan",
    pos: "noun",
    gloss: "tactile organ, organ of touch (antennae, whiskers, fingertips, human hand)",
  },
  {
    head: "Spezialorgan",
    pos: "noun",
    gloss: "specialized organ, differentiated sense organ or limb",
  },
  {
    head: "Grenzorgan",
    pos: "noun",
    gloss: "boundary organ: the nervous system and senses mediating the “against” between microcosm and macrocosm",
  },
  {
    head: "Kampftypus",
    pos: "noun",
    gloss: "combat type: Spengler’s thesis that every organism’s bodily structure embodies a distinctive strategy of struggle",
  },
  {
    head: "Getast",
    pos: "noun",
    gloss: "tactile sense, whole-body touch (Spengler’s Herderian term for the primal sense)",
  },
  {
    head: "Körpersinn",
    pos: "noun",
    gloss: "bodily sense, diffuse corporeal sensitivity of the whole organism",
  },
  {
    head: "Allsinn",
    pos: "noun",
    gloss: "all-sense, undifferentiated primary sensory receptivity of the living body",
  },
  {
    head: "Hautstelle",
    pos: "noun",
    gloss: "spot of skin, localized patch of surface epithelium",
  },
  {
    head: "Raumtiefe",
    pos: "noun",
    gloss: "depth of space, the third dimension experienced through movement and directed vision",
  },
  {
    head: "Überlistung",
    pos: "noun",
    gloss: "outwitting, cunning mastery (in Spengler, critical science as an outwitting of its object)",
  },
  {
    head: "Urerfahrung",
    pos: "noun",
    gloss: "primordial experience, foundational pre-conceptual datum of animal mobility and touch",
  },
  {
    head: "Ausgedehntheit",
    pos: "noun",
    gloss: "extendedness, spatial extension",
  },
  {
    head: "Empfindungsleben",
    pos: "noun",
    gloss: "sensory life, living stream of sensation",
  },
  {
    head: "Zeitvorstellung",
    pos: "noun",
    gloss: "representation of time, spatialized chronological time contrasted with lived Takt",
  },
  {
    head: "Verräumlichung",
    pos: "noun",
    gloss: "spatialization, translation of lived temporal direction into a spatial third dimension",
  },
  {
    head: "Gleichgewichtsorgan",
    pos: "noun",
    gloss: "organ of equilibrium, vestibular apparatus binding the organism to gravity and the earth",
  },
  {
    head: "Wellenschlag",
    pos: "noun",
    gloss: "beat of waves, rhythmic pulsing succession of generations in the stream of life",
  },
  {
    head: "Allseele",
    pos: "noun",
    gloss: "world-soul, cosmic All-Soul with which the individual soul longs to reunite",
  },
  {
    head: "Alleben",
    pos: "noun",
    gloss: "All-Life, undivided cosmic life encompassing plant and animal existence",
  },
  {
    head: "Tierform",
    pos: "noun",
    gloss: "animal form, inward-directed mobile bodily organization",
  },
  {
    head: "Wassertier",
    pos: "noun",
    gloss: "aquatic animal",
  },
  {
    head: "Bewegungsmuskel",
    pos: "noun",
    gloss: "locomotor muscle, motor muscle serving voluntary movement",
  },
  {
    head: "Nahrungssuche",
    pos: "noun",
    gloss: "search for nourishment, foraging",
  },
  {
    head: "Sichverhalten",
    pos: "noun",
    gloss: "comportment, active bearing and conduct toward the surrounding world",
  },
  {
    head: "Sosein",
    pos: "noun",
    gloss: "being-thus, qualitative specificity of an existing thing",
  },
  {
    head: "Schöpferkraft",
    pos: "noun",
    gloss: "creative power, organic formative energy",
  },
  {
    head: "Willensakt",
    pos: "noun",
    gloss: "act of will",
  },
  {
    head: "Brutpflege",
    pos: "noun",
    gloss: "brood care, parental tending of young",
  },
  {
    head: "Kopfhaltung",
    pos: "noun",
    gloss: "carriage of the head, upright posture expressing pride and vital dominance",
  },
  {
    head: "Sonderung",
    pos: "noun",
    gloss: "differentiation, separation into specialized organs or faculties",
  },
  {
    head: "Naturmensch",
    pos: "noun",
    gloss: "natural man, pre-urban or pre-civilizational human being",
  },
  {
    head: "instinktsicher",
    pos: "adjective",
    gloss: "instinctually sure, guided with unerring instinct",
  },
  {
    head: "gestalthaft",
    pos: "adjective",
    gloss: "figural, possessing living plastic form (Gestalt)",
  },
  {
    head: "vordenklich",
    pos: "adjective",
    gloss: "forethinking, deliberating ahead toward a goal (paired with nachdenklich)",
  },
  {
    head: "spätmenschlich",
    pos: "adjective",
    gloss: "late-human, characteristic of late-civilizational intellectualized humanity",
  },
  {
    head: "heraklitisch",
    pos: "adjective",
    gloss: "Heraclitean, pertaining to Heraclitus’s philosophy of cosmic flux (panta rhei)",
  },
  {
    head: "Mimikry",
    pos: "noun",
    gloss: "mimicry, protective biological resemblance to surroundings or other organisms",
  },
  {
    head: "Zilie",
    pos: "noun",
    gloss: "cilium (Spengler’s Cilie), microscopic hair-like locomotor and tactile organelle of lower organisms",
  },
  {
    head: "Seelenruhe",
    pos: "noun",
    gloss: "serenity of soul, calm equanimity",
  },
  {
    head: "heimatlich",
    pos: "adjective",
    gloss: "native, homelike, belonging to one’s homeland",
  },
  {
    head: "vollauf",
    pos: "adverb",
    gloss: "fully, amply, to the full extent",
  },
  {
    head: "naturgemäß",
    pos: "adjective",
    gloss: "natural, in the nature of things, naturally",
  },
  {
    head: "mitleidlos",
    pos: "adjective",
    gloss: "pitiless, merciless",
  },
  {
    head: "unselig",
    pos: "adjective",
    gloss: "unblest, hapless, ill-fated",
  },
  {
    head: "schmucklos",
    pos: "adjective",
    gloss: "unadorned, plain and austere",
  },
  {
    head: "schicksalsvoll",
    pos: "adjective",
    gloss: "fateful, heavy with destiny",
  },
  // Wave 11 — Hans Freyer (Soziologie als Wirklichkeitswissenschaft III §§ 7–9: Klassen, Staat, Empirie)
  {
    head: "Klassenbildung",
    pos: "noun",
    gloss: "class formation, bottom-up crystallization of social classes within modern economic society",
  },
  {
    head: "staatssozialistisch",
    pos: "adjective",
    gloss: "state-socialist: pertaining to Lorenz von Stein’s or Lassalle’s vision of the state resolving class society from above",
  },
  {
    head: "Staatssozialist",
    pos: "noun",
    gloss: "state socialist, advocate of overcoming class antagonisms through state intervention and social reform",
  },
  {
    head: "Sozialstruktur",
    pos: "noun",
    gloss: "social structure, concrete historical architecture of a society",
  },
  {
    head: "Veränderbarkeit",
    pos: "noun",
    gloss: "transformability, susceptibility of contemporary social reality to historical change (Siegfried Landshut’s motif)",
  },
  {
    head: "Klassenherrschaft",
    pos: "noun",
    gloss: "class domination, rule exercised by an economically dominant class",
  },
  {
    head: "herrschaftslos",
    pos: "adjective",
    gloss: "free of domination, devoid of ruler-subject power relations",
  },
  {
    head: "Wirtschaftsgesellschaft",
    pos: "noun",
    gloss: "economic society, society organized primarily through capitalist market exchange",
  },
  {
    head: "Klassenstruktur",
    pos: "noun",
    gloss: "class structure, dichotomous stratification of capitalist class society",
  },
  {
    head: "nationalökonomisch",
    pos: "adjective",
    gloss: "political-economic, pertaining to classical political economy (Nationalökonomie)",
  },
  {
    head: "Gesamtanschauung",
    pos: "noun",
    gloss: "total/comprehensive view, holistic synoptic grasp of contemporary social reality",
  },
  {
    head: "Gegenwartsanalyse",
    pos: "noun",
    gloss: "analysis of the present, empirical-structural diagnosis of the contemporary crisis",
  },
  {
    head: "hochkapitalistisch",
    pos: "adjective",
    gloss: "high-capitalist, belonging to the mature phase of industrial capitalism",
  },
  {
    head: "Machtlage",
    pos: "noun",
    gloss: "power situation, concrete configuration of competing social forces",
  },
  {
    head: "Kulturlage",
    pos: "noun",
    gloss: "cultural situation, historical constellation of cultural forms and tensions",
  },
  {
    head: "Gesamtprozeß",
    pos: "noun",
    gloss: "total process, overarching historical movement of society",
  },
  {
    head: "Leitidee",
    pos: "noun",
    gloss: "guiding idea, regulative principle organizing empirical sociological inquiry",
  },
  {
    head: "Einzelzug",
    pos: "noun",
    gloss: "individual trait, specific concrete feature of a historical formation",
  },
  {
    head: "Wirkungsfeld",
    pos: "noun",
    gloss: "field of action/effect, concrete arena structured around an active political will",
  },
  {
    head: "Gegenrechnung",
    pos: "noun",
    gloss: "counter-reckoning, dialectical counterweight balancing formal scientific neutrality",
  },
  {
    head: "Grundunterschied",
    pos: "noun",
    gloss: "fundamental difference, structural distinction of principle",
  },
  {
    head: "Sozialordnung",
    pos: "noun",
    gloss: "social order, institutionalized framework of a society",
  },
  {
    head: "Gesellschaftsschicht",
    pos: "noun",
    gloss: "social stratum, distinct layer within a stratified society",
  },
  {
    head: "Erkenntniswert",
    pos: "noun",
    gloss: "cognitive/epistemic value, heuristic fruitfulness for scientific knowledge",
  },
  {
    head: "Kampfziel",
    pos: "noun",
    gloss: "goal of struggle, strategic objective of a social movement or class",
  },
  {
    head: "formalistisch",
    pos: "adjective",
    gloss: "formalistic, reducing concrete historical realities to timeless abstract schemas",
  },
  {
    head: "Machtverhältnis",
    pos: "noun",
    gloss: "power relation, concrete balance of domination and subordination",
  },
  {
    head: "nachrevolutionär",
    pos: "adjective",
    gloss: "post-revolutionary, following the revolutionary overthrow of class society",
  },
  {
    head: "Überordnung",
    pos: "noun",
    gloss: "superordination, hierarchical precedence over subordinate strata",
  },
  {
    head: "Willenshandlung",
    pos: "noun",
    gloss: "act of will, deliberate practical-political action",
  },
  {
    head: "Menschengruppe",
    pos: "noun",
    gloss: "human group, concrete collectivity of people",
  },
  {
    head: "Systembildung",
    pos: "noun",
    gloss: "system formation, architectural construction of a systematic sociology",
  },
  {
    head: "gesellschaftsbildend",
    pos: "adjective",
    gloss: "society-forming, generative of societal structures",
  },
  {
    head: "Massenhandeln",
    pos: "noun",
    gloss: "mass action, collective political or economic action of modern classes",
  },
  {
    head: "Lohnfrage",
    pos: "noun",
    gloss: "wage question, labor conflict over wages in industrial capitalism",
  },
  {
    head: "Produktionsordnung",
    pos: "noun",
    gloss: "order of production, institutional organization of economic production",
  },
  {
    head: "Volksbegriff",
    pos: "noun",
    gloss: "concept of the people (Volk), sociological category bridging community and state",
  },
  {
    head: "Tatsachenreihe",
    pos: "noun",
    gloss: "series of facts, ongoing empirical sequence of historical events",
  },
  {
    head: "Eigengewicht",
    pos: "noun",
    gloss: "intrinsic weight, autonomous resistance of objective reality against subjective wishes",
  },
  {
    head: "Durchformung",
    pos: "noun",
    gloss: "thorough shaping, complete structural ordering of a social body",
  },
  {
    head: "Denkstruktur",
    pos: "noun",
    gloss: "structure of thought, logical framework governing a mode of inquiry",
  },
  {
    head: "Reziprozität",
    pos: "noun",
    gloss: "reciprocity, dialectical mutual conditioning (especially of state and society)",
  },
  {
    head: "Grundkategorie",
    pos: "noun",
    gloss: "fundamental category, primary conceptual pillar of a science",
  },
  {
    head: "Parallelität",
    pos: "noun",
    gloss: "parallelism, structural correspondence between historical processes",
  },
  {
    head: "Ortsbestimmung",
    pos: "noun",
    gloss: "locating, determination of a phenomenon’s systematic place in history",
  },
  {
    head: "Gestaltnatur",
    pos: "noun",
    gloss: "figural/gestalt nature, cohesive organic form of a social structure",
  },
  {
    head: "Bauprinzip",
    pos: "noun",
    gloss: "structural/architectural principle, governing law of a social edifice",
  },
  {
    head: "Spätform",
    pos: "noun",
    gloss: "late form, mature or declining late phase of a historical structure",
  },
  {
    head: "Zersetzungsprodukt",
    pos: "noun",
    gloss: "product of decomposition, social form arising from the breakdown of an older order",
  },
  {
    head: "Rechtsordnung",
    pos: "noun",
    gloss: "legal order, institutionalized system of law",
  },
  {
    head: "Massenkraft",
    pos: "noun",
    gloss: "mass force, mobilized power of broad social strata",
  },
  {
    head: "organizistisch",
    pos: "adjective",
    gloss: "organicist, modeling society on biological organisms",
  },
  {
    head: "Hinfälligkeit",
    pos: "noun",
    gloss: "frailty, transience and impending collapse of an unstable social order",
  },
  {
    head: "Auseinanderlegung",
    pos: "noun",
    gloss: "analytical exposition, laying out of distinct elements",
  },
  {
    head: "Gedankenmotiv",
    pos: "noun",
    gloss: "motif of thought, recurring conceptual impulse in a thinker’s work",
  },
  {
    head: "Begriffsgegensatz",
    pos: "noun",
    gloss: "conceptual antithesis (such as State vs. Society in German sociology)",
  },
  {
    head: "revisionistisch",
    pos: "adjective",
    gloss: "revisionist, reforming orthodox Marxism toward evolutionary gradualism",
  },
  {
    head: "Volksordnung",
    pos: "noun",
    gloss: "order of the people, integrated national-communal order overcoming class division",
  },
  {
    head: "planwirtschaftlich",
    pos: "adjective",
    gloss: "planned-economy, organized through centralized economic planning",
  },
  {
    head: "historistisch",
    pos: "adjective",
    gloss: "historicist, relativizing values to passing historical epochs",
  },
  {
    head: "Verfälschung",
    pos: "noun",
    gloss: "falsification, ideological distortion of reality",
  },
  {
    head: "deteriorieren",
    pos: "verb",
    gloss: "to deteriorate, to degrade or degenerate structurally",
  },
  {
    head: "Volkskörper",
    pos: "noun",
    gloss: "body of the people, the organic collective whole of a nation",
  },
  {
    head: "Sollensforderung",
    pos: "noun",
    gloss: "normative demand of the “ought” (contrasted with empirically grounded historical tendency)",
  },
  {
    head: "realsoziologisch",
    pos: "adjective",
    gloss: "real-sociological, grounded in concrete historical reality rather than formal abstraction",
  },
  {
    head: "Gedankengebilde",
    pos: "noun",
    gloss: "construct of thought, intellectual formation",
  },
  {
    head: "strukturgebend",
    pos: "adjective",
    gloss: "structure-giving, conferring coherent form upon empirical facts",
  },
  {
    head: "Willensziel",
    pos: "noun",
    gloss: "goal of the will, practical-historical aim guiding action",
  },
  {
    head: "Gesamtwirklichkeit",
    pos: "noun",
    gloss: "total reality, the encompassing concrete historical world",
  },
  {
    head: "Selbstbeschränkung",
    pos: "noun",
    gloss: "self-limitation, disciplined methodological restraint",
  },
  {
    head: "Tatsachenmaterial",
    pos: "noun",
    gloss: "factual material, raw empirical data",
  },
  {
    head: "Teilschicht",
    pos: "noun",
    gloss: "partial stratum, sub-layer within a class or society",
  },
  {
    head: "Entwicklungsrichtung",
    pos: "noun",
    gloss: "direction of development, historical vector of social change",
  },
  {
    head: "Geltungsraum",
    pos: "noun",
    gloss: "sphere/space of validity, domain within which a sociological concept holds true",
  },
  {
    head: "Erkenntnisgegenstand",
    pos: "noun",
    gloss: "object of cognition, proper subject matter of a science",
  },
  {
    head: "Stoßkraft",
    pos: "noun",
    gloss: "thrust, driving impact, transformative momentum",
  },
  {
    head: "wirklichkeitstranszendent",
    pos: "adjective",
    gloss: "reality-transcending (Karl Mannheim’s criterion for ideologies and utopias that go beyond existing reality)",
  },
  {
    head: "gegenwartstranszendent",
    pos: "adjective",
    gloss: "present-transcending, reaching beyond the given contemporary order toward the future",
  },
  {
    head: "antiliberal",
    pos: "adjective",
    gloss: "anti-liberal, opposing classical liberal economics and individualism",
  },
  {
    head: "Strukturteil",
    pos: "noun",
    gloss: "structural component, constituent part of a social formation",
  },
  {
    head: "Frageansatz",
    pos: "noun",
    gloss: "framing of a question, theoretical point of entry to a problem",
  },
  {
    head: "abgabeln",
    pos: "verb",
    gloss: "to fork off, to diverge from a common stem (Freyer’s image for abstract vs. concrete sociology)",
  },
  {
    head: "Scheidewand",
    pos: "noun",
    gloss: "partition wall, rigid barrier separating classes or realms",
  },
  {
    head: "Hilfstruppe",
    pos: "noun",
    gloss: "auxiliary troop, supporting force enlisted in a social struggle",
  },
  {
    head: "spätantik",
    pos: "adjective",
    gloss: "late antique, belonging to late Graeco-Roman antiquity",
  },
  // Wave 11 — Oswald Spengler (Urfragen X–XII: Sinnenwelt, Seelenleben, Mensch und Schicksal)
  {
    head: "Sinnenerlebnis",
    pos: "noun",
    gloss: "sensory experience, lived bodily encounter prior to intellectual abstraction",
  },
  {
    head: "Sinnenerleben",
    pos: "noun",
    gloss: "sensory experiencing, active living through the senses",
  },
  {
    head: "Wissenwollen",
    pos: "noun",
    gloss: "will to know, theoretical urge to master the unknown through concepts",
  },
  {
    head: "Geistesleben",
    pos: "noun",
    gloss: "intellectual/mental life, thinking as a once-subservient organ that can tyrannize life",
  },
  {
    head: "Außenleben",
    pos: "noun",
    gloss: "outer life, sensory waking existence turned outward toward the macrocosm (contrasted with Innenleben)",
  },
  {
    head: "gefühlsmäßig",
    pos: "adjective",
    gloss: "emotional, grounded in immediate feeling rather than abstract concept",
  },
  {
    head: "Seelenzustand",
    pos: "noun",
    gloss: "state of soul, inner affective condition",
  },
  {
    head: "Seelenzug",
    pos: "noun",
    gloss: "trait of the soul, characteristic movement or feature of inner life",
  },
  {
    head: "Urgefühl",
    pos: "noun",
    gloss: "primordial feeling (dread and longing as the twin roots of all valuation)",
  },
  {
    head: "unzweckmäßig",
    pos: "adjective",
    gloss: "inexpedient, unsuited to practical purpose",
  },
  {
    head: "Dauerwissen",
    pos: "noun",
    gloss: "lasting/permanent knowledge: Spengler’s term for reflexive, word-bound human self-consciousness",
  },
  {
    head: "hassenswert",
    pos: "adjective",
    gloss: "worthy of hatred (linked by Spengler etymologically to häßlich, ugly)",
  },
  {
    head: "Wertepaar",
    pos: "noun",
    gloss: "pair of values, polar opposition of valuations (good/bad, beautiful/ugly, useful/harmful)",
  },
  {
    head: "Wertinstinkt",
    pos: "noun",
    gloss: "instinct of valuation, immediate vital grading of life-experiences",
  },
  {
    head: "sinnenhaft",
    pos: "adjective",
    gloss: "sensory, grounded in bodily sense perception",
  },
  {
    head: "mitlebend",
    pos: "adjective",
    gloss: "co-living, resonating sympathetically with another living being",
  },
  {
    head: "blutlos",
    pos: "adjective",
    gloss: "bloodless, purely abstract and alienated from living vitality",
  },
  {
    head: "Ursachendenken",
    pos: "noun",
    gloss: "causal thinking, backward-looking analysis in terms of cause and effect (characteristic of Spengler’s c-Culture)",
  },
  {
    head: "rasselos",
    pos: "adjective",
    gloss: "raceless, lacking bred distinction and vital form (Spengler’s characterization of the late-megalopolitan mass)",
  },
  {
    head: "Unnatur",
    pos: "noun",
    gloss: "unnaturalness, cultivated artificiality standing against raw nature",
  },
  {
    head: "Sinnesempfinden",
    pos: "noun",
    gloss: "sensory sensation, immediate bodily perception before reflection",
  },
  {
    head: "Berührungsreiz",
    pos: "noun",
    gloss: "contact stimulus, tactile impression on the organism’s boundary",
  },
  {
    head: "Gefühlsleben",
    pos: "noun",
    gloss: "emotional life, inner life of feeling",
  },
  {
    head: "Weltwille",
    pos: "noun",
    gloss: "world-will, the cosmic order and necessity of nature confronting individual human will",
  },
  {
    head: "Lebensenergie",
    pos: "noun",
    gloss: "life-energy, vital drive and courage of the living core",
  },
  {
    head: "Volksseele",
    pos: "noun",
    gloss: "folk-soul, collective soul of a people",
  },
  {
    head: "Seelenleid",
    pos: "noun",
    gloss: "sorrow of the soul, inward suffering arising from awareness of past and future",
  },
  {
    head: "Lebenstätigkeit",
    pos: "noun",
    gloss: "vital activity, living action of an organism",
  },
  {
    head: "Überwältigung",
    pos: "noun",
    gloss: "overwhelming, overpowering triumph over an adversary or resistance",
  },
  {
    head: "Triumphgefühl",
    pos: "noun",
    gloss: "feeling of triumph, vital elation of victory",
  },
  {
    head: "Zweckhandeln",
    pos: "noun",
    gloss: "purposive action, goal-directed practical conduct (contrasted with purposeless play)",
  },
  {
    head: "Weltleiden",
    pos: "noun",
    gloss: "world-suffering, profound tragic sorrow transcending named emotions",
  },
  {
    head: "Herdengefühl",
    pos: "noun",
    gloss: "herd-feeling, collective gregarious solidarity of non-predatory groups",
  },
  {
    head: "Physiognomiker",
    pos: "noun",
    gloss: "physiognomist, intuitive reader of living forms and historical destiny (contrasted with Systematiker)",
  },
  {
    head: "Drucksinn",
    pos: "noun",
    gloss: "pressure sense, tactile perception of physical resistance",
  },
  {
    head: "Kampflage",
    pos: "noun",
    gloss: "combat situation, concrete tactical posture in struggle",
  },
  {
    head: "Hypertrophie",
    pos: "noun",
    gloss: "hypertrophy, excessive overgrowth of a single organ or intellect at the expense of the whole",
  },
  {
    head: "Ausdruckssprache",
    pos: "noun",
    gloss: "expressive language, gesture, tone, and bearing expressing inner soul directly",
  },
  {
    head: "Denktätigkeit",
    pos: "noun",
    gloss: "thinking activity, active operation of thought",
  },
  {
    head: "Instinktmensch",
    pos: "noun",
    gloss: "man of instinct, human type guided by sure vital instinct rather than bookish intellect",
  },
  {
    head: "Philosophieprofessor",
    pos: "noun",
    gloss: "professor of philosophy (Spengler’s disdainful foil for academic rationalism detached from life)",
  },
  {
    head: "urtümlich",
    pos: "adjective",
    gloss: "primeval, original, rooted in archaic elemental life",
  },
  {
    head: "Blutandrang",
    pos: "noun",
    gloss: "rush of blood, surging vascular heat of passion or anger",
  },
  {
    head: "Nichtumkehrbarkeit",
    pos: "noun",
    gloss: "irreversibility, the one-way arrow of lived time and destiny",
  },
  {
    head: "Versunkenheit",
    pos: "noun",
    gloss: "absorption, deep trance-like immersion in which spatial and causal boundaries dissolve",
  },
  {
    head: "Großstadtmensch",
    pos: "noun",
    gloss: "megalopolitan man, rootless late-civilizational city dweller",
  },
  {
    head: "herrenmäßig",
    pos: "adjective",
    gloss: "masterly, aristocratic, befitting a sovereign ruling type",
  },
  {
    head: "leidvoll",
    pos: "adjective",
    gloss: "sorrowful, deepened by tragic suffering",
  },
  {
    head: "Erkenntnistheoretiker",
    pos: "noun",
    gloss: "epistemologist, theorist of knowledge",
  },
  {
    head: "Pulsschlag",
    pos: "noun",
    gloss: "pulse-beat, rhythmic throb of living blood and cosmic time",
  },
  {
    head: "Fesselung",
    pos: "noun",
    gloss: "shackling, binding of living force through law, concept, or technics",
  },
  {
    head: "Nährboden",
    pos: "noun",
    gloss: "breeding ground, nourishing soil sustaining intellect or culture",
  },
  {
    head: "Urwort",
    pos: "noun",
    gloss: "primordial word (alluding to Goethe’s Urworte. Orphisch: Daimon, Tyche, Eros, Ananke, Elpis)",
  },
  {
    head: "Urrecht",
    pos: "noun",
    gloss: "primordial law/right, archaic honor-code governing conduct toward fellow tribesmen",
  },
  {
    head: "zersehen",
    pos: "verb",
    gloss: "to dissect by sight, to fragment a living whole through analytical looking (Spengler coinage parallel to zerdenken)",
  },
  {
    head: "zerhören",
    pos: "verb",
    gloss: "to dissect by hearing, to fragment a living whole through analytical listening (Spengler coinage)",
  },
  {
    head: "virtù",
    pos: "noun",
    gloss: "virtù (Italian, Machiavelli): active, amoral practical excellence, vigor, and mastery (paired by Spengler with Greek aretē)",
  },
  {
    head: "Kismet",
    pos: "noun",
    gloss: "kismet, Islamic/Eastern fatalistic resignation to ordained destiny",
  },
  {
    head: "eran",
    pos: "noun",
    gloss: "erān (Greek ἐρᾶν, “to love/desire passionately”): Spengler’s name for creative, outgoing longing-passion (contrasted with analytical krinein)",
  },
  {
    head: "nous",
    pos: "noun",
    gloss: "nous (Greek νοῦς, “intellect/mind”): detached analytical reason",
  },
  {
    head: "insonderheit",
    pos: "adverb",
    gloss: "in particular, especially (archaic literary adverb)",
  },
];

/** The reader's own terms above, and the names and compounds that Wiktionary lacks (data/glossary.jsonl). */
export const GLOSSARY: readonly GlossaryItem[] = [...HAND, ...readGlossaryJsonl(join(import.meta.dir, "../data/glossary.jsonl"))];
