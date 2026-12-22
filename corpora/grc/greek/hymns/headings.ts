// The episodes of each hymn, on the line a part begins with.
import type { Headings } from "../lib/outline";

export const HEADINGS: Readonly<Record<string, Headings>> = {
  "hymn-to-demeter": [
    ["1", "Persephone is carried off"], ["47", "Demeter searches for her daughter"], ["90", "Disguised, at Eleusis"],
    ["184", "In the house of Celeus"], ["233", "Demophoön in the fire"], ["275", "The goddess reveals herself"],
    ["305", "The year of famine"], ["334", "Hermes is sent below"], ["357", "The pomegranate seed"],
    ["387", "Mother and daughter reunited"], ["441", "Demeter restores the earth"],
  ],
  "hymn-to-hermes": [
    ["1", "The birth of Hermes"], ["20", "The tortoise becomes a lyre"], ["63", "The theft of Apollo's cattle"],
    ["115", "The first fire and sacrifice"], ["142", "Back to the cradle"], ["184", "Apollo tracks the thief"],
    ["235", "Apollo confronts the child"], ["313", "The quarrel before Zeus"], ["405", "The cattle are recovered"],
    ["424", "The gift of the lyre"], ["513", "Oaths and honors for Hermes"],
  ],
  "hymn-to-aphrodite": [
    ["1", "The power of Aphrodite and its limits"], ["36", "Zeus turns her power on her"],
    ["68", "She goes to Anchises on Mount Ida"], ["107", "Her tale of a mortal birth"],
    ["168", "She reveals herself"], ["192", "Ganymede"], ["218", "Tithonus"],
    ["256", "The nymphs will rear the child"],
  ],
};
