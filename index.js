// -----------------------------------------------------------------------------
// Entry point of the Ridwell integration: SDK wiring only. Handlers are
// registered BEFORE connect(); the work lives in src/ (service, scenes,
// widgets). The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService } from './src/service.js';
import { ACTIONS } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService({ gladys });
service.configure(normalizeConfig());

// Open dashboards follow the data without waiting for the widget TTL.
service.onChange(() => refreshWidgets(gladys));

// Read the cloud and report the application-level status of the integration.
async function refreshAndReport({ force = false } = {}) {
  if (!service.isConfigured()) {
    await gladys.setConnectionStatus(false, {
      en: 'Enter your Ridwell email and password.',
      fr: 'Saisissez votre e-mail et mot de passe Ridwell.',
      de: 'Geben Sie Ihre Ridwell-E-Mail und Ihr Passwort ein.',
      es: 'Introduzca su correo y contraseña de Ridwell.',
    });
    return;
  }
  try {
    await service.refresh({ force });
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Ridwell refresh failed: ${err.message}`);
    await gladys.setConnectionStatus(false, {
      en: 'Could not read Ridwell: check the credentials and the logs.',
      fr: 'Lecture de Ridwell impossible : vérifiez les identifiants et les logs.',
      de: 'Ridwell nicht lesbar: Zugangsdaten und Logs prüfen.',
      es: 'No se puede leer Ridwell: revise las credenciales y los logs.',
    });
  }
}

// --- Discovery: one device per account with an active subscription ----------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await service.discoverDevices());
});

// --- Polling: Gladys polls once a minute, the service applies the interval --
gladys.onPoll(async () => {
  try {
    if (!(await service.refresh())) {
      logger.debug('onPoll skipped (not due)');
    }
  } catch (err) {
    // Retried at the next poll.
    logger.error(`onPoll failed: ${err.message}`);
  }
});

// --- Manifest actions, scene actions, widgets --------------------------------
for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(service));
}
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, { fields }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, () => widget.get(service));
  gladys.onWidgetAction(key, (actionKey, params) => widget.action(service, { actionKey, params }));
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.configure(normalizeConfig(newConfig));
  await refreshAndReport({ force: true });
});

gladys.on('connected', async () => {
  try {
    service.configure(normalizeConfig(await gladys.getConfig()));
    await refreshAndReport({ force: true });
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Ridwell integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
