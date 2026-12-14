/**
 * Campaign status transition policy.
 *
 * Kept dependency-free so the rules can be unit-tested without a database.
 *
 * Business rules:
 * - ORDERED is only reachable by selecting a supplier quotation (which creates
 *   the bulk orders in a transaction). It is terminal and can never be reopened.
 * - CANCELLED is terminal.
 * - OPEN <-> QUORUM_REACHED is managed by pooled demand (resident joins/leaves),
 *   never by an administrator.
 * - A DRAFT or CLOSED campaign can be opened, but the routes additionally
 *   require a future deadline and an available product/community.
 */

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "OPEN",
  "QUORUM_REACHED",
  "ORDERED",
  "CLOSED",
  "CANCELLED",
];

export const CAMPAIGN_TRANSITIONS = Object.freeze({
  DRAFT: Object.freeze(["OPEN", "CANCELLED"]),
  OPEN: Object.freeze(["CLOSED", "CANCELLED"]),
  QUORUM_REACHED: Object.freeze(["CLOSED", "CANCELLED"]),
  CLOSED: Object.freeze(["OPEN", "CANCELLED"]),
  ORDERED: Object.freeze([]),
  CANCELLED: Object.freeze([]),
});

/** Same-status PATCHes are treated as no-ops so callers can send full payloads. */
export function canTransitionCampaign(from, to) {
  if (from === to) return true;
  return (CAMPAIGN_TRANSITIONS[from] || []).includes(to);
}

export function campaignTransitionLabel(status) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Human-readable reason used when a PATCH tries an invalid transition. */
export function campaignTransitionMessage(from, to) {
  if (to === "ORDERED") {
    return "Ordered status is set only by selecting a supplier quotation. It cannot be applied manually.";
  }
  if (from === "ORDERED") {
    return "This campaign is already ordered. Ordered campaigns are final and cannot be reopened.";
  }
  if (from === "CANCELLED") {
    return "This campaign was cancelled and cannot be reopened.";
  }
  if (to === "QUORUM_REACHED" || (from === "QUORUM_REACHED" && to === "OPEN")) {
    return "Quorum status is managed automatically from pooled demand.";
  }
  return `A ${campaignTransitionLabel(from)} campaign cannot move to ${campaignTransitionLabel(to)}.`;
}
