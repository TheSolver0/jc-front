import {
  Body,
  ConflictException,
  Controller,
  Header,
  Headers,
  Injectable,
  NotFoundException,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiProperty } from "@nestjs/swagger";
import { IsBoolean, Matches } from "class-validator";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Database } from "../infrastructure/database";
import type { RoomView } from "@jc/contracts";

const capacity = 4;
const presenceWindow = 12_000;
const include = { members: { orderBy: { joinedAt: "asc" as const } } };
class IdentityDto {
  @ApiProperty()
  @Matches(/^[^\p{Cc}\p{Cf}]{1,20}$/u)
  @Matches(/\S/)
  alias!: string;
  @ApiProperty({ enum: ["owl", "fox", "raven", "moth"] })
  @Matches(/^(owl|fox|raven|moth)$/)
  avatar!: string;
}
class JoinDto extends IdentityDto {
  @ApiProperty() @Matches(/^[A-F0-9]{16}$/) code!: string;
}
class CodeDto {
  @ApiProperty() @Matches(/^[A-F0-9]{16}$/) code!: string;
}
class ReadyDto extends CodeDto {
  @ApiProperty() @IsBoolean() ready!: boolean;
}
type Tx = Prisma.TransactionClient;
type Room = Prisma.RoomGetPayload<{ include: typeof include }>;

function view(room: Room, login: string): RoomView {
  const me = room.members.find((m) => m.login === login);
  if (!me) throw new NotFoundException("Salon introuvable");
  const now = Date.now();
  return {
    code: room.code,
    capacity,
    selfId: me.id,
    members: room.members.map((m) => {
      const online = now - m.seenAt.getTime() <= presenceWindow;
      return {
        id: m.id,
        alias: m.alias,
        avatar: m.avatar,
        host: m.login === room.ownerLogin,
        online,
        ready: m.ready && online,
      };
    }),
  };
}

@Injectable()
export class Rooms {
  constructor(private db: Database) {}
  private async operation<T>(
    authorization: string,
    run: (tx: Tx, login: string) => Promise<T>,
    isolationLevel: Prisma.TransactionIsolationLevel = Prisma
      .TransactionIsolationLevel.Serializable,
  ) {
    if (!/^Bearer [a-f0-9]{64}$/.test(authorization ?? ""))
      throw new UnauthorizedException();
    const digest = createHash("sha256")
      .update(authorization.slice(7))
      .digest("hex");
    try {
      return await this.db.$transaction(
        async (tx) => {
          const session = await tx.session.findUnique({ where: { digest } });
          if (!session || session.expires <= new Date())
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
          "Le salon a changé. Actualisez puis réessayez.",
        );
      throw error;
    }
  }
  private async membership(tx: Tx, login: string) {
    return tx.roomMember.findUnique({
      where: { login },
      include: { room: { include } },
    });
  }
  async status(auth: string) {
    return this.operation(
      auth,
      async (tx, login) => {
        const member = await this.membership(tx, login);
        if (!member) return null;
        const now = new Date();
        const online =
          now.getTime() - member.seenAt.getTime() <= presenceWindow;
        const updated = await tx.roomMember.update({
          where: { login, id: member.id },
          data: { seenAt: now, ...(!online ? { ready: false } : {}) },
          include: { room: { include } },
        });
        return view(updated.room, login);
      },
      Prisma.TransactionIsolationLevel.ReadCommitted,
    );
  }
  async create(auth: string, identity: IdentityDto) {
    return this.operation(auth, async (tx, login) => {
      if (await this.membership(tx, login))
        throw new ConflictException("Vous êtes déjà dans un salon.");
      const room = await tx.room.create({
        data: {
          code: randomBytes(8).toString("hex").toUpperCase(),
          ownerLogin: login,
          members: { create: { id: randomUUID(), login, ...identity } },
        },
        include,
      });
      return view(room, login);
    });
  }
  async join(auth: string, { code, ...identity }: JoinDto) {
    return this.operation(auth, async (tx, login) => {
      const member = await this.membership(tx, login);
      if (member) {
        if (member.roomCode === code) return view(member.room, login);
        throw new ConflictException("Quittez votre salon actuel.");
      }
      const room = await tx.room.findUnique({ where: { code }, include });
      if (!room) throw new NotFoundException("Invitation inconnue");
      if (room.members.length >= capacity)
        throw new ConflictException("Salon complet");
      await tx.roomMember.create({
        data: { id: randomUUID(), login, roomCode: code, ...identity },
      });
      return view(
        await tx.room.findUniqueOrThrow({ where: { code }, include }),
        login,
      );
    });
  }
  async ready(auth: string, code: string, ready: boolean) {
    return this.operation(auth, async (tx, login) => {
      const member = await this.membership(tx, login);
      if (!member || member.roomCode !== code)
        throw new NotFoundException("Salon introuvable");
      const updated = await tx.roomMember.update({
        where: { login },
        data: { ready, seenAt: new Date() },
        include: { room: { include } },
      });
      return view(updated.room, login);
    });
  }
  async leave(auth: string, code: string) {
    return this.operation(auth, async (tx, login) => {
      const member = await this.membership(tx, login);
      if (!member) return { ok: true };
      if (member.roomCode !== code)
        throw new ConflictException("Le salon a changé");
      if (member.room.ownerLogin === login)
        await tx.room.delete({ where: { code: member.roomCode } });
      else await tx.roomMember.delete({ where: { login } });
      return { ok: true };
    });
  }
}
@Controller("account/rooms")
@ApiBearerAuth()
export class RoomController {
  constructor(private rooms: Rooms) {}
  @Header("Cache-Control", "no-store")
  @Post("status")
  async status(@Headers("authorization") auth: string) {
    return { room: await this.rooms.status(auth) };
  }
  @Header("Cache-Control", "no-store")
  @Post("create")
  create(@Headers("authorization") auth: string, @Body() body: IdentityDto) {
    return this.rooms.create(auth, body);
  }
  @Header("Cache-Control", "no-store")
  @Post("join")
  join(@Headers("authorization") auth: string, @Body() body: JoinDto) {
    return this.rooms.join(auth, body);
  }
  @Header("Cache-Control", "no-store")
  @Post("ready")
  ready(@Headers("authorization") auth: string, @Body() body: ReadyDto) {
    return this.rooms.ready(auth, body.code, body.ready);
  }
  @Header("Cache-Control", "no-store")
  @Post("leave")
  leave(@Headers("authorization") auth: string, @Body() body: CodeDto) {
    return this.rooms.leave(auth, body.code);
  }
}
