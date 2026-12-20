const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const { configureAdminLogin } = require("../scripts/configure-admin-login");

const existingAdmin = { id: "existing-admin", role: { slug: "administrator" } };
const values = {
  email: "bekele@gmail.com",
  password: "A-test-password-13",
  adminEmailDomain: "gmail.com",
  hash: async (password) => bcrypt.hash(password, 4)
};

function fakePrisma(admins = [existingAdmin], emailOwner = null) {
  const state = { update: null };
  const user = {
    async findMany() { return admins; },
    async findUnique({ where }) {
      if (where.email) return emailOwner;
      if (where.id) return admins.find(({ id }) => id === where.id) || null;
      return null;
    },
    async count() { return admins.length; },
    async update(args) {
      state.update = args;
      return args;
    }
  };
  const prismaClient = {
    user,
    async $transaction(operation) {
      return operation({ user });
    }
  };
  return { prismaClient, state };
}

test("admin login configuration updates the sole administrator with a bcrypt hash", async () => {
  const { prismaClient, state } = fakePrisma();
  await configureAdminLogin({ ...values, prismaClient });
  assert.equal(state.update.where.id, "existing-admin");
  assert.equal(state.update.data.email, values.email);
  assert.notEqual(state.update.data.passwordHash, values.password);
  assert.equal(await bcrypt.compare(values.password, state.update.data.passwordHash), true);
  assert.equal(state.update.data.mustChangePassword, false);
  assert.deepEqual(state.update.data.tokenVersion, { increment: 1 });
});

test("admin login configuration refuses to create a duplicate administrator", async () => {
  const { prismaClient, state } = fakePrisma([existingAdmin, { id: "second-admin" }]);
  await assert.rejects(
    configureAdminLogin({ ...values, prismaClient }),
    /exactly one existing administrator/
  );
  assert.equal(state.update, null);
});

test("admin login configuration refuses another account's email and mismatched domains", async () => {
  const conflict = fakePrisma([existingAdmin], { id: "employee-user" });
  await assert.rejects(
    configureAdminLogin({ ...values, prismaClient: conflict.prismaClient }),
    /assigned to another account/
  );
  assert.equal(conflict.state.update, null);

  const { prismaClient, state } = fakePrisma();
  await assert.rejects(
    configureAdminLogin({ ...values, email: "admin@example.test", prismaClient }),
    /configured administrator email domain/
  );
  assert.equal(state.update, null);
});
