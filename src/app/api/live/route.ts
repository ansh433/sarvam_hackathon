import { upgradeWebSocket } from "@vercel/functions";
import { listenToPhone } from "../../../modules/matches/matches.socket.ts";

/** Live matches on Vercel, which doesn't run server.ts. vercel.json sends /ws here. */
export const GET = () => upgradeWebSocket(listenToPhone);
