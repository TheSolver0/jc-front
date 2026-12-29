import { useState } from "react";
import { useGame } from "../../app/GameProvider";
import { avatars, profile, type Avatar } from "../../game/progress/identity";
import { Button } from "../../ui/components";
import { Emblem } from "./Emblem";
import "./agent.css";

export function AgentCard() {
  const { progress, updateAgent } = useGame();
  const card = profile(progress);
  const [editing, edit] = useState(false);
  const [name, rename] = useState(card.codename);
  const [avatar, choose] = useState<Avatar>(card.avatar);
  const enlisted = new Date(progress.agent.enlistedAt).toLocaleDateString(
    "fr-FR",
    { day: "2-digit", month: "short", year: "numeric" },
  );
  return (
    <section className="hq__agent agent-card" aria-label="Identité d’agent">
      <header className="mono">
        <span>Division Chiffre</span>
        <span>{card.serialNumber}</span>
      </header>
      <div className="agent-card__id">
        <Emblem avatar={editing ? avatar : card.avatar} />
        <div>
          <span className="label label--cyan">{card.rank}</span>
          <h2 className="mono">
            {editing ? name.trim().toUpperCase() || "—" : card.codename}
          </h2>
          <small>Recrutement · {enlisted}</small>
        </div>
      </div>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const codename = name.trim().toUpperCase().slice(0, 20);
            if (codename) {
              updateAgent(codename, avatar);
              edit(false);
            }
          }}
        >
          <label className="label" htmlFor="codename">
            Indicatif
          </label>
          <input
            className="field"
            id="codename"
            autoFocus
            value={name}
            onChange={(e) => rename(e.target.value)}
            autoCapitalize="characters"
            maxLength={20}
          />
          <fieldset>
            <legend className="label">Avatar</legend>
            <div className="agent-options">
              {(Object.keys(avatars) as Avatar[]).map((id) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="avatar"
                    checked={avatar === id}
                    aria-label={avatars[id]}
                    onChange={() => choose(id)}
                  />
                  <span>
                    <Emblem avatar={id} />
                    {avatars[id]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <footer>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              Enregistrer
            </Button>
            <Button variant="ghost" onClick={() => edit(false)}>
              Annuler
            </Button>
          </footer>
        </form>
      ) : (
        <footer>
          <small>
            {card.next ? (
              <>
                Prochain grade · {card.next.title}
                <br />
                {card.completed} / {card.next.minimum} missions
              </>
            ) : (
              "Grade maximal atteint"
            )}
          </small>
          <Button
            onClick={() => {
              rename(card.codename);
              choose(card.avatar);
              edit(true);
            }}
          >
            Modifier le profil
          </Button>
        </footer>
      )}
      <small className="agent-local">
        Profil local · Sauvegardes dans Paramètres
      </small>
    </section>
  );
}
