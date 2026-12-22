// How the Gothic Bible's verses meet the King James Version's (scripts/core/proiel-bible.ts). PROIEL cites each token
// by Streitberg's verse, which follows the Greek editions' numbering; it differs from the King James Version's twice:
//
// - RENUMBER: Streitberg's 2 Corinthians 13:13 is the King James 13:14, and the Gothic Colossians ends with a verse the
//   Greek lacks (4:19, "remember my bonds"), which the King James Version has in 4:18.
// - JOINED: 2 Corinthians 13:13 of the King James Version ("All the saints salute you") is in Streitberg's 13:12.
// - LACUNAE: King James verses inside a chapter that the Gothic lacks, from the chapter's first extant verse to its
//   last. Most are leaves lost from the manuscripts; Luke 17:36 is not in the Greek the Gothic translates, and John
//   6:39 was skipped by the scribe.
import type { Passage } from "../../../scripts/core/proiel-bible";

export const RENUMBER: Readonly<Record<string, string>> = { "2COR 13.13": "13.14", "COL 4.19": "4.18" };

export const JOINED: readonly string[] = ["2COR 13.13"];

/** Streitberg's Philippians 3:13 stops after the King James's first clause; "but this one thing I do…" is in his 3:14. */
export const PASSAGES: readonly Passage[] = [
  { code: "PHIL", chapter: 3, from: 13, openings: ["but this one thing I do"] },
];

/**
 * The titles that open the books and the subscriptions that close them, which the King James verses do not hold: a line
 * of English for each of the Gothic's, in the King James's manner.
 */
export const HEADINGS: Readonly<Record<string, { Incipit?: readonly string[]; Explicit?: readonly string[] }>> = {
  MARK: {
    Incipit: ["The Gospel according to Mark beginneth."],
    Explicit: ["The Gospel according to Mark is ended.", "Glory be to thee, holy God.", "Amen."],
  },
  LUKE: { Incipit: ["The Gospel according to Luke beginneth."] },
  ROM: { Explicit: ["To the Romans is ended.", "To the Romans was written from Corinth."] },
  "1COR": {
    Explicit: [
      "To the Corinthians, the first, is ended.",
      "The first to the Corinthians was written from Philippi, as some say;",
      "but it seemeth rather, by the apostle’s own witness, to have been written from Asia.",
    ],
  },
  "2COR": {
    Incipit: ["To the Corinthians, the second, beginneth."],
    Explicit: ["To the Corinthians, the second, is ended.", "To the Corinthians, the second, was written from Philippi of Macedonia."],
  },
  GAL: {
    Incipit: ["To the Galatians beginneth."],
    Explicit: ["To the Galatians is ended.", "To the Galatians was written from Rome."],
  },
  EPH: { Incipit: ["The epistle of Paul to the Ephesians beginneth."], Explicit: ["To the Ephesians is ended."] },
  COL: { Explicit: ["To the Colossians is ended."] },
  "1THESS": { Explicit: ["To the Thessalonians, the first, is ended."] },
  "2THESS": {
    Incipit: ["The epistle of Paul to the Thessalonians, the second, beginneth."],
    Explicit: ["To the Thessalonians, the second, is ended."],
  },
  "1TIM": { Incipit: ["To Timothy, the first, beginneth."] },
  "2TIM": { Incipit: ["To Timothy, the second."] },
  TIT: { Incipit: ["To Titus beginneth."] },
};

export const LACUNAE: Readonly<Record<string, readonly string[]>> = {
  MATT: ["10.2–22", "26.4–64", "27.20–41"],
  MARK: ["6.31–52", "14.17–40"],
  LUKE: ["17.36"],
  JOHN: ["6.39"],
  ROM: ["8.11–33", "11.2–10", "12.6–7", "14.6–8"],
  "1COR": ["9.10–18", "10.5–14", "11.7–20", "15.36–45"],
  GAL: ["1.8–19", "3.7–26"],
  EPH: ["5.12–16"],
  PHIL: ["2.9–21"],
  "2THESS": ["2.5–14"],
  "1TIM": ["5.15", "6.14"],
};
