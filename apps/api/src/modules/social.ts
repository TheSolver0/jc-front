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
import { IsBoolean, IsUUID, Matches } from "class-validator";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "../infrastructure/database";
import {
  withAccount,
  type AccountTx,
} from "../infrastructure/session-transaction";
import type { SocialView } from "@jc/contracts";
class ProfileDto {
  @ApiProperty()
  @Matches(/^[^\p{Cc}\p{Cf}]{1,20}$/u)
  @Matches(/\S/)
  alias!: string;
}
class ContactDto {
  @ApiProperty() @IsUUID("all") code!: string;
}
class FriendRef {
  @ApiProperty() @IsUUID("4") id!: string;
}
class DecideDto extends FriendRef {
  @ApiProperty() @IsBoolean() accept!: boolean;
}
class InviteDto extends FriendRef {
  @ApiProperty() @Matches(/^[A-F0-9]{16}$/) roomCode!: string;
}
const contact = {
  publicCode: true,
  displayName: true,
  lastSeenAt: true,
  memberships: {
    select: { seenAt: true },
    orderBy: { seenAt: "desc" as const },
    take: 1,
  },
};
const related = { left: { select: contact }, right: { select: contact } };
function belongs(login: string) {
  return { OR: [{ leftLogin: login }, { rightLogin: login }] };
}
async function alert(
  tx: AccountTx,
  login: string,
  actorLogin: string,
  kind: string,
  roomCode?: string,
) {
  await tx.notification.create({
    data: { id: randomUUID(), login, actorLogin, kind, roomCode },
  });
  const old = await tx.notification.findMany({
    where: { login },
    orderBy: { createdAt: "desc" },
    skip: 100,
    select: { id: true },
  });
  if (old.length)
    await tx.notification.deleteMany({
      where: { id: { in: old.map((n) => n.id) } },
    });
}
@Injectable()
export class SocialService {
  constructor(private db: Database) {}
  async state(auth: string, alias: string): Promise<SocialView> {
    return withAccount(
      this.db,
      auth,
      async (tx, login) => {
        const self = await tx.account.update({
          where: { login },
          data: { displayName: alias, lastSeenAt: new Date() },
          select: {
            publicCode: true,
            memberships: {
              where: { room: { matchId: null } },
              orderBy: { seenAt: "desc" },
              take: 1,
              select: { roomCode: true, room: { select: { matchId: true } } },
            },
          },
        });
        const friendships = await tx.friendship.findMany({
          where: belongs(login),
          include: related,
        });
        const messages = await tx.notification.findMany({
          where: { login },
          orderBy: { createdAt: "desc" },
          take: 50,
          include: {
            actor: { select: { displayName: true, publicCode: true } },
          },
        });
        const now = Date.now();
        return {
          code: self.publicCode,
          roomCode: self.memberships[0]?.roomCode ?? null,
          contacts: friendships.map((f) => {
            const other = f.leftLogin === login ? f.right : f.left;
            return {
              id: f.id,
              code: other.publicCode,
              alias: other.displayName ?? "Agent",
              status: f.accepted
                ? "friend"
                : f.requesterLogin === login
                  ? "outgoing"
                  : "incoming",
              online:
                f.accepted &&
                Math.max(
                  other.lastSeenAt?.getTime() ?? 0,
                  other.memberships[0]?.seenAt.getTime() ?? 0,
                ) >
                  now - 30000,
            };
          }),
          notifications: messages.map((n) => ({
            id: n.id,
            kind: n.kind,
            actor: n.actor.displayName ?? "Agent",
            roomCode: n.roomCode,
            at: n.createdAt.toISOString(),
            read: !!n.readAt,
          })),
        };
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  async request(auth: string, code: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const target = await tx.account.findUnique({
        where: { publicCode: code },
        select: { login: true },
      });
      if (!target || target.login === login)
        throw new NotFoundException("Contact introuvable");
      const [leftLogin, rightLogin] = [login, target.login].sort();
      const existing = await tx.friendship.findUnique({
        where: { leftLogin_rightLogin: { leftLogin, rightLogin } },
      });
      if (existing) return { ok: true };
      const [own, other] = await Promise.all([
        tx.friendship.count({ where: belongs(login) }),
        tx.friendship.count({ where: belongs(target.login) }),
      ]);
      if (own >= 100 || other >= 100)
        throw new ConflictException("Limite de contacts atteinte.");
      await tx.friendship.create({
        data: {
          id: randomUUID(),
          leftLogin,
          rightLogin,
          requesterLogin: login,
        },
      });
      await alert(tx, target.login, login, "friend_request");
      notify([target.login, login], "social");
      return { ok: true };
    });
  }
  async decide(auth: string, id: string, accept: boolean) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const friend = await tx.friendship.findFirst({
        where: { id, ...belongs(login) },
      });
      if (!friend || friend.requesterLogin === login || friend.accepted)
        throw new NotFoundException("Demande introuvable");
      if (accept) {
        await tx.friendship.update({ where: { id }, data: { accepted: true } });
        await alert(tx, friend.requesterLogin, login, "friend_accepted");
      } else await tx.friendship.delete({ where: { id } });
      notify([friend.leftLogin, friend.rightLogin], "social");
      return { ok: true };
    });
  }
  async remove(auth: string, id: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const friend = await tx.friendship.findFirst({
        where: { id, ...belongs(login) },
      });
      await tx.friendship.deleteMany({ where: { id, ...belongs(login) } });
      if (friend) notify([friend.leftLogin, friend.rightLogin], "social");
      return { ok: true };
    });
  }
  async invite(auth: string, id: string, roomCode: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      const friend = await tx.friendship.findFirst({
        where: { id, accepted: true, ...belongs(login) },
      });
      const member = await tx.roomMember.findFirst({
        where: { login, roomCode },
        include: { room: true },
      });
      if (
        !friend ||
        !member ||
        member.roomCode !== roomCode ||
        member.room.matchId
      )
        throw new ForbiddenException("Invitation indisponible");
      const recipient =
        friend.leftLogin === login ? friend.rightLogin : friend.leftLogin;
      const exists = await tx.notification.findFirst({
        where: {
          login: recipient,
          actorLogin: login,
          kind: "room_invite",
          roomCode,
        },
      });
      if (!exists) {
        await alert(tx, recipient, login, "room_invite", roomCode);
        notify([recipient], "social");
      }
      return { ok: true };
    });
  }
  async markRead(auth: string) {
    return withAccount(this.db, auth, async (tx, login, notify) => {
      notify([login], "social");
      await tx.notification.updateMany({
        where: { login, readAt: null },
        data: { readAt: new Date() },
      });
      return { ok: true };
    });
  }
}
@Controller("account/social")
@ApiBearerAuth()
export class SocialController {
  constructor(private social: SocialService) {}
  @Header("Cache-Control", "no-store") @Post("state") state(
    @Headers("authorization") auth: string,
    @Body() body: ProfileDto,
  ) {
    return this.social.state(auth, body.alias);
  }
  @Header("Cache-Control", "no-store") @Post("request") request(
    @Headers("authorization") auth: string,
    @Body() body: ContactDto,
  ) {
    return this.social.request(auth, body.code);
  }
  @Header("Cache-Control", "no-store") @Post("decide") decide(
    @Headers("authorization") auth: string,
    @Body() body: DecideDto,
  ) {
    return this.social.decide(auth, body.id, body.accept);
  }
  @Header("Cache-Control", "no-store") @Post("remove") remove(
    @Headers("authorization") auth: string,
    @Body() body: FriendRef,
  ) {
    return this.social.remove(auth, body.id);
  }
  @Header("Cache-Control", "no-store") @Post("invite") invite(
    @Headers("authorization") auth: string,
    @Body() body: InviteDto,
  ) {
    return this.social.invite(auth, body.id, body.roomCode);
  }
  @Header("Cache-Control", "no-store") @Post("read") read(
    @Headers("authorization") auth: string,
  ) {
    return this.social.markRead(auth);
  }
}
