# DevCord Plugin Links

Statische Seite für geteilte DevCord-Plugins. Sie erzeugt Links der Form

```
https://devcodermc.github.io/DevCord/#p=<base64url>
```

Im Fragment liegen Manifest, Bündel und SHA-256-Hash. DevCord liest den Link direkt ein, ein Server ist nicht nötig.

## Lokal starten

```sh
pnpm dlx serve share-site
```

Danach `http://localhost:3000` öffnen.

## Veröffentlichen

Die Seite wird über GitHub Pages veröffentlicht. Der Workflow `.github/workflows/pages.yml`
lädt `share-site` als Pages-Artefakt hoch. Ein Push auf `master` mit Änderungen unter
`share-site` genügt, alternativ lässt sich der Workflow manuell starten.

Damit Pages funktioniert, muss im Repository unter Settings > Pages als Quelle
"GitHub Actions" ausgewählt sein. Die URL ist danach:

```
https://devcodermc.github.io/DevCord/
```

### Vercel als Alternative

```sh
cd share-site
npx vercel
```

Nach dem Deploy die Vercel-URL in DevCord unter Einstellungen > Allgemein > Freigabe-URL
eintragen. Die Bündel-URLs in `catalog.json` müssen dann ebenfalls auf diesen Host zeigen,
sonst findet der Store die Dateien nicht.

## Katalog

`catalog.json` listet die Community-Plugins mit `bundleUrl` und `bundleSha256`. Diese URL kann
direkt als Katalog-URL im DevCord-Store eingetragen werden:

```
https://devcodermc.github.io/DevCord/catalog.json
```

Nach jeder Änderung an einem Bündel den Hash neu berechnen:

```sh
sha256sum plugins/*.js
```

Den neuen Wert in `catalog.json` eintragen. Sonst verweigert der Store die Installation.
Beim Wechsel des Hosts auch alle `bundleUrl`-Einträge anpassen.

## Neues Plugin einreichen

1. Bündel unter `plugins/<id>.js` ablegen. Es muss `window.devcord.register({ start(api) { ... } })` aufrufen.
2. Eintrag in `catalog.json` ergänzen.
3. Pull Request öffnen oder das Issue-Formular "Plugin submission" nutzen.
