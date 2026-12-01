# Plugin store

The store lists plugins that ship with DevCord and plugins from a catalog file.
A catalog is a JSON document with the schema `devcord.store`. It is fetched from
the URL configured on the **General** page. Without a catalog URL only built-in
plugins are listed.

## What a plugin entry contains

- A manifest with id, name, version, authors and description.
- The permissions the plugin needs.
- Dependencies and declared conflicts.
- Optional screenshots, changelog, repository and homepage links.
- An optional bundle URL and the SHA-256 hash of that bundle.

## Verified and unsigned

A verified entry pins the bundle hash in the catalog. DevCord refuses to install
a bundle whose hash does not match. Verification says nothing about the quality
or safety of the code. It only means the catalog owner published a fixed bundle.

Unsigned plugins can change at any time and are disabled by default. Enable them
on the **General** page only if you trust the source.

## One-click install

1. DevCord validates the manifest.
2. It fetches the bundle and checks the hash.
3. It shows the requested permissions.
4. It resolves dependencies and conflicts.
5. It stores the bundle locally and enables it after a reload.

Installed bundles keep a short version history, so a broken update can be rolled
back from the plugin detail view.

## Collections

A collection enables a curated set of plugins for a common setup. DevCord ships
Gaming, Developer, Minimal, Privacy, Community Manager and Power User.

Collections change plugin enablement only. They never change plugin settings and
never install external code.

## Reviews and reports

Reviews and reports are stored locally. DevCord has no central service. Use the
**Privacy** page to export or delete them.
