import {
  Body,
  Controller,
  ForbiddenException,
  Header,
  Headers,
  Injectable,
  NotFoundException,
  Post,
} from "@nestjs/common";
import { ApiBearerAuth, ApiProperty } from "@nestjs/swagger";
import { IsUUID, Matches } from "class-validator";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { SandboxView } from "@jc/contracts";
import { Database } from "../infrastructure/database";
import {
  withAccount,
  type AccountTx,
} from "../infrastructure/session-transaction";
const product = { sku: "archive_insignia", amount: 1000, currency: "XAF" };
function enabled() {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.JC_SANDBOX_PAYMENTS === "1"
  );
}
function check() {
  if (!enabled()) throw new ForbiddenException("Sandbox désactivée");
}
class SettleDto {
  @ApiProperty() @IsUUID("4") id!: string;
  @ApiProperty({ enum: ["approved", "declined"] })
  @Matches(/^(approved|declined)$/)
  outcome!: string;
}
async function view(tx: AccountTx, login: string): Promise<SandboxView> {
  const [orders, entitlements] = await Promise.all([
    tx.sandboxOrder.findMany({
      where: { login },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        sku: true,
        amount: true,
        status: true,
        createdAt: true,
      },
    }),
    tx.entitlement.findMany({ where: { login }, select: { sku: true } }),
  ]);
  return {
    enabled: enabled(),
    product,
    orders: orders.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() })),
    owned: entitlements.map((e) => e.sku),
  };
}
@Injectable()
export class SandboxService {
  constructor(private db: Database) {}
  state(auth: string) {
    return withAccount(
      this.db,
      auth,
      (tx, login) => view(tx, login),
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  create(auth: string) {
    check();
    return withAccount(this.db, auth, async (tx, login) => {
      if (
        await tx.entitlement.findUnique({
          where: { login_sku: { login, sku: product.sku } },
        })
      )
        return view(tx, login);
      if (
        !(await tx.sandboxOrder.findFirst({
          where: { login, sku: product.sku, status: "pending" },
        }))
      ) {
        if (
          (await tx.sandboxOrder.count({
            where: {
              login,
              createdAt: { gt: new Date(Date.now() - 86400000) },
            },
          })) >= 20
        )
          throw new ForbiddenException("Limite de simulations atteinte");
        await tx.sandboxOrder.create({
          data: {
            id: randomUUID(),
            login,
            sku: product.sku,
            amount: product.amount,
          },
        });
      }
      return view(tx, login);
    });
  }
  settle(auth: string, body: SettleDto) {
    check();
    return withAccount(this.db, auth, async (tx, login) => {
      const order = await tx.sandboxOrder.findFirst({
        where: { id: body.id, login },
      });
      if (!order) throw new NotFoundException();
      if (order.status === "pending") {
        await tx.sandboxOrder.update({
          where: { id: order.id, status: "pending" },
          data: { status: body.outcome, settledAt: new Date() },
        });
        if (body.outcome === "approved")
          await tx.entitlement.upsert({
            where: { login_sku: { login, sku: order.sku } },
            create: { login, sku: order.sku },
            update: {},
          });
      }
      return view(tx, login);
    });
  }
}
@Controller("account/sandbox")
@ApiBearerAuth()
export class SandboxController {
  constructor(private store: SandboxService) {}
  @Header("Cache-Control", "no-store") @Post("state") state(
    @Headers("authorization") auth: string,
  ) {
    return this.store.state(auth);
  }
  @Header("Cache-Control", "no-store") @Post("create") create(
    @Headers("authorization") auth: string,
  ) {
    return this.store.create(auth);
  }
  @Header("Cache-Control", "no-store") @Post("settle") settle(
    @Headers("authorization") auth: string,
    @Body() body: SettleDto,
  ) {
    return this.store.settle(auth, body);
  }
}
