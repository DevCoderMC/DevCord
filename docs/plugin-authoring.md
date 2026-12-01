# Plugin authoring

DevCord keeps the Vencord plugin API. A compiled plugin is a folder in
`src/plugins` or `src/userplugins` that exports a plugin definition.

## Minimal compiled plugin

```ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "Example",
    description: "Does one small thing",
    authors: [{ name: "You", id: 0n }],
    start() {
        console.log("Hello from Example");
    },
    stop() {
        console.log("Goodbye from Example");
    }
});
```

Compiled plugins can import the full client API. They run inside the client and
cannot be sandboxed.

## Manifest fields for the dashboard

Add a `devcord` field to declare metadata shown in the dashboard.

```ts
export default definePlugin({
    name: "Example",
    description: "Does one small thing",
    authors: [{ name: "You", id: 0n }],
    devcord: {
        version: "1.0.0",
        categories: ["productivity"],
        permissions: {
            discord: ["messages"],
            data: ["messageContent"],
            network: [],
            settings: "none",
            storage: false,
            ui: true
        },
        dependencies: {},
        conflicts: []
    }
});
```

## Runtime plugins

Runtime plugins are loaded from a bundle and run in a sandboxed frame. They use
the DevCord SDK and only get the calls the host exposes. See [SDK](sdk).

## Rules for a good plugin

- Do one thing and do it well.
- Declare every permission you use. Do not ask for more.
- Clean up in `stop`. Remove listeners, patches and timers.
- Do not block the main thread. Debounce expensive work.
- Handle Discord updates. Patch functions instead of DOM nodes when possible.
- Ship a changelog for every version.
