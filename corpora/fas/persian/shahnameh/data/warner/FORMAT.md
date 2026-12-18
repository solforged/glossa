# Warner's English: transcription format

`sohrab.txt` is Arthur George and Edmond Warner's translation of the story of Suhráb (*The Sháhnáma of Firdausí*,
vol. II, London: Kegan Paul, 1906, Part III, pp. 118–187), transcribed from the scan of the Internet Archive's copy
`FirdausiShahnamaTrWarnerVol2` (leaf n = printed page + 8) and checked line by line against the page images. The
Archive's OCR (ABBYY) drops every accent and confuses R with E or K; the transcription restores what the page prints.

The file is UTF-8 plain text, read by `lib/warner.ts`:

- `@p 120` on a line of its own: the printed page that begins here, right before the first line of that page's text.
  When that line begins a new paragraph, the blank line that separates paragraphs comes before `@p`.
- `# Argument`, `# Note`: the prose introduction before § 1. Each paragraph of prose is one line; paragraphs are
  separated by a blank line.
- `§ 5 The Birth of Suhráb`: a section heading, the section number and its italic title as printed.
- Verse: one printed line per line. A blank line separates verse paragraphs: a new paragraph is where the page indents
  a line (a new speech, a turn in the narrative) or leaves space between stanzas.
- A paragraph that starts in the middle of a printed line (the indented half-line after "To have a share in him.")
  starts on a new line.
- In rhymed stanzas (the Prelude) the page indents alternate lines for the rhyme. That indent is not a new paragraph;
  only the space between stanzas is.
- `{V. 435}` at the start of a line: the marginal reference to Vullers's page beside that printed line
  (`{C. 312}` for Macan's). The rest of the line follows after one space.
- `[^120.1]` right after the word the footnote mark follows: page 120's footnote 1. The note itself is a line
  `[^120.1]: text` right after the paragraph that holds the mark (before the blank line).
- Spelling as printed, with its accents (Suhráb, Tahmína, Afrásiyáb, Írán, Túrán, Kai Káús, Gúdarz, Gív, Zábulistán)
  and its archaisms (chace, blee, wotteth). Words hyphenated across a line or page end are joined; a hyphen the
  word keeps (lion-heart, out-toppeth) stays.
- Punctuation: curly quotes “ ” ‘ ’, the apostrophe ’ (’Tis, ne’er), the em dash — without spaces, no space before
  : ; ? ! (the printer's thin spaces are typographic). The page's own punctuation otherwise, unchanged.
- Running heads (KAI KÁÚS, THE SHÁHNÁMA OF FIRDAUSÍ) and page numbers are left out; `@p` marks the page instead.
