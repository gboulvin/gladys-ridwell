// -----------------------------------------------------------------------------
// Ridwell service: owns the cloud client and the last known pickups, publishes
// the device states, fires the scene triggers and runs the opt-in/out
// commands. index.js, the scene actions and the widget all go through it.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createRidwellClient, PICKUP_STATES, RidwellAuthError } from './ridwell.js';
import { buildDevice, deviceExternalId, featureExternalId, FEATURE } from './devices/account.js';

const logger = createLogger({ name: 'ridwell' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const NEW_PICKUP_TRIGGER = 'new_pickup';
export const PICKUP_TOMORROW_TRIGGER = 'pickup_tomorrow';
export const SCENE_TRIGGER_KEYS = [NEW_PICKUP_TRIGGER, PICKUP_TOMORROW_TRIGGER];

// A poll due within the next half-minute runs now (Gladys' ticks drift).
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

const MS_PER_DAY = 86_400_000;

/** Local calendar date as YYYY-MM-DD. */
export function todayString(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function daysBetween(fromDate, toDate) {
  return Math.round(
    (Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) / MS_PER_DAY,
  );
}

/** First pickup happening today or later, or null. */
export function findNextPickup(pickups, today) {
  return pickups.find((p) => p.date >= today) ?? null;
}

export function createService({
  gladys,
  createClient = createRidwellClient,
  now = () => new Date(),
}) {
  let client = null;
  let credentialsKey = '';
  let config = { email: '', password: '', poll_frequency: 3600 };
  let lastRefresh = null;
  let baselined = false;
  // external_id of the device -> { account, pickups, next }
  let accounts = new Map();
  const seenPickups = new Set();
  const notifiedTomorrow = new Set();
  let listener = () => {};

  function ensureClient() {
    const key = `${config.email}\n${config.password}`;
    if (!client || key !== credentialsKey) {
      client = createClient({ email: config.email, password: config.password });
      credentialsKey = key;
    }
    return client;
  }

  async function publishStates(entry) {
    const { account, next } = entry;
    const today = todayString(now());
    const text = (key, value) => ({
      device_feature_external_id: featureExternalId(gladys, account.id, key),
      text: value,
    });
    const states = [
      text(FEATURE.NEXT_DATE, next ? next.date : 'none'),
      text(FEATURE.CATEGORIES, next ? next.categories.join(', ') || 'none' : 'none'),
      text(FEATURE.STATE, next ? next.state : 'none'),
    ];
    if (next) {
      states.push({
        device_feature_external_id: featureExternalId(gladys, account.id, FEATURE.DAYS_UNTIL),
        state: daysBetween(today, next.date),
      });
    }
    await gladys.publishStates(states);
  }

  async function fireTriggers(entry) {
    const { account, next } = entry;
    if (!next) {
      return;
    }
    const days = daysBetween(todayString(now()), next.date);
    const data = {
      device: deviceExternalId(gladys, account.id),
      date: next.date,
      days_until: days,
      categories: next.categories.join(', '),
      state: next.state,
    };
    if (baselined && !seenPickups.has(next.id)) {
      await gladys.publishSceneEvent(NEW_PICKUP_TRIGGER, data);
    }
    if (days === 1 && !notifiedTomorrow.has(next.id)) {
      notifiedTomorrow.add(next.id);
      await gladys.publishSceneEvent(PICKUP_TOMORROW_TRIGGER, data);
    }
  }

  async function loadAccount(api, account) {
    const pickups = await api.getPickups(account.subscriptionId);
    return { account, pickups, next: findNextPickup(pickups, todayString(now())) };
  }

  const service = {
    configure(newConfig) {
      config = newConfig;
      lastRefresh = null;
    },

    isConfigured() {
      return Boolean(config.email && config.password);
    },

    onChange(fn) {
      listener = fn;
    },

    /** Devices to offer in the Discovery tab (one per active account). */
    async discoverDevices() {
      if (!service.isConfigured()) {
        return [];
      }
      const list = await ensureClient().getAccounts();
      return list.map((account) => buildDevice(gladys, account));
    },

    /**
     * Read the cloud and publish. Resolves `false` when not due yet (unless
     * `force`), `true` once read. Errors are thrown to the caller.
     */
    async refresh({ force = false } = {}) {
      if (!service.isConfigured()) {
        return false;
      }
      const at = now().getTime();
      if (
        !force &&
        lastRefresh !== null &&
        at - lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      const api = ensureClient();
      const list = await api.getAccounts();
      const next = new Map();
      for (const account of list) {
        next.set(deviceExternalId(gladys, account.id), await loadAccount(api, account));
      }
      accounts = next;
      lastRefresh = at;
      for (const entry of accounts.values()) {
        await publishStates(entry);
        await fireTriggers(entry);
      }
      // Everything read now counts as known: only later arrivals are "new".
      for (const entry of accounts.values()) {
        for (const pickup of entry.pickups) {
          seenPickups.add(pickup.id);
        }
      }
      baselined = true;
      listener();
      return true;
    },

    /** Snapshot for the widget and the actions: array of `{ deviceId, ... }`. */
    snapshot() {
      return [...accounts.entries()].map(([deviceId, entry]) => ({
        deviceId,
        address: entry.account.address,
        next: entry.next,
        days: entry.next ? daysBetween(todayString(now()), entry.next.date) : null,
      }));
    },

    /** Opt in (`scheduled`) or out (`skipped`) of the next pickup of a device. */
    async setNextPickupState(deviceId, state) {
      const entry =
        accounts.get(deviceId) ?? (await service.refresh({ force: true }), accounts.get(deviceId));
      if (!entry) {
        throw new Error(`Unknown Ridwell account: ${deviceId}`);
      }
      if (!entry.next) {
        return { state: 'none', date: '' };
      }
      const newState = await ensureClient().setPickupState(entry.next.id, state);
      entry.next.state = newState;
      await publishStates(entry);
      listener();
      return { state: newState, date: entry.next.date };
    },

    /** Check the credentials: resolves the number of accounts found. */
    async testConnection() {
      if (!service.isConfigured()) {
        throw new RidwellAuthError('Email and password are required');
      }
      client = null;
      const list = await ensureClient().getAccounts();
      return list.length;
    },
  };

  logger.debug('Ridwell service ready');
  return service;
}

export { PICKUP_STATES };
