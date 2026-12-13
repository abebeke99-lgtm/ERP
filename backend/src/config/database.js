const { PrismaClient } = require("@prisma/client");
const { config } = require("./env");

const prisma = new PrismaClient();
let connectionPromise;
let connectedDatabaseName;

function safeDatabaseError(error) {
  const message = error instanceof Error ? error.message : "Unknown database error.";
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[PostgreSQL connection URL redacted]")
    .replaceAll(config.databaseUrl || "\0", "[DATABASE_URL REDACTED]")
    .replaceAll(config.directUrl || "\0", "[DIRECT_URL REDACTED]");
}

async function connectDatabase() {
  if (connectionPromise) return connectionPromise;
  connectionPromise = (async () => {
    await prisma.$connect();
    const [row] = await prisma.$queryRaw`SELECT current_database() AS database_name`;
    const databaseName = row?.database_name;
    if (databaseName !== config.databaseName) {
      throw new Error(`Connected database name does not match configured DATABASE_NAME (${config.databaseName}).`);
    }
    connectedDatabaseName = databaseName;
    console.log("PostgreSQL Connected Successfully");
    return prisma;
  })().catch(async (error) => {
    connectedDatabaseName = undefined;
    await prisma.$disconnect().catch((disconnectError) => {
      console.error(`PostgreSQL disconnect after failed connection: ${safeDatabaseError(disconnectError)}`);
    });
    throw new Error(`PostgreSQL connection failed: ${safeDatabaseError(error)}`);
  }).finally(() => {
    connectionPromise = undefined;
  });
  return connectionPromise;
}

async function databaseHealth() {
  try {
    const [row] = await prisma.$queryRaw`SELECT current_database() AS database_name`;
    connectedDatabaseName = row?.database_name;
    return {
      connected: connectedDatabaseName === config.databaseName,
      databaseName: connectedDatabaseName
    };
  } catch (error) {
    connectedDatabaseName = undefined;
    console.error(`PostgreSQL health query failed: ${safeDatabaseError(error)}`);
    return { connected: false, databaseName: config.databaseName };
  }
}

async function disconnectDatabase() {
  connectedDatabaseName = undefined;
  await prisma.$disconnect();
}

module.exports = {
  connectDatabase,
  databaseHealth,
  disconnectDatabase,
  prisma
};
