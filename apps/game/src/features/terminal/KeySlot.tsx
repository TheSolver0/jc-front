import { useText } from "../../app/i18n";
import { useState, type FormEvent } from "react";
import { parseKey } from "../../game/engine/answer";
import { Button } from "../../ui/components";
import { Icon } from "../../ui/Icon";

/** Affiche la clé fournie, ou le champ permettant de confirmer une clé déduite. */
export function KeySlot({
  given,
  found,
  onSubmit,
}: {
  given?: { label: string; value: number };
  found?: number;
  onSubmit: (key: number) => Promise<boolean>;
}) {
  const t = useText();
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong">("idle");

  if (given || found !== undefined) {
    return (
      <div className="keyslot keyslot--known">
        <Icon name="key" size={18} />
        <span className="label label--amber">
          {given ? t("Clé fournie") : t("Clé confirmée")}
        </span>
        <span className="keyslot__value mono">
          {t("Décalage ")}
          {given ? given.value : found}
        </span>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const k = parseKey(value);
    if (k === null) {
      setState("wrong");
      return;
    }
    setState("checking");
    const ok = await onSubmit(k);
    setState(ok ? "idle" : "wrong");
  };

  return (
    <form className="keyslot keyslot--hidden" onSubmit={submit}>
      <div className="keyslot__info">
        <Icon name="lock" size={18} />
        <div>
          <span className="label label--amber">{t("Clé inconnue")}</span>
          <p>{t("Résolvez l'énigme du dossier pour la retrouver.")}</p>
        </div>
      </div>
      <div className="keyslot__row">
        <label className="sr-only" htmlFor="key-input">
          {t("Décalage déduit")}
        </label>
        <input
          id="key-input"
          className="field keyslot__input"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          autoComplete="off"
          placeholder="—"
          value={value}
          aria-invalid={state === "wrong"}
          aria-describedby={state === "wrong" ? "key-err" : undefined}
          onChange={(e) => {
            setValue(e.target.value.replace(/\D/g, ""));
            if (state === "wrong") setState("idle");
          }}
        />
        <Button
          type="submit"
          variant="amber"
          disabled={!value || state === "checking"}
        >
          {t("Vérifier la clé")}
        </Button>
      </div>
      {state === "wrong" && (
        <p id="key-err" className="keyslot__err" role="alert">
          {t("Clé rejetée. Reprenez le raisonnement.")}
        </p>
      )}
    </form>
  );
}
