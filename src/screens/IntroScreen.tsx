import { useEffect, useState } from "react";
import { useGame } from "../app/GameProvider";
import { navigate } from "../app/router";
import { useCampaign } from "../app/useCampaign";
import { IntroCinematic } from "../cinematics/intro/IntroCinematic";
import { DEFAULT_CAMPAIGN_ID } from "../game/content";

/** Branche la cinématique (indépendante) sur le jeu : message, réglages, suite. */
export function IntroScreen({ then }: { then: "mission" | "home" }) {
  const { api, settings, updateSettings, reducedMotion } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const [message, setMessage] = useState<string | null>(null);
  const firstId = camp.campaign?.missions[0]?.id;

  useEffect(() => {
    if (!firstId) return;
    api
      .getMission({ campaignId: DEFAULT_CAMPAIGN_ID, missionId: firstId })
      .then((m) => setMessage(m.ciphertext))
      .catch(() => setMessage("OH VLJQDO HVW DFWLI."));
  }, [api, firstId]);

  if (!message) return <div className="cine" style={{ background: "#000" }} />;

  return (
    <IntroCinematic
      message={message}
      reduced={reducedMotion}
      sound={settings.sound}
      onToggleSound={() => updateSettings({ sound: !settings.sound })}
      onFinish={() => {
        updateSettings({ introSeen: true });
        if (then === "mission") {
          const target = camp.next ?? camp.resume;
          navigate(target ? { name: "mission", id: target.id } : { name: "hq" }, { replace: true });
        } else navigate({ name: "home" }, { replace: true });
      }}
    />
  );
}
