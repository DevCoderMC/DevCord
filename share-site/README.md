# DevCord Plugin Links

Statische Seite für geteilte DevCord-Plugins. Sie erzeugt Links der Form

```
https://devcodermc.github.io/DevCord/#p=<base64url>
```

Im Fragment liegen Manifest, Bündel und SHA-256-Hash. DevCord liest den Link direkt ein, ein Server ist nicht nötig.

## Sprache und Rechtliches

Die Seite gibt es auf Deutsch und Englisch. Der Umschalter steht in der Kopfzeile, die Wahl
landet im localStorage und lässt sich zusätzlich mit `?lang=de` oder `?lang=en` setzen.

`legal.html` enthält Impressum, Nutzungsbedingungen und Datenschutz in beiden Sprachen.
Die Texte stehen in `i18n.js`. Der Footer verlinkt die drei Abschnitte.

Das Impressum nennt bewusst nur den GitHub-Kontakt. Wer die Seite geschäftsmäßig betreibt,
muss dort eine ladungsfähige Anschrift ergänzen.

## Öffentlich und privat

- **Öffentlich**: Der Eintrag steht in `catalog.json`. Das Plugin erscheint auf dieser Seite und im Store.
- **Privat**: Der Eintrag steht nicht im öffentlichen Katalog. Das Plugin wird nur als direkter Link oder über den lokalen Userplugin-Ordner verteilt.

Markiert wird das im Katalogeintrag mit `"visibility": "public"` oder `"visibility": "private"`.
Der Standard ist `public`. Die Seite blendet private Einträge aus, und
`scripts/check-share-catalog.mjs` bricht den Deploy ab, wenn ein privater Eintrag in
`catalog.json` landet.

Bündel privater Plugins gehören nicht nach `share-site`, weil Pages den ganzen Ordner
veröffentlicht. Lege sie in `private/plugins` ab. Der Ordner ist per `.gitignore`
ausgeschlossen und wird nie hochgeladen.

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

`catalog.json` listet die öffentlichen Plugins mit `bundleUrl` und `bundleSha256`. Diese URL
kann direkt als Katalog-URL im DevCord-Store eingetragen werden:

```
https://devcodermc.github.io/DevCord/catalog.json
```

Vor dem Push prüfen:

```sh
pnpm checkShare
```

Der Check lehnt private Einträge, doppelte IDs und fehlende Hashes ab.

Nach jeder Änderung an einem öffentlichen Bündel den Hash neu berechnen:

```sh
sha256sum plugins/*.js
```

Den neuen Wert in `catalog.json` eintragen. Sonst verweigert der Store die Installation.
Beim Wechsel des Hosts auch alle `bundleUrl`-Einträge anpassen.

## Plugin über GitHub-Repo teilen

Auf der Seite gibt es unter "Link erzeugen" ein Feld "Aus GitHub-Repo laden".
Dort kann ein Repo-Link eingefügt werden (zum Beispiel `https://github.com/Name/MeinPlugin`).

Die Seite lädt dann öffentlich über raw.githubusercontent.com:

- `manifest.json` (oder `devcord.plugin.json` / `plugin.json`)
- `bundle.js` (oder `plugin.js` / `index.js`)

Danach wird geprüft, ob das Manifest vollständig ist und ob das Bundle
`devcord.register(...)` enthält. Wenn alles passt, erzeugt die Seite automatisch
einen Installationslink mit Hash. Zusätzlich gibt es einen DevCord-Button
(`devcord://install?...`) und einen Bundle-Download.

Hinweis: Der DevCord-Button funktioniert nur auf Geräten, auf denen DevCord
installiert ist und das `devcord://`-Protokoll registriert hat.

## Neues Plugin einreichen

1. Öffentliches Bündel unter `share-site/plugins/<id>.js` ablegen. Es muss `window.devcord.register({ start(api) { ... } })` aufrufen.
   Private Bündel bleiben in `private/plugins` und werden nicht eingereicht.
2. Eintrag in `catalog.json` ergänzen, mit `visibility` und Hash.
3. Pull Request öffnen oder das Issue-Formular "Plugin submission" nutzen.
