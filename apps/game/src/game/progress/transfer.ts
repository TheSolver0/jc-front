import { CAMPAIGNS } from "../content";
import { isAvatar } from "./identity";
import type { PlayerProgress } from "./model";

export const maxBytes = 2 * 1024 * 1024;
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function fields(
  value: unknown,
  allowed: string[],
): value is Record<string, unknown> {
  return record(value) && Object.keys(value).every((k) => allowed.includes(k));
}
function date(value: unknown) {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}
function supported(p: unknown): p is PlayerProgress {
  if (
    !fields(p, ["schema", "agent", "campaigns"]) ||
    p.schema !== 1 ||
    !fields(p.agent, ["codename", "enlistedAt", "avatar"]) ||
    (p.agent.avatar !== undefined && !isAvatar(p.agent.avatar)) ||
    !date(p.agent.enlistedAt) ||
    typeof p.agent.codename !== "string" ||
    !p.agent.codename.trim() ||
    p.agent.codename.length > 20 ||
    !record(p.campaigns)
  )
    return false;
  return Object.entries(p.campaigns).every(([id, c]) => {
    const definition = CAMPAIGNS.find((x) => x.id === id);
    if (
      !definition ||
      !fields(c, ["missions", "lastMissionId"]) ||
      !record(c.missions)
    )
      return false;
    if (
      c.lastMissionId !== undefined &&
      (typeof c.lastMissionId !== "string" ||
        !Object.hasOwn(c.missions, c.lastMissionId))
    )
      return false;
    return Object.entries(c.missions).every(([key, m]) => {
      const mission = definition.missions.find((x) => x.id === key);
      return (
        !!mission &&
        fields(m, [
          "draft",
          "notes",
          "keyFound",
          "hintsRevealed",
          "completedAt",
        ]) &&
        typeof m.hintsRevealed === "number" &&
        Number.isInteger(m.hintsRevealed) &&
        m.hintsRevealed >= 0 &&
        m.hintsRevealed <= mission.hints.length &&
        (m.keyFound === undefined ||
          (typeof m.keyFound === "number" &&
            Number.isSafeInteger(m.keyFound))) &&
        (m.completedAt === undefined || date(m.completedAt)) &&
        (m.draft === undefined || typeof m.draft === "string") &&
        (m.notes === undefined || typeof m.notes === "string")
      );
    });
  });
}
export function parseProgress(text: string): PlayerProgress {
  const p: unknown = JSON.parse(text);
  if (!supported(p)) throw Error("Format de sauvegarde incompatible");
  return p;
}
export function exportProgress(p: PlayerProgress) {
  const text = JSON.stringify(p);
  parseProgress(text);
  const file = new Blob([text], { type: "application/json" });
  if (file.size > maxBytes) throw Error("Fichier trop volumineux");
  return file;
}
export function summary(p: PlayerProgress) {
  const missions = Object.values(p.campaigns).flatMap((c) =>
    Object.values(c.missions),
  );
  const done = missions.filter((m) => m.completedAt).length;
  const drafts = missions.filter((m) => m.draft).length;
  return (
    p.agent.codename +
    " · " +
    done +
    " mission" +
    (done === 1 ? "" : "s") +
    " terminée" +
    (done === 1 ? "" : "s") +
    " · " +
    drafts +
    " brouillon" +
    (drafts === 1 ? "" : "s")
  );
}
