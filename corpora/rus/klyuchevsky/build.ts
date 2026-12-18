// Builds the Klyuchevsky reader into generated/klyuchevsky/ (see scripts/core/wikisource-reader.ts). Run
// `READER=klyuchevsky bun run fetch` first.
import { buildWikisourceReader } from "../../../scripts/core/wikisource-reader";
import { KLYUCHEVSKY } from "./corpus";

await buildWikisourceReader(KLYUCHEVSKY);
