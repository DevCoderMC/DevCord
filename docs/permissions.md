# Permissions

Every plugin declares what it needs before it runs. The declaration lives in the
plugin manifest and is shown in the plugin detail view.

## Discord areas

| Area | Meaning |
| --- | --- |
| messages | Read or act on messages |
| channels | Access channel data |
| guilds | Access server data |
| users | Access user data |
| members | Access member data |
| presence | Access online state |
| voice | Access voice state |
| commands | Register slash commands |
| ui | Add interface elements |

## Data scopes

| Scope | Meaning |
| --- | --- |
| messageContent | Read message text |
| userData | Read user profiles |
| guildData | Read server metadata |
| channelData | Read channel metadata |
| settings | Read plugin settings |
| clipboard | Read or write the clipboard |

## Network

A plugin that talks to the network must list its hosts. A host entry may be an
exact host such as `api.example.com` or a wildcard such as `*.example.com`.
DevCord checks every request from a sandboxed plugin against this list.

## Settings, storage and UI

- `settings` is `none`, `read` or `write`.
- `storage` allows local persistence.
- `ui` allows the plugin to render its own interface.

## Grants

A grant is bound to a plugin version. When the manifest changes the permissions
or the plugin updates to a new version, the grant expires and the plugin asks
again. You can revoke a grant at any time. The access log records allowed and
blocked attempts.

## Built-in plugins

Compiled plugins are part of the client and run with the same privileges as
DevCord itself. DevCord still shows the declared permissions, but it cannot
technically isolate compiled code. Sandboxed isolation applies to store plugins
that are loaded at runtime.
