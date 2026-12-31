import {
  Body,
  ConflictException,
  Controller,
  Headers,
  Header,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { IsInt, IsUUID, Matches, Max, Min } from "class-validator";
import { Prisma, type WalletTransfer } from "@prisma/client";
import { Database } from "../infrastructure/database";
import {
  withAccount,
  type AccountTx,
} from "../infrastructure/session-transaction";

const logger = new Logger("Wallet");
export function wagerMode(): "sandbox" | "live" | null {
  const mode = process.env.JC_FAPSHI_MODE;
  if (
    mode !== "sandbox" &&
    (mode !== "live" || process.env.JC_FAPSHI_LIVE_APPROVED !== "1")
  )
    return null;
  return !!process.env.FAPSHI_COLLECTION_API_USER &&
    !!process.env.FAPSHI_COLLECTION_API_KEY &&
    !!process.env.FAPSHI_PAYOUT_API_USER &&
    !!process.env.FAPSHI_PAYOUT_API_KEY
    ? mode
    : null;
}
export function wagerEnabled() {
  return wagerMode() !== null;
}
export async function eligibleForStake(tx: AccountTx, login: string) {
  const mode = wagerMode();
  if (!mode) return false;
  const account = await tx.account.findUnique({
    where: { login },
    select: { wagerVerifiedAt: true, wagerPhone: true },
  });
  return (
    !!account &&
    (mode === "sandbox" || (!!account.wagerVerifiedAt && !!account.wagerPhone))
  );
}
function requireEnabled() {
  if (!wagerEnabled())
    throw new ServiceUnavailableException("Mises indisponibles");
}
async function fapshi(kind: string, path: string, body?: unknown) {
  requireEnabled();
  const prefix = kind === "deposit" ? "FAPSHI_COLLECTION" : "FAPSHI_PAYOUT";
  const response = await fetch(
    "https://" + wagerMode() + ".fapshi.com/" + path,
    {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        apiuser: process.env[prefix + "_API_USER"]!,
        apikey: process.env[prefix + "_API_KEY"]!,
        "Content-Type": "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    },
  );
  if (!response.ok)
    throw new ServiceUnavailableException("Réponse Fapshi à vérifier");
  return (await response.json()) as {
    transId?: string;
    status?: string;
    amount?: number;
    externalId?: string;
  };
}
class TransferDto {
  @IsUUID("4") id!: string;
  @IsInt() @Min(100) @Max(100000) amount!: number;
  @Matches(/^6[0-9]{8}$/) phone!: string;
}
class ReconcileDto {
  @IsUUID("4") id!: string;
  @Matches(/^[A-Za-z0-9_-]{1,100}$/) providerId!: string;
}
class TransferRef {
  @IsUUID("4") id!: string;
}
export async function settleStakes(tx: AccountTx, matchId: string) {
  const match = await tx.match.findUnique({
    where: { id: matchId },
    include: { stakes: true, players: { orderBy: { login: "asc" } } },
  });
  if (
    !match ||
    !match.stakes.length ||
    match.stakesSettledAt ||
    (!match.finishedAt && match.endsAt > new Date())
  )
    return;
  const claimed = await tx.match.updateMany({
    where: { id: matchId, stakesSettledAt: null },
    data: { stakesSettledAt: new Date() },
  });
  if (!claimed.count) return;
  const highest = Math.max(0, ...match.players.map((p) => p.score));
  const winners = match.stakes.filter(
    (s) =>
      highest > 0 &&
      match.players.some((p) => p.login === s.login && p.score === highest),
  );
  const pool = match.stakes.reduce((total, s) => total + s.amount, 0);
  // An all-zero match refunds participants. Ties share the pool; integer remainder
  // is distributed in stable login order so the entire pool is accounted for.
  winners.sort((a, b) => a.login.localeCompare(b.login));
  for (const stake of match.stakes) {
    const index = winners.findIndex((w) => w.login === stake.login);
    const award = !winners.length
      ? stake.amount
      : index < 0
        ? 0
        : Math.floor(pool / winners.length) +
          (index < pool % winners.length ? 1 : 0);
    await tx.matchStake.update({
      where: { matchId_login: { matchId, login: stake.login } },
      data: { award },
    });
    if (award)
      await tx.wallet.update({
        where: { login: stake.login },
        data: { balance: { increment: award } },
      });
  }
}
@Injectable()
export class WalletService implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private sweeping = false;
  constructor(private db: Database) {}
  onModuleInit() {
    this.timer = setInterval(() => void this.sweep(), 5000);
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  private async sweep() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const matches = await this.db.match.findMany({
        where: {
          stakesSettledAt: null,
          stakes: { some: {} },
          OR: [{ endsAt: { lte: new Date() } }, { finishedAt: { not: null } }],
        },
        select: { id: true },
        take: 50,
      });
      for (const match of matches)
        await this.db.$transaction((tx) => settleStakes(tx, match.id), {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      if (wagerEnabled()) {
        const pending = await this.db.walletTransfer.findMany({
          where: {
            status: "PENDING",
            providerId: { not: null },
            wallet: { environment: wagerMode()! },
            OR: [
              { checkedAt: null },
              { checkedAt: { lt: new Date(Date.now() - 30000) } },
            ],
          },
          orderBy: [
            { checkedAt: { sort: "asc", nulls: "first" } },
            { createdAt: "asc" },
          ],
          take: 5,
        });
        await Promise.allSettled(
          pending.map((transfer) => this.verifyTransfer(transfer)),
        );
      }
    } catch {
      logger.warn("Règlement des mises reporté au prochain cycle");
    } finally {
      this.sweeping = false;
    }
  }
  async state(auth: string) {
    return withAccount(this.db, auth, async (tx, login) => {
      const wallet = await tx.wallet.findUnique({
        where: { login },
        include: {
          transfers: {
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
              id: true,
              kind: true,
              amount: true,
              status: true,
              createdAt: true,
            },
          },
          stakes: {
            orderBy: { match: { createdAt: "desc" } },
            take: 20,
            select: { matchId: true, amount: true, award: true },
          },
        },
      });
      return {
        available: wagerEnabled(),
        enabled:
          wagerEnabled() &&
          (!wallet || wallet.environment === wagerMode()) &&
          (await eligibleForStake(tx, login)),
        mode: wallet?.environment ?? wagerMode() ?? "sandbox",
        balance: wallet?.balance ?? 0,
        transfers: wallet?.transfers ?? [],
        stakes: wallet?.stakes ?? [],
      };
    });
  }
  async transfer(
    auth: string,
    kind: "deposit" | "withdraw",
    body: TransferDto,
  ) {
    requireEnabled();
    // Persist intent and reserve withdrawal before contacting provider.
    // Duplicate requests return the prior intent and never send money twice.
    const intent = await withAccount(this.db, auth, async (tx, login) => {
      const existing = await tx.walletTransfer.findUnique({
        where: { id: body.id },
      });
      if (existing) {
        if (
          existing.login !== login ||
          existing.kind !== kind ||
          existing.amount !== body.amount ||
          existing.phone !== body.phone
        )
          throw new ConflictException();
        return { transfer: existing, created: false };
      }
      if (!(await eligibleForStake(tx, login)))
        throw new ConflictException("Compte non habilité aux mises");
      if (wagerMode() === "live") {
        const account = await tx.account.findUniqueOrThrow({
          where: { login },
          select: { wagerPhone: true },
        });
        if (account.wagerPhone !== body.phone)
          throw new ConflictException(
            "Utilisez le numéro Mobile Money vérifié",
          );
      }
      const wallet = await tx.wallet.upsert({
        where: { login },
        create: { login, environment: wagerMode()! },
        update: {},
      });
      if (wallet.environment !== wagerMode())
        throw new ConflictException("Portefeuille d’un autre environnement");
      if (kind === "withdraw") {
        const reserved = await tx.wallet.updateMany({
          where: { login, balance: { gte: body.amount } },
          data: { balance: { decrement: body.amount } },
        });
        if (!reserved.count) throw new ConflictException("Solde insuffisant");
      }
      const transfer = await tx.walletTransfer.create({
        data: { ...body, login, kind },
      });
      return { transfer, created: true };
    });
    if (intent.created) {
      try {
        const result = await fapshi(
          kind,
          kind === "deposit" ? "direct-pay" : "payout",
          {
            amount: body.amount,
            phone: body.phone,
            externalId: body.id,
            message: "JC",
          },
        );
        if (!result.transId || !/^[A-Za-z0-9_-]{1,100}$/.test(result.transId))
          throw Error("Transaction inconnue");
        await this.db.walletTransfer.update({
          where: { id: body.id },
          data: { providerId: result.transId, status: "PENDING" },
        });
      } catch {
        // A timeout can occur after a successful debit. Keep the reservation until
        // a provider transaction is reconciled; do not retry automatically.
        await this.db.walletTransfer.updateMany({
          where: { id: body.id, status: "SUBMITTING" },
          data: { status: "REVIEW" },
        });
      }
    }
    return { id: body.id };
  }
  async reconcile(auth: string, body: ReconcileDto) {
    requireEnabled();
    const transfer = await withAccount(this.db, auth, async (tx, login) => {
      const admin = await tx.account.findUnique({
        where: { login },
        select: { role: true },
      });
      if (admin?.role !== "ADMIN") throw new NotFoundException();
      const row = await tx.walletTransfer.findFirst({
        where: {
          id: body.id,
          status: { in: ["REVIEW", "SUBMITTING"] },
          wallet: { environment: wagerMode()! },
        },
      });
      if (!row) throw new NotFoundException();
      return row;
    });
    const result = await fapshi(
      transfer.kind,
      "payment-status/" + encodeURIComponent(body.providerId),
    );
    if (
      result.transId !== body.providerId ||
      result.amount !== transfer.amount ||
      result.externalId !== transfer.id
    )
      throw new ConflictException("Référence Fapshi incompatible");
    await withAccount(this.db, auth, async (tx, login) => {
      const admin = await tx.account.findUnique({
        where: { login },
        select: { role: true },
      });
      if (admin?.role !== "ADMIN") throw new NotFoundException();
      const linked = await tx.walletTransfer.updateMany({
        where: {
          id: transfer.id,
          status: { in: ["REVIEW", "SUBMITTING"] },
          providerId: null,
        },
        data: { providerId: body.providerId, status: "PENDING" },
      });
      if (!linked.count) throw new ConflictException();
    });
    return { ok: true };
  }
  async check(auth: string, id: string) {
    requireEnabled();
    const transfer = await withAccount(this.db, auth, async (tx, login) => {
      const row = await tx.walletTransfer.findFirst({
        where: { id, login, wallet: { environment: wagerMode()! } },
      });
      if (!row) throw new NotFoundException();
      return row;
    });
    return this.verifyTransfer(transfer);
  }
  private async verifyTransfer(transfer: WalletTransfer) {
    if (!transfer.providerId || transfer.status !== "PENDING")
      return { status: transfer.status };
    await this.db.walletTransfer.updateMany({
      where: { id: transfer.id, status: "PENDING" },
      data: { checkedAt: new Date() },
    });
    const result = await fapshi(
      transfer.kind,
      "payment-status/" + encodeURIComponent(transfer.providerId),
    );
    if (
      result.transId !== transfer.providerId ||
      result.amount !== transfer.amount
    )
      throw new ConflictException("Transaction à rapprocher");
    const status = result.status;
    if (status !== "SUCCESSFUL" && status !== "FAILED" && status !== "EXPIRED")
      return { status: "PENDING" };
    return this.db.$transaction(
      async (tx) => {
        const login = transfer.login;
        const changed = await tx.walletTransfer.updateMany({
          where: { id: transfer.id, login, status: "PENDING" },
          data: { status },
        });
        if (
          changed.count &&
          ((transfer.kind === "deposit" && status === "SUCCESSFUL") ||
            (transfer.kind === "withdraw" && status !== "SUCCESSFUL"))
        ) {
          await tx.wallet.update({
            where: { login },
            data: { balance: { increment: transfer.amount } },
          });
        }
        return { status };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}
@Controller("admin/wallet")
export class AdminWalletController {
  constructor(private wallet: WalletService) {}
  @Header("Cache-Control", "no-store") @Post("reconcile") reconcile(
    @Headers("authorization") auth: string,
    @Body() body: ReconcileDto,
  ) {
    return this.wallet.reconcile(auth, body);
  }
}
@Controller("account/wallet")
export class WalletController {
  constructor(private wallet: WalletService) {}
  @Header("Cache-Control", "no-store") @Post("state") state(
    @Headers("authorization") auth: string,
  ) {
    return this.wallet.state(auth);
  }
  @Header("Cache-Control", "no-store") @Post("deposit") deposit(
    @Headers("authorization") auth: string,
    @Body() body: TransferDto,
  ) {
    return this.wallet.transfer(auth, "deposit", body);
  }
  @Header("Cache-Control", "no-store") @Post("withdraw") withdraw(
    @Headers("authorization") auth: string,
    @Body() body: TransferDto,
  ) {
    return this.wallet.transfer(auth, "withdraw", body);
  }
  @Header("Cache-Control", "no-store") @Post("check") check(
    @Headers("authorization") auth: string,
    @Body() body: TransferRef,
  ) {
    return this.wallet.check(auth, body.id);
  }
}
