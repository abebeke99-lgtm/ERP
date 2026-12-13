const app = require("./app");
const { config, assertRequiredConfig } = require("./config/env");
const { connectDatabase, disconnectDatabase } = require("./config/database");

async function startServer() {
  assertRequiredConfig();
  await connectDatabase();

  const server = app.listen(config.port, () => {
    console.log(`Smart ERP API listening on port ${config.port}.`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; closing the API server.`);
    server.close(async (error) => {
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

startServer().catch((error) => {
  console.error("Unable to start the Smart ERP API.", error);
  process.exitCode = 1;
});
