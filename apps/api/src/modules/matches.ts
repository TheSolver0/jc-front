import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Header,
  Headers,
  Injectable,
  NotFoundException,
  Post,
} from "@nestjs/common";
import { ApiBearerAuth, ApiProperty } from "@nestjs/swagger";
import {
  IsInt,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  Matches,
  IsBoolean,
} from "class-validator";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { CompetitionStats, MatchView } from "@jc/contracts";
import {
  wagerEnabled,
  wagerMode,
  eligibleForStake,
  settleStakes,
} from "./wallet";
import { Database } from "../infrastructure/database";
import {
  withAccount,
  type AccountTx,
} from "../infrastructure/session-transaction";
import {
  durationMs,
  generateQuestions,
  isFinished,
  maxAttempts,
  normalize,
  pointsPerAnswer,
  questionCount,
  type SecretQuestion,
} from "./competition";
const include = {
  players: { include: { attempts: true }, orderBy: { id: "asc" as const } },
};
type Match = Prisma.MatchGetPayload<{ include: typeof include }>;
class MatchRef {
  @ApiProperty() @IsUUID("4") id!: string;
}
class RoomRef {
  @ApiProperty() @Matches(/^[A-F0-9]{16}$/) code!: string;
}
class Answer extends MatchRef {
  @ApiProperty() @IsUUID("4") requestId!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(questionCount - 1) question!: number;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(240) answer!: string;
}
class LeaderboardPreference {
  @ApiProperty() @IsBoolean() enabled!: boolean;
}
function view(match: Match, login: string, now = new Date()): MatchView {
  const me = match.players.find((player) => player.login === login);
  if (!me) throw new NotFoundException("Partie introuvable");
  const phase = isFinished(match, now)
    ? "finished"
    : match.startsAt > now
      ? "countdown"
      : "playing";
  const questions = match.questions as SecretQuestion[];
  return {
    id: match.id,
    serverNow: now.toISOString(),
    startsAt: match.startsAt.toISOString(),
    endsAt: (match.finishedAt ?? match.endsAt).toISOString(),
    phase,
    selfId: me.id,
    players: match.players.map((p) => ({
      id: p.id,
      alias: p.alias,
      avatar: p.avatar,
      score: p.score,
    })),
    questions:
      phase === "countdown"
        ? []
        : questions.map((q, index) => {
            const attempts = me.attempts.filter((a) => a.question === index);
            return {
              index,
              ciphertext: q.ciphertext,
              shift: q.shift,
              attempts: attempts.length,
              solved: attempts.some((a) => a.correct),
            };
          }),
  };
}
function completedWhere(now = new Date()): Prisma.MatchWhereInput {
  return { OR: [{ finishedAt: { not: null } }, { endsAt: { lte: now } }] };
}
@Injectable()
export class MatchService {
  constructor(private db: Database) {}
  private async match(tx: AccountTx, id: string, login: string) {
    const match = await tx.match.findFirst({
      where: { id, players: { some: { login } } },
      include,
    });
    if (!match) throw new NotFoundException("Partie introuvable");
    return match;
  }
  async start(auth: string, code: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const room = await tx.room.findUnique({
        where: { code },
        include: { members: true, match: true },
      });
      if (!room || room.ownerLogin !== login)
        throw new ForbiddenException("Seul l’hôte peut lancer.");
      if (room.match && !isFinished(room.match))
        return view(await this.match(tx, room.match.id, login), login);
      const now = new Date();
      if (
        room.members.length < 2 ||
        room.members.some(
          (m) => !m.ready || now.getTime() - m.seenAt.getTime() > 12000,
        )
      )
        throw new ConflictException(
          "Deux agents minimum, tous présents et prêts.",
        );
      if (
        await tx.matchPlayer.count({
          where: {
            login: { in: room.members.map((m) => m.login) },
            match: { finishedAt: null, endsAt: { gt: now } },
          },
        })
      )
        throw new ConflictException("Un agent est encore en partie.");
      const startsAt = new Date(now.getTime() + 4000),
        endsAt = new Date(startsAt.getTime() + durationMs);
      const match = await tx.match.create({
        data: {
          id: randomUUID(),
          startsAt,
          endsAt,
          questions: generateQuestions(),
          players: {
            create: room.members.map((m) => ({
              id: randomUUID(),
              login: m.login,
              alias: m.alias,
              avatar: m.avatar,
            })),
          },
        },
        include,
      });
      if (room.stake) {
        if (!wagerEnabled() || room.stakeEnvironment !== wagerMode())
          throw new ConflictException("Mises indisponibles");
        for (const member of room.members) {
          if (!(await eligibleForStake(tx, member.login)))
            throw new ConflictException(
              "Un agent ne peut pas participer aux mises",
            );
          const balance = await tx.wallet.updateMany({
            where: {
              login: member.login,
              balance: { gte: room.stake },
              environment: wagerMode()!,
            },
            data: { balance: { decrement: room.stake } },
          });
          if (!balance.count)
            throw new ConflictException(
              "Un agent dispose d’un solde insuffisant",
            );
          await tx.matchStake.create({
            data: {
              login: member.login,
              matchId: match.id,
              amount: room.stake,
            },
          });
        }
      }
      await tx.room.update({ where: { code }, data: { matchId: match.id } });
      await tx.roomMember.updateMany({
        where: { roomCode: code },
        data: { ready: false },
      });
      for (const m of room.members)
        await tx.account.update({
          where: { login: m.login },
          data: { displayName: m.alias },
        });
      notify(
        match.players.map((p) => p.login),
        "rooms",
      );
      return view(match, login, now);
    });
  }
  async current(auth: string) {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        const member = await tx.roomMember.findFirst({
          where: {
            login,
            room: { match: { finishedAt: null, endsAt: { gt: new Date() } } },
          },
          include: { room: true },
        });
        if (member?.room.matchId) {
          const match = await tx.match.findFirst({
            where: { id: member.room.matchId, players: { some: { login } } },
            include,
          });
          if (match) return { match: view(match, login) };
        }
        const match = await tx.match.findFirst({
          where: {
            players: { some: { login } },
            finishedAt: null,
            endsAt: { gt: new Date() },
          },
          orderBy: { startsAt: "desc" },
          include,
        });
        return { match: match ? view(match, login) : null };
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  async read(auth: string, id: string) {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => view(await this.match(tx, id, login), login),
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  async answer(auth: string, body: Answer) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const match = await this.match(tx, body.id, login),
        now = new Date();
      const me = match.players.find((p) => p.login === login)!;
      const previous = await tx.matchAttempt.findUnique({
        where: { id: body.requestId },
      });
      if (previous) {
        if (previous.playerId !== me.id || previous.question !== body.question)
          throw new ConflictException();
        return { correct: previous.correct, match: view(match, login, now) };
      }
      if (match.startsAt > now || isFinished(match, now))
        throw new ConflictException("La fenêtre de jeu est fermée.");
      const attempts = me.attempts.filter((a) => a.question === body.question);
      if (attempts.length >= maxAttempts || attempts.some((a) => a.correct))
        throw new ConflictException("Transmission déjà traitée.");
      const question = (match.questions as SecretQuestion[])[body.question];
      const correct = normalize(body.answer) === normalize(question.answer);
      await tx.matchAttempt.create({
        data: {
          id: body.requestId,
          playerId: me.id,
          question: body.question,
          correct,
        },
      });
      if (correct)
        await tx.matchPlayer.update({
          where: { id: me.id },
          data: { score: { increment: pointsPerAnswer } },
        });
      let updated = await this.match(tx, body.id, login);
      const allDone = updated.players.every((p) =>
        Array.from({ length: questionCount }, (_, i) =>
          p.attempts.filter((a) => a.question === i),
        ).every((a) => a.some((x) => x.correct) || a.length >= maxAttempts),
      );
      if (allDone) {
        updated = await tx.match.update({
          where: { id: match.id },
          data: { finishedAt: now },
          include,
        });
        await settleStakes(tx, match.id);
      }
      notify(
        updated.players.map((p) => p.login),
        "matches",
      );
      return { correct, match: view(updated, login, now) };
    });
  }
  async lobby(auth: string, code: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const room = await tx.room.findUnique({
        where: { code },
        include: { match: true },
      });
      if (!room || room.ownerLogin !== login) throw new ForbiddenException();
      if (room.match && !isFinished(room.match))
        throw new ConflictException("Partie en cours");
      const members = await tx.roomMember.findMany({
        where: { roomCode: code },
        select: { login: true },
      });
      notify(
        members.map((m) => m.login),
        "rooms",
      );
      await tx.room.update({ where: { code }, data: { matchId: null } });
      await tx.roomMember.updateMany({
        where: { roomCode: code },
        data: { ready: false },
      });
      return { ok: true };
    });
  }
  async stats(auth: string): Promise<CompetitionStats> {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        const account = await tx.account.findUniqueOrThrow({
          where: { login },
          select: { leaderboardOptIn: true },
        });
        const own = await tx.matchPlayer.aggregate({
          where: { login, match: completedWhere() },
          _count: true,
          _sum: { score: true },
          _max: { score: true },
        });
        const grouped = await tx.matchPlayer.groupBy({
          by: ["login"],
          where: {
            match: completedWhere(),
            account: { leaderboardOptIn: true, suspendedAt: null },
          },
          _sum: { score: true },
          _count: { _all: true },
          orderBy: [{ _sum: { score: "desc" } }, { login: "asc" }],
          take: 20,
        });
        const aliases = await tx.account.findMany({
          where: {
            login: { in: grouped.map((p) => p.login) },
            leaderboardOptIn: true,
          },
          select: { login: true, displayName: true },
        });
        return {
          played: own._count,
          points: own._sum.score ?? 0,
          bestScore: own._max.score ?? 0,
          leaderboardOptIn: account.leaderboardOptIn,
          leaderboard: grouped.flatMap((p) => {
            const alias = aliases.find((a) => a.login === p.login);
            return alias
              ? [
                  {
                    alias: alias.displayName ?? "Agent",
                    points: p._sum.score ?? 0,
                    played: p._count._all,
                  },
                ]
              : [];
          }),
        };
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  async preference(auth: string, enabled: boolean) {
    await withAccount(this.db, auth, (tx, login) =>
      tx.account.update({
        where: { login },
        data: { leaderboardOptIn: enabled },
      }),
    );
    return this.stats(auth);
  }
  async history(auth: string) {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        const rows = await tx.matchPlayer.findMany({
          where: { login, match: completedWhere() },
          orderBy: { match: { startsAt: "desc" } },
          take: 20,
          include: {
            match: { include: { players: { select: { score: true } } } },
          },
        });
        return rows.map((p) => ({
          id: p.matchId,
          at: p.match.startsAt.toISOString(),
          score: p.score,
          rank:
            1 + p.match.players.filter((other) => other.score > p.score).length,
          players: p.match.players.length,
        }));
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
}
@Controller("account/matches")
@ApiBearerAuth()
export class MatchController {
  constructor(private matches: MatchService) {}
  @Header("Cache-Control", "no-store") @Post("start") start(
    @Headers("authorization") auth: string,
    @Body() body: RoomRef,
  ) {
    return this.matches.start(auth, body.code);
  }
  @Header("Cache-Control", "no-store") @Post("current") current(
    @Headers("authorization") auth: string,
  ) {
    return this.matches.current(auth);
  }
  @Header("Cache-Control", "no-store") @Post("read") read(
    @Headers("authorization") auth: string,
    @Body() body: MatchRef,
  ) {
    return this.matches.read(auth, body.id);
  }
  @Header("Cache-Control", "no-store") @Post("answer") answer(
    @Headers("authorization") auth: string,
    @Body() body: Answer,
  ) {
    return this.matches.answer(auth, body);
  }
  @Header("Cache-Control", "no-store") @Post("lobby") lobby(
    @Headers("authorization") auth: string,
    @Body() body: RoomRef,
  ) {
    return this.matches.lobby(auth, body.code);
  }
  @Header("Cache-Control", "no-store") @Post("stats") stats(
    @Headers("authorization") auth: string,
  ) {
    return this.matches.stats(auth);
  }
  @Header("Cache-Control", "no-store") @Post("preference") pref(
    @Headers("authorization") auth: string,
    @Body() body: LeaderboardPreference,
  ) {
    return this.matches.preference(auth, body.enabled);
  }
  @Header("Cache-Control", "no-store") @Post("history") history(
    @Headers("authorization") auth: string,
  ) {
    return this.matches.history(auth);
  }
}
