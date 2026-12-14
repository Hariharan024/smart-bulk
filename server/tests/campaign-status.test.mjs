import assert from "node:assert/strict";
import test from "node:test";

import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TRANSITIONS,
  campaignTransitionMessage,
  canTransitionCampaign,
} from "../src/lib/campaign-status.js";

const ALL = CAMPAIGN_STATUSES;

test("every campaign status has an explicit transition entry", () => {
  assert.deepEqual(Object.keys(CAMPAIGN_TRANSITIONS).sort(), [...ALL].sort());
  for (const status of ALL) {
    assert.ok(Array.isArray(CAMPAIGN_TRANSITIONS[status]), `${status} should have a list`);
  }
});

test("same-status updates are allowed as no-ops", () => {
  for (const status of ALL) {
    assert.equal(canTransitionCampaign(status, status), true, status);
  }
});

test("draft publishing and cancellation are allowed", () => {
  assert.equal(canTransitionCampaign("DRAFT", "OPEN"), true);
  assert.equal(canTransitionCampaign("DRAFT", "CANCELLED"), true);
  assert.equal(canTransitionCampaign("DRAFT", "ORDERED"), false);
  assert.equal(canTransitionCampaign("DRAFT", "CLOSED"), false);
  assert.equal(canTransitionCampaign("DRAFT", "QUORUM_REACHED"), false);
});

test("open and quorum campaigns can only close or cancel", () => {
  assert.equal(canTransitionCampaign("OPEN", "CLOSED"), true);
  assert.equal(canTransitionCampaign("OPEN", "CANCELLED"), true);
  for (const target of ["DRAFT", "QUORUM_REACHED", "ORDERED"]) {
    assert.equal(canTransitionCampaign("OPEN", target), false, target);
  }

  assert.equal(canTransitionCampaign("QUORUM_REACHED", "CLOSED"), true);
  assert.equal(canTransitionCampaign("QUORUM_REACHED", "CANCELLED"), true);
  for (const target of ["DRAFT", "OPEN", "ORDERED"]) {
    assert.equal(canTransitionCampaign("QUORUM_REACHED", target), false, target);
  }
});

test("closed campaigns can reopen or cancel but never order directly", () => {
  assert.equal(canTransitionCampaign("CLOSED", "OPEN"), true);
  assert.equal(canTransitionCampaign("CLOSED", "CANCELLED"), true);
  assert.equal(canTransitionCampaign("CLOSED", "ORDERED"), false);
  assert.equal(canTransitionCampaign("CLOSED", "DRAFT"), false);
  assert.equal(canTransitionCampaign("CLOSED", "QUORUM_REACHED"), false);
});

test("ordered campaigns are terminal", () => {
  assert.deepEqual(CAMPAIGN_TRANSITIONS.ORDERED, []);
  for (const target of ALL) {
    if (target === "ORDERED") continue;
    assert.equal(canTransitionCampaign("ORDERED", target), false, target);
  }
});

test("cancelled campaigns are terminal", () => {
  assert.deepEqual(CAMPAIGN_TRANSITIONS.CANCELLED, []);
  for (const target of ALL) {
    if (target === "CANCELLED") continue;
    assert.equal(canTransitionCampaign("CANCELLED", target), false, target);
  }
});

test("no transition can target ORDERED except quotation selection", () => {
  for (const [from, targets] of Object.entries(CAMPAIGN_TRANSITIONS)) {
    if (from === "ORDERED") continue;
    assert.equal(targets.includes("ORDERED"), false, `${from} -> ORDERED`);
  }
});

test("transition messages explain manual ordering and terminal states", () => {
  assert.match(campaignTransitionMessage("OPEN", "ORDERED"), /quotation/i);
  assert.match(campaignTransitionMessage("ORDERED", "OPEN"), /final|cannot be reopened/i);
  assert.match(campaignTransitionMessage("CANCELLED", "OPEN"), /cancelled/i);
  assert.match(campaignTransitionMessage("OPEN", "QUORUM_REACHED"), /automatically/i);
  assert.match(campaignTransitionMessage("OPEN", "DRAFT"), /cannot move/i);
});
