import { app } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function start(): Promise<void> {
  await connectDatabase();
  app.listen(env.API_PORT, () => console.info(`GrantPilot API listening on port ${env.API_PORT}`));
}
start().catch((error: unknown) => {
  console.error("Failed to start GrantPilot API", error);
  process.exit(1);
});
