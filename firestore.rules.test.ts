import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));

test('firestore.rules enforces default deny, PII isolation, Master Gate, and blueprint synchronicity', () => {
  // 1. Rules version & global default-deny catch-all
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;'));

  // 2. PII isolation on /users/{userId}
  assert.ok(rules.includes('match /users/{userId}'));
  assert.ok(rules.includes('allow list: if false;'));

  // 3. Verified email gate on writes & path variable hardening
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('isValidId(userId)'));
  assert.ok(rules.includes('isValidId(subscriptionId)'));

  // 4. Master Gate & Owner isolation on /users/{userId}/subscriptions/{subscriptionId}
  assert.ok(rules.includes('exists(/databases/$(database)/documents/users/$(userId))'));
  assert.ok(rules.includes('resource.data.ownerId == request.auth.uid'));

  // 5. Strict key & timestamp enforcement matching blueprint properties
  for (const prop of blueprint.entities.Subscription.required) {
    assert.ok(rules.includes(`'${prop}'`), `Expected ${prop} enforced in firestore.rules`);
  }
  assert.ok(rules.includes('request.time'));
  assert.ok(rules.includes('isUpdatePlanDetailsAction()'));
  assert.ok(rules.includes('isCancelSubscriptionAction()'));
  assert.ok(rules.includes('isReactivateSubscriptionAction()'));
});
