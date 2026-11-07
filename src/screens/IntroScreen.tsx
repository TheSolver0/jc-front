import { useEffect, useState } from "react";
import { useGame } from "../app/GameProvider";
import { navigate } from "../app/router";
import { useCampaign } from "../app/useCampaign";
import { IntroCinematic } from "../cinematics/intro/IntroCinematic";
import { INTRO_SCRIPT } from "../cinematics/intro/script";
import { DEFAULT_CAMPAIGN_ID } from "../game/content";

/** Branche la cinématique (indépendante) sur le jeu : message, réglages, suite. */
export function IntroScreen({ then }: { then: "mission" | "home" }) {
  const { api, settings, updateSettings, reducedMotion } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const [messages, setMessages] = useState<{ first: string; analysis: string } | null>(null);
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
    const images = Object.values(INTRO_SCRIPT.backdrops)
      .filter((b): b is NonNullable<typeof b> => !!b)
      .map((b) => {
        const img = new Image();
        img.src = b.src;
        return img.decode().catch(() => undefined);
      });
    const timeout = new Promise((r) => setTimeout(r, 2500));
    Promise.all([get(firstId), get(secondId), Promise.race([Promise.all(images), timeout])]).then(([first, analysis]) => {
      if (alive) setMessages({ first, analysis });
    });
    return () => {
      alive = false;
    };
  }, [api, firstId, secondId]);

  if (!messages) return <div className="cine" style={{ background: "#000" }} aria-busy="true" />;

  return (
    <IntroCinematic
      message={messages.first}
      analysisMessage={messages.analysis}
      reduced={reducedMotion}
      sound={settings.sound}
      onToggleSound={() => updateSettings({ sound: !settings.sound })}
      onFinish={() => {
        updateSettings({ introSeen: true });
        if (then === "mission") {
          const target = camp.next ?? camp.resume;
          // Initiation proposée une seule fois, avant la toute première mission.
          const offerTutorial =
            !settings.tutorialDone && !settings.tutorialDeclined && camp.completedCount === 0;
          if (offerTutorial) navigate({ name: "tutorial", offer: true, returnTo: target?.id }, { replace: true });
          else navigate(target ? { name: "mission", id: target.id } : { name: "hq" }, { replace: true });
        } else navigate({ name: "home" }, { replace: true });
      }}
    />
  );
}
