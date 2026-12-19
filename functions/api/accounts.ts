import type { ApiContext } from "../../server/api";
import { deleteAccount } from "../../server/accounts";

export const onRequestDelete = ({ request, env }: ApiContext) => deleteAccount(env.SYNC_DB, request);
