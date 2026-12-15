import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';
import { deviceExternalId } from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACCOUNT, fakeClientFactory, fixedNow } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

async function ready() {
  const gladys = createFakeGladys();
  const createClient = fakeClientFactory();
  const service = createService({ gladys, createClient, now: fixedNow('2026-12-15') });
  service.configure(normalizeConfig({ email: 'a@b.c', password: 'pw' }));
  await service.refresh();
  return { gladys, service, createClient };
}

const outputsDeclared = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('opt_out_next_pickup skips the pickup and returns the declared outputs', async () => {
  const { gladys, service, createClient } = await ready();
  const out = await SCENE_ACTIONS.opt_out_next_pickup(service, {
    fields: { device: deviceExternalId(gladys, ACCOUNT.id) },
  });
  assert.deepEqual(out, { state: 'skipped', date: '2026-12-20' });
  assert.ok(createClient.calls.includes('setPickupState:p1:skipped'));
  for (const key of Object.keys(out)) {
    assert.ok(outputsDeclared('opt_out_next_pickup').includes(key));
  }
});

test('opt_in_next_pickup schedules the pickup', async () => {
  const { gladys, service, createClient } = await ready();
  const out = await SCENE_ACTIONS.opt_in_next_pickup(service, {
    fields: { device: deviceExternalId(gladys, ACCOUNT.id) },
  });
  assert.equal(out.state, 'scheduled');
  assert.ok(createClient.calls.includes('setPickupState:p1:scheduled'));
});

test('refresh_pickups re-reads Ridwell now', async () => {
  const { service, createClient } = await ready();
  const out = await SCENE_ACTIONS.refresh_pickups(service);
  assert.deepEqual(out, { accounts: 1 });
  assert.equal(createClient.calls.filter((c) => c === 'getAccounts').length, 2);
  assert.ok(outputsDeclared('refresh_pickups').includes('accounts'));
});

test('an unknown account fails the action', async () => {
  const { service } = await ready();
  await assert.rejects(
    SCENE_ACTIONS.opt_in_next_pickup(service, { fields: { device: 'nope' } }),
    /Unknown Ridwell account/,
  );
});
