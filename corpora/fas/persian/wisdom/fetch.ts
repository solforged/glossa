import { fetchPinned } from "../../../../scripts/core/fetch";
import { loadEditions } from "../../../wisdom/build";
import { PINS, sources } from "./sources";

export async function fetchAll(force: boolean): Promise<void> {
  await loadEditions(import.meta.dir, PINS);
  await fetchPinned({ reader: "wisdom-persian", sources, verify: true }, force);
}

if (import.meta.main) await fetchAll(process.argv.includes("--force"));
