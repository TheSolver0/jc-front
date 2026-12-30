import type { CompetitionStats, MatchView } from "@jc/contracts";
import { request } from "../account/cloud";
function match(value: unknown): MatchView {
  const data = value as MatchView;
  if (
    !data ||
    !["countdown", "playing", "finished"].includes(data.phase) ||
    !Array.isArray(data.players) ||
    !Array.isArray(data.questions) ||
    !data.players.some((p) => p.id === data.selfId) ||
    !Number.isFinite(Date.parse(data.serverNow)) ||
    !Number.isFinite(Date.parse(data.startsAt)) ||
    !Number.isFinite(Date.parse(data.endsAt))
  )
    throw Error("Réponse de partie invalide.");
  return data;
}
export async function startMatch(code: string) {
  return match(await request("matches/start", "POST", { code }));
}
export async function currentMatch() {
  const result = await request("matches/current", "POST");
  return result.match === null ? null : match(result.match);
}
export async function readMatch(id: string) {
  return match(await request("matches/read", "POST", { id }));
}
export async function answerMatch(
  id: string,
  question: number,
  answer: string,
  requestId: string,
) {
  const result = await request("matches/answer", "POST", {
    id,
    question,
    answer,
    requestId,
  });
  if (typeof result.correct !== "boolean") throw Error("Verdict invalide.");
  return { correct: result.correct, match: match(result.match) };
}
export async function resetLobby(code: string) {
  await request("matches/lobby", "POST", { code });
}
export async function competitionStats(): Promise<CompetitionStats> {
  return request("matches/stats", "POST");
}
export async function leaderboardPreference(
  enabled: boolean,
): Promise<CompetitionStats> {
  return request("matches/preference", "POST", { enabled });
}
export type MatchHistory = {
  id: string;
  at: string;
  score: number;
  rank: number;
  players: number;
};
export async function matchHistory(): Promise<MatchHistory[]> {
  return request("matches/history", "POST");
}
