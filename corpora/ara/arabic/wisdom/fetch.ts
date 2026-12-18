import { loadEditions } from "../../../wisdom/build";
import { PINS } from "./sources";

export const fetchAll = async (): Promise<void> => {
  await loadEditions(import.meta.dir, PINS);
};

if (import.meta.main) await fetchAll();
