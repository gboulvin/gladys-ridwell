import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';
import { normalizeConfig } from '../src/config.js';
import { NEXT_PICKUP_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { fakeClientFactory, fixedNow } from './helpers.js';

const widget = WIDGETS[NEXT_PICKUP_WIDGET];

async function ready(configured = true) {
  const gladys = createFakeGladys();
  const createClient = fakeClientFactory();
  const service = createService({ gladys, createClient, now: fixedNow('2026-12-15') });
  service.configure(
    configured ? normalizeConfig({ email: 'a@b.c', password: 'pw' }) : normalizeConfig(),
  );
  await service.refresh();
  return { gladys, service, createClient };
}

test('the next_pickup content is valid and shows the next pickup', async () => {
  const { service } = await ready();
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].value, '2026-12-20');
  assert.equal(status.items[1].value, '5');
  assert.ok(content.components.some((c) => c.type === 'text' && c.text.includes('Batteries')));
});

test('not configured: the widget says what to do', async () => {
  const { service } = await ready(false);
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components[0].text.en.includes('Ridwell'));
});

test('the skip button opts out, then the widget offers to opt in again', async () => {
  const { service, createClient } = await ready();
  const message = await widget.action(service, { actionKey: 'skip', params: {} });
  assert.ok(message.en);
  assert.ok(createClient.calls.includes('setPickupState:p1:skipped'));
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  const keys = content.components.filter((c) => c.type === 'button').map((c) => c.action.key);
  assert.ok(keys.includes('opt_in'));
});

test('the refresh button re-reads Ridwell, an unknown action throws', async () => {
  const { service, createClient } = await ready();
  await widget.action(service, { actionKey: 'refresh', params: {} });
  assert.equal(createClient.calls.filter((c) => c === 'getAccounts').length, 2);
  await assert.rejects(widget.action(service, { actionKey: 'nope', params: {} }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
});
