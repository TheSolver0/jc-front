import type { CampaignDefinition } from "../engine/types";
import { operationCesar } from "./operationCesar";
import { nightSignal } from "./nightSignal";

export const CAMPAIGNS: CampaignDefinition[] = [operationCesar, nightSignal];

export function getCampaign(id: string): CampaignDefinition {
  const c = CAMPAIGNS.find((x) => x.id === id);
  if (!c) throw new Error(`Campagne inconnue : ${id}`);
  return c;
}

export const DEFAULT_CAMPAIGN_ID = operationCesar.id;
export function campaignForMission(missionId?: string) {
  return CAMPAIGNS.find((c) => c.missions.some((m) => m.id === missionId))?.id;
}
