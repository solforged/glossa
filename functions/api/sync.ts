import type { ApiContext } from "../../server/api";
import { sync } from "../../server/sync";

export const onRequestPost = ({ request, env }: ApiContext) => sync(env.SYNC_DB, request, Date.now());
