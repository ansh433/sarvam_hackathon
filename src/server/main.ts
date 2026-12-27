import { createServer } from "node:http";
import { app } from "./app.ts";
import { acceptPhoneConnections } from "./modules/matches/matches.socket.ts";
import { createTablesIfMissing } from "./shared/db.ts";
import { env } from "./shared/env.ts";

await createTablesIfMissing();
const server = createServer(app);
acceptPhoneConnections(server);
server.listen(env.PORT, () => console.log(`Listening on http://localhost:${env.PORT}`));
