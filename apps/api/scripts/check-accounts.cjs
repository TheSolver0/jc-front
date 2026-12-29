const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const login = "qa_" + randomUUID().slice(0, 12);
const password = randomUUID();
const creds = { login, password };
async function call(method, path, status, body, token) {
  const res = await fetch("http://localhost:3100/api/v1/account/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, status, path + " HTTP " + res.status);
  return res.json();
}
async function run() {
  const snapshot = JSON.stringify({
    schema: 1,
    agent: { codename: "TEST", enlistedAt: new Date().toISOString() },
    campaigns: {},
  });
  await call("GET", "save", 401);
  const a = await call("POST", "register", 201, creds);
  await call("POST", "register", 409, creds);
  await call("POST", "login", 401, { login, password: randomUUID() });
  const b = await call("POST", "login", 201, creds);
  const c = await call("POST", "register", 201, {
    login: login + "b",
    password,
  });
  await call("PUT", "save", 400, { revision: 0, snapshot: "{}" }, a.token);
  await call("PUT", "save", 200, { revision: 0, snapshot }, a.token);
  await call("PUT", "save", 409, { revision: 0, snapshot }, b.token);
  assert.equal(
    (await call("GET", "save", 200, undefined, b.token)).snapshot,
    snapshot,
  );
  assert.equal(
    (await call("GET", "save", 200, undefined, c.token)).snapshot,
    null,
  );
  await call("DELETE", "session", 200, undefined, a.token);
  await call("GET", "save", 401, undefined, a.token);
  console.log("13 account checks passed");
}
run().finally(async () => {
  await db.account.deleteMany({
    where: { login: { in: [login, login + "b"] } },
  });
  await db.$disconnect();
});
