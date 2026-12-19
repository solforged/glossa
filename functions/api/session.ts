import type { ApiContext } from "../../server/api";
import { signOut } from "../../server/accounts";

export const onRequestDelete = ({ request, env }: ApiContext) => signOut(env.SYNC_DB, request);
