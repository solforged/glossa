# The tags

`tags.tsv` gives every word of `pidal.txt` a lemma, a modern Spanish lemma and its grammar, as a language model
(OpenAI's GPT-6.2 Astra) read them in context. They have not been checked by hand.

## Format

A line per verse or paragraph of prose: its key (`lib/pidal.ts` `keyed`: the verse's label, `14+1` for the first
unnumbered verse after 14, `L115P1` for the first paragraph of prose in laisse 115), then a tab-separated field per
word, in the order of `lib/pidal.ts` `tokenize`. A field is

    lemma modern UPOS feats

the Old Spanish lemma in the poem's spelling (*fablar*, *cavallo*), the modern Spanish lemma the reader looks up in
Wiktionary's Spanish entries (*hablar*, *caballo*), a Universal Dependencies part of speech, and UD features joined
by `|` (`_` for none). A word that joins several (*dél*, *nol*, *dixol*, *d’*) has a part per word, joined by ` + `,
each with its form before a colon: `de:de de ADP _ + él:él él PRON Case=Nom|…`.

Tense follows the UD Spanish treebanks, with two values of its own: `Tense=Past` is the preterite (*fabló*),
`Tense=Pqp` the old pluperfect indicative in *-ra* (*pararan*, 'had arranged'); the future subjunctive (*fuéredes*)
is `Mood=Sub|Tense=Fut` and the conditional (*serié*) `Mood=Cnd`.

## How it was made

The verses went to the model about 120 words at a time, each request listing the verses and then every word with its
id (`14.3`, the third word of verse 14). The model answered a line per word, `id<TAB>word<TAB>analysis`; an answer
whose words did not match, or whose analysis was malformed, was asked again for the verses concerned. The
instructions:

    You annotate the Old Spanish of the Cantar de mio Cid (Menéndez Pidal's critical text, 1913) word by word, as Universal Dependencies does for Spanish (AnCora conventions), for a reader's word panel.
    
    For every word you get, write one line:
    <id> TAB <word> TAB <analysis>
    where <id> and <word> are copied exactly as given and <analysis> is
    
      lemma modern UPOS feats
    
    four fields separated by single spaces:
    - lemma: the Old Spanish dictionary form in the poem's own spelling (infinitive for verbs: fablar, aver, seer/ser, dezir, ir; masculine singular for nouns and adjectives: cavallo, mugier, grand; the nominative/stressed form for pronouns: yo, tú, él, ella, ellos, nos, vos, se; the base form for articles and determiners: el, un, este, aquel, so/su for 'his/her'; names as the poem usually spells them: Çid, Minaya, Álbar Fáñez as two names Álbar and Fáñez, Valençia, Burgos, Rodrigo, Ximena). Lower case except names. Keep ç, ss, f-, x, -ll- etc. as the poem writes them; no accent unless the lemma needs one to be read right (más, él, aý are fine).
      Personal pronouns, stressed or clitic, take the lemma of their person: yo (me, mí, migo), tú (te, ti, tigo), él (él, ella, ello, ellos, ellas, lo, la, los, las, le, les, ge as in gelo), nos (nos, nós), vos (vos), se (se, sí, sigo; Reflex=Yes). Possessives: mio (mio, mios, mie, mi), to (tu, to, tos), so (so, sos, su, sus, sue, sues), nuestro, vuestro. Articles: el (el, la, los, las, lo neuter), un.
    - modern: the modern Spanish lemma it corresponds to (hablar, haber, ser, decir, caballo, mujer, grande, él, nosotros for nos, vosotros for vos, Cid, Valencia, Jimena), or the Old Spanish lemma again when Spanish lost the word (cuyo exists; but e.g. 'ál' → ál, 'aguijar' → aguijar, 'conducho' → conducho). Names keep their modern spelling.
    - UPOS: one of ADJ ADP ADV AUX CCONJ DET INTJ NOUN NUM PART PRON PROPN SCONJ VERB.
    - feats: UD features as Feature=Value joined by |, in alphabetical order of feature, or _ for none. Use Gender (Masc, Fem), Number (Sing, Plur), Person (1, 2, 3), Case (Nom, Acc, Dat) for personal pronouns, PronType (Art, Prs, Dem, Rel, Int, Ind, Tot, Neg), Definite (Def, Ind) on articles, Poss=Yes on possessives, Reflex=Yes, Degree (Cmp, Sup) when marked, NumType=Card on numbers, Polarity=Neg on non/no/nin, VerbForm (Fin, Inf, Part, Ger), Mood (Ind, Sub, Imp, Cnd), Tense (Pres, Imp for the imperfect, Past for the preterite, Pqp for the -ra pluperfect, Fut). The future subjunctive (fuéredes, quisiere) is Mood=Sub|Tense=Fut; the conditional (podrié, serié) is Mood=Cnd. Participles carry Gender and Number (and Tense=Past).
    - AUX for aver and seer/ser in compound tenses and passives (an buolto, es metido), VERB otherwise; aver 'to have, possess' is VERB.
    
    Contractions and enclitics: when one written word joins several (dél = de + él, del = de + el, al = a + el, desta = de + esta, nol = non + lo, quel = que + le, dixol = dixo + le, tornós = tornó + se, nos = non + se when it means that, connusco = con + nos, dEspaña = de + España, d’ = de), give each part as its own analysis, in order, joined by " + ", each preceded by the part's form and a colon:
      de:de de ADP _ + él:él él PRON Case=Nom|Gender=Masc|Number=Sing|Person=3|PronType=Prs
    Only for real contractions; a single word has exactly one analysis with no form prefix.
    
    Menéndez Pidal's apostrophe marks an elided sound (no’ lo = nos lo, braço’ = braços, fuero’ = fueron, d’ = de), and his circumflex a contraction with aver (lâ = la + ha, mê = me + he, darlêdes = dar + le + hedes); analyse the word they stand for.
    
    Output only the lines, one per id, in order, with no commentary.