// Downloads/checks all pinned sources for the Persian reader.
import { fetchAll as fetchShahnameh } from "./shahnameh/fetch";
import { fetchAll as fetchWisdom } from "./wisdom/fetch";

if (import.meta.main) {
  await fetchShahnameh(process.argv);
  await fetchWisdom(process.argv.includes("--force"));
}
