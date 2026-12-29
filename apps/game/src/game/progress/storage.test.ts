import { beforeEach, it, expect } from "vitest";
import { loadProgress, loadSettings, saveProgress } from "./storage";
beforeEach(() => localStorage.clear());
it("conserve la progression et les préférences du témoin", () => {
  const p = {
    schema: 1,
    agent: { codename: "RECRUE-4636", enlistedAt: "2026-12-29T20:42:21.803Z" },
    campaigns: {
      "operation-cesar": {
        missions: {
          "oc-01": { draft: "HE", notes: "train", hintsRevealed: 1 },
        },
      },
    },
  };
  localStorage.setItem("jc.progress.v1", JSON.stringify(p));
  localStorage.setItem("jc.settings.v1", '{"introSeen":true,"sound":false}');
  expect(loadProgress()).toEqual(p);
  expect(loadSettings()).toMatchObject({
    sound: false,
    introSeen: true,
    music: 0.65,
  });
});
it.each(["bad", '{"schema":2}', '{"schema":1,"agent":{},"campaigns":{}}'])(
  "ne remplace pas %s",
  (raw) => {
    localStorage.setItem("jc.progress.v1", raw);
    expect(saveProgress(loadProgress())).toBe(false);
    expect(localStorage.getItem("jc.progress.v1")).toBe(raw);
  },
);
