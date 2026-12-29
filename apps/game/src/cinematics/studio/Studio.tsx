import { avatars } from "../../game/progress/identity";
import { sfx } from "../../audio/sfx";
import { useState } from "react";
import { Player, type Film } from "@jc/cinematic-engine";
import { identity, paper } from "../paper/film";
import seal from "./seal1280.webp";
import radio from "./radio1280.webp";
import { Dispatch } from "../paper/Art";
import "@jc/cinematic-engine/src/player.css";
function sketch(title: string, src: string, lines: string[]): Film {
  return {
    title,
    tracks: paper(true).tracks,
    scenes: [
      ...lines.map((caption, i) => ({
        name: "Plan " + (i + 1),
        seconds: 5,
        caption,
        speaker: i === 2 ? "HÉLIOS" : "STATION 4",
        layers: [
          {
            kind: "image" as const,
            src,
            position: i ? "75% center" : "center",
            zoom: i ? 0.16 : 0.04,
          },
        ],
        transition: "fade" as const,
      })),
      {
        name: "Terminal",
        seconds: 5,
        layers: [{ kind: "art", render: Dispatch }],
      },
    ],
  };
}
const films = [
  paper(false),
  sketch("Le pli scellé", seal, [
    "Le courrier est arrivé avant le train.",
    "Le sceau est intact.",
    "{{agent.codename}}, regardez la date.",
  ]),
  sketch("Canal 7", radio, [
    "Station 4. Je suis sur le quai.",
    "Il y a un écho sur la ligne.",
    "{{agent.codename}}, passez en réception.",
  ]),
];
export default function Studio() {
  const [index, choose] = useState(0),
    [name, rename] = useState("RECRUE-07"),
    [avatar, setAvatar] = useState("owl"),
    [ratio, format] = useState("16/9"),
    [reduce, setReduce] = useState(false);
  const vars = identity(name);
  vars.agent.avatar = avatar;
  return (
    <main
      onPointerDown={() => sfx.unlock()}
      style={{ padding: 12, height: "100dvh", overflow: "auto" }}
    >
      <div
        style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}
      >
        <select
          aria-label="Film"
          value={index}
          onChange={(e) => choose(+e.target.value)}
        >
          {films.map((f, i) => (
            <option key={i} value={i}>
              {f.title}
            </option>
          ))}
        </select>
        <input
          aria-label="Indicatif"
          maxLength={24}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <select aria-label="Avatar" onChange={(e) => setAvatar(e.target.value)}>
          {Object.entries(avatars).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="Format" onChange={(e) => format(e.target.value)}>
          {["16/9", "9/16", "4/3"].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={reduce}
            onChange={(e) => setReduce(e.target.checked)}
          />{" "}
          Mouvement réduit
        </label>
        <a href="./">Retour</a>
      </div>
      <div
        style={{
          margin: "auto",
          aspectRatio: ratio,
          width: "min(100%, calc(78dvh * " + ratio + "))",
        }}
      >
        <Player
          key={index}
          film={films[index]}
          studio
          vars={vars}
          reduced={reduce}
          mix={{ music: 0.65, voice: 1, effects: 0.6 }}
          onFinish={() => location.assign("./")}
        />
      </div>
    </main>
  );
}
