# Ridwell

Ridwell recycling and specialty waste pickups (United States): next pickup date, categories and status, with scene triggers and a dashboard widget.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Ridwell** and click **Install**.
3. Wait for the container to start, then open the **Configuration** tab.

## Configuration

Enter the **email** and **password** of your Ridwell account (the one used on ridwell.com) and click **Test the connection**. The refresh interval (one hour by default) controls how often Ridwell is read. The integration talks to the Ridwell cloud: it needs Internet access, and the password is only used to sign in to Ridwell.

Then open the **Discovery** tab and add your account: one device is created per account with an active subscription. Its features are the number of days until the next pickup, its date, its categories (batteries, light bulbs, paint...) and its status (scheduled, skipped, to confirm).

## Scenes and dashboards

- **Triggers**: _New pickup announced_ and _Pickup tomorrow_ (time to prepare the bins). Variables: date, days until pickup, categories, status.
- **Actions**: _Opt in to the next pickup_, _Skip the next pickup_ (they return the new status and date) and _Refresh pickups_.
- **Widget** _Next pickup_: date, days left, status and categories, with buttons to skip or opt in again and to refresh.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-ridwell/issues).
