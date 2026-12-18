# Annotating the Persian

`conllu/<section>.conllu` holds the lemma, word class and morphology of every word of a Ganjoor section, one sentence
per couplet: Stanza's draft (`tools/tag.py`) corrected by these rules in two passes by a language model.
`tools/check.ts [section…]` checks a file against the text, the rules and the metre. Classes and features:
[FEATURES.md](FEATURES.md); vowels: [VOWELS.md](VOWELS.md).

## Layout

```conllu
# generator = …                     (first block only)

# sent_id = 112                     the couplet's number in the story
# section = sh5.1                   Ganjoor's section and couplet
# text = چو نه ماه بگذشت بر دخت شاه ... یکی پورش آمد چو تابنده ماه
# vocalized = چو نُهْ ماه بِگذَشت بَر دُختِ شاه ... یِکی پورَش آمَد چو تابَندَه ماه
1	چو	چون	SCONJ	_	_	_	_	_	_
…
8	...	...	PUNCT	_	_	_	_	_	_
9	یکی	یکی	DET	_	PronType=Ind	_	_	_	_
10-11	پورش	_	_	_	_	_	_	_	_
10	پور	پور	NOUN	_	Number=Sing	_	_	_	_
11	ش	او	PRON	_	Number=Sing|Person=3|PronType=Prs	_	_	_	_
…
```

- Ten tab-separated columns. Columns 5, 7, 8 and 9 (XPOS, HEAD, DEPREL, DEPS) are `_`: there is no syntax.
- `# text` is the couplet exactly as Ganjoor prints it, the hemistichs joined by ` ... `; the tokens rebuild it.
  `...` is a PUNCT token of its own. Never change the text: its quirks (`براید` for برآید, a stray mark) stay.
- A token is a space-separated written word, or a punctuation mark (، ؟ !) split from the word it touches, with
  `SpaceAfter=No` in MISC on the token before a mark that has no space before it. MISC is `_` otherwise.
- A written word that holds several words gets a range line (`10-11 پورش`, all other columns `_`, MISC only
  `SpaceAfter=No` if needed), then one line per word. **The words' forms joined give the written word exactly**,
  zero-width non-joiner included: `دادست` = `داد` + `ست`, `کزین` = `ک` + `ز` + `ین`, `بخاک` = `ب` + `خاک`.

## What to split

Split, as words of their own:
- the prepositions ب (به) and ز (از) joined to the next word: `بخاک` ب + خاک, `زکین` ز + کین;
- که and و joined in front: `کزین` ک + ز + ین, `وزان` و + ز + ان, `ودیگر` و + دیگر, `کاندر` ک + اندر;
- the demonstratives after a preposition: `ازین` از + ین, `بدین` بد + ین, `بدان` بد + ان, `بران` بر + ان, `زو` ز + و
  (او), `بدو` بد + و (او);
- the pronoun clitics ـم ـت ـش ـمان ـتان ـشان (and after a vowel ـیم ـیت ـیش): `پورش` پور + ش, `خوانیمش`
  خوانیم + ش;
- the enclitic copula ـست ـم ـی ـیم ـید ـند when it is the verb "to be": `دادست` داد + ست, `شیرست` شیر + ست,
  `کیست` کی + ست, `چیست` چی + ست.

Do not split:
- verb prefixes and endings: `بگذشت`, `نیامد`, `میرفت`, `همی‌گفت` are one word each;
- the plural (ان، ها) and the indefinite ی (`تندبادی`): features, not words;
- ezafe, which the text does not write (`گفتهٔ` is one word);
- `مرا`، `ترا`، `ورا`، `مارا`، `کرا` (pronoun + را): one word, the pronoun, in the object sense;
- the negative copula `نه‌ای`: one word, as `نیم`, lemma هستن;
- compounds written as one word (`پیلتن`، `جهانجوی`، `گلرخ`) and compound verbs written as one (`براید` is
  برآمدن); when a preverb is written apart (`بر نشد`, `فرود آمد`), each written word is a token.

## Lemmas

The lemma is the word's dictionary form, unvocalized, spelt as Steingass prints its headword when Steingass has
the word (`bun corpora/shahnameh/tools/lookup.ts <word>` shows his entries):
- verbs: the infinitive. `بگذشت` گذشتن, `گوید` گفتن, `براید` برآمدن, `افگند` افگندن (Steingass's spelling, as the text's);
  the copula ـست، است and its persons: بودن; `هست`, `نیست` هستن (`نیست` with Polarity=Neg); `باد` بودن (Mood=Opt);
- nouns and adjectives: the singular without endings: `دلیران` دلیر, `تندبادی` تندباد; a comparative or superlative
  its positive, with Degree (`برتر` بر, `بتر` بد), except مهتر "chief" and کهتر "servant" as nouns;
- pronoun clitics: the full pronoun (ـم من, ـت تو, ـش او, ـمان ما, ـتان شما, ـشان ایشان); `ین` این, `ان` آن;
- poetic short forms: the full word: ز از, ب به, ک که, گر/ار اگر, چو چون, ور/وگر اگر (with و split off when written
  together: `وگر` و + گر), زو از + او, سوی سو, سپه سپاه, گه گاه,
  گهر گوهر, دگر دیگر, ایچ هیچ, ابا با;
- names: the name as the text writes it (`کاووس`, `سهراب`, `گردآفرید`); Steingass often has it. A name the text
  writes in two words (`گرد آفرید`) is two PROPN tokens, each with the whole name as lemma (گردآفرید).
- compounds the text writes in two words (`لشکر گه`, `کینه جوی`): the compound as lemma of both, with its class and
  features, when Steingass has it (لشکرگاه) or its second part is a present stem (کینه‌جو); else a lemma per word.
- spelling: the standard spelling, without vowel marks, with a zero-width non-joiner where Persian writes one
  (بی‌هنر). Where Steingass spells a word otherwise (خرشید, پلنک, هزبر), keep the standard spelling (خورشید, پلنگ,
  هژبر): `lib/aliases.ts` names his entry for it.
