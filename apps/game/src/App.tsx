import { useText } from "./app/i18n";
import { lazy, Suspense, useEffect, useState } from "react";
import { GameProvider } from "./app/GameProvider";
import { useRoute } from "./app/router";
import { registerServiceWorker } from "./pwa/registerSW";
import { HomeScreen } from "./features/home/HomeScreen";
import { HQScreen } from "./features/headquarters/HQScreen";
import { IntroScreen } from "./features/onboarding/IntroScreen";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { TerminalScreen } from "./features/terminal/TerminalScreen";
import { TrainingScreen } from "./features/training/TrainingScreen";
import { TutorialScreen } from "./features/tutorial/TutorialScreen";
import { RoomsScreen } from "./features/rooms/RoomsScreen";
import { MatchScreen } from "./features/matches/MatchScreen";
import { RecordsScreen } from "./features/records/RecordsScreen";
import { SocialScreen } from "./features/social/SocialScreen";
import { ShopScreen } from "./features/shop/ShopScreen";
import { currentLogin, request } from "./features/account/cloud";
import { AccountScreen } from "./features/account/AccountScreen";
import { Button } from "./ui/components";
import { useVisualViewportHeight } from "./ui/hooks";

function Screens() {
  const route = useRoute();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    const activity = [
      "mission",
      "training",
      "tutorial",
      "intro",
      "match",
      "rooms",
      "home",
    ].includes(route.name)
      ? route.name
      : "other";
    const ping = () => {
      if (currentLogin() && !document.hidden)
        void request("presence", "POST", { activity }).catch(() => {});
    };
    ping();
    const timer = setInterval(ping, 10000);
    return () => clearInterval(timer);
  }, [route.name]);
  switch (route.name) {
    case "intro":
      return <IntroScreen then={route.then} />;
    case "hq":
      return <HQScreen />;
    case "rooms":
      return import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API ? (
        <RoomsScreen />
      ) : (
        <HomeScreen />
      );
    case "match":
      return import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API ? (
        <MatchScreen key={route.id} id={route.id} />
      ) : (
        <HomeScreen />
      );
    case "records":
      return <RecordsScreen />;
    case "account":
      return import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API ? (
        <AccountScreen
          key={route.mode}
          mode={route.mode}
          returnTo={route.returnTo}
        />
      ) : (
        <HomeScreen />
      );
    case "social":
      return import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API ? (
        <SocialScreen />
      ) : (
        <HomeScreen />
      );
    case "shop":
      return import.meta.env.DEV ? <ShopScreen /> : <HomeScreen />;
    case "mission":
      return <TerminalScreen key={route.id} missionId={route.id} />;
    case "training":
      return <TrainingScreen />;
    case "settings":
      return <SettingsScreen />;
    case "tutorial":
      return (
        <TutorialScreen
          key={`${route.offer}-${route.returnTo}`}
          offer={route.offer}
          returnTo={route.returnTo}
        />
      );
    default:
      return <HomeScreen />;
  }
}

function UpdateToast() {
  const t = useText();
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => registerServiceWorker((fn) => setApply(() => fn)), []);
  if (!apply) return null;
  return (
    <div className="toast" role="status">
      <p>{t("Une nouvelle version du terminal est disponible.")}</p>
      <Button variant="primary" onClick={apply}>
        {t("Mettre à jour")}
      </Button>
      <Button
        variant="ghost"
        icon="close"
        aria-label={t("Plus tard")}
        onClick={() => setApply(null)}
      />
    </div>
  );
}

const Studio = import.meta.env.DEV
  ? lazy(() => import("./cinematics/studio/Studio"))
  : null;

export function App() {
  useVisualViewportHeight();
  if (Studio && new URLSearchParams(location.search).has("studio"))
    return (
      <Suspense fallback={null}>
        <Studio />
      </Suspense>
    );
  return (
    <GameProvider>
      <div className="grain">
        <Screens />
      </div>
      <UpdateToast />
    </GameProvider>
  );
}
