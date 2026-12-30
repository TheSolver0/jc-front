const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const login = "qa_" + randomUUID().slice(0, 12),
  password = randomUUID(),
  nextPassword = randomUUID();
async function call(method, path, status, body, token) {
  const result = await fetch(
    (process.env.JC_TEST_API || "http://localhost:3100/api") +
      "/v1/account/" +
      path,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    },
  );
  assert.equal(result.status, status, path);
  return result.json();
}
async function run() {
  const a = await call("POST", "register", 201, { login, password });
  const b = await call("POST", "login", 201, { login, password });
  const first = await call("POST", "recovery-code", 201, { password }, a.token);
  const second = await call(
    "POST",
    "recovery-code",
    201,
    { password },
    b.token,
  );
  assert.notEqual(first.code, second.code);
  assert.equal(
    (await db.account.findUnique({ where: { login } })).recoveryDigest.length,
    64,
  );
  const snapshot = JSON.stringify({
    schema: 1,
    agent: { codename: "QA", enlistedAt: new Date().toISOString() },
    campaigns: {},
  });
  await call("PUT", "save", 200, { snapshot, revision: 0 }, a.token);
  await call("POST", "recover", 401, {
    login,
    password: nextPassword,
    code: first.code,
  });
  await call("POST", "recover", 201, {
    login,
    password: nextPassword,
    code: second.code,
  });
  await call("GET", "save", 401, undefined, a.token);
  await call("GET", "save", 401, undefined, b.token);
  await call("POST", "recover", 401, { login, password, code: second.code });
  await call("POST", "login", 401, { login, password });
  const recovered = await call("POST", "login", 201, {
    login,
    password: nextPassword,
  });
  assert.equal(
    (await call("GET", "save", 200, undefined, recovered.token)).snapshot,
    snapshot,
  );
  await call("POST", "delete", 401, { password }, recovered.token);
  await call(
    "POST",
    "delete",
    201,
    { password: nextPassword },
    recovered.token,
  );
  await call("GET", "save", 401, undefined, recovered.token);
  assert.equal(await db.account.findUnique({ where: { login } }), null);
  assert.equal(await db.session.count({ where: { login } }), 0);
  console.log(
    "Recovery rotation, replay rejection, session revocation, save preservation and account deletion OK",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.account.deleteMany({ where: { login } });
    await db.$disconnect();
  });
