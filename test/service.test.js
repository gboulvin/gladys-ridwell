import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService, daysBetween, findNextPickup, SCENE_TRIGGER_KEYS } from '../src/service.js';
import { buildDevice, deviceExternalId, FEATURE } from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { ACCOUNT, fakeClientFactory, fixedNow, pickup } from './helpers.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'pw', poll_frequency: 600 });

function setup({ data, today = '2026-12-15' } = {}) {
  const gladys = createFakeGladys();
  const createClient = fakeClientFactory(data);
  const service = createService({ gladys, createClient, now: fixedNow(today) });
  service.configure(config);
  return { gladys, service, createClient };
}

const textOf = (gladys, key) =>
  gladys.fake.states.filter((s) => s.device_feature_external_id.endsWith(key)).at(-1);

test('the discovery payload is accepted by Gladys, every feature carries its columns', async () => {
  const { gladys, service } = setup();
  await gladys.publishDiscoveredDevices(await service.discoverDevices());
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of buildDevice(gladys, ACCOUNT).features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id depends on the Ridwell account id only', () => {
  const gladys = createFakeGladys();
  const a = buildDevice(gladys, { ...ACCOUNT, address: 'old address' });
  const b = buildDevice(gladys, { ...ACCOUNT, address: 'new address' });
  assert.equal(a.external_id, b.external_id);
  assert.equal(a.external_id, deviceExternalId(gladys, ACCOUNT.id));
});

test('no credentials: nothing is discovered or read', async () => {
  const gladys = createFakeGladys();
  const service = createService({ gladys, createClient: fakeClientFactory() });
  assert.deepEqual(await service.discoverDevices(), []);
  assert.equal(await service.refresh(), false);
});

test('refresh publishes days, date, categories and status of the next pickup', async () => {
  const { gladys, service } = setup();
  assert.equal(await service.refresh(), true);
  assert.equal(textOf(gladys, FEATURE.DAYS_UNTIL).state, 5);
  assert.equal(textOf(gladys, FEATURE.NEXT_DATE).text, '2026-12-20');
  assert.equal(textOf(gladys, FEATURE.CATEGORIES).text, 'Batteries, Light Bulbs');
  assert.equal(textOf(gladys, FEATURE.STATE).text, 'scheduled');
});

test('the refresh interval is honoured, force bypasses it', async () => {
  const { service, createClient } = setup();
  await service.refresh();
  assert.equal(await service.refresh(), false);
  assert.equal(await service.refresh({ force: true }), true);
  assert.equal(createClient.calls.filter((c) => c === 'getAccounts').length, 2);
});

test('pickup_tomorrow fires once per pickup', async () => {
  const { gladys, service } = setup({
    today: '2026-12-19',
  });
  await service.refresh({ force: true });
  await service.refresh({ force: true });
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'pickup_tomorrow');
  assert.equal(events.length, 1);
  assert.equal(events[0].data.device, deviceExternalId(gladys, ACCOUNT.id));
  assert.equal(events[0].data.date, '2026-12-20');
  assert.equal(events[0].data.days_until, 1);
});

test('new_pickup stays silent on the first read, then fires for an unseen pickup', async () => {
  const { gladys, service, createClient } = setup();
  await service.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is the baseline');
  createClient.data.pickups = [pickup({ id: 'p0', date: '2026-12-17' }), pickup()];
  await service.refresh({ force: true });
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'new_pickup');
  assert.equal(events.length, 1);
  assert.equal(events[0].data.date, '2026-12-17');
});

test('fired events only carry primitives', async () => {
  const { gladys, service } = setup({ today: '2026-12-19' });
  await service.refresh({ force: true });
  for (const { data } of gladys.fake.sceneEvents) {
    for (const value of Object.values(data)) {
      assert.ok(value === null || typeof value !== 'object');
    }
  }
  assert.deepEqual(SCENE_TRIGGER_KEYS, ['new_pickup', 'pickup_tomorrow']);
});

test('setNextPickupState calls Ridwell and republishes the status', async () => {
  const { gladys, service, createClient } = setup();
  await service.refresh();
  const result = await service.setNextPickupState(deviceExternalId(gladys, ACCOUNT.id), 'skipped');
  assert.deepEqual(result, { state: 'skipped', date: '2026-12-20' });
  assert.ok(createClient.calls.includes('setPickupState:p1:skipped'));
  assert.equal(textOf(gladys, FEATURE.STATE).text, 'skipped');
});

test('without any upcoming pickup the states say none', async () => {
  const { gladys, service } = setup({ data: { accounts: [ACCOUNT], pickups: [] } });
  await service.refresh();
  assert.equal(textOf(gladys, FEATURE.NEXT_DATE).text, 'none');
  const result = await service.setNextPickupState(deviceExternalId(gladys, ACCOUNT.id), 'skipped');
  assert.deepEqual(result, { state: 'none', date: '' });
});

test('date helpers', () => {
  assert.equal(daysBetween('2026-12-15', '2027-01-01'), 17);
  const list = [pickup({ date: '2026-12-01' }), pickup({ id: 'x', date: '2026-12-20' })];
  assert.equal(findNextPickup(list, '2026-12-15').id, 'x');
  assert.equal(findNextPickup(list, '2027-01-01'), null);
});
