// -----------------------------------------------------------------------------
// Device type: RIDWELL ACCOUNT (one device per account with an active
// subscription). The external id is built from the Ridwell account id, the
// stable identifier the platform gives: never from the address (it changes).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'ridwell-account';

// Feature keys: forever, Gladys keys history and dashboards on them.
export const FEATURE = {
  DAYS_UNTIL: 'days-until-next-pickup',
  NEXT_DATE: 'next-pickup-date',
  CATEGORIES: 'next-pickup-categories',
  STATE: 'next-pickup-state',
};

export function deviceExternalId(gladys, accountId) {
  return gladys.externalIds(DEVICE_TYPE, accountId).device;
}

export function featureExternalId(gladys, accountId, key) {
  return gladys.externalIds(DEVICE_TYPE, accountId).feature(key);
}

const textFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEXT,
  type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
});

export function buildDevice(gladys, account) {
  const ids = gladys.externalIds(DEVICE_TYPE, account.id);
  return {
    name: `Ridwell${account.address ? ` - ${account.address}` : ''}`,
    external_id: ids.device,
    // Gladys polls at most once a minute; the user's own interval is applied
    // by the service, which skips the polls in between.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Days until next pickup',
        external_id: ids.feature(FEATURE.DAYS_UNTIL),
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        unit: DEVICE_FEATURE_UNITS.DAYS,
        min: 0,
        max: 366,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      textFeature(ids, FEATURE.NEXT_DATE, 'Next pickup date'),
      textFeature(ids, FEATURE.CATEGORIES, 'Next pickup categories'),
      textFeature(ids, FEATURE.STATE, 'Next pickup status'),
    ],
  };
}
