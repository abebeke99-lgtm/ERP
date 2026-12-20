const express = require("express");
const { config } = require("../config/env");
const { databaseHealth } = require("../config/database");

function createHealthRouter(checkDatabase = databaseHealth) {
  const router = express.Router();

  router.get("/", async (_req, res) => {
    const { connected, databaseName } = await checkDatabase();
    const databaseConnected = connected && databaseName === config.databaseName;
    res.status(databaseConnected ? 200 : 503).json({
      status: databaseConnected ? "ready" : "unavailable",
      backend: "running",
      database: databaseConnected ? "connected" : "disconnected",
      databaseName: databaseConnected ? databaseName : config.databaseName
    });
  });

  return router;
}

module.exports = createHealthRouter;
