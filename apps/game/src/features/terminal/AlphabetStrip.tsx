import { useText } from "../../app/i18n";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/**
 * Outil « Alphabet » : référence visuelle uniquement.
 * Pas d'alphabet chiffré, pas de décalage, pas de correspondance, pas de clé.
 */
export function AlphabetStrip({ id }: { id?: string }) {
  const t = useText();
  return (
    <div
      className="alphabet"
      id={id}
      role="group"
      aria-label={t("Alphabet de référence")}
    >
      <ol className="alphabet__grid">
        {LETTERS.map((l) => (
          <li key={l} className="alphabet__cell">
            {l}
          </li>
        ))}
      </ol>
    </div>
  );
}
