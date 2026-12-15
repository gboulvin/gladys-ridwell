// -----------------------------------------------------------------------------
// Dashboard widget `next_pickup` (manifest `widgets`): the next Ridwell pickup
// of each account, with a refresh button. Declarative content, rendered by the
// Gladys core.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { PICKUP_STATES } from './ridwell.js';
import { MESSAGES, STATE_LABELS } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const NEXT_PICKUP_WIDGET = 'next_pickup';
const ACTIONS = { REFRESH: 'refresh', SKIP: 'skip', OPT_IN: 'opt_in' };

const STATE_COLORS = {
  [PICKUP_STATES.SCHEDULED]: WIDGET_COLORS.SUCCESS,
  [PICKUP_STATES.SKIPPED]: WIDGET_COLORS.NEUTRAL,
  [PICKUP_STATES.INITIALIZED]: WIDGET_COLORS.WARNING,
  [PICKUP_STATES.NOTIFIED]: WIDGET_COLORS.WARNING,
  [PICKUP_STATES.UNKNOWN]: WIDGET_COLORS.NEUTRAL,
};

const label = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [NEXT_PICKUP_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${NEXT_PICKUP_WIDGET}`);
      if (!service.isConfigured()) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: MESSAGES.notConfigured }] };
      }
      const accounts = service.snapshot();
      if (accounts.length === 0) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: MESSAGES.noAccount }] };
      }
      const components = [];
      // The widget budget is small: the first account is the one shown.
      const [{ next, days }] = accounts;
      if (next) {
        components.push({
          type: 'status',
          items: [
            {
              label: label(
                'Next pickup',
                'Prochaine collecte',
                'Nächste Abholung',
                'Próxima recogida',
              ),
              icon: 'calendar',
              value: next.date,
              color: WIDGET_COLORS.INFO,
            },
            {
              label: label('In (days)', 'Dans (jours)', 'In (Tagen)', 'En (días)'),
              icon: 'clock',
              value: String(days),
              color: days <= 1 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
            },
            {
              label: label('Status', 'Statut', 'Status', 'Estado'),
              icon: 'check-circle',
              value: STATE_LABELS[next.state] ?? STATE_LABELS.unknown,
              color: STATE_COLORS[next.state] ?? WIDGET_COLORS.NEUTRAL,
            },
          ],
        });
        if (next.categories.length > 0) {
          components.push({ type: 'text', text: next.categories.join(', '), variant: 'caption' });
        }
        const skipped = next.state === PICKUP_STATES.SKIPPED;
        components.push({
          type: 'button',
          label: skipped
            ? label('Opt in', 'Participer', 'Teilnehmen', 'Participar')
            : label(
                'Skip this pickup',
                'Ignorer cette collecte',
                'Abholung überspringen',
                'Omitir recogida',
              ),
          icon: skipped ? 'check' : 'x',
          style: 'secondary',
          action: { key: skipped ? ACTIONS.OPT_IN : ACTIONS.SKIP, params: {} },
        });
      } else {
        components.push({
          type: 'text',
          text: label(
            'No upcoming pickup.',
            'Aucune collecte à venir.',
            'Keine Abholung geplant.',
            'Sin recogidas próximas.',
          ),
        });
      }
      components.push({
        type: 'button',
        label: label('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      return { ttl_seconds: 600, components };
    },

    async action(service, { actionKey }) {
      logger.info(`onWidgetAction <- ${NEXT_PICKUP_WIDGET}.${actionKey}`);
      const [first] = service.snapshot();
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh({ force: true });
        return MESSAGES.refreshed;
      }
      if (!first) {
        throw new Error('No Ridwell account');
      }
      if (actionKey === ACTIONS.SKIP) {
        await service.setNextPickupState(first.deviceId, PICKUP_STATES.SKIPPED);
        return STATE_LABELS.skipped;
      }
      if (actionKey === ACTIONS.OPT_IN) {
        await service.setNextPickupState(first.deviceId, PICKUP_STATES.SCHEDULED);
        return STATE_LABELS.scheduled;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
