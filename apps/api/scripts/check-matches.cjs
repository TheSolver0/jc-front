const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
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
  assert.equal(res.status, status, path + " " + res.status);
  return res.json();
}
async function run() {
  const a = [],
    ids = [];
  for (const login of logins)
    a.push((await call("register", { login, password })).token);
  const identity = { alias: "QA", avatar: "owl" };
  const room = await call("rooms/create", identity, a[0]);
  const code = room.code;
  await call("rooms/join", { ...identity, code }, a[1]);
  await call("matches/start", { code }, a[1], 403);
  await call("matches/start", { code }, a[0], 409);
  for (const t of a.slice(0, 2))
    await call("rooms/ready", { code, ready: true }, t);
  const started = await call("matches/start", { code }, a[0]),
    id = started.id;
  ids.push(id);
  assert.equal(started.phase, "countdown");
  assert.equal(started.questions.length, 0);
  await call("matches/read", { id }, a[2], 404);
  await call(
    "matches/answer",
    { id, requestId: randomUUID(), question: 0, answer: "x" },
    a[0],
    409,
  );
  await call("rooms/join", { ...identity, code }, a[2], 409);
  await new Promise((resolve) => setTimeout(resolve, 4300));
  const m = await call("matches/read", { id }, a[0]);
  assert.equal(m.phase, "playing");
  assert.equal(m.questions.length, 5);
  assert.ok(m.questions.every((q) => !Object.hasOwn(q, "answer")));
  const requestId = randomUUID(),
    body = { id, requestId, question: 0, answer: "incorrect" };
  assert.equal((await call("matches/answer", body, a[0])).correct, false);
  assert.equal(
    (await call("matches/answer", body, a[0])).match.questions[0].attempts,
    1,
  );
  const decode = (q) =>
    q.ciphertext.replace(/[A-Z]/g, (c) =>
      String.fromCharCode(65 + ((c.charCodeAt(0) - 65 - q.shift + 26) % 26)),
    );
  for (const token of a.slice(0, 2))
    for (const q of m.questions) {
      const verdict = await call(
        "matches/answer",
        { id, requestId: randomUUID(), question: q.index, answer: decode(q) },
        token,
      );
      assert.equal(verdict.correct, true);
    }
  const finish = await call("matches/read", { id }, a[0]);
  assert.equal(finish.phase, "finished");
  assert.ok(finish.players.every((p) => p.score === 500));
  const stats = await call("matches/stats", undefined, a[0]);
  assert.equal(stats.points, 500);
  assert.equal(stats.played, 1);
  await call("matches/preference", { enabled: true }, a[0]);
  const after = await call("matches/stats", undefined, a[1]);
  assert.ok(
    after.leaderboard.some((p) => p.alias === "QA" && p.points === 500),
  );
  assert.equal((await call("matches/history", undefined, a[0]))[0].rank, 1);
  await call("matches/lobby", { code }, a[0]);
  assert.equal(
    (await call("rooms/status", undefined, a[0])).room.matchId,
    null,
  );
  await db.match.deleteMany({ where: { id: { in: ids } } });
  console.log(
    "Match: countdown, authorization, no answers, idempotence, final points, rank, opt-in and replay OK",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    const ids = (
      await db.matchPlayer.findMany({
        where: { login: { in: logins } },
        select: { matchId: true },
      })
    ).map((p) => p.matchId);
    await db.match.deleteMany({ where: { id: { in: ids } } });
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  });
