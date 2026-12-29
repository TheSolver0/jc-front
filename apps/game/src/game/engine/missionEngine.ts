import { encryptWith, getAlgorithm } from "../crypto/registry";
import { answersMatch } from "./answer";
import type { CampaignDefinition, MissionDefinition, MissionSummary, MissionView } from "./types";

/** Missions requises : explicites, sinon la mission précédente. */
export function requirementsOf(campaign: CampaignDefinition, mission: MissionDefinition): string[] {
  if (mission.requires) return mission.requires;
  const idx = campaign.missions.findIndex((m) => m.id === mission.id);
  return idx > 0 ? [campaign.missions[idx - 1].id] : [];
}

export function isUnlocked(
  campaign: CampaignDefinition,
  missionId: string,
  completed: ReadonlySet<string>,
): boolean {
  const m = campaign.missions.find((x) => x.id === missionId);
  if (!m) return false;
  return requirementsOf(campaign, m).every((r) => completed.has(r));
}

/** Première mission débloquée et non terminée ; null si la campagne est finie. */
export function nextMission(
  campaign: CampaignDefinition,
  completed: ReadonlySet<string>,
): MissionDefinition | null {
  return (
    campaign.missions.find((m) => !completed.has(m.id) && isUnlocked(campaign, m.id, completed)) ??
    null
  );
}

export function shiftOf(mission: MissionDefinition): number {
  return Number((mission.algorithm.params as { shift?: number }).shift);
}

export function toMissionView(campaign: CampaignDefinition, m: MissionDefinition): MissionView {
  const algo = getAlgorithm(m.algorithm.id);
  return {
    id: m.id,
    campaignId: campaign.id,
    number: m.number,
    title: m.title,
    briefing: m.briefing,
    algorithmId: algo.id,
    algorithmLabel: algo.label,
    ciphertext: encryptWith(m.algorithm, m.plaintext),
    key:
      m.key === "given"
        ? { visibility: "given", label: algo.describeKey(m.algorithm.params), value: shiftOf(m) }
        : { visibility: "hidden" },
    enigma: m.enigma,
    hintCount: m.hints.length,
    hintLevels: m.hints.map((h) => h.level),
    answerRules: m.success.answerRules,
  };
}

export function toMissionSummary(campaign: CampaignDefinition, m: MissionDefinition): MissionSummary {
  return {
    requires: requirementsOf(campaign, m),
    id: m.id,
    number: m.number,
    title: m.title,
    keyHidden: m.key === "hidden",
    enigmaType: m.enigma?.type,
  };
}

export function checkPlaintext(m: MissionDefinition, answer: string): boolean {
  return answersMatch(answer, m.plaintext, m.success.answerRules);
}

export function checkKey(m: MissionDefinition, key: number): boolean {
  return key === shiftOf(m);
}
