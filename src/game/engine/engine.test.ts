import { describe, expect, it } from "vitest";
import { caesar, caesarShift } from "../crypto/caesar";
import { decryptWith, encryptWith } from "../crypto/registry";
import { operationCesar } from "../content/operationCesar";
import { newTrainingRound, TRAINING_WORDS } from "../content/training";
import { answersMatch, DEFAULT_RULES, LEGACY_RULES, normalizeAnswer, countLetters } from "./answer";
import { isUnlocked, nextMission, shiftOf, toMissionView, checkPlaintext } from "./missionEngine";
import { localGameApi } from "../../services/api/localGameApi";

describe("César", () => {
  it("reproduit l'exemple d'origine (décalage 4)", () => {
    expect(caesarShift("VOICI LE MESSAGE", 4)).toBe("ZSMGM PI QIWWEKI");
    expect(caesar.decrypt("XLMW MW XLI QIWWEKI", { shift: 4 })).toBe("THIS IS THE MESSAGE");
  });
  it("boucle de Z vers A et conserve ponctuation et espaces", () => {
    expect(caesarShift("XYZ, A-B !", 3)).toBe("ABC, D-E !");
  });
  it("est réversible pour tous les décalages", () => {
    const t = "L'AGENCE NE COMPRENDRA RIEN.";
    for (let s = -30; s <= 30; s++) expect(caesarShift(caesarShift(t, s), -s)).toBe(t);
  });
  it("passe par le registre", () => {
    const ref = { id: "caesar", params: { shift: 7 } };
    expect(decryptWith(ref, encryptWith(ref, "LE SIGNAL"))).toBe("LE SIGNAL");
  });
});

describe("Normalisation des réponses", () => {
  it("ignore casse, accents, ponctuation et espaces multiples", () => {
    expect(answersMatch("  l’agence   nous surveillé ", "L'AGENCE NOUS SURVEILLE.", DEFAULT_RULES)).toBe(true);
    expect(answersMatch("rendez vous au quai neuf vingt trois heures precises",
      "RENDEZ-VOUS AU QUAI NEUF, VINGT-TROIS HEURES PRECISES.", DEFAULT_RULES)).toBe(true);
  });
  it("refuse une mauvaise lettre", () => {
    expect(answersMatch("LE SIGNAL EST ACTIV", "LE SIGNAL EST ACTIF", DEFAULT_RULES)).toBe(false);
  });
  it("règles d'origine : trim + majuscules", () => {
    expect(normalizeAnswer("  hello ", LEGACY_RULES)).toBe("HELLO");
    expect(answersMatch("puzzle", "PUZZLE", LEGACY_RULES)).toBe(true);
  });
  it("compte les lettres", () => {
    expect(countLetters("L'É-A 12")).toBe(3);
  });
});

describe("Campagne Opération César", () => {
  const ms = operationCesar.missions;
  it("contient 15 missions numérotées dans l'ordre", () => {
    expect(ms).toHaveLength(15);
    ms.forEach((m, i) => expect(m.number).toBe(i + 1));
    expect(new Set(ms.map((m) => m.id)).size).toBe(15);
  });
  it("clés fournies avant la mission 10, cachées avec énigme ensuite", () => {
    for (const m of ms) {
      if (m.number < 10) {
        expect(m.key).toBe("given");
      } else {
        expect(m.key).toBe("hidden");
        expect(m.enigma).toBeDefined();
      }
    }
  });
  it("chaque mission a trois indices progressifs", () => {
    for (const m of ms) expect(m.hints.map((h) => h.level)).toEqual(["orientation", "investigation", "assistance"]);
  });
  it("messages : A–Z sans accents, décalage valide, réversibles", () => {
    for (const m of ms) {
      expect(m.plaintext).toMatch(/^[A-Z0-9 .,:'!?-]+$/);
      const s = shiftOf(m);
      expect(s).toBeGreaterThanOrEqual(1);
      expect(s).toBeLessThanOrEqual(25);
      const v = toMissionView(operationCesar, m);
      expect(v.ciphertext).not.toBe(m.plaintext);
      expect(caesarShift(v.ciphertext, -s)).toBe(m.plaintext);
      expect(checkPlaintext(m, m.plaintext.toLowerCase())).toBe(true);
    }
  });
  it("la vue client ne divulgue ni le clair ni une clé cachée", () => {
    for (const m of ms) {
      const v = toMissionView(operationCesar, m);
      expect(JSON.stringify(v)).not.toContain(m.plaintext);
      if (m.key === "hidden") expect(v.key).toEqual({ visibility: "hidden" });
    }
  });
  it("les énigmes mènent aux bonnes clés", () => {
    const byNum = (n: number) => shiftOf(ms[n - 1]);
    expect(byNum(10)).toBe(12); // multiple de 4, chiffres non nuls, somme 3
    expect(byNum(11)).toBe(8 + 13); // Fibonacci
    const acrostic = ms[11].enigma!.evidence[0];
    if (acrostic.kind !== "letter") throw new Error();
    const initials = acrostic.lines.map((l) => l.normalize("NFD")[0].toUpperCase()).join("");
    expect(initials).toBe("CLENEUF");
    expect(byNum(12)).toBe(9);
    expect(byNum(14)).toBe(18 - 3);
    expect(byNum(15)).toBe(byNum(14) - byNum(12));
  });
  it("indice d'assistance de la mission 9 exact", () => {
    expect(caesarShift("DERNIER", 25)).toBe("CDQMHDQ");
  });
});

describe("Déblocage", () => {
  it("débloque séquentiellement", () => {
    const done = new Set<string>();
    expect(isUnlocked(operationCesar, "oc-01", done)).toBe(true);
    expect(isUnlocked(operationCesar, "oc-02", done)).toBe(false);
    done.add("oc-01");
    expect(isUnlocked(operationCesar, "oc-02", done)).toBe(true);
    expect(nextMission(operationCesar, done)?.id).toBe("oc-02");
    operationCesar.missions.forEach((m) => done.add(m.id));
    expect(nextMission(operationCesar, done)).toBeNull();
  });
});

describe("API locale", () => {
  const ref = { campaignId: "operation-cesar", missionId: "oc-10" };
  it("valide clé et réponse", async () => {
    expect((await localGameApi.submitKey(ref, 11)).correct).toBe(false);
    expect((await localGameApi.submitKey(ref, 12)).correct).toBe(true);
    expect((await localGameApi.submitAnswer(ref, "faux")).correct).toBe(false);
    const ok = await localGameApi.submitAnswer(ref, "le courrier a change d itineraire il passera par le vieux phare");
    expect(ok.correct).toBe(true);
    expect(ok.debrief?.length).toBeGreaterThan(0);
  });
  it("fournit les indices dans l'ordre", async () => {
    expect((await localGameApi.getHint(ref, 0)).level).toBe("orientation");
    await expect(localGameApi.getHint(ref, 5)).rejects.toThrow();
  });
});

describe("Entraînement libre (jeu d'origine)", () => {
  it("tire un mot de la liste d'origine et un décalage 1–25", () => {
    for (let i = 0; i < 200; i++) {
      const r = newTrainingRound();
      expect(TRAINING_WORDS).toContain(r.plaintext as (typeof TRAINING_WORDS)[number]);
      expect(r.shift).toBeGreaterThanOrEqual(1);
      expect(r.shift).toBeLessThanOrEqual(25);
      expect(caesarShift(r.ciphertext, -r.shift)).toBe(r.plaintext);
    }
  });
});
