/**
 * Contrat d'accès aux données du jeu.
 *
 * L'interface est volontairement calquée sur la future API ASP.NET Core :
 * le client ne reçoit jamais le texte clair ni les clés cachées, il soumet
 * des réponses et reçoit un verdict. En V1, LocalGameApi l'implémente
 * entièrement dans le navigateur ; HttpGameApi en est la version réseau.
 *
 * Endpoints REST attendus (JSON, camelCase) :
 *
 *   GET  /api/campaigns/{campaignId}                                  → CampaignView
 *   GET  /api/campaigns/{campaignId}/missions/{missionId}             → MissionView
 *   POST /api/campaigns/{campaignId}/missions/{missionId}/answer      { answer: string } → AnswerResult
 *   POST /api/campaigns/{campaignId}/missions/{missionId}/key         { key: number }    → KeyResult
 *   GET  /api/campaigns/{campaignId}/missions/{missionId}/hints/{i}   → Hint
 *
 * Côté C#, les DTO correspondent 1:1 aux types ci-dessous.
 */
import type { Hint, MissionSummary, MissionView } from "../../game/engine/types";

export type { Hint, MissionSummary, MissionView };

export interface CampaignView {
  id: string;
  title: string;
  subtitle: string;
  synopsis: string;
  missions: MissionSummary[];
}

export interface MissionRef {
  campaignId: string;
  missionId: string;
}

export interface AnswerResult {
  correct: boolean;
  /** Fournis uniquement en cas de réussite. */
  plaintext?: string;
  debrief?: string[];
  /** Clé de la mission, révélée après réussite (consignée au QG). */
  keyValue?: number;
}

export interface KeyResult {
  correct: boolean;
}

export interface GameApi {
  readonly mode: "local" | "http";
  getCampaign(campaignId: string): Promise<CampaignView>;
  getMission(ref: MissionRef): Promise<MissionView>;
  submitAnswer(ref: MissionRef, answer: string): Promise<AnswerResult>;
  submitKey(ref: MissionRef, key: number): Promise<KeyResult>;
  getHint(ref: MissionRef, index: number): Promise<Hint>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}
