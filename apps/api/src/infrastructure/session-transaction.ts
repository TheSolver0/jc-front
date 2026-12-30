import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createHash } from "node:crypto";
import { Database } from "./database";
export type AccountTx = Prisma.TransactionClient;
export async function withAccount<T>(
  db: Database,
  authorization: string,
  run: (tx: AccountTx, login: string) => Promise<T>,
  isolationLevel: Prisma.TransactionIsolationLevel = Prisma
    .TransactionIsolationLevel.Serializable,
): Promise<T> {
  if (!/^Bearer [a-f0-9]{64}$/.test(authorization ?? ""))
    throw new UnauthorizedException();
  const digest = createHash("sha256")
    .update(authorization.slice(7))
    .digest("hex");
  try {
    return await db.$transaction(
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
        return run(tx, session.login);
      },
      { isolationLevel },
    );
  } catch (error) {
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
