import type { GameApi } from "./contracts";
import { createHttpGameApi } from "./httpGameApi";
import { localGameApi } from "./localGameApi";

export * from "./contracts";

function resolveApi(): GameApi {
  const mode = import.meta.env.VITE_API_MODE;
  const base = import.meta.env.VITE_API_BASE_URL;
  if (mode === "http" && base) return createHttpGameApi(base);
  return localGameApi;
}

export const gameApi: GameApi = resolveApi();
