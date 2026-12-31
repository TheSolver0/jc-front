const assert = require("node:assert/strict");
const { randomUUID, createHash } = require("node:crypto");
const { Database } = require("../dist/infrastructure/database");
const { WalletService, settleStakes } = require("../dist/modules/wallet");
const { Rooms } = require("../dist/modules/rooms");
const { MatchService } = require("../dist/modules/matches");

process.env.JC_FAPSHI_MODE = "sandbox";
for (const type of ["COLLECTION", "PAYOUT"]) {
  process.env["FAPSHI_" + type + "_API_USER"] = "local-test";
  process.env["FAPSHI_" + type + "_API_KEY"] = "local-test";
}
const db = new Database();
const wallet = new WalletService(db),
  rooms = new Rooms(db),
  matches = new MatchService(db);
const logins = [
  "qa_" + randomUUID().slice(0, 12),
  "qa_" + randomUUID().slice(0, 12),
];
const ids = [];
const transactions = new Map();
let providerCalls = 0;
const originalFetch = global.fetch;
// Simulated Fapshi only inside this process; no actual network or payment.
global.fetch = async (url, options) => {
  assert.ok(url.startsWith("https://sandbox.fapshi.com/"));
  if (options.method === "POST") {
    providerCalls++;
    const { amount } = JSON.parse(options.body);
    const transId = randomUUID();
    transactions.set(transId, { transId, amount, status: "SUCCESSFUL" });
    return Response.json({ transId });
  }
  return Response.json(transactions.get(url.split("/").pop()));
};
async function run() {
  const tokens = [];
  for (const login of logins) {
    const token = createHash("sha256").update(randomUUID()).digest("hex");
    await db.account.create({
      data: {
        login,
        salt: "test",
        passwordHash: "test",
        sessions: {
          create: {
            digest: createHash("sha256").update(token).digest("hex"),
            expires: new Date(Date.now() + 600000),
          },
        },
      },
    });
    tokens.push("Bearer " + token);
  }
  for (const token of tokens) {
    const body = { id: randomUUID(), amount: 300, phone: "670000000" };
    const count = providerCalls;
    await wallet.transfer(token, "deposit", body);
    await wallet.transfer(token, "deposit", body);
    assert.equal(providerCalls, count + 1);
    await wallet.check(token, body.id);
    await wallet.check(token, body.id);
    assert.equal((await wallet.state(token)).balance, 300);
  }
  const identity = { alias: "QA", avatar: "owl" };
  const room = await rooms.create(tokens[0], identity);
  await rooms.join(tokens[1], { ...identity, code: room.code });
  await rooms.stake(tokens[0], room.code, 100);
  await assert.rejects(rooms.ready(tokens[0], room.code, true, 0));
  for (const token of tokens)
    await rooms.ready(token, room.code, true, 100, "sandbox");
  const match = await matches.start(tokens[0], room.code);
  ids.push(match.id);
  assert.equal((await wallet.state(tokens[0])).balance, 200);
  assert.equal((await wallet.state(tokens[1])).balance, 200);
  await db.matchPlayer.updateMany({
    where: { matchId: match.id, login: logins[0] },
    data: { score: 100 },
  });
  await db.match.update({
    where: { id: match.id },
    data: { finishedAt: new Date() },
  });
  await db.$transaction((tx) => settleStakes(tx, match.id));
  await db.$transaction((tx) => settleStakes(tx, match.id));
  assert.equal((await wallet.state(tokens[0])).balance, 400);
  assert.equal((await wallet.state(tokens[1])).balance, 200);
  const withdraw = { id: randomUUID(), amount: 100, phone: "670000000" };
  await wallet.transfer(tokens[0], "withdraw", withdraw);
  await wallet.transfer(tokens[0], "withdraw", withdraw);
  assert.equal((await wallet.state(tokens[0])).balance, 300);
  await wallet.check(tokens[0], withdraw.id);
  assert.equal((await wallet.state(tokens[0])).balance, 300);
  process.env.JC_FAPSHI_MODE = "live";
  process.env.JC_FAPSHI_LIVE_APPROVED = "1";
  assert.equal((await wallet.state(tokens[0])).enabled, false);
  await assert.rejects(
    wallet.transfer(tokens[0], "withdraw", {
      id: randomUUID(),
      amount: 100,
      phone: "670000000",
    }),
  );
  console.log(
    "Wallet: simulated provider, duplicate payment, confirmed recharge, explicit stake, atomic debit, winner settlement and withdrawal OK",
  );
}
run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    global.fetch = originalFetch;
    await db.matchStake.deleteMany({ where: { login: { in: logins } } });
    await db.room.deleteMany({ where: { ownerLogin: { in: logins } } });
    await db.match.deleteMany({ where: { id: { in: ids } } });
    await db.walletTransfer.deleteMany({ where: { login: { in: logins } } });
    await db.wallet.deleteMany({ where: { login: { in: logins } } });
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  });
