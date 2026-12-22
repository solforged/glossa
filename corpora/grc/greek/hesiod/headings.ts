// Each poem's parts, on the line a part begins at.
import type { Headings } from "../lib/outline";

export const HEADINGS: Readonly<Record<string, Headings>> = {
  theogony: [
    ["1", "The Muses teach Hesiod to sing"], ["53", "The birth of the Muses"],
    ["104", "The first powers: Chaos, Earth, Heaven"], ["139", "Cyclopes and Hundred-Handers"],
    ["173", "Cronos maims Heaven"], ["207", "The children of Night and of Sea"], ["240", "The daughters of Nereus"],
    ["270", "The monsters born of Phorcys and Ceto"], ["337", "Rivers and daughters of Ocean"],
    ["371", "Children of the Titans"], ["404", "Leto and Hecate"], ["453", "The birth of Zeus"],
    ["507", "Atlas, Prometheus and their brothers"], ["545", "The trick with the sacrifice"],
    ["585", "The first woman"], ["617", "The war with the Titans"], ["687", "Zeus unleashes his thunder"],
    ["729", "Tartarus"], ["767", "Hades, Styx and the oath of the gods"], ["820", "Typhoeus"],
    ["886", "The wives of Zeus"], ["929a", "The births of Hephaestus and Athena"],
    ["930", "Triton, Ares and other children"], ["963", "Goddesses who loved mortals"],
  ],
  "works-and-days": [
    ["1", "Praise of Zeus"], ["11", "The two kinds of Strife"], ["42", "Prometheus steals fire"],
    ["59", "The making of Pandora"], ["109", "The golden and silver races"], ["140", "Bronze men and heroes"],
    ["174", "The race of iron"], ["202", "The hawk and the nightingale"], ["238", "The city of the violent"],
    ["274", "Justice and hard work"], ["320", "Wealth, friends and neighbors"], ["405", "Getting ready to farm"],
    ["448", "Autumn plowing"], ["504", "Winter"], ["571", "Harvest"], ["609", "The vintage"], ["641", "Seafaring"],
    ["706", "Conduct: things to avoid"], ["765", "Lucky and unlucky days"],
  ],
};
