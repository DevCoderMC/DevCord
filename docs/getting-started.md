# Getting started

## Requirements

- Discord desktop app (stable, PTB or Canary) or a Chromium based browser.
- Node.js 22 or newer for building from source.
- pnpm 9 or newer.

## Install from source

```sh
git clone https://github.com/DevCord/DevCord
cd DevCord
pnpm install
pnpm build
pnpm inject
```

`pnpm inject` patches the installed Discord app. Start Discord afterwards and
open the DevCord section in the settings.

## Browser

```sh
pnpm build --dev
```

Load the generated `dist` folder as an unpacked extension in your browser. The
browser build has no filesystem access, so themes and user plugins are limited
to what the extension can read.

## Development build

```sh
pnpm build --dev
pnpm test:ts
```

A development build keeps readable stack traces and enables the developer
pages. The developer page lets you load a plugin bundle at runtime and reload it
without restarting Discord.

## Troubleshooting

If Discord does not start after an injection, run the repair command.

```sh
pnpm repair
```

The repair script tries three times to rebuild DevCord and re-inject it. If all
attempts fail it removes the patch and starts Discord without DevCord. The same
logic is available from the command line with `devcord --repair`.
