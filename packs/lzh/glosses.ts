// One-line glosses (LanguagePack.glosses) where the Kyoto Treebank's commonest gloss for a word class misleads: it
// names one character's sense by another word ("sit down" for 居, "host" for 主) or a rarer one, or the word's tag has no
// gloss of its own and another class's shows ("evil" for the question particle 邪).
export const GLOSSES: Readonly<Record<string, string>> = {
  "以 ADV": "thereby; in order to; with it",
  "下 NOUN": "below; inferiors",
  "道 NOUN": "way; the Way",
  "謂 VERB": "say of; call; mean",
  "與 ADP": "with; and",
  "行 VERB": "walk, go; act, carry out",
  "上 NOUN": "above; superiors",
  "君子 NOUN": "gentleman, noble person",
  "主 NOUN": "ruler, master; host",
  "食 VERB": "eat; feed",
  "生 VERB": "live; be born; give birth",
  "居 VERB": "dwell, stay; occupy",
  "何 ADV": "why; how",
  "於 VERB": "be at; be in relation to",
  "諸 PRON": "it (fused with 於 or 乎)",
  "得 AUX": "can; get to",
  "與 ADV": "with (someone); together",
  "後 VERB": "come after; put last",
  "邪 PART": "question particle",
  "介 NOUN": "attendant, go-between; armor",
  "象 NOUN": "elephant; image, figure",
};
