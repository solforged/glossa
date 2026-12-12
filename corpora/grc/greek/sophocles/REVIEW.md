# Sophocles, *Antigone*: review notes

The Greek is the Perseus Digital Library's text, Francis Storr's Loeb (1912), as tokenized and annotated in GLAUx 2.1 (`0011-002`). GLAUx checked all 686 sentences by hand and names the speaker of every word. The reader builds the text from GLAUx's tokens ([lib/glaux-text.ts](../lib/glaux-text.ts)), and each unit that opens a turn carries the speaker's name. The result is 85 rows and 7,359 words.

In the choral and lyric passages, GLAUx keeps only the line numbers Perseus prints, about one in four. Some 100 numbered lines are therefore missing, and a numbered "line" there can hold two or three verses. The text is complete; only its lineation is coarse. Lines 1322–1324 and 1342–1344 are such cases.

The English in [antigone.en.md](antigone.en.md) is a new AI-assisted draft in plain, speakable prose. Five translators drafted it, and a second pass checked every row against the Greek and its speaker labels. **No reader of Greek has reviewed it yet.**

The second pass fixed construals and wrong notes. For example, 817 αὐτόνομος became "by a law of your own", and 823 now reads "a fate most like hers" (Niobe's). The 966 note had made Cleopatra the stepmother. The 904–920 note keeps only Herodotus 3.119, Aristotle *Rhet.* 1417a and Goethe to Eckermann (1827).

## Check first

1. **Speaker attributions that editors dispute:** 323 (φεῦ, the Guard here), 471–472 (Chorus), 935–936 (Chorus here; many editors give it to Creon). The draft follows GLAUx.
2. **117–125**: ἀντιπάλῳ δυσχείρωμα δράκοντος is taken with the dragon as Thebes and the foe as the Argive attacker.
3. **The strophe divisions** of the odes at 100–161, 332–375, 582–625, 781–800, 944–987 and 1115–1152 were inferred by the translators from GLAUx's coarse lineation. Check them against Jebb.
4. **1282**: παμμήτωρ is "the true mother". "Mother of all of them" is the other reading.
5. **367**: θεῶν τʼ ἔνορκον δίκαν is ambiguous.
6. Two stage directions were added at 444–446, "(To the Guard.)" and "(To Antigone.)", to show who is addressed. Keep or drop them.

## Recommendations

- To print lyric passages verse by verse, take the line breaks from Perseus's TEI and lay them over GLAUx's tokens. That is a separate change to the builder.
- The other six plays are in GLAUx (`0011-001` to `0011-008`), with speakers. Each needs only an entry in [sources.ts](sources.ts), a work in [site.ts](site.ts) and its English. *Oedipus Tyrannus* (`0011-004`) is the obvious next.
