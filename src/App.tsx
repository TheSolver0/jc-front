import { useEffect, useState } from "react";
import { GameProvider } from "./app/GameProvider";
import { useRoute } from "./app/router";
import { registerServiceWorker } from "./pwa/registerSW";
import { HomeScreen } from "./screens/HomeScreen";
import { HQScreen } from "./screens/HQScreen";
import { IntroScreen } from "./screens/IntroScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { TerminalScreen } from "./screens/terminal/TerminalScreen";
import { TrainingScreen } from "./screens/TrainingScreen";
import { TutorialScreen } from "./screens/tutorial/TutorialScreen";
import { Button } from "./ui/components";
import { useVisualViewportHeight } from "./ui/hooks";

function Screens() {
  const route = useRoute();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  switch (route.name) {
    case "intro":
      return <IntroScreen then={route.then} />;
    case "hq":
      return <HQScreen />;
    case "mission":
      return <TerminalScreen key={route.id} missionId={route.id} />;
    case "training":
      return <TrainingScreen />;
    case "settings":
      return <SettingsScreen />;
    case "tutorial":
      return <TutorialScreen key={`${route.offer}-${route.returnTo}`} offer={route.offer} returnTo={route.returnTo} />;
    default:
      return <HomeScreen />;
  }
}

function UpdateToast() {
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => registerServiceWorker((fn) => setApply(() => fn)), []);
  if (!apply) return null;
  return (
    <div className="toast" role="status">
      <p>Une nouvelle version du terminal est disponible.</p>
      <Button variant="primary" onClick={apply}>
        Mettre à jour
      </Button>
      <Button variant="ghost" icon="close" aria-label="Plus tard" onClick={() => setApply(null)} />
    </div>
  );
}

export function App() {
  useVisualViewportHeight();
  return (
    <GameProvider>
      <div className="grain">
        <Screens />
      </div>
      <UpdateToast />
    </GameProvider>
  );
}
