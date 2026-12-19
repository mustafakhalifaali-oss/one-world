'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validTransitionForActor, paymentLifecycleConflict } = require('../backend/routes/monetization');

test('buyer can cancel a pending order', () => {
  assert.equal(validTransitionForActor('pending', 'cancelled', 'buyer'), true);
});

test('buyer cannot confirm or fulfil an order', () => {
  assert.equal(validTransitionForActor('pending', 'confirmed', 'buyer'), false);
  assert.equal(validTransitionForActor('confirmed', 'fulfilled', 'buyer'), false);
});

test('business can confirm and fulfil in sequence', () => {
  assert.equal(validTransitionForActor('pending', 'confirmed', 'business'), true);
  assert.equal(validTransitionForActor('confirmed', 'fulfilled', 'business'), true);
});

test('business cannot fulfil an unconfirmed order', () => {
  assert.equal(validTransitionForActor('pending', 'fulfilled', 'business'), false);
});

test('unknown roles cannot change order status', () => {
  assert.equal(validTransitionForActor('pending', 'cancelled', 'admin'), false);
});

test('cancelled orders cannot be marked paid automatically', () => {
  const conflict = paymentLifecycleConflict(
    { status: 'cancelled', paymentStatus: 'not_paid' },
    'paid'
  );
  assert.match(conflict, /cancelled order/i);
});
