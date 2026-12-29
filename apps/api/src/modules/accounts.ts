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
import { Database } from "../infrastructure/database";

class Credentials {
  @ApiProperty() @Matches(/^[a-zA-Z0-9_-]{3,32}$/) login!: string;
  @ApiProperty({ writeOnly: true })
  @IsString()
  @MinLength(15)
  @MaxLength(128)
  password!: string;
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
  async authenticate(input: Credentials, ip: string, register: boolean) {
    const now = Date.now();
    for (const [key, value] of this.attempts)
      if (value.until <= now) this.attempts.delete(key);
    const window = this.attempts.get(ip) ?? { until: now + 60000, count: 0 };
    this.attempts.set(ip, window);
    if (++window.count > 12 || this.busy >= 2)
      throw new HttpException("Réessayez plus tard", 429);
    this.busy++;
    try {
      const login = input.login.toLowerCase();
      const existing = await this.db.account.findUnique({
        where: { login },
        select: { salt: true, passwordHash: true },
      });
      const salt = existing?.salt ?? randomBytes(16).toString("hex");
      const hash = await derive(input.password, salt);
      if (
        !register &&
        (!existing ||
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
  async owner(header: string) {
    const session = await this.db.session.findUnique({
      where: { digest: digest(header) },
    });
    if (!session || session.expires <= new Date())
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
    return this.db.account.findUniqueOrThrow({
      where: { login },
      select: publicFields,
    });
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
      where: { login, revision: body.revision },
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
