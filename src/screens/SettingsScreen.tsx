import { useState, type ReactNode } from "react";
import { sfx } from "../audio/sfx";
import { useGame } from "../app/GameProvider";
import { navigate } from "../app/router";
import type { Settings } from "../game/progress/storage";
import { Button, TopBar } from "../ui/components";
import "./settings.css";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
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
  const { settings, updateSettings, resetProgress, api } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="screen settings">
      <TopBar eyebrow="Terminal" title="Paramètres" onBack={() => history.length > 1 ? history.back() : navigate({ name: "home" })} />
      <div className="screen__content settings__content screen-enter">
        <section className="set-group" aria-labelledby="sg-audio">
          <h2 id="sg-audio" className="label label--cyan">
            Audio
          </h2>
          <Row label="Effets sonores" hint="Sons d'interface et de cinématique">
            <Segmented
              name="Effets sonores"
              value={settings.sound ? "on" : "off"}
              options={[
                { value: "on", label: "Activés" },
                { value: "off", label: "Coupés" },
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
          <Row label="Volume">
            <input
              type="range"
              className="set-range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              disabled={!settings.sound}
              aria-label="Volume"
              onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
              onPointerUp={() => sfx.play("beep")}
            />
          </Row>
        </section>

        <section className="set-group" aria-labelledby="sg-display">
          <h2 id="sg-display" className="label label--cyan">
            Affichage
          </h2>
          <Row label="Animations" hint="« Système » suit le réglage de réduction des animations de l'appareil">
            <Segmented<Settings["motion"]>
              name="Animations"
              value={settings.motion}
              options={[
                { value: "system", label: "Système" },
                { value: "full", label: "Complètes" },
                { value: "reduced", label: "Réduites" },
              ]}
              onChange={(v) => updateSettings({ motion: v })}
            />
          </Row>
          <Row label="Taille du texte">
            <Segmented<Settings["textSize"]>
              name="Taille du texte"
              value={settings.textSize}
              options={[
                { value: "normal", label: "Normale" },
                { value: "large", label: "Grande" },
              ]}
              onChange={(v) => updateSettings({ textSize: v })}
            />
          </Row>
        </section>

        <section className="set-group" aria-labelledby="sg-story">
          <h2 id="sg-story" className="label label--cyan">
            Récit
          </h2>
          <Row label="Cinématique d'introduction" hint="Environ 30 secondes">
            <Button icon="replay" onClick={() => navigate({ name: "intro", then: "home" })}>
              Revoir
            </Button>
          </Row>
          <Row
            label="Initiation au protocole César"
            hint={settings.tutorialDone ? "Terminée · trois étapes, deux minutes" : "Trois étapes, deux minutes"}
          >
            <Button icon="replay" onClick={() => navigate({ name: "tutorial", offer: false })}>
              Revoir le tutoriel
            </Button>
          </Row>
        </section>

        <section className="set-group" aria-labelledby="sg-data">
          <h2 id="sg-data" className="label label--cyan">
            Données
          </h2>
          <Row
            label="Progression"
            hint={
              api.mode === "local"
                ? "Enregistrée uniquement dans ce navigateur. Effacer les données du site la supprime."
                : "Connecté au serveur de l'agence."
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
                  Tout effacer
                </Button>
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                  Annuler
                </Button>
              </div>
            ) : (
              <Button variant="danger" onClick={() => setConfirmReset(true)}>
                Réinitialiser
              </Button>
            )}
          </Row>
        </section>

        <p className="settings__version mono">
          JC · Opération César · v{__APP_VERSION__} · mode {api.mode === "local" ? "local" : "serveur"}
        </p>
      </div>
    </div>
  );
}
