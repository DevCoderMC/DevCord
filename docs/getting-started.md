# Getting started

## Requirements

- Discord desktop app (stable, PTB or Canary) or a Chromium based browser.
- Node.js 22 or newer for building from source.
- pnpm 9 or newer.

## Install from source

```sh
git clone https://github.com/DevCoderMC/DevCord
cd DevCord
pnpm install
pnpm build
pnpm injectLocal
```

`pnpm injectLocal` patches the installed Discord app and keeps a backup of the
original files. Start Discord afterwards and open the DevCord section in the
settings. To remove the patch again, run `pnpm uninjectLocal`.

`pnpm inject` is still available, but it downloads the external installer from
GitHub and only works once that installer has releases.

## Browser

```sh
pnpm buildWeb --dev
```

Load `dist/chromium-unpacked` as an unpacked extension in a Chromium based
browser, or install `dist/DevCord.user.js` with a userscript manager. The browser
build has no filesystem access, so themes and user plugins are limited to what
the extension can read.

## Development build

```sh
pnpm build --dev
pnpm test:ts
```

A development build keeps readable stack traces and enables the developer
pages. The developer page lets you load a plugin bundle at runtime and reload it
without restarting Discord.

## Troubleshooting

If Discord does not start after an injection, remove the patch and inject again.

```sh
pnpm uninjectLocal
pnpm build
pnpm injectLocal
```

The local injector keeps the original files next to the Discord app, so
`pnpm uninjectLocal` always restores a working installation.
