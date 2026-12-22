// Each play's parts and what happens in them, on the line a part begins at.
import type { Headings } from "../lib/outline";

export const HEADINGS: Readonly<Record<string, Headings>> = {
  medea: [
    ["1", "Prologue: the nurse on Medea's wrongs"], ["96", "Medea's cries from within"],
    ["131", "Parodos: the women of Corinth"], ["213", "Episode 1: Medea and the women"],
    ["267", "Creon grants one day"], ["357", "Medea plans her revenge"],
    ["410", "Stasimon 1: the rivers run backward"], ["446", "Episode 2: Jason and Medea"],
    ["627", "Stasimon 2: love in excess"], ["663", "Episode 3: Aegeus offers refuge"],
    ["759", "Medea reveals the plan"], ["824", "Stasimon 3: the praise of Athens"],
    ["866", "Episode 4: the feigned reconciliation"], ["976", "Stasimon 4: the fatal gifts"],
    ["1002", "Episode 5: farewell to the children"], ["1042", "Medea wavers"],
    ["1116", "The messenger: the princess dies"], ["1251", "Stasimon 5: a cry to the Sun"],
    ["1270a", "The children are killed"], ["1292", "Exodos: Jason arrives"], ["1317", "Medea in the winged chariot"],
  ],
  hippolytus: [
    ["1", "Prologue: Aphrodite's threat"], ["58", "Hippolytus honors Artemis"], ["88", "The servant's warning"],
    ["121", "Parodos: what ails Phaedra?"], ["176", "Episode 1: Phaedra's delirium"],
    ["311", "The nurse draws out the secret"], ["373", "Phaedra explains herself"],
    ["431", "The nurse argues for yielding"], ["525", "Stasimon 1: the power of Eros"],
    ["565", "Episode 2: the secret is betrayed"], ["616", "Hippolytus against women"],
    ["669", "Phaedra resolves to die"], ["732", "Stasimon 2: longing for escape"],
    ["776", "Episode 3: Phaedra is dead"], ["856", "The tablet and the curse"], ["902", "Father against son"],
    ["1102", "Stasimon 3: the exile of Hippolytus"], ["1153", "Episode 4: the bull from the sea"],
    ["1268", "Stasimon 4: Cypris rules all"], ["1283", "Exodos: Artemis reveals the truth"],
    ["1342", "The dying Hippolytus"], ["1389", "Father and son are reconciled"],
  ],
  "trojan-women": [
    ["1", "Prologue: Poseidon and Athena"], ["98", "Hecuba's lament"], ["153", "Parodos: the captive women"],
    ["230", "Episode 1: the women are allotted"], ["306", "Cassandra's wedding song"],
    ["353", "Cassandra foretells ruin"], ["462", "Hecuba's despair"], ["512", "Stasimon 1: the wooden horse"],
    ["568", "Episode 2: Andromache"], ["709", "Astyanax is condemned"], ["799", "Stasimon 2: Troy's first fall"],
    ["860", "Episode 3: Menelaus and Helen"], ["914", "Helen's defense"], ["966", "Hecuba answers Helen"],
    ["1060", "Stasimon 3: Zeus has forsaken Troy"], ["1118", "Exodos: the body of Astyanax"],
    ["1156", "Hecuba mourns over the shield"], ["1260", "Troy is burned"],
  ],
  bacchae: [
    ["1", "Prologue: Dionysus comes to Thebes"], ["64", "Parodos: the song of the maenads"],
    ["170", "Episode 1: Teiresias and Cadmus"], ["215", "Pentheus forbids the rites"],
    ["263", "Teiresias answers Pentheus"], ["370", "Stasimon 1: in praise of Holiness"],
    ["434", "Episode 2: the stranger is captured"], ["519b", "Stasimon 2: Dirce and the god"],
    ["576", "Episode 3: the palace shakes"], ["660", "The herdsman's news from Cithaeron"],
    ["809", "Pentheus falls under the spell"], ["862", "Stasimon 3: what is wisdom?"],
    ["912", "Episode 4: Pentheus dressed as a woman"], ["977", "Stasimon 4: a call for vengeance"],
    ["1024", "Episode 5: the death of Pentheus"], ["1153", "Stasimon 5: the dance of triumph"],
    ["1168", "Exodos: Agave's return"], ["1259", "Agave comes to herself"], ["1330", "What Dionysus decrees"],
  ],
};
