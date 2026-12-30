import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createHash } from "node:crypto";
import { Database } from "./database";
import { publish, type RealtimeTopic } from "./realtime";
export type AccountTx = Prisma.TransactionClient;
export type Notify = (logins: Iterable<string>, topic: RealtimeTopic) => void;
export async function withAccount<T>(
  db: Database,
  authorization: string,
  run: (tx: AccountTx, login: string, notify: Notify) => Promise<T>,
  isolationLevel: Prisma.TransactionIsolationLevel = Prisma
    .TransactionIsolationLevel.Serializable,
): Promise<T> {
  if (!/^Bearer [a-f0-9]{64}$/.test(authorization ?? ""))
    throw new UnauthorizedException();
  const digest = createHash("sha256")
    .update(authorization.slice(7))
    .digest("hex");
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const changes = new Map<RealtimeTopic, Set<string>>();
      const notify: Notify = (logins, topic) => {
        const recipients = changes.get(topic) ?? new Set<string>();
        for (const login of logins) recipients.add(login);
        changes.set(topic, recipients);
      };
      const result = await db.$transaction(
        async (tx) => {
          const session = await tx.session.findUnique({
            where: { digest },
            include: { account: { select: { suspendedAt: true } } },
          });
          if (
            !session ||
            session.expires <= new Date() ||
            session.account.suspendedAt
          )
            throw new UnauthorizedException();
          return run(tx, session.login, notify);
        },
        { isolationLevel },
      );
      for (const [topic, recipients] of changes) publish(recipients, topic);
      return result;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < 3
      ) {
        // PostgreSQL has rolled back the whole transaction. No event has been emitted.
        await new Promise((resolve) => setTimeout(resolve, 15 + attempt * 30));
        continue;
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ["P2002", "P2034", "P2025"].includes(error.code)
      )
        throw new ConflictException(
          "Les données ont changé. Actualisez puis réessayez.",
        );
      throw error;
    }
  }
  throw new ConflictException(
    "Les données ont changé. Actualisez puis réessayez.",
  );
}
