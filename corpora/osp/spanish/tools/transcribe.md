# Page transcription prompt

Each page image (`pages/<leaf>.jpg`) went to a vision language model, a page per request, with this prompt; its reply is
`llm/<leaf>.txt`.

```text
Transcribe one printed page of Ramón Menéndez Pidal's 1913 edition of the Poema de mio Cid (Clásicos Castellanos).
Use the Read tool to view the image /tmp/cid/pages/${leaf}.jpg (read it; zoom is not needed). Then reply with ONLY
the transcription in the format below, nothing else.

Transcribe only the MAIN TEXT above the horizontal rule: skip the running head (CANTAR DEL ... and page number) and
all footnotes below the rule.

Output one line per item, in page order:
- A verse of the poem: "V <n> | <first hemistich> | <second hemistich>". <n> is the verse number printed in the left
  margin on that line exactly as printed (e.g. 480, 481b), or "-" when the margin is empty. The two hemistichs are
  separated on the page by a wide gap; write " | " for the gap. If a verse has no visible gap, write it as one
  hemistich: "V - | whole verse".
- If the end of a long verse is printed on the line above or below with an opening bracket at the right margin
  (e.g. "[por nada."), join it to the end of its own verse and drop that bracket.
- A tirada heading: "T <number as printed, roman or arabic>" on its own line, then "H <summary>" for the small-caps
  summary below it (write it in normal sentence case with capitals only where Spanish needs them: first word,
  proper names; keep the parenthetical parts and dashes).
- A paragraph of prose in the main text (the editor's prose supplied from the chronicles, usually italic):
  "P <text>" one line per paragraph, joining line-end hyphenations. Ignore the small line numbers (5, 10, 15)
  printed in the right margin of prose.
- "CANTAR <title>" if a cantar title is printed on this page.

Character rules: reproduce the Spanish exactly as printed, with every accent (á é í ó ú), ç, ñ, ü, and punctuation
including ¿ ¡ ; : . , and the quotation marks exactly as printed: opening “ at the start of a speech, ” at the start
of a continued speech line, closing ” (use the curly characters “ and ”). Keep square brackets [ ] that the editor
prints around supplied text. Wrap every italic stretch of the main text in braces { } (italic = editorial
correction or addition); roman text has no braces. Do not modernize, correct or complete anything: copy what the
page prints, letter by letter.
```
