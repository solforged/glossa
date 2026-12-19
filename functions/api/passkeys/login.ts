import type { ApiContext } from "../../../server/api";
import { login } from "../../../server/accounts";

export const onRequestPost = ({ request, env }: ApiContext) => login(env.SYNC_DB, request, Date.now());
