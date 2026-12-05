# DevCord Plugin Links

Statische Seite für geteilte DevCord-Plugins. Sie erzeugt Links der Form

```
https://devcord-share.vercel.app/#p=<base64url>
```

Im Fragment liegen Manifest, Bündel und SHA-256-Hash. DevCord liest den Link direkt ein, ein Server ist nicht nötig.

## Lokal starten

```sh
pnpm dlx serve share-site
```

Danach `http://localhost:3000` öffnen.

## Auf Vercel veröffentlichen

```sh
cd share-site
npx vercel
```

Den Projektnamen `devcord-share` wählen, dann passt die Standard-URL `https://devcord-share.vercel.app`.
Wer einen anderen Host nutzt, trägt ihn in DevCord unter Einstellungen > Allgemein > Freigabe-URL ein.

## Katalog

`catalog.json` listet die Community-Plugins mit `bundleUrl` und `bundleSha256`. Diese URL kann direkt als
Katalog-URL im DevCord-Store eingetragen werden. Nach jeder Änderung an einem Bündel den Hash neu berechnen:

```sh
sha256sum plugins/*.js
```

Den neuen Wert in `catalog.json` eintragen. Sonst verweigert der Store die Installation.

## Neues Plugin einreichen

1. Bündel unter `plugins/<id>.js` ablegen. Es muss `window.devcord.register({ start(api) { ... } })` aufrufen.
2. Eintrag in `catalog.json` ergänzen.
3. Pull Request öffnen oder das Issue-Formular "Plugin submission" nutzen.
