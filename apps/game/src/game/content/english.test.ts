import { expect, it } from "vitest";
import { CAMPAIGNS } from "./index";
import { englishCampaign } from "./english";
import { toMissionView, checkPlaintext } from "../engine/missionEngine";
it("translates both campaigns without changing ciphertext, keys or answers", () => {
  for (const campaign of CAMPAIGNS) {
    const en = englishCampaign(campaign);
    expect(en.missions).toHaveLength(campaign.missions.length);
    for (const [i, m] of campaign.missions.entries()) {
      const translated = en.missions[i];
      expect(translated.title).toBeTruthy();
      expect(toMissionView(en, translated).ciphertext).toBe(
        toMissionView(campaign, m).ciphertext,
      );
      expect(checkPlaintext(translated, m.plaintext)).toBe(true);
      expect(translated.algorithm).toEqual(m.algorithm);
    }
  }
});
