import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { config } from "../config";
@Injectable()
export class Database extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ datasourceUrl: config().database });
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
