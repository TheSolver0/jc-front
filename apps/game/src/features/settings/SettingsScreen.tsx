import { useText } from "../../app/i18n";
import { useState, type ReactNode } from "react";
import { sfx } from "../../audio/sfx";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import type { Settings } from "../../game/progress/storage";
import { Button, TopBar } from "../../ui/components";
import "./settings.css";
import { ProgressTransfer } from "./ProgressTransfer";

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="set-row">
      <div className="set-row__text">
        <span className="set-row__label">{label}</span>
        {hint && <span className="set-row__hint">{hint}</span>}
      </div>
      <div className="set-row__control">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={name}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className="seg__opt"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsScreen() {
  const t = useText();
  const { settings, updateSettings, resetProgress, api } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="screen settings">
      <TopBar
        eyebrow="Terminal"
        title={t("Paramètres")}
        onBack={() =>
          history.length > 1 ? history.back() : navigate({ name: "home" })
        }
      />
      <div className="screen__content settings__content screen-enter">
        <section className="set-group" aria-label="Language">
          <h2 className="label label--cyan">Language / Langue</h2>
          <select
            className="field"
            aria-label="Language"
            value={settings.language}
            onChange={(e) =>
              updateSettings({
                language: e.target.value === "en" ? "en" : "fr",
              })
            }
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </section>
        <section className="set-group" aria-labelledby="sg-audio">
          <h2 id="sg-audio" className="label label--cyan">
            Audio
          </h2>
          <Row label={t("Son général")} hint={t("Musique, voix et effets")}>
            <Segmented
              name="Son général"
              value={settings.sound ? "on" : "off"}
              options={[
                { value: "on", label: t("Activés") },
                { value: "off", label: t("Coupés") },
              ]}
              onChange={(v) => {
                updateSettings({ sound: v === "on" });
                if (v === "on") {
                  sfx.configure(true, settings.volume);
                  sfx.unlock();
                  sfx.play("beep");
                }
              }}
            />
          </Row>
          <Row label={t("Effets")}>
            <input
              type="range"
              className="set-range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              disabled={!settings.sound}
              aria-label={t("Effets")}
              onChange={(e) =>
                updateSettings({ volume: Number(e.target.value) })
              }
              onPointerUp={() => sfx.play("beep")}
            />
          </Row>
          {(["music", "voice"] as const).map((bus) => (
            <Row key={bus} label={bus === "music" ? t("Musique") : t("Voix")}>
              <input
                className="set-range"
                type="range"
                aria-label={bus === "music" ? t("Musique") : t("Voix")}
                min={0}
                max={1}
                step={0.05}
                disabled={!settings.sound}
                value={settings[bus]}
                onChange={(e) => updateSettings({ [bus]: +e.target.value })}
              />
            </Row>
          ))}
        </section>

        <section className="set-group" aria-labelledby="sg-display">
          <h2 id="sg-display" className="label label--cyan">
            {t("Affichage")}
          </h2>
          <Row
            label={t("Animations")}
            hint={t(
              "« Système » suit le réglage de réduction des animations de l'appareil",
            )}
          >
            <Segmented<Settings["motion"]>
              name="Animations"
              value={settings.motion}
              options={[
                { value: "system", label: t("Système") },
                { value: "full", label: t("Complètes") },
                { value: "reduced", label: t("Réduites") },
              ]}
              onChange={(v) => updateSettings({ motion: v })}
            />
          </Row>
          <Row label={t("Taille du texte")}>
            <Segmented<Settings["textSize"]>
              name="Taille du texte"
              value={settings.textSize}
              options={[
                { value: "normal", label: t("Normale") },
                { value: "large", label: t("Grande") },
              ]}
              onChange={(v) => updateSettings({ textSize: v })}
            />
          </Row>
        </section>

        <section className="set-group" aria-labelledby="sg-story">
          <h2 id="sg-story" className="label label--cyan">
            {t("Récit")}
          </h2>
          <Row label={t("Version du prologue")}>
            <select
              aria-label={t("Version du prologue")}
              value={settings.classic ? "classic" : "paper"}
              onChange={(e) =>
                updateSettings({ classic: e.target.value === "classic" })
              }
            >
              <option value="paper">{t("L’œil de papier · 20 s")}</option>
              <option value="classic">{t("Version originale · 30 s")}</option>
            </select>
          </Row>
          <Row label={t("Cinématique d'introduction")}>
            <Button
              icon="replay"
              onClick={() => navigate({ name: "intro", then: "home" })}
            >
              {t("Revoir")}
            </Button>
          </Row>
          <Row
            label={t("Initiation au protocole César")}
            hint={
              settings.tutorialDone
                ? t("Terminée · trois étapes, deux minutes")
                : t("Trois étapes, deux minutes")
            }
          >
            <Button
              icon="replay"
              onClick={() => navigate({ name: "tutorial", offer: false })}
            >
              {t("Revoir le tutoriel")}
            </Button>
          </Row>
        </section>

        {(import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API) && (
          <Button onClick={() => navigate({ name: "account", mode: "login" })}>
            {t("Mon compte")}
          </Button>
        )}
        <section className="set-group" aria-labelledby="sg-data">
          <h2 id="sg-data" className="label label--cyan">
            {t("Données")}
          </h2>
          {api.mode === "local" && !confirmReset && <ProgressTransfer />}
          <Row
            label={t("Progression")}
            hint={
              api.mode === "local"
                ? t(
                    "Réinitialiser efface la partie et sa copie de secours dans ce navigateur. La copie serveur éventuelle reste intacte.",
                  )
                : t("Connecté au serveur de l'agence.")
            }
          >
            {confirmReset ? (
              <div className="set-confirm">
                <Button
                  variant="danger"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                    navigate({ name: "home" });
                  }}
                >
                  {t("Tout effacer")}
                </Button>
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                  {t("Annuler")}
                </Button>
              </div>
            ) : (
              <Button variant="danger" onClick={() => setConfirmReset(true)}>
                {t("Réinitialiser")}
              </Button>
            )}
          </Row>
        </section>

        <p className="settings__version mono">
          JC · Opération César · v{__APP_VERSION__} · mode{" "}
          {api.mode === "local" ? "local" : "serveur"}
        </p>
      </div>
    </div>
  );
}
