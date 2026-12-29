export interface MissionProgress {
  completedAt?: string;
  /** Nombre d'indices déjà révélés. */
  hintsRevealed: number;
  /** Clé confirmée par le joueur (missions à clé cachée). */
  keyFound?: number;
  /** Brouillon de réponse et notes, pour reprendre plus tard. */
  draft?: string;
  notes?: string;
}

export interface CampaignProgress {
  missions: Record<string, MissionProgress>;
  lastMissionId?: string;
}

export interface AgentIdentity {
  avatar?: import("./identity").Avatar;
  codename: string;
  /** Date de recrutement (premier lancement). */
  enlistedAt: string;
}

export interface PlayerProgress {
  schema: 1;
  agent: AgentIdentity;
  campaigns: Record<string, CampaignProgress>;
}

export function emptyMissionProgress(): MissionProgress {
  return { hintsRevealed: 0 };
}

export function completedSet(p: PlayerProgress, campaignId: string): Set<string> {
  const c = p.campaigns[campaignId];
  if (!c) return new Set();
  return new Set(
    Object.entries(c.missions)
      .filter(([, m]) => !!m.completedAt)
      .map(([id]) => id),
  );
}

export function randomCodename(rand: () => number = Math.random): string {
  const n = Math.floor(rand() * 9000) + 1000;
  return `RECRUE-${n}`;
}

export function newProgress(): PlayerProgress {
  return {
    schema: 1,
    agent: { codename: randomCodename(), enlistedAt: new Date().toISOString() },
    campaigns: {},
  };
}
