import { pack } from "../../../../packs/ara";
import { buildWisdom, loadEditions } from "../../../wisdom/build";
import { site } from "./site";
import { PINS } from "./sources";

export async function build() {
  return buildWisdom(site, pack, await loadEditions(import.meta.dir, PINS));
}
