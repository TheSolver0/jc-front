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
  const res = await fetch(base + "/v1/" + path, {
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
  const players = [];
  for (const login of logins)
    players.push((await call("account/register", { login, password })).token);
  await db.account.update({
    where: { login: logins[0] },
    data: { role: "ADMIN" },
  });
  await db.session.deleteMany({ where: { login: logins[0] } });
  const admin = (await call("account/login", { login: logins[0], password }))
    .token;
  const player = players[1],
    other = players[2],
    id = randomUUID();
  await call("admin/overview", {}, player, 403);
  const code = (
    await call("account/social/state", { alias: "QA PRODUCT" }, player)
  ).code;
  assert.equal(
    (
      await call(
        "account/analytics/event",
        { id, kind: "mission_complete" },
        player,
      )
    ).accepted,
    false,
  );
  await call("account/analytics/preference", { enabled: true }, player);
  await call(
    "account/analytics/event",
    { id, kind: "mission_complete" },
    player,
  );
  await call(
    "account/analytics/event",
    { id, kind: "mission_complete" },
    player,
  );
  assert.equal(
    await db.analyticsEvent.count({ where: { login: logins[1] } }),
    1,
  );
  const first = (
    await call("account/sandbox/create", undefined, player)
  ).orders.find((o) => o.status === "pending");
  await call(
    "account/sandbox/settle",
    { id: first.id, outcome: "approved" },
    other,
    404,
  );
  await call(
    "account/sandbox/settle",
    { id: first.id, outcome: "declined" },
    player,
  );
  const next = (
    await call("account/sandbox/create", undefined, player)
  ).orders.find((o) => o.status === "pending");
  await call(
    "account/sandbox/settle",
    { id: next.id, outcome: "approved" },
    player,
  );
  const owned = await call(
    "account/sandbox/settle",
    { id: next.id, outcome: "declined" },
    player,
  );
  assert.ok(owned.owned.includes("archive_insignia"));
  assert.equal(owned.orders.find((o) => o.id === next.id).status, "approved");
  await call("account/presence", { activity: "mission" }, player);
  const solo = await call("admin/overview", {}, admin);
  assert.ok(
    solo.liveSolo.some((p) => p.code === code && p.activity === "mission"),
  );
  const room = await call(
    "account/rooms/create",
    { alias: "QA PRODUCT", avatar: "owl" },
    player,
  );
  await call(
    "account/rooms/join",
    { code: room.code, alias: "QA OTHER", avatar: "owl" },
    other,
  );
  await call("account/presence", { activity: "rooms" }, player);
  await call("account/rooms/ready", { code: room.code, ready: true }, player);
  await call("account/rooms/ready", { code: room.code, ready: true }, other);
  const match = await call(
    "account/matches/start",
    { code: room.code },
    player,
  );
  const summary = await call("admin/overview", { search: code }, admin);
  assert.ok(
    summary.liveRooms.some(
      (r) => r.code === room.code && r.players.length === 2,
    ),
  );
  assert.ok(
    summary.liveMatches.some(
      (m) => m.id === match.id && m.players.length === 2,
    ),
  );
  await db.match.delete({ where: { id: match.id } });
  await call("account/rooms/leave", { code: room.code }, player);
  await call(
    "admin/wager-eligibility",
    { code, verified: true, phone: "670000000" },
    player,
    403,
  );
  await call(
    "admin/wager-eligibility",
    { code, verified: true, phone: "670000000" },
    admin,
  );
  assert.equal(
    (await call("admin/overview", { search: code }, admin)).players[0]
      .wagerVerified,
    true,
  );
  await call("admin/wager-eligibility", { code, verified: false }, admin);
  assert.equal(summary.players.length, 1);
  assert.equal(summary.players[0].code, code);
  assert.ok(
    summary.events.some((e) => e.kind === "mission_complete" && e.count >= 1),
  );
  assert.equal(JSON.stringify(summary).includes(logins[1]), false);
  await call("account/analytics/preference", { enabled: false }, player);
  assert.equal(
    await db.analyticsEvent.count({ where: { login: logins[1] } }),
    0,
  );
  await call("admin/moderate", { code, suspended: true }, player, 403);
  await call("admin/moderate", { code, suspended: true }, admin);
  await call("account/sandbox/state", undefined, player, 401);
  await call("account/login", { login: logins[1], password }, undefined, 401);
  await call("admin/moderate", { code, suspended: false }, admin);
  const restored = (await call("account/login", { login: logins[1], password }))
    .token;
  assert.ok(
    (await call("account/sandbox/state", undefined, restored)).owned.includes(
      "archive_insignia",
    ),
  );
  assert.equal(await db.auditEntry.count({ where: { targetCode: code } }), 4);
  await db.auditEntry.deleteMany({ where: { targetCode: code } });
  console.log(
    "Admin role, isolated moderation, revocation, analytics opt-in/purge, sandbox refusal/approval and entitlement idempotence OK",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    const accounts = await db.account.findMany({
      where: { login: { in: logins } },
      select: { publicCode: true },
    });
    await db.auditEntry.deleteMany({
      where: { targetCode: { in: accounts.map((a) => a.publicCode) } },
    });
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  });
