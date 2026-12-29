import { it, expect } from "vitest";
import { interpolate, timeline } from "@jc/cinematic-engine";
import { identity, paper } from "./film";
it("raccords continus, temps final et saut", () => {
  const t = timeline(paper(true).scenes);
  expect(t.duration).toBe(20);
  expect([0, 3.6, 8, 12, 16, 20].map((n) => t.at(n).start)).toEqual([
    0, 3.6, 8, 12, 16, 16,
  ]);
  expect(() => timeline([])).toThrow();
  expect(() => timeline([{ seconds: -1, name: "", layers: [] }])).toThrow();
});
it("résout les six valeurs et garde le texte utilisateur littéral", () => {
  expect(
    interpolate(
      "{{agent.codename}} {{agent.rank}} {{agent.avatar}} {{agent.serialNumber}} {{mission.title}} {{campaign.title}}",
      identity("A$1", "C", "M"),
    ),
  ).toBe("A$1 Recrue ◈ — M C");
  expect(interpolate("{{agent.codename}}", identity(""))).toBe("INVITÉ");
});
