# SDK

A runtime plugin is a JavaScript bundle that registers a start function. The
manifest is not part of the bundle. It is stored next to it in the plugin record
and validated before the host starts anything.

```js
window.devcord.register({
    start(api) {
        api.notify("Hello", "The plugin is running");
    },
    stop() {
        // optional cleanup
    }
});
```

`start` may return a promise. The host waits for it before marking the plugin as
started. `stop` is called synchronously on reload or unload. If `start` throws, the
host logs the error and stops the plugin.

## Manifest

The manifest is a JSON document with `id`, `name`, `version`, `apiVersion`,
`description`, `authors`, `permissions`, `dependencies` and `conflicts`.
`apiVersion` is currently `1`. See [Plugin authoring](plugin-authoring) for a
complete example.

## Host API

- `api.notify(title, body)` shows a notification.
- `api.storage.get(key)` and `api.storage.set(key, value)` read and write plugin
  scoped storage. Requires `storage: true`.
- `api.settings.get()` returns a shallow copy of the plugin settings. Requires
  `settings: "read"` or `"write"`.
- `api.settings.set(values)` merges values into the plugin settings. Requires
  `settings: "write"`.
- `api.http(url, init)` performs a request. The host checks the URL against
  `permissions.network`.
- `api.log(...args)` writes to the developer console.
- `api.on(event, handler)` subscribes to a host event. Menu items emit
  `menu:<id>`.
- `api.render(element)` puts an element into the plugin frame.
- `api.menu.addTextareaItem({ id, label, onSelect })` adds an entry to the
  message box context menu. Requires `ui: true`.
- `api.chat.insertText(text)` writes into the chat input. Requires `ui: true`.
- `api.guilds.getSelectedId()` returns the selected guild id or `null`.
  Requires `discord: ["guilds"]`.
- `api.guilds.getEmoji(guildId, name)` returns the emoji mention for a guild
  emoji or `null`. Requires `discord: ["guilds"]`.

## Lifecycle

The host loads the bundle in a sandboxed frame, sends `start`, and waits for the
plugin to report that it started. A reload stops the old frame first. Menu items
are removed on stop.

## Limits

- No DOM access outside the plugin frame.
- No direct access to Discord internals.
- No dynamic import of remote code after startup.
- Every host call is checked against the granted permissions.
