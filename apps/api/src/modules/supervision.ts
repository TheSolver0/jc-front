import {
  Body,
  Controller,
  ForbiddenException,
  BadRequestException,
  Header,
  Headers,
  Injectable,
  NotFoundException,
  Post,
} from "@nestjs/common";
import { ApiBearerAuth, ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from "class-validator";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "../infrastructure/database";
import {
  withAccount,
  type AccountTx,
} from "../infrastructure/session-transaction";
import type { AdminOverview } from "@jc/contracts";
class Preference {
  @ApiProperty() @IsBoolean() enabled!: boolean;
}
class EventDto {
  @ApiProperty() @IsUUID("4") id!: string;
  @ApiProperty({ enum: ["solo_start", "intro_complete", "mission_complete"] })
  @Matches(/^(solo_start|intro_complete|mission_complete)$/)
  kind!: string;
}
class FilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  search?: string;
}
class WagerEligibilityDto {
  @IsUUID("all") code!: string;
  @IsBoolean() verified!: boolean;
  @IsOptional() @Matches(/^6[0-9]{8}$/) phone?: string;
}
class ModerationDto {
  @ApiProperty() @IsUUID("all") code!: string;
  @ApiProperty() @IsBoolean() suspended!: boolean;
}
async function requireAdmin(tx: AccountTx, login: string) {
  const account = await tx.account.findUnique({
    where: { login },
    select: { role: true, suspendedAt: true },
  });
  if (account?.role !== "ADMIN" || account.suspendedAt)
    throw new ForbiddenException("Accès administratif requis");
}
@Injectable()
export class AnalyticsService {
  constructor(private db: Database) {}
  state(auth: string) {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        const account = await tx.account.findUniqueOrThrow({
          where: { login },
          select: { analyticsOptIn: true },
        });
        return { enabled: account.analyticsOptIn };
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  preference(auth: string, enabled: boolean) {
    return withAccount(this.db, auth, async (tx, login) => {
      await tx.account.update({
        where: { login },
        data: { analyticsOptIn: enabled },
      });
      if (!enabled) await tx.analyticsEvent.deleteMany({ where: { login } });
      return { enabled };
    });
  }
  event(auth: string, body: EventDto) {
    return withAccount(this.db, auth, async (tx, login) => {
      const account = await tx.account.findUniqueOrThrow({
        where: { login },
        select: { analyticsOptIn: true },
      });
      if (!account.analyticsOptIn) return { accepted: false };
      const now = new Date();
      const count = await tx.analyticsEvent.count({
        where: { login, createdAt: { gte: new Date(now.getTime() - 3600000) } },
      });
      if (count >= 100) return { accepted: false };
      await tx.analyticsEvent.createMany({
        data: [{ id: body.id, login, kind: body.kind }],
        skipDuplicates: true,
      });
      return { accepted: true };
    });
  }
}
@Injectable()
export class SupervisionService {
  constructor(private db: Database) {}
  overview(auth: string, search?: string): Promise<AdminOverview> {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        await requireAdmin(tx, login);
        const now = new Date(),
          since = new Date(now.getTime() - 7 * 86400000);
        const filter: Prisma.AccountWhereInput = search
          ? {
              OR: [
                { displayName: { contains: search, mode: "insensitive" } },
                ...(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                  search,
                )
                  ? [{ publicCode: search }]
                  : []),
              ],
            }
          : {};
        const [
          accounts,
          suspended,
          activeSessions,
          rooms,
          matches,
          finishedMatches,
          events,
          players,
          orders,
          liveMatches,
          liveRooms,
          liveSolo,
          walletTransfers,
          audit,
        ] = await Promise.all([
          tx.account.count(),
          tx.account.count({ where: { suspendedAt: { not: null } } }),
          tx.session.count({ where: { expires: { gt: now } } }),
          tx.room.count(),
          tx.match.count(),
          tx.match.count({
            where: {
              OR: [{ finishedAt: { not: null } }, { endsAt: { lte: now } }],
            },
          }),
          tx.analyticsEvent.groupBy({
            by: ["kind"],
            where: { createdAt: { gte: since } },
            _count: { _all: true },
          }),
          tx.account.findMany({
            where: filter,
            orderBy: { publicCode: "asc" },
            take: 50,
            select: {
              publicCode: true,
              displayName: true,
              role: true,
              suspendedAt: true,
              analyticsOptIn: true,
              wagerVerifiedAt: true,
            },
          }),
          tx.sandboxOrder.groupBy({
            by: ["status"],
            _count: { _all: true },
            _sum: { amount: true },
          }),
          tx.match.findMany({
            where: { finishedAt: null, endsAt: { gt: now } },
            select: {
              id: true,
              endsAt: true,
              room: { select: { code: true } },
              players: {
                select: { id: true, alias: true, score: true },
                orderBy: { score: "desc" },
              },
            },
          }),
          tx.room.findMany({
            where: {
              members: {
                some: { seenAt: { gte: new Date(now.getTime() - 12000) } },
              },
            },
            select: {
              code: true,
              members: {
                select: { id: true, alias: true, seenAt: true, ready: true },
              },
            },
          }),
          tx.account.findMany({
            where: {
              suspendedAt: null,
              analyticsOptIn: true,
              gameSeenAt: { gte: new Date(now.getTime() - 25000) },
              gameActivity: {
                in: ["mission", "training", "tutorial", "intro"],
              },
            },
            select: { publicCode: true, displayName: true, gameActivity: true },
          }),
          tx.walletTransfer.findMany({
            orderBy: { createdAt: "desc" },
            take: 50,
            select: {
              id: true,
              kind: true,
              amount: true,
              status: true,
              providerId: true,
              createdAt: true,
              wallet: {
                select: {
                  environment: true,
                  account: { select: { publicCode: true, displayName: true } },
                },
              },
            },
          }),
          tx.auditEntry.findMany({
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
              id: true,
              targetCode: true,
              action: true,
              createdAt: true,
              actor: { select: { publicCode: true } },
            },
          }),
        ]);
        return {
          accounts,
          suspended,
          activeSessions,
          rooms,
          matches,
          finishedMatches,
          liveMatches: liveMatches.map((m) => ({
            id: m.id,
            roomCode: m.room?.code ?? null,
            endsAt: m.endsAt.toISOString(),
            players: m.players,
          })),
          liveSolo: liveSolo.map((p) => ({
            code: p.publicCode,
            alias: p.displayName ?? "Agent",
            activity: p.gameActivity ?? "",
          })),
          walletTransfers: walletTransfers.map((t) => ({
            id: t.id,
            code: t.wallet.account.publicCode,
            alias: t.wallet.account.displayName ?? "Agent",
            kind: t.kind,
            environment: t.wallet.environment,
            amount: t.amount,
            status: t.status,
            providerId: t.providerId,
            at: t.createdAt.toISOString(),
          })),
          liveRooms: liveRooms.map((r) => ({
            code: r.code,
            players: r.members.map((m) => ({
              id: m.id,
              alias: m.alias,
              online: now.getTime() - m.seenAt.getTime() <= 12000,
              ready: m.ready,
            })),
          })),
          events: events.map((e) => ({ kind: e.kind, count: e._count._all })),
          players: players.map((p) => ({
            code: p.publicCode,
            alias: p.displayName ?? "Agent",
            role: p.role,
            suspended: !!p.suspendedAt,
            analytics: p.analyticsOptIn,
            wagerVerified: !!p.wagerVerifiedAt,
          })),
          orders: orders.map((o) => ({
            status: o.status,
            count: o._count._all,
            amount: o._sum.amount ?? 0,
          })),
          audit: audit.map((a) => ({
            id: a.id,
            target: a.targetCode,
            actor: a.actor?.publicCode ?? null,
            action: a.action,
            at: a.createdAt.toISOString(),
          })),
        };
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  wagerEligibility(auth: string, body: WagerEligibilityDto) {
    return withAccount(this.db, auth, async (tx, login) => {
      await requireAdmin(tx, login);
      const account = await tx.account.findUnique({
        where: { publicCode: body.code },
      });
      if (!account || account.role === "ADMIN")
        throw new NotFoundException("Joueur introuvable");
      if (body.verified && !body.phone)
        throw new BadRequestException("Numéro vérifié requis");
      if (
        !!account.wagerVerifiedAt === body.verified &&
        account.wagerPhone === (body.verified ? body.phone : null)
      )
        return { ok: true };
      await tx.account.update({
        where: { login: account.login },
        data: {
          wagerVerifiedAt: body.verified ? new Date() : null,
          wagerPhone: body.verified ? body.phone : null,
        },
      });
      await tx.auditEntry.create({
        data: {
          id: randomUUID(),
          actorLogin: login,
          targetCode: body.code,
          action: body.verified ? "wager_verify" : "wager_revoke",
        },
      });
      return { ok: true };
    });
  }
  moderate(auth: string, body: ModerationDto) {
    return withAccount(this.db, auth, async (tx, login) => {
      await requireAdmin(tx, login);
      const account = await tx.account.findUnique({
        where: { publicCode: body.code },
        select: { login: true, role: true, suspendedAt: true },
      });
      if (!account) throw new NotFoundException("Compte introuvable");
      if (account.role === "ADMIN" || account.login === login)
        throw new ForbiddenException(
          "Ce compte ne peut pas être modéré par cette action.",
        );
      if (!!account.suspendedAt === body.suspended) return { ok: true };
      await tx.account.update({
        where: { login: account.login },
        data: { suspendedAt: body.suspended ? new Date() : null },
      });
      if (body.suspended) {
        await tx.session.deleteMany({ where: { login: account.login } });
        await tx.room.deleteMany({ where: { ownerLogin: account.login } });
        await tx.roomMember.deleteMany({ where: { login: account.login } });
      }
      await tx.auditEntry.create({
        data: {
          id: randomUUID(),
          actorLogin: login,
          targetCode: body.code,
          action: body.suspended ? "suspend" : "reactivate",
        },
      });
      return { ok: true };
    });
  }
}
@Controller("account/analytics")
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private analytics: AnalyticsService) {}
  @Header("Cache-Control", "no-store") @Post("state") state(
    @Headers("authorization") auth: string,
  ) {
    return this.analytics.state(auth);
  }
  @Header("Cache-Control", "no-store") @Post("preference") preference(
    @Headers("authorization") auth: string,
    @Body() body: Preference,
  ) {
    return this.analytics.preference(auth, body.enabled);
  }
  @Header("Cache-Control", "no-store") @Post("event") event(
    @Headers("authorization") auth: string,
    @Body() body: EventDto,
  ) {
    return this.analytics.event(auth, body);
  }
}
@Controller("admin")
@ApiBearerAuth()
export class SupervisionController {
  constructor(private supervision: SupervisionService) {}
  @Header("Cache-Control", "no-store") @Post("overview") overview(
    @Headers("authorization") auth: string,
    @Body() body: FilterDto,
  ) {
    return this.supervision.overview(auth, body.search);
  }
  @Header("Cache-Control", "no-store") @Post("wager-eligibility") eligibility(
    @Headers("authorization") auth: string,
    @Body() body: WagerEligibilityDto,
  ) {
    return this.supervision.wagerEligibility(auth, body);
  }
  @Header("Cache-Control", "no-store") @Post("moderate") moderate(
    @Headers("authorization") auth: string,
    @Body() body: ModerationDto,
  ) {
    return this.supervision.moderate(auth, body);
  }
}
