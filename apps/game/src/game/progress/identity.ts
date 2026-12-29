import { DEFAULT_CAMPAIGN_ID, getCampaign } from "../content";
import type { PlayerProgress } from "./model";

export const avatars = {
  owl: "Hibou",
  fox: "Renard",
  raven: "Corbeau",
  moth: "Phalène",
} as const;
export type Avatar = keyof typeof avatars;
export function isAvatar(value: unknown): value is Avatar {
  return typeof value === "string" && Object.hasOwn(avatars, value);
}

const ranks = [
  { minimum: 0, title: "Recrue" },
  { minimum: 1, title: "Agent" },
  { minimum: 5, title: "Analyste" },
  { minimum: 10, title: "Spécialiste" },
  { minimum: 15, title: "Chef de cellule" },
];

export function profile(progress: PlayerProgress) {
  const { agent, campaigns } = progress;
  const records = campaigns[DEFAULT_CAMPAIGN_ID]?.missions;
  const completed = getCampaign(DEFAULT_CAMPAIGN_ID).missions.filter(
    (m) => records?.[m.id]?.completedAt,
  ).length;
  const rank = ranks.filter((r) => r.minimum <= completed).at(-1)!;
  const next = ranks.find((r) => r.minimum > completed);
  // Référence locale de dossier, sans valeur d'authentification.
  const stamp = Date.parse(agent.enlistedAt);
  const serialNumber = Number.isFinite(stamp)
    ? "JC-" + stamp.toString(36).toUpperCase()
    : "—";
  return {
    codename: agent.codename,
    avatar: isAvatar(agent.avatar) ? agent.avatar : ("owl" as const),
    serialNumber,
    rank: rank.title,
    next,
    completed,
  };
}
