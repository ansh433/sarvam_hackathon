import { createServer } from "node:http";
import next from "next";
import { acceptPhoneConnections } from "./src/modules/matches/matches.socket.ts";
import { createTablesIfMissing } from "./src/shared/db.ts";
import { env } from "./src/shared/env.ts";

/** Next.js serves the pages and the API. Its own server can't hold WebSockets, so this one adds /ws beside it. */
const server = createServer();
const app = next({ dev: env.NODE_ENV !== "production", httpServer: server, port: env.PORT });
await Promise.all([app.prepare(), createTablesIfMissing()]);

const answerRequest = app.getRequestHandler();
server.on("request", (request, response) => void answerRequest(request, response));
acceptPhoneConnections(server, app.getUpgradeHandler());
server.listen(env.PORT, () => console.log(`Listening on http://localhost:${env.PORT}`));
