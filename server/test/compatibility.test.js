import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOOD_GROUPS, compatibleDonors, isEligible } from '../src/compatibility.js';

test('O- can receive only O-', () => {
  assert.deepEqual(compatibleDonors('O-'), ['O-']);
});

test('AB+ can receive from every group', () => {
  assert.equal(compatibleDonors('AB+').length, BLOOD_GROUPS.length);
});

test('O- can donate to every group', () => {
  for (const g of BLOOD_GROUPS) assert.ok(compatibleDonors(g).includes('O-'));
});

test('unknown group matches nobody', () => {
  assert.deepEqual(compatibleDonors('X'), []);
});

test('donor must wait 90 days', () => {
  const now = new Date('2026-12-23');
  assert.equal(isEligible(null, now), true);
  assert.equal(isEligible('2026-11-01', now), false);
  assert.equal(isEligible('2026-09-01', now), true);
});
