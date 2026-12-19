import type { ApiContext } from "../../../server/api";
import { register } from "../../../server/accounts";

export const onRequestPost = ({ request, env }: ApiContext) => register(env.SYNC_DB, request, Date.now());
