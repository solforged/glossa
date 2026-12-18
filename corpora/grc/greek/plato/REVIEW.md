# Plato, *Apology*: review notes

The Greek is Burnet's Oxford text (1900), as tokenized and annotated in GLAUx 2.1 (`0059-002`). GLAUx checked all 481 sentences by hand. The reader builds the printed text from GLAUx's tokens, so the text and its annotation always agree ([lib/glaux-text.ts](../lib/glaux-text.ts)). GLAUx omits words Burnet deletes (26a *καὶ ἀκουσίων*), keeps his supplements (marked) and has no paragraphs. Each row is one Stephanus section, 17a–42a: 125 rows and 8,749 words.

The English in [apology.en.md](apology.en.md) is a new AI-assisted draft. Four translators each took a quarter. A second pass checked every section against the Greek for omissions, additions, accuracy, and text that had crossed a section boundary. About thirty boundary leaks and a few mistranslations were fixed (for example, 23a "does not mean this Socrates" became "means this Socrates"). **No reader of Greek has reviewed it yet.**

## Conventions

- Rows split mid-sentence wherever Burnet's Stephanus sections do, so the English sometimes stops mid-clause (17b/17c, 18b/18c, 19b/19c, 27e/28a, 31c/31d). This is deliberate. The alternative is rows by sentence, which would no longer cite exactly.
- Fixed renderings: ὦ ἄνδρες Ἀθηναῖοι “men of Athens”; ὦ ἄνδρες “gentlemen”; ὦ ἄνδρες δικασταί “judges”, used only from 40a and noted there; ἀρετή “virtue”; τὸ δαιμόνιον “the divine sign”; διαβολή “slander”; θεοὺς νομίζειν “believe in the gods”, with a note at 24b.
- In the exchange with Meletus (24c–28a), turns are quoted inside the paragraph, as Burnet prints no speaker labels.

## Check first

1. **35b**: The Greek here reads ὑμᾶς χρή (“you must not…”). The English follows the common reading ἡμᾶς, “those of us who have a reputation”. Decide, and add a note if you keep ἡμᾶς.
2. **21a**: Chaerephon was ὑμῶν τῷ πλήθει ἑταῖρος. The draft says “a friend of your democratic party”. “A comrade of your people” is more literal.
3. **36b**: The draft leaves μαθών (“having learned”) unrendered.
4. **24e**: “By Hera, that is good news” is loose for εὖ γε… λέγεις.
5. **26e**: The note placing the orchestra in the Agora is conjecture, though hedged.
6. **36a**: The fine of a thousand drachmas, for a prosecutor who wins less than a fifth of the votes, needs a procedural note.
7. **40b–41a**: “the Great King” is not glossed as the Persian king.
8. Mid-sentence splits read stiffly: 17d/18a (“in which I had been brought up I spoke”), 18b/18c and 19b/19c (“making it so”), 36d/36e.

## Recommendations

- Collate the GLAUx text against Burnet's printed page before trusting the Greek for citation. Check especially the deletions GLAUx drops silently and the &lt;…&gt; supplements.
- *Crito* (`0059-003`) and *Phaedo* (`0059-004`) would complete the trial and death of Socrates. Both are dialogues, and GLAUx has no speakers. Take speaker turns from Perseus's TEI (`<sp>`/`<said>`) before adding them.
