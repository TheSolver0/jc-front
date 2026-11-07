import type { CampaignDefinition } from "../engine/types";
import { operationCesar } from "./operationCesar";

export const CAMPAIGNS: CampaignDefinition[] = [operationCesar];

export function getCampaign(id: string): CampaignDefinition {
  const c = CAMPAIGNS.find((x) => x.id === id);
  if (!c) throw new Error(`Campagne inconnue : ${id}`);
  return c;
}

export const DEFAULT_CAMPAIGN_ID = operationCesar.id;
