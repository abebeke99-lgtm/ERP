import app = require("./app");
import { config, assertRequiredConfig } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/database";

async function startServer(): Promise<void> {
  assertRequiredConfig();
  await connectDatabase();

  const server = app.listen(config.port, () => {
    console.log(`Smart ERP API listening on port ${config.port}.`);
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    console.log(`${signal} received; closing the API server.`);
    server.close(async (error?: Error) => {
      if (error) {
        console.error("Failed to close the API server cleanly.", error);
        process.exitCode = 1;
      }
      await disconnectDatabase();
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

void startServer().catch((error: unknown) => {
  console.error("Unable to start the Smart ERP API.", error);
  process.exitCode = 1;
});
