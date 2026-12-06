# Handbuch

Dieses Handbuch beschreibt, wie du DevCord nutzt, Plugins installierst und eigene Plugins veröffentlichst. Es ergänzt die kürzeren Themen-Seiten in diesem Ordner.

## Inhalt

- [Überblick](#überblick)
- [Installation und Start](#installation-und-start)
- [DevCord im Alltag nutzen](#devcord-im-alltag-nutzen)
- [Plugins nutzen](#plugins-nutzen)
- [Plugins entwickeln](#plugins-entwickeln)
- [Plugins veröffentlichen](#plugins-veröffentlichen)
- [Referenz](#referenz)
- [Fehlerbehebung](#fehlerbehebung)

## Überblick

DevCord ist eine Modifikation für den Discord-Client. Sie läuft in der Desktop-App und als Browser-Erweiterung. DevCord bringt eingebaute Plugins mit und kann zusätzlich externe Plugins aus einem Katalog oder über einen direkten Link installieren.

Wichtig:

- DevCord ist kein offizielles Discord-Produkt.
- Client-Modifikationen können gegen die Discord-Nutzungsbedingungen verstoßen. Die Nutzung erfolgt auf eigenes Risiko.
- DevCord hat keinen eigenen Server und keine Telemetrie. Einstellungen, Profile, installierte Bundles, Rezensionen, Meldungen und das Zugriffsprotokoll bleiben lokal auf deinem Gerät.
- Es gibt zwei Arten von Plugins: eingebaute (kompilierte) Plugins und externe Laufzeit-Plugins. Nur Laufzeit-Plugins laufen in der Sandbox.

## Installation und Start

### Voraussetzungen

- Discord Desktop (Stable, PTB oder Canary) oder ein Chromium-Browser
- Node.js 22 oder neuer
- pnpm 10 oder neuer
- Git

### Aus dem Quellcode bauen

```sh
git clone https://github.com/DevCoderMC/DevCord.git
cd DevCord
pnpm install
pnpm build
```

### In Discord einfügen

```sh
pnpm injectLocal
```

`injectLocal` patcht die lokale Discord-Installation und legt eine Sicherung der Originaldateien an. Danach Discord neu starten und in den Einstellungen den Bereich DevCord öffnen.

Zum Entfernen:

```sh
pnpm uninjectLocal
```

`pnpm inject` lädt einen externen Installer herunter und ist nur sinnvoll, wenn dafür Releases vorhanden sind. Für lokale Builds ist `pnpm injectLocal` der normale Weg.

### Entwicklungsbuild

```sh
pnpm build --dev
pnpm injectLocal
```

Ein Dev-Build hat lesbare Stacktraces und aktiviert Entwicklerfunktionen. Nach Code-Änderungen erneut bauen und Discord neu laden.

Nützliche Befehle:

```sh
pnpm watch          # Desktop-Build im Watch-Modus
pnpm watchWeb       # Browser-Build im Watch-Modus
pnpm test:ts        # nur TypeScript prüfen
pnpm lint           # nur Lint
pnpm test           # kompletter Prüfablauf
```

### Browser

```sh
pnpm buildWeb --dev
```

Danach `dist/chromium-unpacked` als entpackte Erweiterung in einem Chromium-Browser laden. Alternativ kann `dist/DevCord.user.js` als Userscript verwendet werden.

Die Browser-Version hat keinen Dateisystemzugriff. Themes und lokale Userplugins sind dort eingeschränkt.

### Reparatur

Wenn Discord nach einem Patch nicht mehr startet:

```sh
pnpm uninjectLocal
pnpm build
pnpm injectLocal
```

Für einen automatischen Reparaturablauf:

```sh
pnpm repair
```

## DevCord im Alltag nutzen

### Einstellungen öffnen

Öffne die Discord-Einstellungen. Im linken Menü findest du den Bereich DevCord mit diesen Seiten:

| Seite | Zweck |
| --- | --- |
| Übersicht | Status, aktive Plugins, aktives Profil |
| Plugin Store | Katalog, Sammlungen, installierte Plugins, Updates, Link-Installation |
| Profile | Konfigurationen speichern, wechseln, exportieren, importieren |
| Berechtigungen | Freigaben pro Plugin prüfen und entziehen |
| Automatisierung | Regeln mit Auslösern und Aktionen |
| Datenschutz | Zugriffsprotokoll, Export, lokale Daten löschen |
| KI | Optionale KI-Funktionen konfigurieren |
| Entwickler | Diagnose, lokale Bundle laden, Laufzeit-Status |
| Dokumentation | Diese Seiten direkt im Client |
| Allgemein | Sprache, Katalog-URL, Freigabe-URL, unsignierte Plugins, Updates |

### Plugin Store

Der Store hat fünf Bereiche:

- **Stöbern**: Durchsucht eingebaute und katalogisierte Plugins.
- **Sammlungen**: Aktiviert vordefinierte Plugin-Sets (Gaming, Developer, Minimal, Privacy, Community Manager, Power User).
- **Installiert**: Zeigt installierte externe Plugins, Version, Quelle und Aktionen.
- **Updates**: Zeigt verfügbare Updates aus dem Katalog.
- **Per Link installieren**: Nimmt einen DevCord-Plugin-Link entgegen und zeigt vor der Installation eine Vorschau.

Wichtige Einstellungen auf der Seite Allgemein:

- **Katalog-URL**: Quelle für öffentliche externe Plugins. Standard: `https://devcodermc.github.io/DevCord/catalog.json`
- **Freigabe-URL**: Basis für erzeugte Teilen-Links. Standard: `https://devcodermc.github.io/DevCord`
- **Unsignierte Plugins erlauben**: Nur aktivieren, wenn du der Quelle vertraust. Ohne Hash kann DevCord nicht prüfen, ob ein Bundle verändert wurde.

### Profile

Profile speichern den Zustand deiner Plugin-Konfiguration:

- welche Plugins aktiv sind
- Plugin-Einstellungen
- Themes
- Favoriten
- Automatisierungsregeln

Typischer Ablauf:

1. Auf der Seite Profile ein neues Profil anlegen.
2. Vor größeren Änderungen ein Profil exportieren.
3. Zum Testen ein anderes Profil aktivieren.
4. Bei Problemen das vorherige Profil wieder laden.

Profile können als JSON exportiert und importiert werden. So lässt sich eine Konfiguration auf ein anderes Gerät übertragen.

### Berechtigungen

Externe Laufzeit-Plugins müssen ihre Berechtigungen im Manifest deklarieren. Beim Installieren zeigt DevCord die angeforderten Rechte an.

Berechtigungsbereiche:

| Bereich | Bedeutung |
| --- | --- |
| `discord` | Zugriff auf Discord-Datenbereiche wie `messages`, `guilds`, `commands` |
| `data` | Zugriff auf Daten wie `messageContent`, `clipboard`, `settings` |
| `network` | Erlaubte Hosts für HTTP-Anfragen |
| `settings` | `none`, `read` oder `write` |
| `storage` | Lokaler Speicher für das Plugin |
| `ui` | Eigene Oberfläche oder Menüeinträge |

Freigaben sind an Plugin-ID, Version und Berechtigungsfingerabdruck gebunden. Ändert sich etwas davon, fragt DevCord erneut.

Du kannst Freigaben auf der Seite Berechtigungen entziehen. Das Zugriffsprotokoll zeigt erlaubte und blockierte Aktionen.

### Datenschutz

Auf der Datenschutz-Seite kannst du:

- das Zugriffsprotokoll einsehen
- lokale DevCord-Daten als JSON exportieren
- Plugin-Daten löschen

Der Export kann mit einem Passwort verschlüsselt werden (AES-256-GCM, PBKDF2-SHA-256). Das Passwort wird nicht gespeichert und nicht übertragen.

### Automatisierung

Automatisierungsregeln bestehen aus Auslöser, Bedingungen und Aktionen. Beispiele:

- beim Start ein Profil wechseln
- bei einem Hotkey ein Plugin umschalten
- bei einer Nachricht eine Benachrichtigung zeigen

Aktionen laufen nur lokal. Netzwerkaktionen sind an die deklarierte Erlaubnis gebunden.

## Plugins nutzen

### Eingebaute Plugins

Eingebaute Plugins liegen im DevCord-Client selbst. Du findest sie im Store und in den Plugin-Einstellungen.

- Aktivieren: Plugin öffnen und einschalten.
- Einstellungen: Direkt im Plugin-Eintrag anpassen.
- Suchen: Über die Suche nach Name, Beschreibung, Autor oder Kategorie.

Eingebaute Plugins laufen mit denselben Rechten wie der Client. Ihre Berechtigungsangaben sind zur Information sichtbar, aber technisch nicht sandboxed.

### Externe Plugins aus dem Katalog

1. Öffne DevCord > Plugin Store.
2. Prüfe auf der Seite Allgemein, ob die Katalog-URL stimmt.
3. Klicke bei Bedarf auf "Katalog neu laden".
4. Öffne ein Plugin und prüfe Name, Version, Autor, Berechtigungen und Quelle.
5. Klicke auf "Installation mit einem Klick".
6. Bestätige die Berechtigungen.
7. Lade Discord neu, wenn DevCord dazu auffordert.

Der Katalog ist eine JSON-Datei mit Schema `devcord.store`. Der Standardkatalog ist öffentlich und enthält nur Einträge, die bewusst veröffentlicht wurden.

### Externe Plugins per Link installieren

Ein Teilen-Link enthält das Plugin selbst. Du brauchst dafür keinen Katalogeintrag.

1. Öffne den Link im Browser. Die Seite zeigt Manifest, Berechtigungen und Hash.
2. Kopiere den Link.
3. Öffne in Discord: Einstellungen > DevCord > Plugin Store > Per Link installieren.
4. Füge den Link ein.
5. Prüfe die Vorschau:
   - Name und Version
   - Autor
   - Berechtigungen
   - ob das Bündel im Link enthalten ist oder von einer URL geladen wird
   - ob ein SHA-256-Hash vorhanden ist
6. Klicke auf Installieren.
7. Erlaube die angeforderten Berechtigungen.
8. Lade Discord neu.

So sieht ein Link aus:

```text
https://devcodermc.github.io/DevCord/#p=<base64url>
```

Das Fragment hinter `#p=` enthält die Daten. Der Browser sendet Fragmente nicht an den Server. DevCord liest den Link lokal ein und prüft den Hash vor der Installation.

Wenn ein Link keinen Hash enthält, blockiert DevCord die Installation, solange "Unsignierte Plugins erlauben" deaktiviert ist.

### Plugin teilen

Bei externen Plugins, die bereits installiert sind, gibt es im Store unter "Installiert" einen Teilen-Knopf.

Ablauf:

1. Plugin Store > Installiert öffnen.
2. Beim gewünschten Plugin auf "Teilen" klicken.
3. Der Link wird in die Zwischenablage kopiert.
4. Link an die Person schicken, die das Plugin installieren soll.

Der Teilen-Link enthält Manifest, Bundle und SHA-256-Hash.

Hinweis: Der Teilen-Knopf ist für installierte externe Laufzeit-Plugins gedacht. Kompilierte Userplugins aus `src/userplugins` werden nicht über diesen Button exportiert.

### Updates und Versionsverlauf

Wenn ein Plugin aus dem Katalog stammt und dort eine neue Version mit passendem Hash steht, erscheint es im Bereich Updates.

- Update installieren: Store > Updates > Update.
- Versionsverlauf: Installierte externe Plugins behalten einen lokalen Verlauf.
- Rollback: In der Detailansicht eines installierten Plugins kann eine frühere Version wiederhergestellt werden.

Nach Update oder Rollback Discord neu laden.

### Plugin entfernen

1. Plugin Store > Installiert öffnen.
2. Plugin auswählen.
3. Entfernen.
4. Optional Plugin-Daten löschen.

Wenn "Plugin-Daten beim Deinstallieren löschen" aktiv ist, räumt DevCord die lokalen Plugindaten entsprechend auf.

## Plugins entwickeln

### Zwei Plugin-Arten

| Art | Ort | Ausführung | Wann sinnvoll |
| --- | --- | --- | --- |
| Kompiliert | `src/plugins` oder `src/userplugins` | Direkt im Client, kein Sandbox | Core-Plugins oder lokale Entwicklung |
| Laufzeit-Plugin | JavaScript-Bundle + Manifest | Sandbox im iframe | Teilen, Katalog, externe Verteilung |

### Kompiliertes Plugin

Lege eine Datei unter `src/userplugins/meinPlugin/index.ts` an:

```ts
import definePlugin from "@utils/types";

export default definePlugin({
    name: "MeinPlugin",
    description: "Macht eine kleine Sache",
    authors: [{ name: "Dein Name", id: 0n }],
    start() {
        // Startlogik
    },
    stop() {
        // Aufräumen
    }
});
```

`src/userplugins` ist gitignored. Diese Plugins landen nicht versehentlich im Repository.

Für die Anzeige im DevCord-Dashboard kannst du Metadaten ergänzen:

```ts
devcord: {
    version: "1.0.0",
    categories: ["productivity"],
    permissions: {
        discord: ["messages"],
        data: ["messageContent"],
        network: [],
        settings: "none",
        storage: false,
        ui: true
    },
    dependencies: {},
    conflicts: []
}
```

Bauen und prüfen:

```sh
pnpm build --dev
pnpm test:ts
```

### Laufzeit-Plugin

Ein Laufzeit-Plugin besteht aus zwei Teilen:

1. **Manifest**: JSON mit Metadaten und Berechtigungen.
2. **Bundle**: JavaScript-Datei, die `window.devcord.register(...)` aufruft.

Beispiel-Bundle:

```js
window.devcord.register({
    start(api) {
        api.notify("Hallo", "Das Plugin läuft.");
    },
    stop() {
        // optional
    }
});
```

`start` darf ein Promise zurückgeben. Wenn `start` einen Fehler wirft, stoppt der Host das Plugin.

Beispiel-Manifest:

```json
{
    "id": "mein-plugin",
    "name": "Mein Plugin",
    "version": "1.0.0",
    "apiVersion": 1,
    "description": "Beschreibt kurz, was das Plugin macht.",
    "authors": ["Dein Name"],
    "license": "GPL-3.0-or-later",
    "permissions": {
        "discord": [],
        "data": [],
        "network": [],
        "settings": "none",
        "storage": false,
        "ui": true
    },
    "dependencies": {},
    "conflicts": [],
    "categories": ["other"]
}
```

Regeln für das Manifest:

- `id`: Kleinbuchstaben, Ziffern, Punkt, Bindestrich oder Unterstrich, 2 bis 64 Zeichen.
- `version`: semantische Version, zum Beispiel `1.0.0`.
- `apiVersion`: aktuell `1`.
- `description`: kurz, aber klar.
- `authors`: mindestens ein Name.
- `permissions`: immer vollständig angeben.

### SDK-API

Das Runtime-API ist absichtlich klein:

| Methode | Zweck | Benötigte Berechtigung |
| --- | --- | --- |
| `api.notify(title, body)` | Zeigt eine Benachrichtigung | keine |
| `api.storage.get(key)` | Liest einen Wert aus dem Plugin-Speicher | `storage: true` |
| `api.storage.set(key, value)` | Speichert einen Wert | `storage: true` |
| `api.settings.get()` | Liest Plugin-Einstellungen | `settings: "read"` oder `"write"` |
| `api.settings.set(values)` | Schreibt Plugin-Einstellungen | `settings: "write"` |
| `api.http(url, init)` | Führt einen HTTP-Request aus | passender Host in `network` |
| `api.log(...args)` | Schreibt in die Konsole | keine |
| `api.on(event, handler)` | Hört auf Host-Events | je nach Event |
| `api.render(element)` | Rendert in den Plugin-Frame | `ui: true` sinnvoll |
| `api.menu.addTextareaItem({ id, label, onSelect })` | Fügt einen Eintrag ins Textfeld-Kontextmenü ein | `ui: true` |
| `api.chat.insertText(text)` | Fügt Text in die Chat-Eingabe ein | `ui: true` |
| `api.guilds.getSelectedId()` | Liefert die aktuelle Server-ID oder `null` | `discord: ["guilds"]` |
| `api.guilds.getEmoji(guildId, name)` | Liefert die Erwähnung eines Server-Emojis | `discord: ["guilds"]` |

Beispiel mit Menüeintrag:

```js
window.devcord.register({
    start(api) {
        api.menu.addTextareaItem({
            id: "hello",
            label: "Hallo einfügen",
            onSelect() {
                api.chat.insertText("Hallo!");
            }
        });
    }
});
```

Grenzen der Sandbox:

- kein direkter Zugriff auf das Discord-DOM
- kein direkter Zugriff auf Discord-Interna
- keine nachträglichen Remote-Imports nach dem Start
- Netzwerk nur über `api.http` und nur auf erlaubte Hosts
- Host-Aufrufe werden gegen die gewährten Berechtigungen geprüft

### Lokal testen

Für schnelle Tests kannst du ein Bundle lokal laden:

1. Dev-Build starten.
2. DevCord > Entwickler öffnen.
3. Bundle laden oder den lokalen Entwicklungsablauf nutzen.
4. Nach Änderungen neu laden.

Für kompilierte Plugins ist der normale Weg:

```sh
pnpm build --dev
```

Danach Discord neu laden.

## Plugins veröffentlichen

### Öffentlich oder privat

Das ist die wichtigste Entscheidung vor der Veröffentlichung.

| Typ | Sichtbar im Katalog | Sichtbar auf der Website | Verteilung | Ablage |
| --- | --- | --- | --- | --- |
| Öffentlich | Ja | Ja | Katalog und Link | `share-site/plugins` + `share-site/catalog.json` |
| Privat | Nein | Nein | nur direkter Link oder lokale Installation | `private/` (gitignored) oder eigener privater Host |

Regeln:

- `visibility: "public"` oder `visibility: "private"` im Katalogeintrag.
- Standard ist `public`.
- Private Einträge dürfen nicht in `share-site/catalog.json` landen.
- `pnpm checkShare` und der Pages-Workflow brechen ab, wenn ein privater Eintrag im öffentlichen Katalog gefunden wird.
- Private Bundles dürfen nicht nach `share-site/plugins` kopiert werden, weil GitHub Pages den ganzen Ordner veröffentlicht.

Wichtig zum Thema "privat": Ein privater Link ist nicht gelistet, aber jeder mit dem Link kann das Bundle sehen und installieren. Die Daten liegen im Link selbst. Behandle den Link wie ein Geheimnis.

### Variante A: Privat per Link teilen

Das ist der schnellste Weg für eigene Plugins.

#### Über die Website

1. Öffne `https://devcodermc.github.io/DevCord/`.
2. Scrolle zu "Link erzeugen".
3. Entweder GitHub-Repo-Link einfügen und "Repo prüfen" klicken (die Seite lädt `manifest.json` und `bundle.js` aus dem Repo und prüft sie), oder Manifest und Bundle manuell einfügen.
4. Klicke auf "Link erzeugen".
5. Kopiere den fertigen Link oder nutze "In DevCord installieren".

Der Generator läuft komplett im Browser. Beim GitHub-Import werden nur die öffentlichen Repo-Dateien gelesen.

Wenn DevCord auf dem Gerät installiert ist, kann der Button "In DevCord installieren" den `devcord://install`-Link öffnen und die Installation direkt in DevCord starten.

#### Über den Teilen-Knopf

1. Installiere das Plugin lokal als externes Laufzeit-Plugin.
2. Öffne Plugin Store > Installiert.
3. Klicke auf "Teilen".
4. Verschicke den kopierten Link.

#### Manuell per Skript

Wenn du Bundle und Manifest lokal hast, kannst du einen Link offline erzeugen. Beispiel:

```js
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const base = "https://devcodermc.github.io/DevCord/#p=";
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const bundle = readFileSync("bundle.js", "utf8");
const bundleSha256 = createHash("sha256").update(bundle, "utf8").digest("hex");

const payload = {
    schema: "devcord.plugin",
    version: 1,
    manifest,
    bundle,
    bundleSha256
};

const link = base + Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
writeFileSync("plugin-link.txt", link + "\n");
console.log(bundleSha256);
```

Den Inhalt von `plugin-link.txt` kannst du direkt verschicken.

#### Empfänger installieren

1. Link öffnen und Vorschau prüfen.
2. Link kopieren.
3. DevCord > Plugin Store > Per Link installieren.
4. Link einfügen, prüfen, installieren.
5. Discord neu laden.

### Variante B: Öffentlich im Katalog veröffentlichen

Öffentliche Plugins erscheinen auf der Website und im DevCord-Store.

#### 1. Bundle vorbereiten

Lege das Bundle unter `share-site/plugins/<id>.js` ab. Die Datei muss sich selbst registrieren:

```js
window.devcord.register({
    start(api) {
        // Plugin-Code
    }
});
```

Die ID im Dateinamen sollte zur Manifest-ID passen.

#### 2. Hash berechnen

```sh
sha256sum share-site/plugins/<id>.js
```

Den Hash brauchst du für den Katalogeintrag.

#### 3. Katalogeintrag ergänzen

Öffne `share-site/catalog.json` und füge einen Eintrag hinzu:

```json
{
    "schema": "devcord.store",
    "version": 1,
    "generatedAt": "2026-12-06T00:00:00.000Z",
    "plugins": [
        {
            "manifest": {
                "id": "mein-plugin",
                "name": "Mein Plugin",
                "version": "1.0.0",
                "apiVersion": 1,
                "description": "Kurze Beschreibung.",
                "authors": ["Dein Name"],
                "license": "GPL-3.0-or-later",
                "permissions": {
                    "discord": [],
                    "data": [],
                    "network": [],
                    "settings": "none",
                    "storage": false,
                    "ui": true
                },
                "dependencies": {},
                "conflicts": [],
                "categories": ["other"]
            },
            "visibility": "public",
            "verified": true,
            "bundleUrl": "https://devcodermc.github.io/DevCord/plugins/mein-plugin.js",
            "bundleSha256": "<sha256>"
        }
    ]
}
```

Wichtig:

- `bundleUrl` muss auf die veröffentlichte Datei zeigen.
- `bundleSha256` muss exakt zum Bundle passen.
- `visibility` muss für öffentliche Einträge `public` sein.
- Keine privaten Plugins in diesen Katalog.

#### 4. Lokal prüfen

```sh
pnpm checkShare
```

Der Check prüft unter anderem:

- Schema und Version des Katalogs
- doppelte IDs
- keine privaten Einträge im öffentlichen Katalog
- Hash vorhanden, wenn eine Bundle-URL gesetzt ist
- Hash-Format

Optional vor dem Commit den kompletten Testlauf:

```sh
pnpm test
```

#### 5. Veröffentlichen

Änderungen committen und auf `master` pushen. Der Workflow `.github/workflows/pages.yml` prüft den Katalog und veröffentlicht `share-site` über GitHub Pages.

Nach dem Deploy sind diese URLs relevant:

- Seite: `https://devcodermc.github.io/DevCord/`
- Katalog: `https://devcodermc.github.io/DevCord/catalog.json`
- Bundle: `https://devcodermc.github.io/DevCord/plugins/<id>.js`

#### 6. Einreichen ohne lokalen Push

Wenn du das Plugin nur vorschlagen willst, nutze das Formular:

`https://github.com/DevCoderMC/DevCord/issues/new?template=plugin-submission.yml`

Für eine Aufnahme braucht der Maintainer mindestens:

- Manifest
- Bundle oder Bundle-URL
- Berechtigungen
- kurzen Funktionstest

Eine Aufnahme in den Katalog ist keine Sicherheitsgarantie.

### Variante C: Eigenen Katalog oder eigenen Host

Du kannst auch einen eigenen Katalog betreiben.

1. Erzeuge eine eigene `catalog.json` nach dem Schema `devcord.store`.
2. Hoste die Datei und die Bundles auf einem statischen Host.
3. Trage die Katalog-URL in DevCord unter Allgemein > Katalog-URL ein.
4. Klicke im Store auf "Katalog neu laden".

Für eine eigene Teilen-Seite kannst du den Ordner `share-site` auf einen anderen statischen Host legen. Wenn du die Standard-URL nicht verwendest, passe in DevCord die Freigabe-URL an.

Hinweis zu Vercel oder anderen Hosts: Bundle-URLs im Katalog müssen auf denselben Host zeigen, auf dem die Dateien wirklich liegen.

## Referenz

### Manifest-Felder

| Feld | Pflicht | Beschreibung |
| --- | --- | --- |
| `id` | ja | Stabile Plugin-ID |
| `name` | ja | Anzeigename |
| `version` | ja | Semver-Version |
| `apiVersion` | ja | Aktuell `1` |
| `description` | ja | Kurzbeschreibung |
| `authors` | ja | Liste von Namen |
| `permissions` | ja | Benötigte Rechte |
| `dependencies` | ja | Abhängigkeiten als Objekt |
| `conflicts` | ja | Konflikte als Liste |
| `license` | nein | Lizenzkennung |
| `homepage` | nein | Projektseite |
| `repository` | nein | Quellcode |
| `changelog` | nein | Änderungen |
| `icon` | nein | Icon-URL oder Pfad |
| `screenshots` | nein | Screenshots |
| `categories` | nein | Kategorien |

### Berechtigungen

Discord-Bereiche:

`messages`, `channels`, `guilds`, `users`, `members`, `presence`, `voice`, `commands`, `ui`

Daten-Bereiche:

`messageContent`, `userData`, `guildData`, `channelData`, `settings`, `clipboard`

Netzwerk:

- leeres Array: kein Netzwerkzugriff
- konkrete Hosts: `api.example.com`
- Wildcard: `*.example.com`

### Link-Format

Payload:

```json
{
    "schema": "devcord.plugin",
    "version": 1,
    "manifest": { },
    "bundle": "...optional...",
    "bundleUrl": "https://...optional...",
    "bundleSha256": "...optional, aber empfohlen..."
}
```

Der Payload wird als Base64url kodiert und als Fragment übergeben:

```text
https://devcodermc.github.io/DevCord/#p=<payload>
```

### Wichtige Pfade

| Pfad | Zweck |
| --- | --- |
| `src/plugins` | Eingebaute Plugins |
| `src/userplugins` | Lokale kompilierte Plugins (gitignored) |
| `share-site/` | Statische Teilen-Seite und öffentlicher Katalog |
| `share-site/catalog.json` | Öffentlicher Katalog |
| `share-site/plugins/` | Öffentlich veröffentlichte Bundles |
| `private/` | Private lokale Dateien (gitignored) |
| `docs/` | Dokumentation |

### Wichtige Befehle

```sh
pnpm install
pnpm build
pnpm build --dev
pnpm injectLocal
pnpm uninjectLocal
pnpm watch
pnpm buildWeb --dev
pnpm test:ts
pnpm lint
pnpm checkShare
pnpm test
```

## Fehlerbehebung

### Der Link lässt sich nicht installieren

- Prüfe, ob der Link vollständig kopiert wurde.
- Prüfe, ob die Vorschau im Store Fehler zeigt.
- Wenn "unsigned" angezeigt wird: Entweder ist kein Hash im Link oder der Hash fehlt im Katalog. Ohne aktivierte unsignierte Plugins wird die Installation blockiert.
- Wenn der Hash nicht passt: Bundle oder Link ist beschädigt oder wurde nachträglich verändert.

### Das Plugin erscheint nicht im Store

- Bei öffentlichen Plugins: Steht der Eintrag in `share-site/catalog.json`?
- Ist `visibility` auf `public` gesetzt?
- Wurde nach dem Push der Pages-Workflow erfolgreich ausgeführt?
- Stimmt die Katalog-URL in DevCord?
- Im Store auf "Katalog neu laden" klicken.

### Der Pages-Deploy schlägt fehl

Lokal prüfen:

```sh
pnpm checkShare
```

Häufige Ursachen:

- privater Eintrag im öffentlichen Katalog
- doppelte Plugin-ID
- `bundleUrl` ohne `bundleSha256`
- ungültiger SHA-256

### Discord startet nach Injection nicht

```sh
pnpm uninjectLocal
pnpm build
pnpm injectLocal
```

Wenn das nicht reicht, `pnpm repair` ausführen.

### Ein externes Plugin macht Probleme

1. Plugin deaktivieren.
2. Discord neu laden.
3. Wenn nötig Plugin entfernen.
4. Zugriff im Berechtigungs- oder Datenschutzbereich prüfen.
5. Vor dem nächsten Test ein Profil oder Export als Sicherung anlegen.
