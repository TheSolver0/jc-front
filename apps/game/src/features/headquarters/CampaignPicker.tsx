import { useGame } from "../../app/GameProvider";
import { CAMPAIGNS } from "../../game/content";
export function CampaignPicker() {
  const { settings, updateSettings } = useGame();
  return (
    <label className="campaign-picker label label--cyan">
      {settings.language === "en" ? "Campaign" : "Campagne"}{" "}
      <select
        className="field"
        aria-label={settings.language === "en" ? "Campaign" : "Campagne"}
        value={settings.campaignId}
        onChange={(e) => updateSettings({ campaignId: e.target.value })}
      >
        {CAMPAIGNS.map((c) => (
          <option key={c.id} value={c.id}>
            {settings.language === "en"
              ? c.id === "operation-cesar"
                ? "Operation Caesar"
                : "Night Signal"
              : c.title}
          </option>
        ))}
      </select>
    </label>
  );
}
