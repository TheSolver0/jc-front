import {
  Module,
  Controller,
  Get,
  Param,
  NotFoundException,
  ServiceUnavailableException,
  Logger,
} from "@nestjs/common";
import {
  ApiOkResponse,
  ApiProperty,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger";
import { Matches } from "class-validator";
import type { CampaignSummary, Health } from "@jc/contracts";
import { Database } from "../infrastructure/database";
class CampaignId {
  @ApiProperty({ example: "operation-cesar" })
  @Matches(/^[a-z0-9-]{1,64}$/)
  id!: string;
}
class Summary implements CampaignSummary {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() missionCount!: number;
}
class Status implements Health {
  @ApiProperty({ enum: ["ok"] }) status!: "ok";
}
@Controller()
export class CatalogController {
  constructor(private db: Database) {}
  @Get("health")
  @ApiOkResponse({ type: Status })
  live(): Health {
    return { status: "ok" };
  }
  private async query<T>(operation: () => Promise<T>) {
    try {
      return await operation();
    } catch {
      Logger.error("Catalogue PostgreSQL inaccessible", "Catalog");
      throw new ServiceUnavailableException("Catalogue indisponible");
    }
  }
  @Get("ready")
  @ApiOkResponse({ type: Status })
  @ApiServiceUnavailableResponse()
  async ready(): Promise<Health> {
    await this.query(() => this.db.campaign.count());
    return this.live();
  }
  @Get("campaigns/:id")
  @ApiOkResponse({ type: Summary })
  @ApiNotFoundResponse()
  @ApiServiceUnavailableResponse()
  async campaign(@Param() { id }: CampaignId): Promise<Summary> {
    const item = await this.query(() =>
      this.db.campaign.findUnique({
        where: { id },
        select: { id: true, title: true, missionCount: true },
      }),
    );
    if (!item) throw new NotFoundException("Campagne introuvable");
    return item;
  }
}
import { Accounts, AccountController } from "./accounts";
import { Rooms, RoomController } from "./rooms";
import { MatchService, MatchController } from "./matches";
import { SocialService, SocialController } from "./social";
import {
  AnalyticsService,
  AnalyticsController,
  SupervisionService,
  SupervisionController,
} from "./supervision";
import {
  WalletService,
  WalletController,
  AdminWalletController,
} from "./wallet";
import { SandboxService, SandboxController } from "./sandbox";
@Module({
  controllers: [
    CatalogController,
    AccountController,
    RoomController,
    MatchController,
    SocialController,
    AnalyticsController,
    SupervisionController,
    SandboxController,
    WalletController,
    AdminWalletController,
  ],
  providers: [
    Database,
    Accounts,
    Rooms,
    MatchService,
    SocialService,
    AnalyticsService,
    SupervisionService,
    SandboxService,
    WalletService,
  ],
})
export class CatalogModule {}
