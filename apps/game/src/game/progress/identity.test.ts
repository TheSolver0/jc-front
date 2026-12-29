import { expect, it } from "vitest";
import { profile } from "./identity";
import { newProgress } from "./model";
import { parseProgress } from "./transfer";
import { DEFAULT_CAMPAIGN_ID, getCampaign } from "../content";

it("lit une identité V1 sans modifier son dossier", () => {
  const p = newProgress();
  const original = JSON.stringify(p);
  const card = profile(p);
  expect(card).toMatchObject({ avatar: "owl", rank: "Recrue", completed: 0 });
  expect(JSON.stringify(p)).toBe(original);
  p.agent.codename = "VEILLE";
  p.agent.avatar = "fox";
  const other = parseProgress(JSON.stringify(p));
  expect(profile(other)).toMatchObject({
    avatar: "fox",
    serialNumber: card.serialNumber,
  });
  expect(() =>
    parseProgress(JSON.stringify(p).replace('"fox"', '"constructor"')),
  ).toThrow();
});
it.each([
  [1, "Agent"],
  [5, "Analyste"],
  [10, "Spécialiste"],
  [15, "Chef de cellule"],
] as const)("calcule le grade après %i missions", (count, rank) => {
  const p = newProgress();
  const missions = Object.fromEntries(
    getCampaign(DEFAULT_CAMPAIGN_ID)
      .missions.slice(0, count)
      .map((m) => [
        m.id,
        { hintsRevealed: 0, completedAt: p.agent.enlistedAt },
      ]),
  );
  p.campaigns[DEFAULT_CAMPAIGN_ID] = { missions };
  expect(profile(p).rank).toBe(rank);
  expect(profile(p).completed).toBe(count);
  expect(Boolean(profile(p).next)).toBe(count < 15);
});
