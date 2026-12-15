// -----------------------------------------------------------------------------
// Ridwell cloud client (GraphQL API at api.ridwell.com, the one the Ridwell web
// app and Home Assistant's `aioridwell` library talk to).
//
// Flow: `createAuthentication` (email + password) returns a JWT, sent as a
// Bearer token afterwards; its `ridwell/userId` claim is the user id. The token
// expires: a request refused for that reason logs in again, once.
// The fetch implementation is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

export const API_URL = 'https://api.ridwell.com';

export const PICKUP_STATES = {
  INITIALIZED: 'initialized',
  NOTIFIED: 'notified',
  SCHEDULED: 'scheduled',
  SKIPPED: 'skipped',
  UNKNOWN: 'unknown',
};

const KNOWN_STATES = new Set(Object.values(PICKUP_STATES));

const QUERY_AUTH = `
mutation createAuthentication($input: CreateAuthenticationInput!) {
  createAuthentication(input: $input) { authenticationToken }
}`;

const QUERY_ACCOUNTS = `
query user($id: ID!) {
  user(id: $id) {
    accounts {
      id
      address { street1 city subdivision postalCode }
      activeSubscription { id state }
    }
  }
}`;

const QUERY_PICKUPS = `
query upcomingSubscriptionPickups($subscriptionId: ID!) {
  upcomingSubscriptionPickups(subscriptionId: $subscriptionId) {
    id
    state
    pickupOn
    pickupProductSelections {
      quantity
      pickupOfferPickupProduct { pickupOffer { category { name } } }
    }
  }
}`;

const QUERY_UPDATE_PICKUP = `
mutation updateSubscriptionPickup($input: UpdateSubscriptionPickupInput!) {
  updateSubscriptionPickup(input: $input) { subscriptionPickup { id state pickupOn } }
}`;

export class RidwellError extends Error {}
export class RidwellAuthError extends RidwellError {}

// "latex paint" -> "Latex Paint" (what the Home Assistant integration shows).
export function titleCase(text) {
  return String(text)
    .toLowerCase()
    .replace(/(^|[\s&(-])([a-z])/g, (_, sep, letter) => sep + letter.toUpperCase());
}

/** Read the user id out of the JWT, without verifying it (the API does). */
export function userIdFromToken(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return payload['ridwell/userId'] ?? null;
  } catch {
    return null;
  }
}

/** Turn a raw GraphQL pickup into `{ id, date, state, categories }`. */
export function parsePickup(raw) {
  const names = (raw.pickupProductSelections ?? [])
    .map((s) => s?.pickupOfferPickupProduct?.pickupOffer?.category?.name)
    .filter(Boolean)
    .map(titleCase);
  return {
    id: String(raw.id),
    date: String(raw.pickupOn),
    state: KNOWN_STATES.has(raw.state) ? raw.state : PICKUP_STATES.UNKNOWN,
    categories: [...new Set(names)],
  };
}

export function createRidwellClient({ email, password, fetchImpl = globalThis.fetch }) {
  let token = null;
  let userId = null;

  async function post(operationName, query, variables, withAuth) {
    const headers = { 'Content-Type': 'application/json' };
    if (withAuth && token) {
      headers.Authorization = `Bearer ${token}`;
    }
    let response;
    try {
      response = await fetchImpl(API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({ operationName, variables, query }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch (err) {
      throw new RidwellError(`Ridwell is unreachable: ${err.message}`);
    }
    const unauthorized = response.status === 401 || response.status === 403;
    let body = null;
    try {
      body = await response.json();
    } catch {
      // Not JSON: handled below from the status.
    }
    const message = body?.errors?.[0]?.message;
    if (
      unauthorized ||
      (message && /token|expired|unauthori[sz]ed|not authenticated/i.test(message))
    ) {
      throw new RidwellAuthError(message ?? `HTTP ${response.status}`);
    }
    if (!response.ok || message || !body?.data) {
      throw new RidwellError(message ?? `Ridwell answered HTTP ${response.status}`);
    }
    return body.data;
  }

  async function authenticate() {
    if (!email || !password) {
      throw new RidwellAuthError('Email and password are required');
    }
    token = null;
    let data;
    try {
      data = await post(
        'createAuthentication',
        QUERY_AUTH,
        { input: { emailOrPhone: email, password } },
        false,
      );
    } catch (err) {
      // On a login call any refusal means bad credentials.
      if (
        err instanceof RidwellAuthError ||
        /invalid|incorrect|password|credential/i.test(err.message)
      ) {
        throw new RidwellAuthError('Invalid email or password');
      }
      throw err;
    }
    token = data.createAuthentication?.authenticationToken;
    userId = token ? userIdFromToken(token) : null;
    if (!token || !userId) {
      throw new RidwellAuthError('Invalid email or password');
    }
  }

  // Authenticated request: log in lazily, and once more if the token expired.
  async function request(operationName, query, variables) {
    if (!token) {
      await authenticate();
    }
    try {
      return await post(operationName, query, variables, true);
    } catch (err) {
      if (!(err instanceof RidwellAuthError)) {
        throw err;
      }
      await authenticate();
      return post(operationName, query, variables, true);
    }
  }

  return {
    authenticate,

    /** Accounts with an active subscription: `{ id, subscriptionId, address }`. */
    async getAccounts() {
      if (!token) {
        await authenticate();
      }
      const data = await request('user', QUERY_ACCOUNTS, { id: userId });
      return (data.user?.accounts ?? [])
        .filter((a) => a.activeSubscription?.state === 'active')
        .map((a) => ({
          id: String(a.id),
          subscriptionId: String(a.activeSubscription.id),
          address: [a.address?.street1, a.address?.city].filter(Boolean).join(', '),
        }));
    },

    /** Upcoming pickups of a subscription, soonest first. */
    async getPickups(subscriptionId) {
      const data = await request('upcomingSubscriptionPickups', QUERY_PICKUPS, { subscriptionId });
      return (data.upcomingSubscriptionPickups ?? [])
        .map(parsePickup)
        .sort((a, b) => a.date.localeCompare(b.date));
    },

    /** Opt in (`scheduled`) or out (`skipped`) of a pickup. Resolves the new state. */
    async setPickupState(pickupId, state) {
      const data = await request('updateSubscriptionPickup', QUERY_UPDATE_PICKUP, {
        input: { subscriptionPickupId: pickupId, state },
      });
      const next = data.updateSubscriptionPickup?.subscriptionPickup?.state;
      return KNOWN_STATES.has(next) ? next : PICKUP_STATES.UNKNOWN;
    },
  };
}
