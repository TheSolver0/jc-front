import { createHash } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import type { Database } from "./database";
export type RealtimeTopic = "rooms" | "matches" | "social";
let io: Server | undefined;
export function publish(logins: Iterable<string>, topic: RealtimeTopic) {
  if (!io) return;
  for (const login of new Set(logins))
    io.to("account:" + login).emit("change", topic);
}
export function attachRealtime(
  server: HttpServer,
  db: Database,
  origins: string[],
) {
  const socketServer = new Server(server, {
    path: "/api/socket.io",
    cors: { origin: origins },
    allowRequest: (req, done) => {
      const origin = req.headers.origin;
      done(null, typeof origin === "string" && origins.includes(origin));
    },
    maxHttpBufferSize: 4096,
    transports: ["websocket"],
  });
  io = socketServer;
  async function account(digest: string) {
    const session = await db.session.findUnique({
      where: { digest },
      include: { account: { select: { suspendedAt: true } } },
    });
    return session &&
      session.expires > new Date() &&
      !session.account.suspendedAt
      ? session.login
      : null;
  }
  socketServer.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
      return next(Error("Unauthorized"));
    const digest = createHash("sha256").update(token).digest("hex");
    try {
      const login = await account(digest);
      if (!login) return next(Error("Unauthorized"));
      socket.data.login = login;
      socket.data.digest = digest;
      next();
    } catch {
      next(Error("Unavailable"));
    }
  });
  socketServer.on("connection", (socket) => {
    const login = socket.data.login as string,
      digest = socket.data.digest as string;
    void socket.join("account:" + login);
    const check = setInterval(async () => {
      try {
        if ((await account(digest)) !== login) socket.disconnect(true);
      } catch {
        socket.disconnect(true);
      }
    }, 10000);
    socket.once("disconnect", () => clearInterval(check));
  });
  server.once("close", () => {
    socketServer.disconnectSockets(true);
    io = undefined;
  });
  return socketServer;
}
