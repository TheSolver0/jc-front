const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const logins = Array.from(
  { length: 5 },
  () => "qa_" + randomUUID().slice(0, 12),
);
const password = randomUUID();
const base = process.env.JC_TEST_API || "http://localhost:3100/api";
async function call(path, body, token, expected) {
  const response = await fetch(base + "/v1/account/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (expected !== undefined) assert.equal(response.status, expected, path);
  return { status: response.status, data: await response.json() };
}
async function run() {
  await call("rooms/status", undefined, undefined, 401);
  const tokens = [];
  for (const login of logins)
    tokens.push(
      (await call("register", { login, password }, undefined, 201)).data.token,
    );
  const identity = { alias: "VEILLE", avatar: "owl" };
  const room = (await call("rooms/create", identity, tokens[0], 201)).data;
  assert.equal(room.members.length, 1);
  assert.equal(room.members[0].host, true);
  assert.equal(JSON.stringify(room).includes(logins[0]), false);
  const second = (await call("rooms/create", identity, tokens[0], 201)).data;
  assert.notEqual(second.code, room.code);
  const list = (await call("rooms/list", {}, tokens[0], 201)).data.rooms;
  assert.equal(list.length, 2);
  await call(
    "rooms/join",
    { ...identity, code: "0000000000000000" },
    tokens[1],
    404,
  );
  const concurrent = await Promise.all(
    tokens
      .slice(1)
      .map((token, i) =>
        call(
          "rooms/join",
          { ...identity, alias: "AGENT-" + i, code: room.code },
          token,
        ),
      ),
  );
  // Les conflits de sérialisation sont traités comme des conflits de salon.
  assert.ok(concurrent.every((r) => [201, 409].includes(r.status)));
  const confirmed = await db.roomMember.count({
    where: { roomCode: room.code },
  });
  assert.ok(confirmed >= 2 && confirmed <= 5);
  const joiners = [];
  for (let i = 1; i < tokens.length; i++) {
    const value = await call(
      "rooms/join",
      { ...identity, code: room.code },
      tokens[i],
    );
    assert.ok([201, 409].includes(value.status));
    if (value.status === 201) joiners.push(i);
  }
  assert.equal(joiners.length, 4);
  const full = (await call("rooms/status", { code: room.code }, tokens[0], 201))
    .data.room;
  assert.equal(full.members.length, 5);
  const guest = joiners[0];
  const ready = (
    await call(
      "rooms/ready",
      { code: room.code, ready: true },
      tokens[guest],
      201,
    )
  ).data;
  assert.equal(ready.members.find((m) => m.id === ready.selfId).ready, true);
  await db.roomMember.update({
    where: { login_roomCode: { login: logins[guest], roomCode: room.code } },
    data: { seenAt: new Date(Date.now() - 14000) },
  });
  const offline = (
    await call("rooms/status", { code: room.code }, tokens[0], 201)
  ).data.room;
  assert.equal(
    offline.members.find((m) => m.id === ready.selfId).online,
    false,
  );
  assert.equal(offline.members.find((m) => m.id === ready.selfId).ready, false);
  const back = (await call("rooms/status", undefined, tokens[guest], 201)).data
    .room;
  assert.equal(back.members.find((m) => m.id === ready.selfId).ready, false);
  await call("rooms/leave", { code: "0000000000000000" }, tokens[guest], 201);
  await call("rooms/leave", { code: room.code }, tokens[guest], 201);
  assert.equal(
    (await call("rooms/status", undefined, tokens[guest], 201)).data.room,
    null,
  );
  await call("rooms/leave", { code: room.code }, tokens[0], 201);
  assert.equal(
    await db.roomMember.count({ where: { roomCode: room.code } }),
    0,
  );
  console.log(
    "Private rooms: auth, invitation, concurrent capacity, presence, readiness and host closure OK",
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
