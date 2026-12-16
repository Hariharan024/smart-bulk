/**
 * Focused tests for the resident profile form rules.
 *
 * Run with:  node --test src/lib/profile-validation.test.mjs
 *
 * These mirror the backend profileSchema and PIN rules without needing the
 * React Native runtime or a database.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  hasProfileErrors,
  isSamePin,
  pinProblem,
  profileAddressProblem,
  profileNameProblem,
  profilePhoneProblem,
  toProfilePayload,
  validatePersonalDetails,
} from './profile-validation.ts';

test('name must be between 2 and 80 characters after trimming', () => {
  assert.match(profileNameProblem(' ') ?? '', /full name/i);
  assert.match(profileNameProblem('A') ?? '', /full name/i);
  assert.equal(profileNameProblem('  Priya Raman  '), null);
  assert.match(profileNameProblem('x'.repeat(81)) ?? '', /80/);
  assert.equal(profileNameProblem('x'.repeat(80)), null);
});

test('phone is optional and mirrors the server character rule', () => {
  assert.equal(profilePhoneProblem(''), null);
  assert.equal(profilePhoneProblem('   '), null);
  assert.equal(profilePhoneProblem('9876543210'), null);
  assert.equal(profilePhoneProblem('+91 98765 43210'), null);
  assert.equal(profilePhoneProblem('98765-43210'), null);
  assert.match(profilePhoneProblem('123') ?? '', /7/);
  assert.match(profilePhoneProblem('phone-number') ?? '', /digits/i);
  assert.match(profilePhoneProblem('1234567890123456') ?? '', /7/);
});

test('address is optional but capped at 240 characters', () => {
  assert.equal(profileAddressProblem(''), null);
  assert.equal(profileAddressProblem('x'.repeat(240)), null);
  assert.match(profileAddressProblem('x'.repeat(241)) ?? '', /240/);
});

test('validation reports each invalid field exactly once', () => {
  const errors = validatePersonalDetails({
    name: 'A',
    phone: 'bad phone',
    address: 'x'.repeat(241),
  });
  assert.equal(hasProfileErrors(errors), true);
  assert.deepEqual(Object.keys(errors).sort(), ['address', 'name', 'phone']);

  const valid = validatePersonalDetails({
    name: 'Priya Raman',
    phone: '',
    address: '',
  });
  assert.equal(hasProfileErrors(valid), false);
});

test('payload trims values and clears optional fields with null', () => {
  assert.deepEqual(
    toProfilePayload({
      name: '  Priya Raman ',
      phone: ' 9876543210 ',
      address: ' 12 Lake View Road ',
    }),
    { name: 'Priya Raman', phone: '9876543210', address: '12 Lake View Road' }
  );

  assert.deepEqual(
    toProfilePayload({ name: 'Priya Raman', phone: '  ', address: '' }),
    { name: 'Priya Raman', phone: null, address: null }
  );
});

test('PIN must be exactly six digits', () => {
  assert.match(pinProblem('') ?? '', /Enter/i);
  assert.match(pinProblem('12345') ?? '', /6 digits/i);
  assert.match(pinProblem('12345a') ?? '', /6 digits/i);
  assert.equal(pinProblem('600042'), null);
});

test('same-PIN detection ignores surrounding whitespace', () => {
  assert.equal(isSamePin('600001', ' 600001 '), true);
  assert.equal(isSamePin('600001', '600042'), false);
  assert.equal(isSamePin(null, '600042'), false);
});
