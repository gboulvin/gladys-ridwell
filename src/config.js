// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST mirror the manifest `default` values.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Seconds between two reads of the Ridwell cloud. Pickups are scheduled days
  // ahead: an hour is plenty, and it spares Ridwell's servers.
  poll_frequency: 3600,
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    password: typeof raw.password === 'string' ? raw.password : '',
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(86400, Math.max(300, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
