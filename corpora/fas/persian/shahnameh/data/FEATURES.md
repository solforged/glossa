# Word classes and features of the Persian annotation

The classes and the closed feature inventory of `conllu/` ([ANNOTATION.md](ANNOTATION.md) has the layout, splitting
and lemmas). `packs/fas/morph.ts` labels exactly these.

## Classes

UD classes: NOUN, PROPN (persons, places, horses: رخش), VERB, AUX (the copula when it links a predicate, شدن and
گشتن as "become" stay VERB; خواستن before a short infinitive), ADJ, ADV, ADP (prepositions and the postposition را),
CCONJ (و، یا), SCONJ (که، چون when "when/since/as", اگر، تا "so that/until"), PRON, DET (این، آن، هر، همه، یکی before a
noun), NUM, PART (همی written apart; the vocative ای), INTJ, PUNCT, X.

## Features

Only these (check.ts refuses others):

| Feature | Values | On |
|---|---|---|
| Number | Sing, Plur | nouns, names, pronouns, finite verbs, adjectives used as nouns in the plural |
| Person | 1, 2, 3 | pronouns, finite verbs |
| Tense | Past, Pres | finite verbs and participles: past stem Past, present stem Pres |
| Mood | Ind, Sub, Imp, Opt | finite verbs: Imp imperative (`بگوی`, `مکن`), Opt the old optative (`باد`, `مباد`, `کناد`), Sub a present form in a subjunctive use (purpose after تا, condition, wish), Ind otherwise |
| Aspect | Imp | continuous forms with می or همی (written apart or joined) |
| VerbForm | Fin, Inf, Part | every verb: Fin finite, Inf infinitive (also the short infinitive after خواستن), Part participle (`رفته`, `نارسیده` as a verb form) |
| Polarity | Neg | verbs with ن or م (`نبود`, `مکن`), and the negative words نه، هیچ |
| PronType | Prs, Dem, Int, Rel, Ind, Tot, Neg | pronouns, determiners, interrogative adverbs (چرا، کجا) |
| Reflex | Yes | خود، خویش، خویشتن |
| Definite | Ind | a noun or adjective with the indefinite ی (`تندبادی`, `شیری`) |
| Degree | Cmp, Sup | adjectives and adverbs in تر, ترین |
| NumType | Card, Ord | numerals (`دو`, `ده`, `نخست`, `دوم`) |

Nouns get Number; a finite verb gets Number, Person, Tense, Mood, VerbForm (and Aspect, Polarity when they apply);
features are written sorted by name, `Name=Value|Name=Value`, as UD requires.

## Settled cases

- چو/چون "like" before a noun is ADP; before a clause ("when, as, since") SCONJ.
- بودن and هستن "exist, be there, stay" are VERB; linking a predicate, or forming a perfect, AUX. شدن "become" is
  VERB; forming a passive (کشته شود) AUX.
- A perfect written as one word is split: participle + personal ending (`دیده‌ام` = `دیده‌` + `ام`, `شدستی` = `شد` +
  `ستی`), the participle VERB with VerbForm=Part|Tense=Past, the ending AUX with lemma بودن.
- همی written apart is PART (lemma همی), and its verb gets Aspect=Imp; the old ending ـی of repeated action
  (`خواندندی`) gets no feature.
- The short infinitive after خواستن، یارستن، بایستن، توانستن، دانستن is VERB with VerbForm=Inf. A past form after
  فرمود تا keeps Mood=Ind: Sub is for present forms.
- که introducing a relative clause is SCONJ, as introducing a content clause.
- A finite verb always has Mood (Ind unless Sub, Imp or Opt applies), Number, Person, Tense (the imperative and the
  optative have none) and VerbForm=Fin.
- A personal pronoun has Number, Person and PronType=Prs; the reflexives خود، خویش، خویشتن have PronType=Prs|Reflex=Yes
  alone.
- Demonstrative, indefinite, total and negative pronouns (آن، این، همین، کس، یکی، همه، هر، هیچکس) have Number (Plur
  when plural in form or sense: همه "all of them", آنان) and PronType.
- Interrogative and relative pronouns (که، چه، کی، کدام، هرچه، آنچه) have PronType alone; یکدگر and هم "each other"
  have Number=Plur alone. A determiner has PronType alone (Polarity=Neg too for هیچ).
- وی joined to a preposition (`بدوی`، `زوی`، `کزویست`) is the old form اوی, lemma او; وی standing alone is وی.
- An adjective used as a noun in the plural stays ADJ (`دلیران`، `بزرگان` "the nobles"); پیلتن and تهمتن standing for Rostam's
  name are PROPN, as epithets (`گو پیلتن`) ADJ. The forms in ـان of manner (`گریان`، `دوان`، `خرامان`) are ADJ under
  their own lemma. نه "not" is ADV, also in وگرنه.
