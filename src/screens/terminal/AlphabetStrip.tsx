const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/**
 * Outil « Alphabet » : référence visuelle uniquement.
 * Pas d'alphabet chiffré, pas de décalage, pas de correspondance, pas de clé.
 */
export function AlphabetStrip({ id }: { id?: string }) {
  return (
    <div className="alphabet" id={id} role="group" aria-label="Alphabet de référence">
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
