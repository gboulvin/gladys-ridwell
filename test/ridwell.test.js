import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRidwellClient,
  parsePickup,
  titleCase,
  userIdFromToken,
  RidwellAuthError,
} from '../src/ridwell.js';

const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test('titleCase and parsePickup normalise categories and states', () => {
  assert.equal(titleCase('latex paint'), 'Latex Paint');
  assert.equal(titleCase('rewearable clothes & shoes'), 'Rewearable Clothes & Shoes');
  const p = parsePickup({
    id: 7,
    state: 'weird',
    pickupOn: '2026-12-20',
    pickupProductSelections: [
      { pickupOfferPickupProduct: { pickupOffer: { category: { name: 'BATTERIES' } } } },
      { pickupOfferPickupProduct: { pickupOffer: { category: { name: 'Batteries' } } } },
    ],
  });
  assert.deepEqual(p, { id: '7', date: '2026-12-20', state: 'unknown', categories: ['Batteries'] });
});

test('userIdFromToken reads the ridwell/userId claim', () => {
  assert.equal(userIdFromToken(jwt({ 'ridwell/userId': 'u1' })), 'u1');
  assert.equal(userIdFromToken('garbage'), null);
});

test('getAccounts logs in, then lists the active accounts', async () => {
  const requests = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    requests.push({ body, auth: init.headers.Authorization });
    if (body.operationName === 'createAuthentication') {
      return json({
        data: { createAuthentication: { authenticationToken: jwt({ 'ridwell/userId': 'u1' }) } },
      });
    }
    return json({
      data: {
        user: {
          accounts: [
            {
              id: 'a1',
              address: { street1: '1 Main', city: 'Seattle' },
              activeSubscription: { id: 's1', state: 'active' },
            },
            { id: 'a2', address: {}, activeSubscription: { id: 's2', state: 'canceled' } },
          ],
        },
      },
    });
  };
  const client = createRidwellClient({ email: 'a@b.c', password: 'pw', fetchImpl });
  const accounts = await client.getAccounts();
  assert.deepEqual(accounts, [{ id: 'a1', subscriptionId: 's1', address: '1 Main, Seattle' }]);
  assert.equal(requests[0].auth, undefined, 'login is sent without a token');
  assert.match(requests[1].auth, /^Bearer h\./);
  assert.deepEqual(requests[1].body.variables, { id: 'u1' });
});

test('an expired token logs in again, once', async () => {
  let logins = 0;
  let pickupCalls = 0;
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.operationName === 'createAuthentication') {
      logins += 1;
      return json({
        data: { createAuthentication: { authenticationToken: jwt({ 'ridwell/userId': 'u1' }) } },
      });
    }
    pickupCalls += 1;
    if (pickupCalls === 1) {
      return json({ errors: [{ message: 'Token expired' }] });
    }
    return json({
      data: {
        upcomingSubscriptionPickups: [
          { id: 'p2', state: 'scheduled', pickupOn: '2026-12-27' },
          { id: 'p1', state: 'skipped', pickupOn: '2026-12-20' },
        ],
      },
    });
  };
  const client = createRidwellClient({ email: 'a@b.c', password: 'pw', fetchImpl });
  const pickups = await client.getPickups('s1');
  assert.equal(logins, 2);
  assert.deepEqual(
    pickups.map((p) => p.id),
    ['p1', 'p2'],
    'sorted by date',
  );
});

test('bad credentials raise RidwellAuthError, and no secret leaks into the message', async () => {
  const fetchImpl = async () => json({ errors: [{ message: 'Invalid credentials' }] });
  const client = createRidwellClient({ email: 'a@b.c', password: 'hunter2', fetchImpl });
  await assert.rejects(client.authenticate(), (err) => {
    assert.ok(err instanceof RidwellAuthError);
    assert.ok(!err.message.includes('hunter2'));
    return true;
  });
});

test('network failures raise a RidwellError', async () => {
  const fetchImpl = async () => {
    throw new Error('offline');
  };
  const client = createRidwellClient({ email: 'a@b.c', password: 'pw', fetchImpl });
  await assert.rejects(client.authenticate(), /unreachable|Invalid/);
});
