import { track } from "../account/analytics";
import { profile } from "../../game/progress/identity";
import { lazy, Suspense, useMemo } from "react";
import { Player } from "@jc/cinematic-engine";
import "@jc/cinematic-engine/src/player.css";
import { paper, identity } from "../../cinematics/paper/film";
import { useEffect, useState } from "react";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
const IntroCinematic = lazy(() =>
  import("../../cinematics/intro/IntroCinematic").then((m) => ({
    default: m.IntroCinematic,
  })),
);
import { INTRO_SCRIPT } from "../../cinematics/intro/script";
import { DEFAULT_CAMPAIGN_ID } from "../../game/content";

/** Branche la cinématique (indépendante) sur le jeu : message, réglages, suite. */
export function IntroScreen({ then }: { then: "mission" | "home" }) {
  const { api, progress, settings, updateSettings, reducedMotion } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const [messages, setMessages] = useState<{
    first: string;
    analysis: string;
  } | null>(null);
  const missions = camp.campaign?.missions;
  const firstId = missions?.[0]?.id;
  const secondId = missions?.[1]?.id ?? firstId;

  // Messages affichés (mission 1 au plan 4, transmission « menaçante » au plan 2)
  // et préchargement des décors pour éviter tout affichage progressif.
  useEffect(() => {
    if (!firstId || !secondId) return;
    let alive = true;
    const get = (missionId: string) =>
      api
        .getMission({ campaignId: DEFAULT_CAMPAIGN_ID, missionId })
        .then((m) => m.ciphertext)
        .catch(() => "KHOOR");
    if (!settings.classic) {
      void get(firstId).then((first) => {
        if (alive) setMessages({ first, analysis: "" });
      });
      return () => {
        alive = false;
      };
    }
    const images = Object.values(INTRO_SCRIPT.backdrops)
      .filter((b): b is NonNullable<typeof b> => !!b)
      .map((b) => {
        const img = new Image();
        img.src = b.src;
        return img.decode().catch(() => undefined);
      });
    const timeout = new Promise((r) => setTimeout(r, 2500));
    Promise.all([
      get(firstId),
      get(secondId),
      Promise.race([Promise.all(images), timeout]),
    ]).then(([first, analysis]) => {
      if (alive) setMessages({ first, analysis });
    });
    return () => {
      alive = false;
    };
  }, [api, firstId, secondId, settings.classic]);

  const film = useMemo(
    () =>
      paper(
        !navigator.onLine ||
          window.innerWidth < 850 ||
          !!(navigator as Navigator & { connection?: { saveData: boolean } })
            .connection?.saveData,
        settings.language,
      ),
    [settings.language],
  );
  const finish = () => {
    track("intro_complete");
    updateSettings({ introSeen: true });
    if (then === "mission") {
      const target = camp.next ?? camp.resume;
      // Initiation proposée une seule fois, avant la toute première mission.
      const offerTutorial =
        !settings.tutorialDone &&
        !settings.tutorialDeclined &&
        camp.completedCount === 0;
      if (offerTutorial)
        navigate(
          { name: "tutorial", offer: true, returnTo: target?.id },
          { replace: true },
        );
      else
        navigate(target ? { name: "mission", id: target.id } : { name: "hq" }, {
          replace: true,
        });
    } else navigate({ name: "home" }, { replace: true });
  };
  if (!settings.classic) {
    const vars = identity(
      progress.agent.codename,
      camp.campaign?.title,
      missions?.[0]?.title,
    );
    vars.agent = profile(progress);
    vars.mission.transmission = messages?.first;
    const mix = settings.sound
      ? {
          music: settings.music,
          voice: settings.voice,
          effects: settings.volume,
        }
      : { music: 0, voice: 0, effects: 0 };
    return (
      <div style={{ height: "var(--app-h)" }}>
        <Player
          film={film}
          language={settings.language}
          vars={vars}
          reduced={reducedMotion}
          mix={mix}
          onFinish={finish}
        />
      </div>
    );
  }
  if (!messages)
    return (
      <div className="cine" style={{ background: "#000" }} aria-busy="true" />
    );

  return (
    <Suspense fallback={null}>
      <IntroCinematic
        message={messages.first}
        analysisMessage={messages.analysis}
        reduced={reducedMotion}
        sound={settings.sound}
        onToggleSound={() => updateSettings({ sound: !settings.sound })}
        onFinish={finish}
      />
    </Suspense>
  );
}
