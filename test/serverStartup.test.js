const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("server startup leaves an empty user database untouched and prints no demo credentials", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "smart-erp-no-demo-seed-"));
  const previousDatabasePath = process.env.ERP_DB_PATH;
  process.env.ERP_DB_PATH = path.join(directory, "erp.sqlite");

  const { db, startServer } = require("../server");
  const originalLog = console.log;
  const messages = [];
  let server;
  try {
    console.log = (...values) => messages.push(values.join(" "));
    server = await startServer(0);

    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users").get().count, 0);
    assert.deepEqual(messages, ["Smart ERP running at http://localhost:0"]);
    assert.doesNotMatch(messages.join("\n"), /demo|smarterp\.local|ChangeMe123|ERP_SEED_PASSWORD/i);
  } finally {
    console.log = originalLog;
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    } else {
      db.close();
    }
    if (previousDatabasePath === undefined) delete process.env.ERP_DB_PATH;
    else process.env.ERP_DB_PATH = previousDatabasePath;
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
