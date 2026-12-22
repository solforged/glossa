// Who and what the names of the Cantar de mio Cid are, for the word panel (scripts/core/names.ts). Keys are the lemma as
// the reader shows it; verses are cited by cantar and line.

const CID = "The Cid (Arabic sayyid, “lord”), Rodrigo Díaz of Bivar, the hero of the poem. Banished by King Alfonso " +
  "(Cid 1.74), he takes Valencia (Cid 2.1212) and wins back the king’s favor (Cid 2.2034).";
const CAMPEADOR = "“The Battler”, the Cid’s title. It is the poem’s commonest name for him after Cid (Cid 1.41).";
const ALFONSO = "Alfonso VI, king of León and Castile, the Cid’s lord. He banishes him (Cid 1.74) and pardons him " +
  "on the Tagus (Cid 2.2034).";
const MINAYA = "Álvar Fáñez Minaya, the Cid’s kinsman and right hand. The Cid calls him his good right arm " +
  "(Cid 1.753).";
const PERO = "Pero Vermudoz, the Cid’s nephew and standard-bearer. Nicknamed the Mute, he breaks his silence to " +
  "challenge Fernando of Carrión at Toledo (Cid 3.3302).";
const DIEGO = "Diego González, one of the two infantes of Carrión. With his brother he beats the Cid’s daughters and " +
  "leaves them for dead at Corpes (Cid 3.2748).";
const FERNANDO = "Fernando González, one of the two infantes of Carrión. After the outrage at Corpes he is challenged " +
  "as a traitor at Toledo (Cid 3.3343).";
const MUNO = "Muño Gustioz, a vassal brought up in the Cid’s household (Cid 1.737).";

export const NAMES: Readonly<Record<string, string>> = {
  // The Cid and his family.
  "Çid": CID,
  "Campeador": CAMPEADOR,
  "Canpeador": CAMPEADOR,
  "Rodrigo": "Rodrigo Díaz of Bivar, the Cid.",
  "Roy": "Roy, short for Rodrigo: Roy Díaz is the Cid.",
  "Díaz": "“Son of Diego”, a patronymic: Roy Díaz is the Cid.",
  "Ximena": "Doña Ximena, the Cid’s wife. Going into exile, he leaves her and their daughters at San Pedro de " +
    "Cardeña (Cid 1.256).",
  "Elvira": "Doña Elvira, the Cid’s elder daughter. Married to an infante of Carrión and abandoned at Corpes, she " +
    "marries again into a royal house (Cid 3.3719).",
  "Sol": "Doña Sol, the Cid’s younger daughter. Married to an infante of Carrión and abandoned at Corpes, she " +
    "marries again into a royal house (Cid 3.3719).",
  "Bavieca": "Babieca, the Cid’s horse, won at Valencia. He first rides him out to meet his wife and daughters " +
    "(Cid 2.1589).",
  "Colada": "Colada, one of the Cid’s two swords, won from the count of Barcelona (Cid 1.1010). Recovered from the " +
    "infantes, it goes to Martín Antolínez (Cid 3.3194).",
  "Tizón": "Tizón, the Cid’s second sword, won from King Búcar (Cid 3.2426). Recovered from the infantes, it goes to " +
    "Pero Vermudoz (Cid 3.3189).",

  // His men.
  "Minaya": MINAYA,
  "Fáñez": MINAYA,
  "Álbar": "Álvar, chiefly Álvar Fáñez Minaya, the Cid’s right hand.",
  "Pero": PERO,
  "Vermudoz": PERO,
  "Per": PERO,
  "Martín": "Martín, chiefly Martín Antolínez of Burgos, one of the Cid’s boldest vassals.",
  "Antolínez": "Martín Antolínez of Burgos, one of the Cid’s boldest vassals. He arranges the loan from Raquel and " +
    "Vidas (Cid 1.100).",
  "Muño": MUNO,
  "Gustioz": MUNO,
  "Félez": "Félez Muñoz, the Cid’s nephew. He follows the daughters and finds them left for dead at Corpes " +
    "(Cid 3.2809).",
  "Muñoz": "Muñoz: Félez, the Cid’s nephew, or Martín, a vassal who governed Montemayor (Cid 1.738).",
  "Salvadórez": "Álvar Salvadórez, a vassal of the Cid. He is taken prisoner in a sally against the army of King " +
    "Yúcef (Cid 2.1681).",
  "Garçiaz": "Galind Garçiaz of Aragon, a vassal of the Cid (Cid 2.1996).",
  "Jerome": "Don Jerónimo, the warrior bishop of Valencia. He comes from the east and is made bishop once the city " +
    "is won (Cid 2.1289).",

  // The court, the infantes and their party.
  "Alfons": ALFONSO,
  "Alfonsso": ALFONSO,
  "Alfonso": ALFONSO,
  "Carrión": "Carrión, in the kingdom of León, the home of the infantes Diego and Fernando. They marry the Cid’s " +
    "daughters and are beaten by his champions in judicial combat (Cid 3.3696).",
  "Díago": DIEGO,
  "Dídago": DIEGO,
  "Diego": DIEGO,
  "Ferrando": FERNANDO,
  "Ferrán": FERNANDO,
  "Gonçálvez": "González, the surname of the infantes of Carrión and their elder brother Asur.",
  "Ansuor": "Asur González, elder brother of the infantes of Carrión. He insults the Cid at the court of Toledo " +
    "(Cid 3.3373).",
  "Gonçalvo": "Gonzalo Ansúrez, father of the infantes of Carrión. He calls out to end the last combat (Cid 3.3690).",
  "Garçía": "García, chiefly Count García Ordóñez, the Cid’s enemy at court (Cid 3.3007).",
  "Garci": "García, chiefly Count García Ordóñez, the Cid’s enemy at court.",
  "Ordóñez": "Count García Ordóñez, the Cid’s enemy at court. The Cid once pulled his beard at Cabra (Cid 3.3287).",
  "Anrric": "Count Henry, one of the judges at the court of Toledo.",
  "Remond": "Count Raymond, one of the judges at the court of Toledo.",
  "Remont": "Raymond: chiefly Ramón Berenguer, count of Barcelona, whom the Cid captures and frees (Cid 1.1010). " +
    "Also a judge at the court of Toledo.",
  "Ojarra": "Ojarra, the envoy who asks for one of the Cid’s daughters for the prince of Navarre (Cid 3.3394).",
  "Yéñego": "Yéñego Ximénez, the envoy who asks for one of the Cid’s daughters for the prince of Aragon " +
    "(Cid 3.3394).",

  // Burgos and Cardeña.
  "Raquel": "Raquel, a moneylender of Burgos, partner of Vidas. The two lend the Cid money on chests filled with " +
    "sand (Cid 1.100).",
  "Vidas": "Vidas, a moneylender of Burgos, partner of Raquel. The two lend the Cid money on chests filled with " +
    "sand (Cid 1.100).",
  "Sancho": "Don Sancho, abbot of San Pedro de Cardeña. He takes in the Cid’s wife and daughters (Cid 1.256).",

  // Moors.
  "Avengalvón": "Avengalvón, the Moorish lord of Molina and the Cid’s friend. He rebukes the infantes when they " +
    "plot to kill him (Cid 3.2675).",
  "Búcar": "Búcar, king of Morocco, who attacks Valencia. The Cid rides him down and wins the sword Tizón " +
    "(Cid 3.2426).",
  "Fáriz": "Fáriz, a Moorish king sent against the Cid at Alcocer. The Cid wounds him and he flees (Cid 1.760).",
  "Galve": "Galve, a Moorish king sent against the Cid at Alcocer. Martín Antolínez strikes the jewels off his helmet (Cid 1.765).",

  // God and the saints.
  "Dios": "God.",
  "Criador": "The Creator, God.",
  "Cristus": "Christ.",
  "María": "The Virgin Mary; also in the names of churches, as Santa María of Burgos.",
  "Sant": "“Saint”, in names such as Sant Estevan.",
  "Estevan": "Stephen: chiefly San Esteban de Gormaz, a town on the Duero. Its people take in the Cid’s daughters " +
    "after Corpes (Cid 3.2818).",
  "Esidre": "Saint Isidore of Seville, by whom men swear (Cid 3.3028).",
  "Yague": "Saint James (Santiago), whose name the Christians shout in battle (Cid 1.731).",
  "Serván": "San Servando, a castle across the Tagus from Toledo. The Cid lodges there before the court " +
    "(Cid 3.3047).",

  // Kingdoms and places.
  "Castiella": "Castile, the Cid’s homeland.",
  "León": "León, the other kingdom of Alfonso VI.",
  "Aragón": "The kingdom of Aragon. Its prince marries one of the Cid’s daughters (Cid 3.3399).",
  "Navarra": "The kingdom of Navarre. Its prince marries one of the Cid’s daughters (Cid 3.3399).",
  "España": "Spain, the whole peninsula.",
  "Marruecos": "Morocco, or Marrakesh, the seat of the Almoravid kings (Cid 2.1621).",
  "Sevilla": "Seville. Its Moorish king attacks Valencia after the Cid takes it (Cid 2.1222).",
  "Saragoça": "Zaragoza, a Moorish kingdom on the Ebro.",
  "Bivar": "Vivar, the Cid’s home village near Burgos. He leaves it for exile (Cid 1.11).",
  "Burgos": "The chief city of Castile. Its people dare not take in the banished Cid for fear of the king " +
    "(Cid 1.44).",
  "Toledo": "Toledo, where the king holds the court that hears the Cid against the infantes (Cid 3.2980).",
  "Medina": "Medinaceli, a town on the Castilian frontier. Álvar Fáñez brings the Cid’s wife and daughters there on " +
    "their way to Valencia (Cid 2.1452).",
  "Castejón": "Castejón on the Henares, the Cid’s first conquest. He takes it by ambush (Cid 1.435).",
  "Fenares": "The river Henares.",
  "Guadalfajara": "Guadalajara, a town on the Henares.",
  "Salón": "The river Jalón, which runs past Alcocer (Cid 1.555).",
  "Alcoçer": "Alcocer, a Moorish town on the Jalón. The Cid takes it by a ruse (Cid 1.610).",
  "Terrer": "Terrer, a town near Alcocer (Cid 1.571).",
  "Teca": "Ateca, a town near Alcocer (Cid 1.571).",
  "Calatayuth": "Calatayud, a town near Alcocer.",
  "Molina": "Molina, the Moorish town Avengalvón holds. The Cid’s family passes through it on the way to Valencia " +
    "(Cid 2.1545).",
  "Çelfa": "Cella, a town in Aragon (Cid 1.649).",
  "Canal": "Canal, in the name Çelfa de Canal (Cid 1.649).",
  "Tévar": "The pinewood of Tévar, where the Cid defeats the count of Barcelona (Cid 1.912).",
  "Corpes": "The oak wood of Corpes, where the infantes abandon the Cid’s daughters (Cid 3.2748).",
  "Tajo": "The river Tagus, on whose banks the king pardons the Cid (Cid 2.1973).",
  "Taranz": "The plain of Taranz, on the road between Castile and Valencia (Cid 1.545).",
  "Arbuxuelo": "The valley of Arbujuelo, on the road to Valencia (Cid 2.1493).",
  "Mont": "“Mount”, in names such as Mont Real and Montemayor.",
  "Valençia": "Valencia, the Moorish city the Cid besieges and takes. It gives in after a siege of nine months " +
    "(Cid 2.1210) and is his home from then on.",
  "Murviedro": "Sagunto, north of Valencia. The Cid takes it on his way to the city (Cid 2.1095).",
  "Xérica": "Jérica, a town north of Valencia that the Cid takes (Cid 2.1092).",
  "Onda": "Onda, a town north of Valencia that the Cid takes (Cid 2.1092).",
  "Almenar": "Almenara, a town north of Valencia that the Cid takes (Cid 2.1092).",
  "Gujera": "Cullera, a town south of Valencia (Cid 2.1160).",
  "Xátiva": "Játiva, a town south of Valencia (Cid 2.1160).",
  "Peña": "“Rock”: Peña Cadiella, a stronghold south of Valencia that the Cid takes (Cid 2.1163).",
  "Cadiella": "Peña Cadiella, a stronghold south of Valencia that the Cid takes (Cid 2.1163).",

  // Names met once or twice.
  "Alucat": "Alucat, a pass or harbor on the road to Huesa, in the hills of Teruel.",
  "Alván": "Mont Alván, Montalbán, a town south of the Ebro in Teruel.",
  "Anssarera": "El Anssarera, a place on the Jalón also so called, where the Cid camps.",
  "Anssuor": "Ansur González, elder brother of the infantes of Carrión.",
  "Ansuórez": "Ansúrez, the family name of Gonzalo and Pedro Ansúrez, of the Carrión party.",
  "Arlançón": "The Arlanzón, the river of Burgos.",
  "Borriana": "Burriana, a town on the coast north of Valencia.",
  "Cabra": "Cabra, a castle in the south near Córdoba, where the Cid shamed count García.",
  "Claros": "The Montes Claros, the Atlas mountains of Morocco.",
  "Crespo": "Crespo, “the Curly-haired”, byname of count García of Grañón.",
  "Fita": "Hita, a town and castle on the Henares.",
  "Galín": "Galín García, a knight of the Cid, from Aragon.",
  "Gormaz": "Gormaz, a great castle on the Duero.",
  "Grañón": "Grañón, a town in the Rioja.",
  "Huesa": "Huesa, a town in the hills of Teruel.",
  "Miedes": "Miedes, a mountain range on the southern border of Castile.",
  "Quarto": "Cuart, a town just west of Valencia, with towers facing the city.",
  "Real": "Mont Real, Monreal, the hill on the Jiloca where the Cid camps.",
  "Verenguel": "Remont Berenguer, count of Barcelona, taken prisoner by the Cid.",
  "Yúcef": "Yúcef, king of Morocco, the Almoravid emir Yusuf.",
  "Çebolla": "Cebolla, a hill town near Valencia, the modern El Puig.",
  "Aladraf": "Aladraf, a Moor killed by the infante Fernando.",
  "Alançón": "The Arlanzón, the river of Burgos.",
  "Alcarrias": "The Alcarria, the upland country east of Guadalajara.",
  "Alcañiz": "Alcañiz, a town of Lower Aragon.",
  "Alcobiella": "Alcubilla, a town at the frontier of Castile.",
  "Alcoçeva": "Alcoceba, a place on the road to the Duero.",
  "Alfama": "Alhama, a town on the Jalón.",
  "Alucad": "Alucat, a place in the hills near Valencia.",
  "Anquita": "Anguita, a town with caves on the upper Tajuña.",
  "Anssuórez": "Ansúrez, the family name of Gonzalo and Pedro Ansúrez, of the Carrión party.",
  "Bado": "Vado de Rey, the “King’s Ford” on the Duero.",
  "Baltasar": "Balthazar, one of the three Magi.",
  "Birbón": "Count Don Beltrán, a magnate at the court of Toledo.",
  "Bovierca": "Bubierca, a village on the Jalón.",
  "Calvarie": "Calvary, where Christ was crucified.",
  "Can": "Can, in Spinaz de Can, “Dog’s Thorn”, a place near the Duero.",
  "Daroca": "Daroca, a town on the Jiloca.",
  "Denia": "Denia, a port south of Valencia.",
  "Elpha": "Elpha, a figure of legend said to be shut up in caves by the Duero.",
  "Fariza": "Ariza, a town on the upper Jalón.",
  "Figueruela": "La Figueruela, a halting place on the Cid’s road.",
  "Foz": "La Foz, the gorge of the Jalón.",
  "Fronchales": "Fronchales, a village in the mountains of Albarracín.",
  "Fróila": "Count Don Froila, a magnate at the court of Toledo.",
  "Griza": "Griza, a place passed on the way to the Duero.",
  "Longinos": "Longinus, the blind soldier who pierced Christ’s side and was healed.",
  "Mal": "Mal Anda, byname of a knight, sent as a guide.",
  "Mon": "Mont Real, Monreal, the fortress on the Jiloca.",
  "Mudo": "Mudo, “the Mute”, the taunting nickname of Pero Vermudoz.",
  "Navas": "Navas de Palos, a village where the Cid crosses the Duero.",
  "Oca": "Oca, the old district of the Montes de Oca, east of Burgos.",
  "Ovirna": "The Ubierna, the river by Bivar, with the Cid’s mills.",
  "Palos": "Navas de Palos, a village on the Duero.",
  "Quinea": "Quinea, in the calzada de Quinea, an old Roman road crossed by the Cid.",
  "Siloca": "Siloca, the Jiloca, a river of Aragon.",
  "Spinaz": "Spinaz de Can, “Dog’s Thorn”, a place near the Duero.",
  "Tamín": "Tamín, the Moorish king of Valencia.",
  "Téllez": "Diego Téllez, a vassal of Álvar Fáñez.",
  "Yúceff": "Yúcef, king of Morocco, the Almoravid emir Yusuf.",
  "Çetina": "Cetina, a town on the Jalón.",
  "Çocodover": "Zocodover, the market square of Toledo.",
  "Çorita": "Zorita, a town and castle on the Tagus.",
};
