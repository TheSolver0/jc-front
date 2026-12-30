import { useEffect, useMemo, useState } from "react";
import { completedSet } from "../game/progress/model";
import type { CampaignView, MissionSummary } from "../services/api";
import { useGame } from "./GameProvider";

export interface CampaignState {
  campaign: CampaignView | null;
  error: string | null;
  completed: Set<string>;
  isUnlocked(id: string): boolean;
  next: MissionSummary | null;
  /** Mission sur laquelle reprendre : la prochaine à faire, sinon la dernière jouée. */
  resume: MissionSummary | null;
  completedCount: number;
  total: number;
  finished: boolean;
}

/** Données de campagne (via le service) croisées avec la progression locale. */
export function useCampaign(campaignId: string): CampaignState {
  const { api, progress } = useGame();
  const [campaign, setCampaign] = useState<CampaignView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    api
      .getCampaign(campaignId)
      .then((c) => alive && setCampaign(c))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [api, campaignId]);

  return useMemo(() => {
    const completed = completedSet(progress, campaignId);
    const current = campaign?.id === campaignId ? campaign : null;
    const missions = current?.missions ?? [];
    const isUnlocked = (id: string) => {
      const m = missions.find((x) => x.id === id);
      return !!m && m.requires.every((r) => completed.has(r));
    };
    const next =
      missions.find((m) => !completed.has(m.id) && isUnlocked(m.id)) ?? null;
    const lastId = progress.campaigns[campaignId]?.lastMissionId;
    const resume =
      next ??
      missions.find((m) => m.id === lastId) ??
      missions[missions.length - 1] ??
      null;
    const completedCount = missions.filter((m) => completed.has(m.id)).length;
    return {
      campaign: current,
      error,
      completed,
      isUnlocked,
      next,
      resume,
      completedCount,
      total: missions.length,
      finished: missions.length > 0 && completedCount === missions.length,
    };
  }, [campaign, error, progress, campaignId]);
}
