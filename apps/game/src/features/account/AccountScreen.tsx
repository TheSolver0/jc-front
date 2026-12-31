import { useText } from "../../app/i18n";
import { navigate, type Route } from "../../app/router";
import { Button, TopBar } from "../../ui/components";
import { WalletPanel } from "./WalletPanel";
import { AccountPanel } from "./AccountPanel";
import { currentLogin } from "./cloud";
import { useGame } from "../../app/GameProvider";
import { profile } from "../../game/progress/identity";
import { Emblem } from "../agent/Emblem";
import "../rooms/rooms.css";
import "./account-screen.css";
export function AccountScreen({
  mode,
  returnTo,
}: {
  mode: "login" | "register";
  returnTo?: "rooms" | "social" | "records";
}) {
  const t = useText(),
    { progress } = useGame();
  const agent = profile(progress);
  const next: Route = returnTo ? { name: returnTo } : { name: "home" };
  return (
    <div className="screen rooms account-screen">
      <TopBar
        title={t("Compte de jeu")}
        eyebrow={t("JC · Division Chiffre")}
        onBack={() => navigate(next)}
      />
      <main className="screen__content account-screen__grid">
        <section className="rooms__panel account-screen__welcome">
          <Emblem avatar={agent.avatar} />
          <span className="label label--cyan">{t("Votre indicatif")}</span>
          <h1>{agent.codename}</h1>
          <h2>{t("Votre dossier vous suit")}</h2>
          <p>
            {t(
              "Créez un compte pour retrouver votre progression, rejoindre vos amis et participer aux compétitions.",
            )}
          </p>
          <Button variant="ghost" onClick={() => navigate({ name: "home" })}>
            {t(currentLogin() ? "Retour à l’accueil" : "Jouer en invité")}
          </Button>
        </section>
        <AccountPanel
          key={mode}
          initialCreating={mode === "register"}
          onSignedIn={returnTo ? () => navigate(next) : undefined}
        />
        <WalletPanel />
      </main>
    </div>
  );
}
