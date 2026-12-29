import { avatars, type Avatar } from "../../game/progress/identity";

const ink = "#11172a",
  paper = "#ffe6bd",
  red = "#ff482c";
const motifs = {
  owl: (
    <>
      <path fill={paper} d="M13 21 40 32 67 21 61 54 40 68 19 54Z" />
      <path fill={ink} d="M15 27 40 38 65 27 56 49 40 43 24 49Z" />
      <path fill={red} d="M36 46H44L40 58Z" />
      <path stroke={paper} strokeWidth="4" d="M25 37L33 41M55 37L47 41" />
    </>
  ),
  fox: (
    <>
      <path
        fill={red}
        d="M12 12 34 28H46L68 12 61 41 68 50 40 68 12 50 19 41Z"
      />
      <path fill={paper} d="M12 50 25 45 40 62 55 45 68 50 40 68Z" />
      <path
        fill={ink}
        d="M19 24 29 31 22 35ZM61 24 51 31 58 35ZM23 39 35 43 34 48ZM57 39 45 43 46 48ZM34 59H46L40 66Z"
      />
    </>
  ),
  raven: (
    <>
      <path
        fill={paper}
        d="M12 63 21 43 20 28 35 17 51 20 57 29 72 40 50 39 41 50 48 62 27 55Z"
      />
      <path fill={ink} d="M32 28 59 32 44 38 34 49 37 36Z" />
      <circle cx="45" cy="32" r="3" fill={red} />
      <path fill={red} d="M20 63 32 56 46 64 37 62 30 68Z" />
    </>
  ),
  moth: (
    <>
      <path
        fill={paper}
        d="M39 34 14 17 9 39 21 45 15 53 27 66 40 46 53 66 65 53 59 45 71 39 66 17 41 34Z"
      />
      <path
        fill={red}
        d="M14 25 36 36 17 39ZM66 25 44 36 63 39ZM21 53 33 46 27 59ZM59 53 47 46 53 59Z"
      />
      <path stroke={paper} strokeWidth="2" fill="none" d="M30 15 40 29 50 15" />
      <path fill={ink} d="M40 23 45 36 40 56 35 36Z" />
    </>
  ),
};
export function Emblem({ avatar }: { avatar: Avatar }) {
  return (
    <svg
      className="jc-emblem"
      viewBox="0 0 80 80"
      role="img"
      aria-label={avatars[avatar]}
      width="72"
      height="72"
    >
      <path fill={ink} d="M0 0H80V80H0Z" />
      <circle
        cx="40"
        cy="40"
        r="36"
        stroke="#586681"
        fill="none"
        strokeDasharray="1 3"
      />
      {motifs[avatar]}
    </svg>
  );
}
