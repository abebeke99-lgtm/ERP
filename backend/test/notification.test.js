const test = require("node:test");
const assert = require("node:assert/strict");
const { listNotifications } = require("../src/controllers/notification.controller");
const { disconnectDatabase, prisma } = require("../src/config/database");

const userId = "11111111-1111-4111-8111-111111111111";

test("notification list limits results to the authenticated user", async () => {
  const originalTaskFindMany = prisma.task.findMany;
  const originalNotificationFindMany = prisma.notification.findMany;
  const originalNotificationCount = prisma.notification.count;
  const queries = [];
  prisma.task.findMany = async () => [];
  prisma.notification.findMany = async (query) => {
    queries.push(query);
    return [];
  };
  prisma.notification.count = async ({ where }) => {
    queries.push({ where });
    return 0;
  };

  try {
    const result = await new Promise((resolve, reject) => {
      listNotifications({ user: { id: userId }, query: { limit: "6" } }, {
        json: resolve
      }, reject);
    });

    assert.equal(result.pagination.limit, 6);
    assert.equal(queries[0].where.userId, userId);
    assert.equal(queries[0].take, 6);
    assert.deepEqual(queries[1], { where: { userId } });
    assert.deepEqual(queries[2], { where: { userId, readAt: null } });
  } finally {
    prisma.task.findMany = originalTaskFindMany;
    prisma.notification.findMany = originalNotificationFindMany;
    prisma.notification.count = originalNotificationCount;
  }
});

test("notification database failures are forwarded instead of returning empty results", async () => {
  const originalTaskFindMany = prisma.task.findMany;
  const originalNotificationFindMany = prisma.notification.findMany;
  const originalNotificationCount = prisma.notification.count;
  const databaseError = new Error("database unavailable");
  prisma.task.findMany = async () => [];
  prisma.notification.findMany = async () => { throw databaseError; };
  prisma.notification.count = async () => 0;

  try {
    const received = await new Promise((resolve) => {
      listNotifications({ user: { id: userId }, query: { limit: "6" } }, {}, resolve);
    });
    assert.equal(received, databaseError);
  } finally {
    prisma.task.findMany = originalTaskFindMany;
    prisma.notification.findMany = originalNotificationFindMany;
    prisma.notification.count = originalNotificationCount;
  }
});

test.after(async () => {
  await disconnectDatabase();
});
