# Profiles

A profile is a saved snapshot of your configuration. Applying a profile replaces
the enabled plugins, their settings and the active themes.

## What a profile stores

- Enabled state of every plugin.
- Plugin settings.
- Enabled themes and theme links.
- DevCord favorites.

## Capture and apply

Use **Capture current state** to create a profile from the current setup. Use
**Activate** to apply a profile. DevCord warns you if a profile references a
plugin that is no longer installed.

## Import and export

DevCord can import:

- A DevCord profile (`devcord.profile`).
- A DevCord config export (`devcord.config`).
- A Vencord `settings.json`.

Exports are plain JSON. An encrypted export is available on the **Privacy**
page or from a profile's export action.

## Collection profiles

The store can apply a collection as a profile. This creates a profile that
contains exactly the collection's plugins, so you can switch back to your
previous setup at any time.
