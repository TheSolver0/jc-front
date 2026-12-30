import { useState } from "react";
import { Button } from "../../ui/components";
import { recoverAccount, manageAccount } from "./cloud";

export function RecoveryForm({
  connected,
  onDone,
}: {
  connected: boolean;
  onDone: (message: string) => void;
}) {
  const [choice, setChoice] = useState<"code" | "recover" | "delete" | null>(
    null,
  );
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!choice)
    return (
      <div>
        {connected ? (
          <>
            <Button variant="ghost" onClick={() => setChoice("code")}>
              Code de secours
            </Button>
            <Button variant="danger" onClick={() => setChoice("delete")}>
              Supprimer le compte
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setChoice("recover")}>
            Mot de passe oublié
          </Button>
        )}
      </div>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          data = new FormData(form);
        setBusy(true);
        setError("");
        setCode("");
        try {
          const password = String(data.get("access-password"));
          if (choice === "recover") {
            await recoverAccount(
              String(data.get("access-login")),
              String(data.get("access-code")),
              password,
            );
            setChoice(null);
            onDone(
              "Mot de passe réinitialisé. Connectez-vous avec le nouveau mot de passe.",
            );
          } else if (choice === "delete") {
            await manageAccount("delete", password);
            setChoice(null);
            onDone(
              "Compte et copie distante supprimés. Votre partie locale est conservée.",
            );
          } else {
            const result = await manageAccount("recovery-code", password);
            setCode(result.code);
            form.reset();
          }
        } catch (e) {
          setError(e instanceof Error ? e.message : "Opération impossible.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>
        {choice === "recover"
          ? "Récupérer mon compte"
          : choice === "delete"
            ? "Supprimer définitivement mon compte"
            : "Générer un code de secours"}
      </h3>
      {choice === "recover" && (
        <>
          <label>
            Identifiant
            <input
              className="field"
              name="access-login"
              required
              pattern="[a-zA-Z0-9_\-]{3,32}"
              autoComplete="username"
            />
          </label>
          <label>
            Code de secours
            <input
              className="field"
              name="access-code"
              required
              pattern="[a-f0-9]{48}"
              autoComplete="off"
            />
          </label>
        </>
      )}
      {choice === "code" && (
        <p>
          Conservez le code dans un endroit privé. Chaque nouveau code remplace
          le précédent.
        </p>
      )}
      {choice === "delete" && (
        <p>
          Le compte et sa sauvegarde distante seront supprimés définitivement.
          Les parties enregistrées sur cet appareil sont conservées.
        </p>
      )}
      {code ? (
        <label>
          Code de secours à conserver
          <input
            className="field mono"
            readOnly
            value={code}
            onFocus={(e) => e.target.select()}
          />
        </label>
      ) : (
        <fieldset disabled={busy}>
          <label>
            {choice === "recover"
              ? "Nouveau mot de passe"
              : "Mot de passe actuel"}
            <input
              className="field"
              type="password"
              name="access-password"
              required
              minLength={15}
              maxLength={128}
              autoComplete={
                choice === "recover" ? "new-password" : "current-password"
              }
            />
          </label>
          {choice === "delete" && (
            <label>
              <input type="checkbox" required /> Je confirme la suppression
              définitive de mon compte et de sa sauvegarde distante.
            </label>
          )}
          <Button
            type="submit"
            variant={choice === "delete" ? "danger" : "primary"}
          >
            {choice === "delete"
              ? "Supprimer définitivement"
              : choice === "recover"
                ? "Réinitialiser le mot de passe"
                : "Générer le code"}
          </Button>
        </fieldset>
      )}
      <div role="status">{busy ? "Traitement en cours…" : error}</div>
      <Button
        disabled={busy}
        onClick={() => {
          setChoice(null);
          setCode("");
          setError("");
          onDone("");
        }}
      >
        {code ? "Fermer" : "Annuler"}
      </Button>
    </form>
  );
}
