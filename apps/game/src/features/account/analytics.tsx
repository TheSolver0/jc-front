import { useText } from "../../app/i18n";
import { useEffect, useState } from "react";
import { currentLogin, currentSessionGeneration, request } from "./cloud";
let consentLogin: string | null = null;
let consentGeneration = -1;
export function clearAnalyticsConsent() {
  consentLogin = null;
}
async function getConsent(enabled?: boolean) {
  const login = currentLogin(),
    generation = currentSessionGeneration();
  const value = await request(
    enabled === undefined ? "analytics/state" : "analytics/preference",
    "POST",
    enabled === undefined ? undefined : { enabled },
  );
  if (
    typeof value.enabled !== "boolean" ||
    currentLogin() !== login ||
    generation !== currentSessionGeneration()
  )
    throw Error("Préférence indisponible");
  consentLogin = value.enabled && login ? login : null;
  consentGeneration = generation;
  return value.enabled as boolean;
}
export function track(
  kind: "solo_start" | "intro_complete" | "mission_complete",
) {
  if (
    consentLogin &&
    consentLogin === currentLogin() &&
    consentGeneration === currentSessionGeneration()
  )
    void request("analytics/event", "POST", {
      id: crypto.randomUUID(),
      kind,
    }).catch(() => {});
}
export function AnalyticsPreference({ login }: { login: string }) {
  const t = useText();
  const [enabled, setEnabled] = useState<boolean | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void getConsent()
      .then((value) => {
        if (active) setEnabled(value);
      })
      .catch(() => {
        if (active) setError(t("Préférence de mesure indisponible."));
      });
    return () => {
      active = false;
    };
  }, [login]);
  return (
    <div className="analytics-preference">
      <label>
        <input
          type="checkbox"
          checked={enabled === true}
          disabled={busy || enabled === null}
          onChange={async (e) => {
            const value = e.target.checked;
            setBusy(true);
            setError("");
            if (!value) clearAnalyticsConsent();
            try {
              setEnabled(await getConsent(value));
            } catch {
              setError(t("Préférence non enregistrée. Réessayez."));
              setEnabled(null);
            } finally {
              setBusy(false);
            }
          }}
        />{" "}
        {t("Participer aux statistiques du jeu")}
      </label>
      <p>
        {t(
          "Mesure des ouvertures du solo, sorties d’introduction et missions déchiffrées. La désactivation efface les événements collectés.",
        )}
      </p>
      {busy && <p role="status">{t("Enregistrement de la préférence…")}</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                setEnabled(await getConsent());
                setError("");
              } catch {
                setError(t("Préférence de mesure indisponible."));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("Actualiser la préférence")}
          </button>
        </>
      )}
    </div>
  );
}
