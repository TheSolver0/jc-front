import { ApiError, type GameApi, type MissionRef } from "./contracts";

/**
 * Client HTTP de la future API ASP.NET Core. Prêt à l'emploi mais inactif
 * en V1 (VITE_API_MODE=local). Aucune réponse n'est mise en cache par le
 * service worker (/api/* est exclu).
 */
export function createHttpGameApi(baseUrl: string, getToken?: () => string | null): GameApi {
  const root = baseUrl.replace(/\/$/, "");

  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (init?.body) headers["Content-Type"] = "application/json";
    const token = getToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    let res: Response;
    try {
      res = await fetch(`${root}${path}`, { ...init, headers, cache: "no-store" });
    } catch {
      throw new ApiError("Liaison avec le serveur impossible");
    }
    if (!res.ok) throw new ApiError(`Erreur serveur (${res.status})`, res.status);
    return (await res.json()) as T;
  }

  const m = (ref: MissionRef) =>
    `/api/campaigns/${encodeURIComponent(ref.campaignId)}/missions/${encodeURIComponent(ref.missionId)}`;

  return {
    mode: "http",
    getCampaign: (id) => call(`/api/campaigns/${encodeURIComponent(id)}`),
    getMission: (ref) => call(m(ref)),
    submitAnswer: (ref, answer) =>
      call(`${m(ref)}/answer`, { method: "POST", body: JSON.stringify({ answer }) }),
    submitKey: (ref, key) => call(`${m(ref)}/key`, { method: "POST", body: JSON.stringify({ key }) }),
    getHint: (ref, index) => call(`${m(ref)}/hints/${index}`),
  };
}
