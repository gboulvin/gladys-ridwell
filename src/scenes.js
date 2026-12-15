// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key and
// registered by index.js with `gladys.onSceneAction`. The triggers are fired by
// the service (src/service.js) when it reads new pickups.
//
// Never fire a scene event as a consequence of an action received here: a
// scene bound to that event would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { PICKUP_STATES } from './ridwell.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Opt in to the next pickup of an account.
  async opt_in_next_pickup(service, { fields }) {
    logger.info('Scene action opt_in_next_pickup');
    return service.setNextPickupState(fields.device, PICKUP_STATES.SCHEDULED);
  },

  // Skip the next pickup of an account.
  async opt_out_next_pickup(service, { fields }) {
    logger.info('Scene action opt_out_next_pickup');
    return service.setNextPickupState(fields.device, PICKUP_STATES.SKIPPED);
  },

  // Re-read the cloud now. The outputs are the declared scalars.
  async refresh_pickups(service) {
    logger.info('Scene action refresh_pickups');
    await service.refresh({ force: true });
    return { accounts: service.snapshot().length };
  },
};
