# SDK

The SDK is the contract between a runtime plugin and the DevCord host. A runtime
plugin is a bundle that calls `devcord.register` with a manifest and a start
function.

```js
devcord.register({
    manifest: {
        id: "hello",
        name: "Hello",
        version: "1.0.0",
        apiVersion: 1,
        description: "Shows a notification",
        authors: ["You"],
        permissions: {
            discord: [],
            data: [],
            network: [],
            settings: "none",
            storage: false,
            ui: false
        },
        dependencies: {},
        conflicts: []
    },
    start(api) {
        api.notify("Hello", "The plugin is running");
    }
});
```

## Host API

- `api.notify(title, body)` shows a notification.
- `api.storage.get(key)` and `api.storage.set(key, value)` read and write plugin
  scoped storage. Requires the `storage` permission.
- `api.settings.get()` returns a shallow copy of the plugin settings. Requires
  the `settings` read permission.
- `api.settings.set(values)` merges values into the plugin settings. Requires
  the `settings` write permission.
- `api.http(url, init)` performs a request. The host checks the URL against the
  declared network hosts.
- `api.log(...args)` writes to the developer console.
- `api.on(event, handler)` subscribes to a host event.

## Lifecycle

The host calls `start(api)` after the manifest is validated and the permissions
are granted. It calls `stop()` before a reload or unload. A plugin that throws in
`start` is disabled and reported in the developer console.

## Limits

- No DOM access outside the plugin's own frame.
- No direct access to Discord internals.
- No dynamic import of remote code after startup.
