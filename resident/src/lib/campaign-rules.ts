/**
 * Bulk campaign action rules used by the resident app.
 *
 * These mirror the server guards in `server/src/routes/campaigns.js`:
 * - joining/updating is only allowed for OPEN or QUORUM_REACHED campaigns
 *   whose deadline has not passed;
 * - leaving is only blocked for ORDERED and CLOSED campaigns.
 *
 * Keep this module dependency-free so the rules can be unit-tested in
 * isolation without the React Native runtime.
 */

export const ACTIONABLE_CAMPAIGN_STATUSES = ['OPEN', 'QUORUM_REACHED'] as const;

export type CampaignRuleInput = {
  status: string;
  deadline: string | Date;
};

/** An invalid or missing deadline is treated as passed so no action is offered. */
export function isDeadlinePassed(
  deadline: string | Date,
  now: number = Date.now()
): boolean {
  const time = new Date(deadline).getTime();
  if (!Number.isFinite(time)) return true;
  return time <= now;
}

export function isCampaignJoinable(
  campaign: CampaignRuleInput,
  now: number = Date.now()
): boolean {
  return (
    (ACTIONABLE_CAMPAIGN_STATUSES as readonly string[]).includes(campaign.status) &&
    !isDeadlinePassed(campaign.deadline, now)
  );
}

export function isCampaignLeaveable(campaign: Pick<CampaignRuleInput, 'status'>): boolean {
  return campaign.status !== 'ORDERED' && campaign.status !== 'CLOSED';
}
