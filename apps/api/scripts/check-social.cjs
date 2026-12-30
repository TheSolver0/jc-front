const assert = require("node:assert/strict"),
  { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const logins = Array.from(
    { length: 3 },
    () => "qa_" + randomUUID().slice(0, 12),
  ),
  password = randomUUID();
const base = process.env.JC_TEST_API || "http://localhost:3100/api";
async function call(path, body, token, status = 201) {
  const res = await fetch(base + "/v1/account/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, status, path);
  return res.json();
}
async function run() {
  const tokens = [];
  for (const login of logins)
    tokens.push((await call("register", { login, password })).token);
  const state = (index) =>
    call("social/state", { alias: "Agent-" + index }, tokens[index]);
  const a = await state(0),
    b = await state(1);
  await call("social/request", { code: b.code }, tokens[0]);
  await call("social/request", { code: b.code }, tokens[0]);
  const incoming = await state(1);
  assert.equal(incoming.contacts.length, 1);
  assert.equal(incoming.contacts[0].status, "incoming");
  assert.equal(incoming.notifications.length, 1);
  const id = incoming.contacts[0].id;
  await call("social/decide", { id, accept: true }, tokens[2], 404);
  await call("social/decide", { id, accept: true }, tokens[0], 404);
  await call("social/decide", { id, accept: true }, tokens[1]);
  assert.equal((await state(0)).contacts[0].status, "friend");
  const room = await call(
    "rooms/create",
    { alias: "Agent-0", avatar: "fox" },
    tokens[0],
  );
  await call("social/invite", { id, roomCode: room.code }, tokens[2], 403);
  await call("social/invite", { id, roomCode: room.code }, tokens[0]);
  await call("social/invite", { id, roomCode: room.code }, tokens[0]);
  const receiver = await state(1);
  assert.equal(
    receiver.notifications.filter((n) => n.kind === "room_invite").length,
    1,
  );
  assert.equal(JSON.stringify(receiver).includes(logins[0]), false);
  await call(
    "rooms/join",
    { alias: "Agent-1", avatar: "owl", code: room.code },
    tokens[1],
  );
  await call("social/read", undefined, tokens[1]);
  assert.ok((await state(1)).notifications.every((n) => n.read));
  await call("social/remove", { id }, tokens[2]);
  assert.equal((await state(0)).contacts.length, 1);
  await call("social/remove", { id }, tokens[0]);
  assert.equal((await state(1)).contacts.length, 0);
  assert.notEqual(a.code, b.code);
  console.log(
    "Contact codes, consent, private invitations, unread notifications and access isolation OK",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  });
