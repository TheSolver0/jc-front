import { memo, useMemo } from "react";

function lettersOnly(s: string): string[] {
  return (s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .match(/[A-Z]/g) ?? []) as string[];
}

/**
 * Message chiffré affiché mot par mot. Sous chaque lettre chiffrée apparaît
 * la lettre que le joueur a tapée à la même position (alignement sur les
 * seules lettres, la ponctuation est ignorée). Rien n'est calculé à sa place :
 * c'est une simple grille de travail pour les longs messages sur mobile.
 */
export const CipherText = memo(function CipherText({
  ciphertext,
  answer,
  aligned,
}: {
  ciphertext: string;
  answer: string;
  aligned: boolean;
}) {
  const typed = useMemo(() => lettersOnly(answer), [answer]);
  const words = useMemo(
    () => ciphertext.split(/(\s+)/).filter((w) => w.length && !/^\s+$/.test(w)),
    [ciphertext],
  );

  let letterIndex = 0;
  return (
    <p
      className={`cipher ${aligned ? "cipher--aligned" : ""}`}
      aria-label={`Message chiffré : ${ciphertext}`}
    >
      {words.map((word, wi) => (
        <span className="cipher__word" key={wi} aria-hidden="true">
          {word.split("").map((ch, ci) => {
            const isLetter = /[A-Z]/.test(ch);
            const idx = isLetter ? letterIndex++ : -1;
            const t = isLetter ? typed[idx] : undefined;
            return (
              <span
                className={`cipher__cell ${isLetter ? "" : "cipher__cell--punct"}`}
                key={ci}
              >
                <span className="cipher__c">{ch}</span>
                {aligned && (
                  <span className={`cipher__p ${t ? "is-filled" : ""}`}>
                    {isLetter ? (t ?? "·") : " "}
                  </span>
                )}
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
});
