# Automation

Automation connects an event to one or more actions. Rules are stored locally
and run only while DevCord is active.

## Triggers

- **A message is sent** with optional server, channel, user or text filters.
- **DevCord starts**.
- **A channel is opened**.
- **A hotkey is pressed**.
- **On an interval**, at least 30 seconds.

## Actions

- Show a notification.
- Switch to a profile.
- Enable or disable a plugin.
- Send an HTTP request.
- Change the chat layout.
- Run a command in a channel.

## HTTP requests

Automation requests are limited to one every five seconds and twelve per minute.
Only `http` and `https` are allowed. The request body contains the rule name, the
event and a timestamp. The response is ignored.

## Safety

Automation runs with the same privileges as DevCord. A rule that switches
profiles can disable plugins you rely on. Create a profile first, then test the
rule with the notification action before you enable the rest.

Rules that reference missing plugins or profiles are skipped and logged. An
action that throws does not stop the remaining actions of the rule.
