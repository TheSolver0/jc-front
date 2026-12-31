import { useEffect, useState } from "react";
import { Button } from "../../ui/components";
import { currentLogin, request } from "./cloud";

type State = {
  enabled: boolean;
  available: boolean;
  mode: "sandbox" | "live";
  balance: number;
  transfers: { id: string; kind: string; amount: number; status: string }[];
  stakes: { matchId: string; amount: number; award: number | null }[];
};
export function WalletPanel() {
  const [state, setState] = useState<State | null>(null);
  const [amount, setAmount] = useState(100);
  const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<"deposit" | "withdraw">("deposit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function refresh() {
    if (currentLogin()) setState(await request("wallet/state", "POST"));
  }
  useEffect(() => {
    let active = true;
    let running = false;
    const poll = async () => {
      if (!active || running || !currentLogin()) return;
      running = true;
      try {
        const result = await request("wallet/state", "POST");
        if (active) setState(result);
      } catch {
        /* Account access is optional. */
      } finally {
        running = false;
      }
    };
    void poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  async function run(operation: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await operation();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Opération indisponible");
    } finally {
      setBusy(false);
    }
  }
  if (!state?.available || !currentLogin()) return null;
  if (!state.enabled)
    return (
      <section className="rooms__panel">
        <h2>Portefeuille Fapshi</h2>
        <p>
          Le compte doit être habilité ou son environnement vérifié par
          l’administration.
        </p>
      </section>
    );
  return (
    <section className="rooms__panel">
      <h2>Portefeuille Fapshi · {state.mode === "live" ? "réel" : "test"}</h2>
      <p>
        {state.mode === "live" ? "Solde " : "Solde de test "}
        <strong>{state.balance.toLocaleString("fr-FR")} FCFA</strong>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const id = crypto.randomUUID();
          void run(() =>
            request("wallet/" + kind, "POST", { id, amount, phone }),
          );
        }}
      >
        <label>
          Opération
          <select
            className="field"
            value={kind}
            onChange={(e) =>
              setKind(e.target.value === "withdraw" ? "withdraw" : "deposit")
            }
          >
            <option value="deposit">Recharger</option>
            <option value="withdraw">Retirer</option>
          </select>
        </label>
        <label>
          Montant FCFA
          <input
            className="field"
            type="number"
            min={100}
            max={100000}
            required
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
        </label>
        <label>
          Numéro Mobile Money
          <input
            className="field"
            type="tel"
            required
            pattern="6[0-9]{8}"
            placeholder="6XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <Button
          type="submit"
          disabled={busy || (kind === "withdraw" && amount > state.balance)}
        >
          {kind === "deposit"
            ? state.mode === "live"
              ? "Confirmer la recharge"
              : "Confirmer la recharge test"
            : state.mode === "live"
              ? "Confirmer le retrait"
              : "Confirmer le retrait test"}
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
      <h3>Transactions</h3>
      {state.transfers.map((t) => (
        <p key={t.id}>
          {t.kind === "deposit" ? "Recharge" : "Retrait"} · {t.amount} FCFA ·{" "}
          {t.status === "REVIEW" || t.status === "SUBMITTING"
            ? "À rapprocher"
            : t.status}
          {t.status === "PENDING" && (
            <Button
              disabled={busy}
              onClick={() =>
                run(() => request("wallet/check", "POST", { id: t.id }))
              }
            >
              Vérifier
            </Button>
          )}
        </p>
      ))}
      <h3>Mises et gains</h3>
      {state.stakes.map((s) => (
        <p key={s.matchId}>
          Mise {s.amount} FCFA ·{" "}
          {s.award === null
            ? "En cours"
            : "Gain / remboursement " + s.award + " FCFA"}
        </p>
      ))}
    </section>
  );
}
