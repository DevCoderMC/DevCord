# Developing DevCord

## Repository layout

- `src/api` - client APIs used by plugins.
- `src/components` - shared React components.
- `src/devcord` - DevCord core: types, permissions, registry, profiles,
  automation, documentation, AI and security helpers.
- `src/plugins` - built-in plugins.
- `src/userplugins` - your local plugins. Not part of the repository.
- `packages` - shared type packages and the SDK.
- `scripts` - build, inject, repair and release tooling.
- `docs` - these pages. They are imported into the client.

## Commands

```sh
pnpm build          # production build
pnpm build --dev    # development build
pnpm test:ts        # type check
pnpm lint           # lint
pnpm test           # unit tests
pnpm repair         # rebuild and re-inject with up to three attempts
```

## Adding a built-in plugin

1. Create `src/plugins/myPlugin/index.ts` or `index.tsx`.
2. Export a `definePlugin` result as default.
3. Add `devcord` metadata if the plugin needs permissions or a category.
4. Run `pnpm test:ts` and `pnpm build --dev`.

## Local plugins

Put your plugin into `src/userplugins` and build. Local plugins are picked up by
the build but are not committed. To load a bundle without rebuilding, use the
developer page.

## Documentation

Documentation lives in `docs` as Markdown. The client imports the same files, so
a change in the repository is the change in the client. Keep pages short and
factual.

## Pull requests

- Keep changes small and reviewable.
- Do not add telemetry.
- Never commit secrets or API keys.
- Explain the user visible change in the description.
