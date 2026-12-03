export const CAMPAIGN_DRAFTS_STORAGE_KEY = "vteki-marketing-campaign-drafts-v1";

export function loadCampaignDrafts() {
  const saved = localStorage.getItem(CAMPAIGN_DRAFTS_STORAGE_KEY);
  if (!saved) return [];

  const parsed = JSON.parse(saved);
  if (
    !Array.isArray(parsed) ||
    parsed.some(
      (campaign) =>
        !campaign ||
        typeof campaign.id !== "string" ||
        typeof campaign.name !== "string" ||
        typeof campaign.objective !== "string" ||
        typeof campaign.type !== "string" ||
        typeof campaign.status !== "string" ||
        !campaign.audience ||
        typeof campaign.audience !== "object" ||
        typeof campaign.audience.segment !== "string" ||
        !Array.isArray(campaign.channels) ||
        campaign.channels.some((channel) => typeof channel !== "string") ||
        typeof campaign.startDate !== "string" ||
        typeof campaign.endDate !== "string",
    )
  ) {
    throw new Error("Saved campaign demo data has an invalid format.");
  }

  return parsed;
}

export function saveCampaignDrafts(campaigns) {
  localStorage.setItem(
    CAMPAIGN_DRAFTS_STORAGE_KEY,
    JSON.stringify(campaigns),
  );
}
