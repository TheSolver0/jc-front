import { getCampaign as originalCampaign } from "../../game/content";
import { englishCampaign } from "../../game/content/english";
import {
  checkKey,
  checkPlaintext,
  shiftOf,
  toMissionSummary,
  toMissionView,
} from "../../game/engine/missionEngine";
import type { MissionDefinition } from "../../game/engine/types";
import { ApiError, type GameApi, type MissionRef } from "./contracts";

function createLocalGameApi(language: "fr" | "en"): GameApi {
  function getCampaign(id: string) {
    const campaign = originalCampaign(id);
    return language === "en" ? englishCampaign(campaign) : campaign;
  }
  function findMission(ref: MissionRef): MissionDefinition {
    const campaign = getCampaign(ref.campaignId);
    const m = campaign.missions.find((x) => x.id === ref.missionId);
    if (!m) throw new ApiError(`Mission inconnue : ${ref.missionId}`, 404);
    return m;
  }

  /** Implémentation 100 % locale, utilisée tant que l'API .NET n'existe pas. */
  return {
    mode: "local",

    async getCampaign(campaignId) {
      const c = getCampaign(campaignId);
      return {
        id: c.id,
        title: c.title,
        subtitle: c.subtitle,
        synopsis: c.synopsis,
        missions: c.missions.map((m) => toMissionSummary(c, m)),
      };
    },

    async getMission(ref) {
      return toMissionView(getCampaign(ref.campaignId), findMission(ref));
    },

    async submitAnswer(ref, answer) {
      const m = findMission(ref);
      if (!checkPlaintext(m, answer)) return { correct: false };
      return {
        correct: true,
        plaintext: m.plaintext,
        debrief: m.debrief,
        keyValue: shiftOf(m),
      };
    },

    async submitKey(ref, key) {
      return { correct: checkKey(findMission(ref), key) };
    },

    async getHint(ref, index) {
      const h = findMission(ref).hints[index];
      if (!h) throw new ApiError("Indice inexistant", 404);
      return h;
    },
  };
}
export const localGameApi = createLocalGameApi("fr");
export const englishLocalGameApi = createLocalGameApi("en");
