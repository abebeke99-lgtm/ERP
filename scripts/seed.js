"use strict";

const { db, seedDemoAdmin, seedUsers } = require("../server");

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo accounts must never be seeded in production.");
  }
  await seedUsers();
  await seedDemoAdmin();
  console.log("Demo admin is ready: admin / admin@smarterp.com.");
}

seed()
  .catch((error) => {
    console.error("Demo account seeding failed.", error);
    process.exitCode = 1;
  })
  .finally(() => {
    db.close();
  });
