# How the German text was made

Theodor Mommsen, *Römisches Staatsrecht*, Bd. 1, 3rd edition (Leipzig: S. Hirzel, 1887), from the University of
Michigan copy that Google scanned: Internet Archive item
[`handbuchderrmis06wissgoog`](https://archive.org/details/handbuchderrmis06wissgoog) (its metadata says 1871; the
title page reads *Dritte Auflage*, 1887). The book is in the public domain.

1. Page images: `https://archive.org/download/handbuchderrmis06wissgoog/page/n<leaf>.jpg` (3310 × 5120). Printed page
   *p* of the text is leaf *p* + 33; the prefaces (pp. VII–XVI) are leaves 12–21.
2. Two OCRs of each page: the Archive's own (`_hocr_searchtext.txt.gz`, cut into pages by `_hocr_pageindex.json.gz`)
   and Apple Vision's (`tools/ocr.swift`, German). They fail differently: the Archive's misreads letters (*Beekersehen*,
   *nnd*, *Yon*), Apple's drops whole lines and misreads umlauts (*Handbtichern*).
3. A word-level diff of the two, hyphenation joined, and each disagreement decided against the page image. Paragraph
   breaks, footnotes and their numbers were read off the image.
4. The text keeps the 1887 spelling and punctuation, joining only words hyphenated at line ends. Hyphens that belong to
   the text (*Stück- und Flickwerk*) are kept. Mommsen's single quotes are ‘ ’.

## What is left out

- The running heads and page numbers (a row's id gives the page), the marginal summaries (they repeat the table of
  contents), and the page numbers of the second edition printed in the margin.
- The footnote markers in the German: each footnote is attached to the row on its page, and the English marks its
  place.

## Misprints corrected

| Page | Print | Text |
| --- | --- | --- |
| VIII | *eine weit grössere Ausdehung* | *Ausdehnung* |
| X | *geschehen ist,. zu bezeichnen* | *ist, zu* |
| XII | *das Wesen des Geschwornen darzustellen, Wenn daher* | *darzustellen. Wenn* |
| 13 | *Oberamt nnd* | *und* |
| 19 n. 2 | *S. 16 A 1* | *S. 16 A. 1* |
| 21 n. 3 | Zonaras quotation without its full stop | full stop added |
| 22 n. 1 | *astionum* (as the scan seems to read) | *actionum*, as in Dig. 19, 5, 2 |
| 26 n. 1 | *Polybios sagt (6. 12, 2)* | *(6, 12, 2)* |
| 35 | *resultßrende* (a damaged letter) | *resultirende* |
| 38 n. 4 | *funfzigtägige* | *fünfzigtägige* |
| 46 | *nicht gegeben hat. vielmehr* | *hat, vielmehr* |
| 55 n. 2 | *Liv. 22, 28* (of the Macedonian war of 557) | *32, 28* |
| 56 | *Zwar griff auch iu diese* | *in* |
| 56 n. 3 | *(Liv. 32, 28,.9)* | *(Liv. 32, 28, 9)* |
| 57 nn. 2, 4 | *Liv,* | *Liv.* |
| 57 n. 7 (on p. 58) | *iu den von Gellius* | *in* |
| 59 | *Domilicirung* | *Domicilirung* |
| 60 | *Titel zn geben* | *zu* |
| 61 | *zn entwickeln* | *zu* |
| 62 | *Kriegsgeschäfte, welcher innerhalb* | *welche* |
| 63 n. 2 | *templum verstauden*; *das juliche Municipalgesetz* | *verstanden*; *julische* |
| 64 | *auspiciumurbanum* | *auspicium urbanum* |
| 67 n. 4 | *propiusve it oppidum* | *id* |

# Rohde, *Der griechische Roman* (1876)

Erwin Rohde, *Der griechische Roman und seine Vorläufer* (Leipzig: Breitkopf und Härtel, 1876), the first edition,
from a copy Google scanned: Internet Archive item
[`bub_gb_Z8PDE6tgCX0C`](https://archive.org/details/bub_gb_Z8PDE6tgCX0C). The book is in the public domain. The second
(1900) and third (1914) editions, published after Rohde's death, add material; this text is the first edition of 1876.

1. Page images: `https://archive.org/download/bub_gb_Z8PDE6tgCX0C/page/n<leaf>.jpg` (2500 wide). Printed page *p* is
   leaf *p* + 17; the preface (pp. VII–X) is leaves 12–15.
2. Six OCRs of each page: the Archive's own of this copy and of two other copies of 1876
   ([`dergriechischer03rohdgoog`](https://archive.org/details/dergriechischer03rohdgoog),
   [`bub_gb_AGoNAAAAQAAJ`](https://archive.org/details/bub_gb_AGoNAAAAQAAJ)) and of the second edition
   ([`bub_gb_weFxAAAAIAAJ`](https://archive.org/details/bub_gb_weFxAAAAIAAJ), catalogued as 1876), and Apple Vision's
   (`tools/ocr.swift`, compiled with `swiftc`) of this copy and of `dergriechischer03rohdgoog`.
3. A word-level vote of the six, hyphenation joined, then every page read against its image. The Archive's OCRs of
   the different copies share errors (*Hesse* for *liesse*), so the vote only proposes; the image decides. Paragraph
   breaks, footnotes, note markers and the Greek were read off the image.
4. The text keeps the 1876 spelling and punctuation, joining only words hyphenated at line ends. The space the printer
   set before commas, colons and semicolons is dropped. Letter-spaced emphasis is not marked.
5. Rohde's guillemets » « and apostrophes ’ are kept, but not the » he repeats at the start of each line of a long
   quotation. The Greek raised stop is the middle dot · (U+00B7).

## What is left out

- The dedication to Otto Ribbeck, the table of contents, running heads, page numbers and signatures.
- The footnote markers in the German: each footnote is attached to the row that carries its marker, and the English
  marks its place.
- The addenda (Nachträge, pp. 543–545), the list of misprints (Druckfehler, p. 546), whose corrections are made in the
  text (see below), and the index (Register, pp. 547–552).

The introduction has no printed heading; its title comes from the table of contents. Its numbered parts (2, 3) and
those of Parts One to Four are printed as headings, and their titles are the first sentence of their entries in the
table of contents.

## Misprints corrected

Pages marked † are corrections Rohde lists himself among the misprints on p. 546, which also asks for the comma on
p. 360; the others were found in proofreading.

| Page | Print | Text |
| --- | --- | --- |
| 12 † | *dieser Sagen zu schwinden begonnen* | *begannen* |
| 21 n. 3 † | *namentlich dann in den nächtlichen Seelenleiden der Medea* | *in der Schilderung der nächtlichen Seelenleiden* |
| 22 n. 1 † | *an den Bergk achte* | *dachte* |
| 28 † | *so müsste doch wiederum die Liebesleidenschaft* | *musste* |
| 36 † | *aus jener verbrecherischen Liebe zum Landesfeinde hervorgehen liess* | *liessen* |
| 48 † | *Damajanti, die des Mahabharata erzählt* | *das* |
| 56 | *ἐρωτικόι* | *ἐρωτικοί* |
| 61 | *die Liebe aber der Hetärea aufbehalten* | *Hetäre* |
| 61 † | *Komedie* | *Komödie* |
| 72 n. 3 (on p. 73) † | *von der Lectüre des Antimachus herkommen läst* | *lässt* |
| 82 | *durchaus Mode. derartige abgeschlossene Bilder* | *Mode, derartige* |
| 85 n. 1 † | *wie erklär* (at the foot of the page; p. 86 goes on *es sich*) | *erklärt* |
| 87 n. 1 † | *Cydippe non est oris, Homeris bei* | *Homere, tui* |
| 88 † | *Meisterschaft des Dichters, die mit klarem Bewusstsein* | *der* |
| 96 | *gewesen zu zein* | *sein* |
| 128 | *in seine Erzählung eindrängt. und* | *eindrängt, und* |
| 130 | *Methamorphosen* | *Metamorphosen* |
| 139 | *ursprünlich* | *ursprünglich* |
| 139 n. 1 (on p. 141) † | *eines bloss recitiren Gedichtes* | *recitirten* |
| 143 n. 2 (on p. 144) † | *dem Parthenius vindiicirten Sage* | *vindicirten* |
| 153 n. 3 † | *τοῦ λείμωνος* | *λειμῶνος* |
| 158 n. 2 (on p. 159) | *ein siebenbürgisches Märchen be* | *bei* |
| 158 n. 2 † | *des νάρκισσος zu, ἀνεμώνῃ* | *zur* |
| 158 n. 2 † | *(Walz Rhet. I 270). — Geopon. XI 29* | *=* |
| 169 | *Emfindungsweise* | *Empfindungsweise* |
| 169 | *nach der verlorenen Sicherhei des Lebens* (at the end of a line) | *Sicherheit* |
| 185 n. 2 (on p. 186) † | *nunmehr liessen sie den Anfang* | *vielmehr* |
| 187 n. 1 † | *in der Briefmosaik III 17* | *in das* |
| 187 n. 1 (on p. 188) † | *die ἀρχὴ τῆς πυρείας* | *πορείας* |
| 187 n. 1 (on p. 189) † | *eine Nachlässigkeit in c. 39* | *29* |
| 190 † | *das Zerrbild derselben, welche Lucian* | *welches* |
| 198 | *dem philosopischen Musterstaat* | *philosophischen* |
| 212 | the second note numbered *1)* | *2)* |
| 221 † | *der, die Hauptstadt Panara umgebende Ebene* | *umgebenden* |
| 222 | *in die pragmatische Mythendeutung ein. zu deren Aufnahme* | *ein, zu* |
| 232 † | *in welchen Lucian dieses* | *welchem* |
| 233 n. 1 (on p. 234) † | *also das ἐγκέφαλον φοίνικος* | *den ἐγκέφαλος* |
| 233 n. 1 (on p. 238) † | *Andere bis F. A. Wolf* | *bei* |
| 235 † | *in den Berichten pes Jambulus* | *des* |
| 239 n. 2 (on p. 240) | *Hierocles in seinen abenteuerlichsn Φιλίστορες* | *abenteuerlichsten* |
| 240 n. 1 (on p. 241) † | *κατὰ τοῖς χιλίους στίχους* | *τούς* |
| 243 † | *finden wir nun in der Einleitung* | *nur* |
| 247 † | *in Philostrat’s »Heroica«* | *»Heroicus«* |
| 247 n. 1 (on p. 248) † | *welches Antheus den mit ihm Herumschwärmenden* | *Antheas* |
| 247 n. 1 (on p. 248) † | *Denn wenn Asopodor sich rühmte* | *Antheas* |
| 250 † | *d. i. in der Sammlung seiner* | *d. i. der Sammlung* |
| 253 n. 2 (on p. 254) † | *über des Pythagores Reisen* | *Pythagoras* |
| 266 † | *die wundenbarsten Nachrichten* | *wunderbarsten* |
| 266 † | *ihre unfreiwillige Versündigung gegen ihre Eltern gesühnt haben würde* | *würden* |
| 269 n. 1 (on p. 270) † | *die erste von Helicon nach Delphi* | *vom* |
| 272 | *760 Nächte«, Dinias der Arkader* | *»Dinias* |
| 274 † | *jene aberteuerliche Gelehrsamkeit* | *abenteuerliche* |
| 280 † | *die weltlenkende und vewirrende Macht* | *verwirrende* |
| 281 | *in dem Volksbewustsein* | *Volksbewusstsein* |
| 284 | *in einer ewig »jenseits» gelegenen Welt* | *»jenseits«* |
| 288 † | *in leidlichem Frieden blühen- / ten Städten* | *blühenden* |
| 320 † | *des innersten Wesens der Dinge entbrannten aufs Neue* | *entbrannte* |
| 328 | *fördersam ent- / entgegenkamen* (the syllable repeated across the line break) | *entgegenkamen* |
| 331 | *eingemauerte antike Bruckstücke* | *Bruchstücke* |
| 346 n. 2 † | *Schauplatzt* | *Schauplatz* |
| 360 † | *müssen wir wider Willen, bei dieser Vertheilung* | *müssen wir, wider Willen, bei* |
| 371 † | *Erzähhlung* | *Erzählung* |
| 385 † | *Hipothous* (twice) | *Hippothous* |
| 386 | *Hipothous* | *Hippothous* |
| 397 | the third note numbered *2)* | *3)* |
| 402 | *Dichters. ein wenig* | *Dichters, ein* |
| 423 n. 4 † | *Zeit vo* | *vor* |
| 429 † | *bis her* | *bisher* |
| 439 n. 2 † | *Vorgaukelung* | *Vorgaukelungen* |
| 439 n. 2 (on p. 440) † | *poëtische Kunst* | *goëtische* |
| 458 † | *zusammenadirt* | *zusammenaddirt* |
| 463 | the second note numbered *3)* | *2)* |
| 468 † | *ergreift* | *angreift* |
| 470 † | *antretender* | *eintretender* |
| 515 † | *Zustände sind* | *Zustände ist* |
| 539 | *spätgriechisher* | *spätgriechischer* |

# Usener, *Götternamen* (1896)

How Usener's text was made, what is left out and the misprints corrected: [TEXT-usener.md](TEXT-usener.md).

# Droysen, *Geschichte des Hellenismus* I–II (1877–1878)

How Droysen's text was made, what is left out and the misprints corrected: [TEXT-droysen.md](TEXT-droysen.md).
