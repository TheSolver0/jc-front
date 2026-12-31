import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpException,
  Injectable,
  Ip,
  Post,
  Put,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiProperty } from "@nestjs/swagger";
import {
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { withAccount } from "../infrastructure/session-transaction";
import { Database } from "../infrastructure/database";

class Credentials {
  @ApiProperty() @Matches(/^[a-zA-Z0-9_-]{3,32}$/) login!: string;
  @ApiProperty({ writeOnly: true })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
class Password {
  @ApiProperty({ writeOnly: true })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}
class Recovery extends Credentials {
  @ApiProperty({ writeOnly: true }) @Matches(/^[a-f0-9]{48}$/) code!: string;
}
class Presence {
  @Matches(/^(mission|training|tutorial|intro|home|match|rooms|other)$/)
  activity!: string;
}
class Save {
  @ApiProperty() @IsInt() @Min(0) @Max(2147483646) revision!: number;
  @ApiProperty() @IsString() @MaxLength(65536) snapshot!: string;
}
const publicFields = {
  login: true,
  revision: true,
  savedAt: true,
  snapshot: true,
};
function digest(header = "") {
  if (!/^Bearer [a-f0-9]{64}$/.test(header)) throw new UnauthorizedException();
  return createHash("sha256").update(header.slice(7)).digest("hex");
}
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
@Injectable()
export class Accounts {
  constructor(private db: Database) {}
  private attempts = new Map<string, { until: number; count: number }>();
  private busy = 0;
  private reserve(ip: string) {
    const now = Date.now();
    for (const [key, value] of this.attempts)
      if (value.until <= now) this.attempts.delete(key);
    const window = this.attempts.get(ip) ?? { until: now + 60000, count: 0 };
    this.attempts.set(ip, window);
    if (++window.count > 12 || this.busy >= 2)
      throw new HttpException("Réessayez plus tard", 429);
    this.busy++;
  }
  async authenticate(input: Credentials, ip: string, register: boolean) {
    this.reserve(ip);
    try {
      const login = input.login.toLowerCase();
      const existing = await this.db.account.findUnique({
        where: { login },
        select: { salt: true, passwordHash: true, suspendedAt: true },
      });
      const salt = existing?.salt ?? randomBytes(16).toString("hex");
      const hash = await derive(input.password, salt);
      if (
        !register &&
        (!existing ||
          existing.suspendedAt ||
          !timingSafeEqual(hash, Buffer.from(existing.passwordHash, "hex")))
      )
        throw new UnauthorizedException();
      const token = randomBytes(32).toString("hex");
      const expires = new Date(Date.now() + 8 * 3600000);
      return await this.db.$transaction(async (tx) => {
        if (register)
          await tx.account.create({
            data: { login, salt, passwordHash: hash.toString("hex") },
          });
        if (!register) {
          const locked = await tx.account.updateMany({
            where: {
              login,
              passwordHash: existing!.passwordHash,
              suspendedAt: null,
            },
            data: { passwordHash: existing!.passwordHash },
          });
          if (!locked.count) throw new UnauthorizedException();
        }
        await tx.session.deleteMany({
          where: { expires: { lte: new Date() } },
        });
        await tx.session.create({
          data: { login, digest: digest("Bearer " + token), expires },
        });
        return { token, expires, login };
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      )
        throw new ConflictException();
      throw e;
    } finally {
      this.busy--;
    }
  }
  async manage(header: string, password: string, ip: string, remove: boolean) {
    this.reserve(ip);
    try {
      const login = await this.owner(header);
      const account = await this.db.account.findUnique({
        where: { login },
        select: { salt: true, passwordHash: true, suspendedAt: true },
      });
      const hash = await derive(
        password,
        account?.salt ?? randomBytes(16).toString("hex"),
      );
      if (
        !account ||
        !timingSafeEqual(hash, Buffer.from(account.passwordHash, "hex"))
      )
        throw new UnauthorizedException();
      const where = {
        login,
        passwordHash: account.passwordHash,
        sessions: {
          some: { digest: digest(header), expires: { gt: new Date() } },
        },
      };
      if (remove) {
        if (await this.db.wallet.findUnique({ where: { login } }))
          throw new ConflictException(
            "Contactez le support pour clôturer le portefeuille avant de supprimer le compte.",
          );
        const result = await this.db.account.deleteMany({ where });
        if (!result.count) throw new UnauthorizedException();
        return { ok: true };
      }
      const code = randomBytes(24).toString("hex");
      const result = await this.db.account.updateMany({
        where,
        data: {
          recoveryDigest: createHash("sha256").update(code).digest("hex"),
        },
      });
      if (!result.count) throw new UnauthorizedException();
      return { code };
    } finally {
      this.busy--;
    }
  }
  async recover(input: Recovery, ip: string) {
    this.reserve(ip);
    try {
      const login = input.login.toLowerCase();
      const recoveryDigest = createHash("sha256")
        .update(input.code)
        .digest("hex");
      const salt = randomBytes(16).toString("hex");
      const passwordHash = (await derive(input.password, salt)).toString("hex");
      await this.db.$transaction(async (tx) => {
        const result = await tx.account.updateMany({
          where: { login, recoveryDigest, suspendedAt: null },
          data: { salt, passwordHash, recoveryDigest: null },
        });
        if (!result.count) throw new UnauthorizedException();
        await tx.session.deleteMany({ where: { login } });
      });
      return { ok: true };
    } finally {
      this.busy--;
    }
  }
  async owner(header: string) {
    const session = await this.db.session.findUnique({
      where: { digest: digest(header) },
      include: { account: { select: { suspendedAt: true } } },
    });
    if (
      !session ||
      session.expires <= new Date() ||
      session.account.suspendedAt
    )
      throw new UnauthorizedException();
    return session.login;
  }
}

@Controller("account")
export class AccountController {
  constructor(
    private accounts: Accounts,
    private db: Database,
  ) {}
  @Post("register")
  @Header("Cache-Control", "no-store")
  register(@Body() body: Credentials, @Ip() ip: string) {
    return this.accounts.authenticate(body, ip, true);
  }
  @Post("login")
  @Header("Cache-Control", "no-store")
  login(@Body() body: Credentials, @Ip() ip: string) {
    return this.accounts.authenticate(body, ip, false);
  }
  @Post("presence")
  @Header("Cache-Control", "no-store")
  async presence(
    @Headers("authorization") auth: string,
    @Body() body: Presence,
  ) {
    return withAccount(this.db, auth, async (tx, login) => {
      await tx.account.updateMany({
        where: { login, analyticsOptIn: true },
        data: { gameActivity: body.activity, gameSeenAt: new Date() },
      });
      return { ok: true };
    });
  }
  @Post("recovery-code")
  @ApiBearerAuth()
  @Header("Cache-Control", "no-store")
  recoveryCode(
    @Headers("authorization") header: string,
    @Body() body: Password,
    @Ip() ip: string,
  ) {
    return this.accounts.manage(header, body.password, ip, false);
  }
  @Post("recover")
  @Header("Cache-Control", "no-store")
  recover(@Body() body: Recovery, @Ip() ip: string) {
    return this.accounts.recover(body, ip);
  }
  @Post("delete")
  @ApiBearerAuth()
  @Header("Cache-Control", "no-store")
  remove(
    @Headers("authorization") header: string,
    @Body() body: Password,
    @Ip() ip: string,
  ) {
    return this.accounts.manage(header, body.password, ip, true);
  }
  @Delete("session")
  @ApiBearerAuth()
  async logout(@Headers("authorization") header: string) {
    await this.db.session.deleteMany({ where: { digest: digest(header) } });
    return { ok: true };
  }
  @Get("save")
  @ApiBearerAuth()
  @Header("Cache-Control", "no-store")
  async read(@Headers("authorization") header: string) {
    const login = await this.accounts.owner(header);
    const account = await this.db.account.findFirst({
      where: {
        login,
        sessions: {
          some: { digest: digest(header), expires: { gt: new Date() } },
        },
      },
      select: publicFields,
    });
    if (!account) throw new UnauthorizedException();
    return account;
  }
  @Put("save")
  @ApiBearerAuth()
  @Header("Cache-Control", "no-store")
  async write(@Headers("authorization") header: string, @Body() body: Save) {
    const login = await this.accounts.owner(header);
    try {
      const p = JSON.parse(body.snapshot);
      if (
        p.schema !== 1 ||
        typeof p.agent?.codename !== "string" ||
        !p.campaigns ||
        typeof p.campaigns !== "object" ||
        Array.isArray(p.campaigns) ||
        Buffer.byteLength(JSON.stringify(body)) > 90000
      )
        throw Error();
    } catch {
      throw new BadRequestException();
    }
    const savedAt = new Date();
    const result = await this.db.account.updateMany({
      where: {
        login,
        revision: body.revision,
        sessions: {
          some: { digest: digest(header), expires: { gt: new Date() } },
        },
      },
      data: { snapshot: body.snapshot, savedAt, revision: { increment: 1 } },
    });
    if (!result.count) throw new ConflictException();
    return {
      login,
      snapshot: body.snapshot,
      revision: body.revision + 1,
      savedAt,
    };
  }
}
