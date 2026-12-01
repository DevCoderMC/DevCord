# FAQ

## Is DevCord bannable?

Client modifications are not officially supported by Discord. Any modification
can lead to account action. DevCord does not automate your account, scrape
messages or send telemetry, but that does not make it officially allowed. Use it
at your own risk.

## Does DevCord send my data anywhere?

No. DevCord has no server. The only network requests come from plugins that
declare a host.

## Can I use my Vencord plugins?

Compiled Vencord plugins are not binary compatible with DevCord. Import your
Vencord `settings.json` on the profiles page for the settings. Port the plugin
code to the DevCord API.

## Why is a plugin marked unsigned?

The catalog does not pin a bundle hash for it. Unsigned plugins are disabled by
default.

## Where are my settings stored?

In the Discord client storage on your device. Export them from the profiles or
privacy page before you reinstall Discord.

## How do I remove DevCord?

Run `pnpm uninject` from the repository. If Discord is already broken, run
`pnpm repair` and let the repair fall back to a clean start.
