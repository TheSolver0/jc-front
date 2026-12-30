import type { EvidenceItem } from "../../game/engine/types";
import { Facade } from "../../ui/art/Facade";

/** Visuels d'énigme disponibles, référencés par nom dans le contenu. */
const VISUALS: Record<string, (p: { className?: string }) => JSX.Element> = {
  facade: Facade,
};

export function Evidence({
  item,
  index,
}: {
  item: EvidenceItem;
  index: number;
}) {
  const ref = `PIÈCE ${String(index + 1).padStart(2, "0")}`;
  return (
    <figure className={`evidence evidence--${item.kind}`}>
      <figcaption className="evidence__head">
        <span className="label label--amber">{ref}</span>
        <span className="evidence__title">{item.title}</span>
        {item.meta && <span className="evidence__meta">{item.meta}</span>}
      </figcaption>
      {item.kind === "note" && (
        <div className="evidence__paper evidence__paper--note">
          {item.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
      {item.kind === "letter" && (
        <div className="evidence__paper evidence__paper--letter">
          {item.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
      {item.kind === "log" && (
        <div className="evidence__table-wrap">
          <table className="evidence__table">
            {item.head && (
              <thead>
                <tr>
                  {item.head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {item.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {item.kind === "image" && (
        <div className="evidence__image">
          {VISUALS[item.visual] ? (
            VISUALS[item.visual]({ className: "evidence__svg" })
          ) : (
            <img src={item.visual} alt={item.alt} className="evidence__svg" />
          )}
          <span className="sr-only">{item.alt}</span>
        </div>
      )}
    </figure>
  );
}
