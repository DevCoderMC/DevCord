# Repair and recovery

A client modification can break Discord after a Discord update. DevCord ships a
repair path that runs before Discord starts.

## Launcher flow

1. The launcher checks whether the DevCord patch matches the installed Discord
   version.
2. If it does not match, the launcher rebuilds and re-injects DevCord.
3. If that fails, it retries. The default is three attempts.
4. If all attempts fail, it removes the patch and starts Discord without
   DevCord.

## Manual repair

```sh
pnpm repair
```

## What the repair does not do

- It does not change your settings or profiles.
- It does not delete installed store plugins.
- It does not reinstall Discord.

## Recovering a broken plugin

Start Discord with DevCord but without plugins:

```sh
DEVCORD_SAFE_MODE=1 discord
```

In safe mode DevCord starts with only the core plugins. Open the plugin store,
disable the plugin that broke the client, then restart normally.

## Reporting a problem

Open the developer page and copy the console output. Include the Discord
version, the DevCord version and the list of enabled plugins.
