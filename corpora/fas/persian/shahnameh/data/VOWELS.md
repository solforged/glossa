# Vowels of the Persian

`# vocalized`, after `# text` in `conllu/` ([ANNOTATION.md](ANNOTATION.md)), is the couplet with the signs an
unvocalized text leaves the reader to supply: every short vowel, the ezafe, and the few signs that tell a long vowel
from a consonant. Taking them away must give `# text` back, Ganjoor's own signs included. Read the couplet as the
metre requires (motaqāreb, `u – – | u – – | u – – | u –`); `tools/check.ts` scans every hemistich (`lib/meter.ts`).

Vocalize as Khaleghi-Motlagh's critical edition does: the classical vowels, so بِ- for the verbal prefix (`بِگذَشت`),
خوَ for xwa (`خوَرد`, `خوَد`), دُختَر, شُدَن, سُخُن. Long vowels are not told apart from their Persian variants: ی is ī
or ē, و is ū or ō.

## Signs

- fatha `َ`, kasra `ِ`, damma `ُ` on every consonant a short vowel follows: `سُهراب`, `بَرگَشت`, `دِلیران`;
- the ezafe as a kasra on the word's last letter (`دُختِ شاه`, `پایِ`), or as a hamza `ٔ` on a silent ه
  (`نامَهٔ`). The ezafe after ا or و needs the ی the text writes (`خدای`);
- shadda `ّ` on a doubled consonant, and madda `ٓ` where the text writes ا for آ and the reading needs it
  (`براید` may stay `بَرایَد` or be `بَرآیَد`);
- sukun `ْ` only where a letter would otherwise be read as a vowel: a final ه that is pronounced after a short vowel
  (`نُهْ`, `دَهْ`, `سِپَهْ`), and a و or ی that closes a syllable after a consonant (`سَروْ`);
- sukun on the proclitic consonant of a contraction, whose vowel then follows it without a glottal stop: `کْاین` kīn,
  `کْاو` kū, `کْاِمروز` kimrūz, `کْاَندَر` kandar, `کْاَی` kay, `زْاَشتاب` zaštāb, `بْآفَرین` bāfarīn. A lone `وْ`
  is v taking the vowel of the next word (`وْ اَکنون` vaknūn).

Do not add a fatha before ا, or a kasra before a long ی: `بود`, `دِلیر`, not `بَاد`, `دِلِیر`; the check refuses them.

## Letters without a sign

- a consonant without a sign has no vowel after it: `بَرگَشت` is bar-gašt;
- ا after a consonant is ā. A word-initial ا takes a vowel sign (`اَز`, `اَندَر`), except before a bare و or ی, which
  it opens as a long vowel (`او`, `ایران`). آ is ā. An ا after a joiner opens its part the same way
  (`سَراپَردَه‌ای` -a-ī);
- و and ی after a consonant without a sign are ū and ī (`بود`, `دِلیر`); after a fatha they close the syllable as a
  diphthong (`نَو`, `کَی`); after a long vowel they are consonants (`پای`, `دیو`);
- و and ی are consonants before ا, at the start of a word before a vowel letter, ی before ی, and with a vowel sign
  (`جَوان`, `بِیامَد`, `یاد`, `ویلَه`, `تُویی`, `رَوِش`, `یِکی`);
- after a damma, و is a short u written long (`تُو`, `هَمچُو`, `سُویِ` su-yi, `بازُو`), but v before a single ی
  (`نُوی` nu-vī). Bare `تو`، `چو`، `دو` are read either way;
- خوا and خوی are xwā and xwī, the و silent; write xwa as `خوَ` (`خوَرد`) and keep Ganjoor's `خَور`, read the same;
- a word's last ه after a short vowel is silent (`نامَه`, `کِه`, `بِه`), and so is one before a joiner
  (`پَردَه‌سَرای`, Ganjoor's `تیرهْ‌شب`); after a long vowel or a consonant it is h (`شاه`, `کوه`);
- و standing alone is "and", read u after a consonant; write `وَ` when it is va. A bare و opening the second part
  of a pair is "and" too (`گُفت‌وگوی`).

## The metre

The check knows the licences of the metre:
- a word's last short vowel may count long;
- the vowel of a word that begins with one may take the consonant before it;
- a word's last short vowel may drop before it (`زِ آهَن` zāhan);
- a word's last ī or ū may shorten into a glide before it, or before و "and" (`تَلخی اَز` tal-xi-yaz, `پیروزی و`).

A pronoun clitic after a consonant keeps its fatha (`پورَش`) unless the metre wants it without (`جانت` jānt,
`نِیامَدش`): then leave the consonant before it bare.

Where the reading is right but the check cannot scan it (Ganjoor's text is faulty, or an ezafe inside a word it writes
joined must count long: `سَرِنامداران`), add `# metre = <why>` after `# vocalized`. The build then lets the couplet
through, and refuses the line once the check scans the couplet.
