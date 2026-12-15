// Shared test doubles: a fake Ridwell client, never the network.

import { PICKUP_STATES } from '../src/ridwell.js';

export const ACCOUNT = { id: 'acc-1', subscriptionId: 'sub-1', address: '12 Pine St, Portland' };

export function pickup(overrides = {}) {
  return {
    id: 'p1',
    date: '2026-12-20',
    state: PICKUP_STATES.SCHEDULED,
    categories: ['Batteries', 'Light Bulbs'],
    ...overrides,
  };
}

/** Fake client: `data.pickups` can be changed between two refreshes. */
export function fakeClientFactory(data = { accounts: [ACCOUNT], pickups: [pickup()] }) {
  const calls = [];
  const factory = () => ({
    async getAccounts() {
      calls.push('getAccounts');
      return data.accounts;
    },
    async getPickups(subscriptionId) {
      calls.push(`getPickups:${subscriptionId}`);
      return data.pickups.map((p) => ({ ...p }));
    },
    async setPickupState(id, state) {
      calls.push(`setPickupState:${id}:${state}`);
      return state;
    },
  });
  factory.calls = calls;
  factory.data = data;
  return factory;
}

export const fixedNow = (iso) => () => new Date(`${iso}T12:00:00`);
