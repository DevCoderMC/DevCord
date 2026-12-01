# Privacy

DevCord is a local tool. It has no telemetry and no account.

## What is stored locally

- DevCord settings.
- Profiles.
- Installed plugin bundles and their version history.
- Reviews and reports.
- The access log.
- Automation rules.

All of it lives in the browser storage of the Discord client (IndexedDB). It is
not uploaded anywhere.

## Access log

The access log records permission checks and plugin lifecycle events. It stores
the plugin id, the action, the time and whether the action was allowed. The log
is capped and can be cleared at any time.

## Network access

A plugin can only reach the hosts it declared. Requests from sandboxed plugins
are checked before they leave the device. Built-in plugins can use the network
directly; their declarations are informational.

## Export and delete

The privacy page can export all local DevCord data as JSON and delete plugin
data. Profiles and settings are kept unless you delete them separately.

## Encrypted backup

Exports can be encrypted with a passphrase using AES-256-GCM. The key is derived
with PBKDF2-SHA-256 and 150000 iterations. The passphrase never leaves the
device and is not stored.
