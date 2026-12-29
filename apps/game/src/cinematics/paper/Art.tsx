import { Emblem } from "../../features/agent/Emblem";
import { isAvatar } from "../../game/progress/identity";
import type { Frame } from "@jc/cinematic-engine";
import { Division } from "@jc/ui";
import "./paper.css";

const ivory = "#ffeac9",
  red = "#f62b17",
  ink = "#090c21";
export function Watch({ fraction: f, reduced }: Frame) {
  const open = reduced
    ? 1
    : Math.min(1, 0.14 + f * 4, Math.max(0.08, (1 - f) * 7));
  const x = reduced ? 0 : Math.sin(f * 6) * 64;
  return (
    <svg
      viewBox="-600 -400 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-label="Une pupille rouge scrute la nuit"
    >
      <defs>
        <clipPath id="lid">
          <path d="M-340 0 Q0 -306 340 0 Q0 306 -340 0" />
        </clipPath>
        <pattern
          id="lines"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(26)"
        >
          <path d="M0 0V7" stroke="#fff" opacity=".1" />
        </pattern>
      </defs>
      <rect x="-600" y="-400" width="1200" height="800" fill="#101c43" />
      <g transform={"scale(1 " + open + ")"} clipPath="url(#lid)">
        <rect x="-340" y="-155" width="680" height="310" fill={ivory} />
        <g transform={"translate(" + x + " 0)"}>
          <circle r="151" fill={ink} />
          <circle r="134" fill={red} />
          {Array.from({ length: 52 }, (_, i) => (
            <path
              key={i}
              d={"M0 62V" + (93 + (i % 4) * 11)}
              transform={"rotate(" + (i * 360) / 52 + ")"}
              stroke="#a01911"
              strokeWidth="3"
            />
          ))}
          <circle r="69" fill={ink} />
          <circle r="12" cx="-23" cy="-28" fill={ivory} />
        </g>
      </g>
      <rect x="-600" y="-400" width="1200" height="800" fill="url(#lines)" />
      <path
        d="M-600 200L-430 130 -320 190 -150 280 130 220 400 135 600 175V400H-600Z"
        fill={ink}
      />
    </svg>
  );
}
export function Train({ fraction, reduced, vars }: Frame) {
  const x = reduced ? 0 : Math.round(1600 * fraction - 800);
  return (
    <>
      <svg
        viewBox="-600 -360 1200 720"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Le train de nuit traverse le pont"
      >
        <rect x="-600" y="-360" width="1200" height="720" fill="#112458" />
        <circle cy="-85" r="166" fill={red} />
        <g transform={"translate(" + (reduced ? 0 : 80 * fraction) + " 0)"}>
          {Array.from({ length: 30 }, (_, i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (i * 50 - 780) +
                " " +
                (-12 - ((i * 137) % 170)) +
                ")"
              }
            >
              <path
                d="M0 290V0L24 -21L50 0V290"
                fill={i % 3 ? "#131631" : "#202c4d"}
              />
              {[0, 1, 2].map((n) => (
                <path
                  key={n}
                  d={
                    "M10 " +
                    (12 + 26 * n) +
                    "h8v12h-8z M29 " +
                    (12 + 26 * n) +
                    "h8v12h-8z"
                  }
                  fill={i % 4 === n ? ivory : ink}
                />
              ))}
            </g>
          ))}
        </g>
        <rect x="-600" y="130" width="1200" height="230" fill="#273757" />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (-74 + Math.cos(i) * 25) +
              " " +
              (148 + i * 10) +
              "h" +
              (140 + Math.sin(i) * 62)
            }
            stroke={red}
            strokeWidth="4"
          />
        ))}
        <path
          d="M-600 120H600V350L460 172 320 350 165 172 0 350 -165 172 -320 350 -460 172 -600 350Z"
          fill={ink}
        />
        <g transform={"translate(" + x + " 0)"}>
          <path d="M-1520 -35H-20L42 20V116H-1520Z" fill={ink} />
          {Array.from({ length: 22 }, (_, i) => (
            <g key={i} transform={"translate(" + (-i * 70 - 55) + " 0)"}>
              <rect
                y="-8"
                width="40"
                height="54"
                rx="5"
                fill={i % 5 ? ivory : red}
              />
              <circle cx="20" cy="109" r="14" fill="#141733" />
            </g>
          ))}
          <path d="M32 44L600 -75V110L32 58Z" fill={ivory} opacity=".35" />
        </g>
      </svg>
      <div className="paper-ticket">
        {isAvatar(vars.agent.avatar) ? (
          <Emblem avatar={vars.agent.avatar} />
        ) : (
          vars.agent.avatar
        )}{" "}
        {vars.agent.codename}
      </div>
    </>
  );
}
export function Dispatch({ vars }: Frame) {
  return (
    <div className="paper-dispatch">
      <Division />
      <strong>JC</strong>
      <em>{vars.campaign.title}</em>
      <code>{vars.mission.transmission ?? "KHOOR"}</code>
    </div>
  );
}
export function Shutters({ fraction, reduced }: Frame) {
  const angle = reduced ? 0 : Math.cos(fraction * Math.PI) * 19;
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <path
        transform={"rotate(" + angle + " 800 195)"}
        d="M800 195L440 900H1160Z"
        fill="#ff561f"
        opacity=".19"
      />
    </svg>
  );
}
