// Texts shown by the code (widget, action messages), in the four languages.

export const STATE_LABELS = {
  initialized: { en: 'To confirm', fr: 'À confirmer', de: 'Zu bestätigen', es: 'Por confirmar' },
  notified: { en: 'To confirm', fr: 'À confirmer', de: 'Zu bestätigen', es: 'Por confirmar' },
  scheduled: { en: 'Scheduled', fr: 'Prévue', de: 'Geplant', es: 'Programada' },
  skipped: { en: 'Skipped', fr: 'Ignorée', de: 'Übersprungen', es: 'Omitida' },
  unknown: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
  none: { en: 'None', fr: 'Aucune', de: 'Keine', es: 'Ninguna' },
};

export const MESSAGES = {
  notConfigured: {
    en: 'Enter your Ridwell email and password in the configuration.',
    fr: 'Saisissez votre e-mail et mot de passe Ridwell dans la configuration.',
    de: 'Geben Sie Ihre Ridwell-E-Mail und Ihr Passwort in der Konfiguration ein.',
    es: 'Introduzca su correo y contraseña de Ridwell en la configuración.',
  },
  noAccount: {
    en: 'No Ridwell account with an active subscription.',
    fr: 'Aucun compte Ridwell avec un abonnement actif.',
    de: 'Kein Ridwell-Konto mit aktivem Abonnement.',
    es: 'Ninguna cuenta de Ridwell con suscripción activa.',
  },
  refreshed: {
    en: 'Pickups refreshed.',
    fr: 'Collectes actualisées.',
    de: 'Abholungen aktualisiert.',
    es: 'Recogidas actualizadas.',
  },
};

export function connectionOk(count) {
  return {
    en: `Connected to Ridwell: ${count} account(s) found.`,
    fr: `Connecté à Ridwell : ${count} compte(s) trouvé(s).`,
    de: `Mit Ridwell verbunden: ${count} Konto/Konten gefunden.`,
    es: `Conectado a Ridwell: ${count} cuenta(s) encontrada(s).`,
  };
}

export function connectionFailed() {
  return {
    en: 'Could not sign in to Ridwell, check the email, password and logs.',
    fr: 'Connexion à Ridwell impossible, vérifiez e-mail, mot de passe et logs.',
    de: 'Anmeldung bei Ridwell fehlgeschlagen, prüfen Sie E-Mail, Passwort und Logs.',
    es: 'No se pudo iniciar sesión en Ridwell, revise correo, contraseña y logs.',
  };
}
