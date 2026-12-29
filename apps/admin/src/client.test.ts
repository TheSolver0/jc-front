import { it, expect, vi } from "vitest";
import { campaign } from "@jc/api-client";
it("rejette une réponse partielle", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ id: "a" }));
  await expect(campaign("/api/v1", "a")).rejects.toThrow("invalide");
  vi.unstubAllGlobals();
});
