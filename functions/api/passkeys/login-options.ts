import type { ApiContext } from "../../../server/api";
import { loginOptions } from "../../../server/accounts";

export const onRequestPost = ({ request, env }: ApiContext) => loginOptions(env.SYNC_DB, request, Date.now());
