import type { Avatar } from "../game/progress/identity";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sfx } from "../audio/sfx";
import {
  emptyMissionProgress,
  newProgress,
  type MissionProgress,
  type PlayerProgress,
} from "../game/progress/model";
import {
  clearProgress,
  loadProgress,
  loadSettings,
  replaceProgress,
  saveProgress,
  saveSettings,
  type Settings,
} from "../game/progress/storage";
import { gameApi, type GameApi } from "../services/api";
import { englishLocalGameApi } from "../services/api/localGameApi";
import { LanguageContext } from "./i18n";

interface GameContextValue {
  api: GameApi;
  settings: Settings;
  updateSettings(patch: Partial<Settings>): void;
  progress: PlayerProgress;
  missionProgress(campaignId: string, missionId: string): MissionProgress;
  updateMission(
    campaignId: string,
    missionId: string,
    patch: Partial<MissionProgress>,
  ): void;
  completeMission(campaignId: string, missionId: string): void;
  updateAgent(codename: string, avatar: Avatar): void;
  resetProgress(): void;
  restoreProgress(next: PlayerProgress): void;
  reducedMotion: boolean;
}

const GameContext = createContext<GameContextValue | null>(null);

function useSystemReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [progress, setProgress] = useState<PlayerProgress>(loadProgress);
  const systemReduced = useSystemReducedMotion();
  const reducedMotion =
    settings.motion === "reduced" ||
    (settings.motion === "system" && systemReduced);

  const [storageError, warn] = useState(false);
  useEffect(() => {
    if (!saveSettings(settings)) warn(true);
  }, [settings]);
  useEffect(() => {
    if (!saveProgress(progress)) warn(true);
  }, [progress]);
  useEffect(
    () => sfx.configure(settings.sound, settings.volume),
    [settings.sound, settings.volume],
  );
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = reducedMotion ? "reduced" : "full";
    root.dataset.textSize = settings.textSize;
    root.lang = settings.language;
  }, [reducedMotion, settings.textSize, settings.language]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })),
    [],
  );

  const missionProgress = useCallback(
    (campaignId: string, missionId: string) =>
      progress.campaigns[campaignId]?.missions[missionId] ??
      emptyMissionProgress(),
    [progress],
  );

  const updateMission = useCallback(
    (
      campaignId: string,
      missionId: string,
      patch: Partial<MissionProgress>,
    ) => {
      setProgress((p) => {
        const c = p.campaigns[campaignId] ?? { missions: {} };
        const m = c.missions[missionId] ?? emptyMissionProgress();
        return {
          ...p,
          campaigns: {
            ...p.campaigns,
            [campaignId]: {
              ...c,
              lastMissionId: missionId,
              missions: { ...c.missions, [missionId]: { ...m, ...patch } },
            },
          },
        };
      });
    },
    [],
  );

  const completeMission = useCallback(
    (campaignId: string, missionId: string) => {
      setProgress((p) => {
        const c = p.campaigns[campaignId] ?? { missions: {} };
        const m = c.missions[missionId] ?? emptyMissionProgress();
        if (m.completedAt) return p;
        return {
          ...p,
          campaigns: {
            ...p.campaigns,
            [campaignId]: {
              ...c,
              lastMissionId: missionId,
              missions: {
                ...c.missions,
                [missionId]: {
                  ...m,
                  completedAt: new Date().toISOString(),
                  draft: undefined,
                },
              },
            },
          },
        };
      });
    },
    [],
  );

  const updateAgent = useCallback((codename: string, avatar: Avatar) => {
    setProgress((p) => ({ ...p, agent: { ...p.agent, codename, avatar } }));
  }, []);

  const restoreProgress = useCallback(
    (next: PlayerProgress) => {
      replaceProgress(progress, next);
      setProgress(next);
    },
    [progress],
  );

  const resetProgress = useCallback(() => {
    clearProgress();
    setProgress(newProgress());
    setSettings((s) => ({
      ...s,
      introSeen: false,
      tutorialDone: false,
      tutorialDeclined: false,
    }));
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      api:
        settings.language === "en" && gameApi.mode === "local"
          ? englishLocalGameApi
          : gameApi,
      settings,
      updateSettings,
      progress,
      missionProgress,
      updateMission,
      completeMission,
      updateAgent,
      restoreProgress,
      resetProgress,
      reducedMotion,
    }),
    [
      settings,
      updateSettings,
      progress,
      missionProgress,
      updateMission,
      completeMission,
      updateAgent,
      restoreProgress,
      resetProgress,
      reducedMotion,
    ],
  );

  return (
    <GameContext.Provider value={value}>
      <LanguageContext.Provider value={settings.language}>
        {children}
      </LanguageContext.Provider>
      {storageError && (
        <aside role="alert" className="toast">
          Sauvegarde locale indisponible. Gardez cet onglet ouvert.
        </aside>
      )}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame hors de GameProvider");
  return ctx;
}
