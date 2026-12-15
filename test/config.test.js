import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies defaults and trims the email', () => {
  assert.deepEqual(normalizeConfig(), { email: '', password: '', poll_frequency: 3600 });
  const config = normalizeConfig({ email: ' a@b.c ', password: 'pw', poll_frequency: '600' });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.poll_frequency, 600);
});

test('poll_frequency stays within the manifest bounds', () => {
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 10 ** 9 }).poll_frequency, 86400);
  assert.equal(
    normalizeConfig({ poll_frequency: 'abc' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});
