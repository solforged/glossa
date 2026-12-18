// Downloads/checks all pinned sources for the Arabic reader.
import { fetchAll as fetchMuqaddimah } from "./muqaddimah/fetch";
import { fetchAll as fetchWisdom } from "./wisdom/fetch";

if (import.meta.main) {
  await fetchMuqaddimah(process.argv);
  await fetchWisdom();
}
