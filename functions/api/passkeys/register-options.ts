import type { ApiContext } from "../../../server/api";
import { registerOptions } from "../../../server/accounts";

export const onRequestPost = ({ request, env }: ApiContext) => registerOptions(env.SYNC_DB, request, Date.now());
