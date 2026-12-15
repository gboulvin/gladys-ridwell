// Manifest `actions`: buttons of the Configuration screen, by manifest key.

import { createLogger } from '@gladysassistant/integration-sdk';
import { connectionFailed, connectionOk } from './i18n.js';

const logger = createLogger({ name: 'actions' });

export const ACTIONS = {
  async test_connection(service) {
    try {
      return connectionOk(await service.testConnection());
    } catch (err) {
      // The message never carries the password.
      logger.error(`test_connection failed: ${err.message}`);
      return connectionFailed();
    }
  },
};
