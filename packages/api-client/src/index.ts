import type { CampaignSummary } from "@jc/contracts";
export async function campaign(
  base: string,
  id: string,
  signal?: AbortSignal,
): Promise<CampaignSummary> {
  const request = await fetch(
    base.replace(/\/$/, "") + "/campaigns/" + encodeURIComponent(id),
    { signal },
  );
  if (!request.ok) throw Error("Catalogue HTTP " + request.status);
  const item = await request.json();
  if (
    item?.id !== id ||
    typeof item.title !== "string" ||
    !Number.isSafeInteger(item.missionCount) ||
    item.missionCount < 1
  )
    throw Error("Réponse catalogue invalide");
  return item;
}
