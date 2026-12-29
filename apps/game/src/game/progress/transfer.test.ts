import { beforeEach, expect, it, vi } from "vitest";
import { newProgress } from "./model";
import { parseProgress } from "./transfer";
import {
  clearProgress,
  loadProgress,
  previousProgress,
  replaceProgress,
  saveProgress,
} from "./storage";
const current = newProgress();
const next = {
  ...newProgress(),
  campaigns: {
    "operation-cesar": {
      lastMissionId: "oc-01",
      missions: {
        "oc-01": { notes: "ligne 2", draft: "HE", hintsRevealed: 1 },
      },
    },
  },
};
beforeEach(() => {
  localStorage.clear();
  saveProgress(current);
});
it("conserve les brouillons et permet de revenir à la copie précédente", () => {
  expect(parseProgress(JSON.stringify(next))).toEqual(next);
  replaceProgress(current, next);
  expect(loadProgress()).toEqual(next);
  expect(previousProgress()).toEqual(current);
  replaceProgress(next, current);
  expect(loadProgress()).toEqual(current);
  clearProgress();
  expect(previousProgress()).toBeNull();
});
it.each([
  "{",
  JSON.stringify({ ...next, schema: 2 }),
  JSON.stringify({ ...next, campaigns: { unknown: { missions: {} } } }),
  JSON.stringify(next).replace('"HE"', "123"),
  JSON.stringify(next).replace('"hintsRevealed":1', '"hintsRevealed":100'),
])("refuse un fichier incompatible", (text) =>
  expect(() => parseProgress(text)).toThrow(),
);
it("ne remplace pas une progression modifiée ailleurs", () => {
  saveProgress(next);
  expect(() => replaceProgress(current, newProgress())).toThrow();
  expect(loadProgress()).toEqual(next);
});
it("conserve la partie si la copie de secours échoue", () => {
  const mock = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementationOnce(() => {
      throw Error("quota");
    });
  try {
    expect(() => replaceProgress(current, next)).toThrow();
    expect(loadProgress()).toEqual(current);
  } finally {
    mock.mockRestore();
  }
});
