// Each play's parts and what happens in them, on the line a part begins at.
import type { Headings } from "../lib/outline";

export const HEADINGS: Readonly<Record<string, Headings>> = {
  persians: [
    ["1", "Parodos: fear for the absent army"], ["159", "Episode 1: the queen's dream"],
    ["249", "The messenger's news of Salamis"], ["353", "How the battle was lost"], ["447", "Disaster on the island"],
    ["492", "The retreat through the north"], ["532", "Stasimon 1: lament for the fleet"],
    ["598", "Episode 2: offerings for the dead king"], ["623", "Stasimon 2: calling up Darius"],
    ["681", "Episode 3: the ghost of Darius"], ["852", "Stasimon 3: the great days of Darius"],
    ["909", "Exodos: Xerxes returns"],
  ],
  agamemnon: [
    ["1", "Prologue: the watchman sees the beacon"], ["40", "Parodos: Aulis and Iphigenia"],
    ["258", "Episode 1: the beacons from Troy"], ["367", "Stasimon 1: Zeus and the theft of Helen"],
    ["503", "Episode 2: the herald from Troy"], ["681", "Stasimon 2: Helen and the lion cub"],
    ["782", "Episode 3: the king treads the purple cloth"], ["975", "Stasimon 3: a fear that will not leave"],
    ["1035", "Episode 4: Cassandra is called inside"], ["1072", "Kommos: Cassandra's visions"],
    ["1178", "Cassandra speaks plainly"], ["1343", "The death cry"],
    ["1372", "Episode 5: Clytemnestra avows the killing"], ["1448", "Kommos: the Chorus and Clytemnestra"],
    ["1577", "Exodos: Aegisthus"],
  ],
  "libation-bearers": [
    ["1", "Prologue: Orestes at his father's tomb"], ["22", "Parodos: the libation bearers"],
    ["84", "Episode 1: Electra at the tomb"], ["212", "Electra recognizes Orestes"],
    ["306", "Kommos: calling on the dead"], ["510", "The queen's dream and the plot"],
    ["585", "Stasimon 1: the daring of women"], ["653", "Episode 2: Orestes at the palace door"],
    ["719", "The old nurse"], ["783", "Stasimon 2: a prayer for Orestes"], ["838", "Episode 3: Aegisthus is killed"],
    ["892", "Orestes and his mother"], ["931", "Stasimon 3: justice has come"],
    ["973", "Exodos: Orestes sees the Furies"],
  ],
  eumenides: [
    ["1", "Prologue: the Pythia"], ["64", "Apollo sends Orestes to Athens"], ["94", "The ghost of Clytemnestra"],
    ["143", "Parodos: the Furies wake"], ["179", "Episode 1: Apollo drives them out"],
    ["244", "The Furies track Orestes to Athens"], ["307", "Stasimon 1: the binding song"],
    ["397", "Episode 2: Athena arrives"], ["490", "Stasimon 2: if the old laws fall"],
    ["566", "Episode 3: the trial"], ["681", "Athena founds the court"], ["752", "Orestes is acquitted"],
    ["778", "Athena calms the Furies"], ["916", "The Furies bless Athens"], ["1021", "Exodos: the procession"],
  ],
  "prometheus-bound": [
    ["1", "Prologue: Prometheus is chained"], ["88", "Prometheus alone"], ["128", "Parodos: the daughters of Ocean"],
    ["196", "Episode 1: why Zeus punishes him"], ["300", "Oceanus offers his help"],
    ["399", "Stasimon 1: the world mourns him"], ["436", "Episode 2: his gifts to mortals"],
    ["526", "Stasimon 2: the power of Zeus"], ["561", "Episode 3: Io"], ["700", "Io's wanderings foretold"],
    ["877", "Io is driven off"], ["887", "Stasimon 3: marry your equal"], ["907", "Exodos: defiance of Zeus"],
    ["944", "Hermes threatens him"],
  ],
};
