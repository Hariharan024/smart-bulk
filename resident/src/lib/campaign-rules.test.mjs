/**
 * Focused tests for the resident bulk-campaign action rules.
 *
 * Run with:  node --test src/lib/campaign-rules.test.mjs
 *
 * Node 24 strips the TypeScript types in campaign-rules.ts, so no build
 * step or test framework is required.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ACTIONABLE_CAMPAIGN_STATUSES,
  isCampaignJoinable,
  isCampaignLeaveable,
  isDeadlinePassed,
} from './campaign-rules.ts';

const NOW = Date.parse('2026-06-15T10:00:00.000Z');
const FUTURE = '2026-06-20T10:00:00.000Z';
const PAST = '2026-06-10T10:00:00.000Z';

function campaign(status, deadline = FUTURE) {
  return { status, deadline };
}

test('only OPEN and QUORUM_REACHED are actionable statuses', () => {
  assert.deepEqual([...ACTIONABLE_CAMPAIGN_STATUSES], ['OPEN', 'QUORUM_REACHED']);
});

test('isDeadlinePassed treats past, equal and invalid deadlines as passed', () => {
  assert.equal(isDeadlinePassed(FUTURE, NOW), false);
  assert.equal(isDeadlinePassed(PAST, NOW), true);
  assert.equal(isDeadlinePassed('2026-06-15T10:00:00.000Z', NOW), true);
  assert.equal(isDeadlinePassed('not-a-date', NOW), true);
});

test('OPEN and QUORUM_REACHED pools are joinable before the deadline', () => {
  assert.equal(isCampaignJoinable(campaign('OPEN'), NOW), true);
  assert.equal(isCampaignJoinable(campaign('QUORUM_REACHED'), NOW), true);
});

test('non-actionable statuses can never be joined', () => {
  for (const status of ['ORDERED', 'CLOSED', 'CANCELLED', 'DRAFT']) {
    assert.equal(isCampaignJoinable(campaign(status), NOW), false, status);
  }
});

test('OPEN pools past their deadline are not joinable', () => {
  assert.equal(isCampaignJoinable(campaign('OPEN', PAST), NOW), false);
  assert.equal(isCampaignJoinable(campaign('QUORUM_REACHED', PAST), NOW), false);
  assert.equal(isCampaignJoinable(campaign('OPEN', 'not-a-date'), NOW), false);
});

test('leaving is blocked only for ORDERED and CLOSED campaigns', () => {
  assert.equal(isCampaignLeaveable(campaign('OPEN')), true);
  assert.equal(isCampaignLeaveable(campaign('QUORUM_REACHED')), true);
  assert.equal(isCampaignLeaveable(campaign('CANCELLED')), true);
  assert.equal(isCampaignLeaveable(campaign('DRAFT')), true);
  assert.equal(isCampaignLeaveable(campaign('ORDERED')), false);
  assert.equal(isCampaignLeaveable(campaign('CLOSED')), false);
});
