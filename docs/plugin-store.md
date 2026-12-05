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

## Public and private plugins

A catalog entry can set `visibility` to `public` or `private`. The default is
`public`.

- Public plugins are listed in `share-site/catalog.json`. They appear on the share
  page and in the store for everyone who uses the default catalog.
- Private plugins stay out of the public catalog. They are shared as a direct
  link that carries the bundle, or installed from the local user plugin folder.
  The share page filters private entries, and `scripts/check-share-catalog.mjs`
  fails the Pages deploy if `share-site/catalog.json` contains one.

Private bundles do not belong in `share-site`, because Pages publishes that whole
folder. Keep them in the git ignored `private` folder or on your own host. The
store shows a **Private** badge for entries marked private, for example when you
load a private catalog.

## One-click install

1. DevCord validates the manifest.
2. It fetches the bundle and checks the hash.
3. It shows the requested permissions.
4. It resolves dependencies and conflicts.
5. It stores the bundle locally and enables it after a reload.

Installed bundles keep a short version history, so a broken update can be rolled
back from the plugin detail view.

## Share links

An installed external plugin can be shared from the **Installed** tab. The link
looks like this:

```
https://devcodermc.github.io/DevCord/#p=<base64url>
```

The fragment holds the manifest, the bundle and its SHA-256 hash. Paste the link
into **Store > Install from link** to install it. DevCord verifies the hash before
it stores anything. Links without a hash only work when unsigned plugins are
enabled.

The base URL is configured on the **General** page. The `share-site` folder in
this repository is a static page that lists the community catalog and can build
links in the browser.

## Community catalog

`share-site/catalog.json` is the public catalog. It ships empty, so no external
plugin is advertised by default. Either use the deployed file at
`https://devcodermc.github.io/DevCord/catalog.json` or host your own. After
changing a bundle, update its hash in the catalog or the store will refuse the
installation.

Community plugins are runtime plugins. Compiled plugins still live in
`src/plugins` for core plugins and in `src/userplugins` for personal builds. The
user plugin folder is ignored by git, so nothing personal ends up in the
repository. Personal plugins that should not be listed stay in `private`, which
is ignored as well.

To submit a plugin, open an issue with the **Plugin submission** form or send a
pull request with the bundle and the catalog entry. Details are in
`share-site/README.md`.

## Collections

A collection enables a curated set of plugins for a common setup. DevCord ships
Gaming, Developer, Minimal, Privacy, Community Manager and Power User.

Collections change plugin enablement only. They never change plugin settings and
never install external code.

## Reviews and reports

Reviews and reports are stored locally. DevCord has no central service. Use the
**Privacy** page to export or delete them.
