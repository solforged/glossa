# Plato, *Crito*: review notes

The Greek is John Burnet's Oxford text (1900), as GLAUx 2.1 tokenizes and annotates it, with its speakers (`0059-003`). All of its annotation is checked by hand, and every one of its 4,175 words has an analysis. GLAUx misreads one perfect, ἐστερῆσθαι (44b), as a lemma εἰστερέω, which [build.ts](build.ts) maps to στερέω.

The English in [crito.en.md](crito.en.md) is a new AI-assisted draft, one row per Stephanus section, with each speaker named at each turn. **No reader of Greek has reviewed it yet.**

Four translators drafted it, two reviewers checked every section against the Greek, and an auditor read it again. The review fixed, for example, 45e–46a (the affair has slipped away from us), 50d (ἀλλά), 50e–51a (what Socrates could not do back to his father), 51b (δεῖσθαι, "be bound") and 54d (εὖ ἴσθι). It also kept the cues and the quotation marks of the Laws' speech consistent.

## Conventions

- Stephanus sections often break mid-sentence. The English breaks as near the same place as English allows, and a turn that runs on into a new section repeats its speaker's cue.
- The Laws' speech (50a–54d) is in double quotation marks within Socrates' turn, reopened at each section. The replies it imagines from Socrates or Crito are in single quotation marks.
- Key terms keep one rendering each: ἀδικεῖν is "do wrong", κακῶς ποιεῖν "do harm", κακῶς πάσχειν "be ill-treated", ὁμολογίαι "agreements".

## Check first

1. **44b**: GLAUx's quotation marks around the dream's line of Homer are unbalanced, so the Greek column shows a stray mark there. The English quotes the line correctly.
2. **50e** ὥστε ἅπερ πάσχοις ταῦτα καὶ ἀντιποιεῖν: taken in the negative sense ("so that you could not do back…").
3. **50c**: whether ἦ καὶ ταῦτα ὡμολόγητο … ἢ ἐμμενεῖν is one question or two.
4. **53a** οὐ καταγέλαστός γε ἔσῃ: the condition (if he obeys and leaves lawfully) may need to be explicit in English.
5. **46b** τῶν ἐμῶν μηδενὶ ἄλλῳ πείθεσθαι: the rendering is literal and slightly odd.

## Recommendations

- The *Euthyphro* is now in the reader too: see [REVIEW-euthyphro.md](REVIEW-euthyphro.md). The *Phaedo* (`0059-004`) is in GLAUx, and the build takes it by adding a `WORKS` entry.
