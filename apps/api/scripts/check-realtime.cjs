const assert = require("node:assert/strict"),
  { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const { io } = require("../../game/node_modules/socket.io-client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const logins = Array.from(
    { length: 3 },
    () => "qa_" + randomUUID().slice(0, 12),
  ),
  password = randomUUID();
const base = process.env.JC_TEST_API || "http://localhost:3100/api";
const origin = new URL(base).origin;
const sockets = [];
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
function connect(token) {
  const socket = io(origin, {
    path: "/api/socket.io",
    transports: ["websocket"],
    extraHeaders: { Origin: "http://localhost:5173" },
    auth: { token },
    reconnection: false,
  });
  sockets.push(socket);
  return socket;
}
function once(socket, event) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handle);
      reject(Error("Socket timeout: " + event));
    }, 8000);
    function handle(value) {
      clearTimeout(timer);
      resolve(value);
    }
    socket.once(event, handle);
  });
}
async function run() {
  const tokens = [];
  for (const login of logins)
    tokens.push((await call("register", { login, password })).token);
  const unauthorized = connect("0".repeat(64));
  await once(unauthorized, "connect_error");
  const [a, b, c] = tokens.map(connect);
  await Promise.all([a, b, c].map((s) => once(s, "connect")));
  const room = await call(
    "rooms/create",
    { alias: "QA", avatar: "owl" },
    tokens[0],
  );
  let outsider = 0;
  c.on("change", () => outsider++);
  const changed = once(a, "change");
  await call(
    "rooms/join",
    { alias: "QA-2", avatar: "fox", code: room.code },
    tokens[1],
  );
  assert.equal(await changed, "rooms");
  const ready = once(a, "change");
  await call("rooms/ready", { code: room.code, ready: true }, tokens[1]);
  assert.equal(await ready, "rooms");
  const closeA = once(a, "change"),
    closeB = once(b, "change");
  await call("rooms/leave", { code: room.code }, tokens[0]);
  assert.equal(await closeA, "rooms");
  assert.equal(await closeB, "rooms");
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.equal(outsider, 0);
  console.log(
    "Socket.IO authenticated, invalid token rejected, room events scoped to members, no event leaked to outsider",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const s of sockets) s.disconnect();
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  });
