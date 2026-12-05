import { expect, test } from "bun:test";
import { NOTE_MARK } from "../lib/prose";
import { parseLong } from "./long";

const answer = (content: string) => JSON.stringify({
  query: { pages: [{ title: "The Thoughts of the Emperor Marcus Aurelius Antoninus/Book VII", revisions: [{ slots: { main: { content } } }] }] },
});

test("chapters, verse set apart or broken by <br>, and notes in HTML", () => {
  const sections = parseLong(answer(`{{header|section=Book VII}}
{{c|{{larger|VII.}}
}}
{{dropinitial|W}}HAT is badness?<ref>See ''Life'', {{sc|iv.}} 3.<br/>A second line; τὸ ἡγεμονικόν.</ref> It is "that" which thou hast seen.
{{center block|
"Up to Olympus,<br />
{{right|{{sc|Hesiod}}, ''Works''.}}
}}
And then the rest.

2. It is not right to vex ourselves at things,<br/>{{gap|2em}}For they care nought about it.

==Footnotes==
{{reflist}}`), "7", "Long 7");
  expect(sections).toEqual([
    {
      chapter: "1", section: "1", paragraph: true,
      blocks: [
        { kind: "prose", text: `What is badness? ${NOTE_MARK} It is “that” which thou hast seen.` },
        { kind: "verse", lines: ["“Up to Olympus,", "Hesiod, Works."] },
        { kind: "prose", text: "And then the rest." },
      ],
      notes: ['See <i>Life</i>, iv. 3.<br>A second line; <span lang="grc">τὸ ἡγεμονικόν</span>.'],
    },
    {
      chapter: "2", section: "1", paragraph: true,
      blocks: [{ kind: "verse", lines: ["It is not right to vex ourselves at things,", "For they care nought about it."] }],
      notes: [],
    },
  ]);
});

test("a template it does not know, or a chapter out of order, stops the parse", () => {
  expect(() => parseLong(answer("{{dropinitial|A}}LL {{fancy|x}}\n==Footnotes=="), "7", "Long 7")).toThrow("unexpected template");
  expect(() => parseLong(answer("{{dropinitial|A}}LL.\n\n3. Next.\n==Footnotes=="), "7", "Long 7")).toThrow("chapter 3 after 1");
});
