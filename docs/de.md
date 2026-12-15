# Ridwell

Ridwell-Abholungen für Recycling und Sonderabfall (USA): Datum, Kategorien und Status der nächsten Abholung, mit Szenen-Auslösern und Dashboard-Widget.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Ridwell** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container läuft, und öffnen Sie den Reiter **Konfiguration**.

## Konfiguration

Geben Sie **E-Mail** und **Passwort** Ihres Ridwell-Kontos ein (wie auf ridwell.com) und klicken Sie auf **Verbindung testen**. Das Aktualisierungsintervall (standardmäßig eine Stunde) bestimmt, wie oft Ridwell gelesen wird. Die Integration nutzt die Ridwell-Cloud: Sie braucht Internetzugang, und das Passwort dient nur zur Anmeldung bei Ridwell.

Öffnen Sie dann den Reiter **Erkennung** und fügen Sie Ihr Konto hinzu: Pro Konto mit aktivem Abonnement wird ein Gerät angelegt. Es liefert die Tage bis zur nächsten Abholung, deren Datum, die Kategorien (Batterien, Glühbirnen, Farbe ...) und den Status (geplant, übersprungen, zu bestätigen).

## Szenen und Dashboards

- **Auslöser**: _Neue Abholung angekündigt_ und _Abholung morgen_ (Zeit, die Behälter vorzubereiten). Variablen: Datum, Tage bis zur Abholung, Kategorien, Status.
- **Aktionen**: _An nächster Abholung teilnehmen_, _Nächste Abholung überspringen_ (sie liefern neuen Status und Datum) und _Abholungen aktualisieren_.
- **Widget** _Nächste Abholung_: Datum, verbleibende Tage, Status und Kategorien, mit Schaltflächen zum Überspringen, erneuten Teilnehmen und Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-ridwell/issues).
