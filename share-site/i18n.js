/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const I18N_STORAGE_KEY = "devcord.lang";
const I18N_LANGUAGES = ["de", "en"];
const I18N_DEFAULT = "de";

const I18N_MESSAGES = {
    de: {
        "meta.title": "DevCord Plugin Links",
        "meta.description": "Teile DevCord-Plugins per Link. Der Link enthält das Bündel und seinen Hash.",
        "brand.subtitle": "Plugin Links",
        "nav.plugins": "Plugins",
        "nav.create": "Link erzeugen",
        "nav.docs": "Dokumentation",
        "nav.legal": "Rechtliches",
        "nav.request": "Plugin vorschlagen",
        "nav.langLabel": "Sprache",
        "hero.title": "Plugins teilen, ohne Store-Zwang",
        "hero.text": "Ein Link enthält Manifest, Bündel und SHA-256-Hash. Beim Installieren prüft DevCord den Hash, bevor irgendetwas ausgeführt wird. Du kannst die Daten auch als Katalog hosten.",
        "hero.viewPlugins": "Plugins ansehen",
        "hero.buildLink": "Eigenen Link bauen",
        "hero.importGithub": "Plugin aus GitHub",
        "detail.title": "Geteiltes Plugin",
        "detail.copyInstall": "Installationslink kopieren",
        "detail.downloadJson": "JSON herunterladen",
        "detail.bundleInline": "Das Bündel ist im Link enthalten.",
        "detail.bundleExternal": "Das Bündel liegt unter {url}.",
        "detail.hash": "SHA-256: {hash}",
        "detail.noHash": "Kein Hash enthalten. DevCord installiert den Link nur, wenn unsignierte Plugins erlaubt sind.",
        "plugins.title": "Community-Plugins",
        "plugins.text": "Hier stehen nur öffentliche Plugins. Private Plugins erscheinen nicht im Katalog und werden ausschließlich als direkter Link geteilt.",
        "plugins.loading": "Katalog wird geladen...",
        "plugins.empty": "Noch keine öffentlichen Plugins.",
        "plugins.count.one": "1 Plugin im Katalog.",
        "plugins.count.other": "{count} Plugins im Katalog.",
        "plugins.failed": "Katalog konnte nicht geladen werden: {error}",
        "plugins.bundleUnreachable": "Bündel nicht erreichbar: {status}",
        "plugins.copyLink": "Link kopieren",
        "plugins.details": "Details",
        "create.title": "Link erzeugen",
        "create.text": "Manifest einfügen und entweder eine Bündel-URL oder den JavaScript-Code. Alles bleibt im Browser, es gibt keinen Server und keine Speicherung.",
        "create.manifestLabel": "Manifest (JSON)",
        "create.bundleUrlLabel": "Bündel-URL (optional)",
        "create.bundleCodeLabel": "Bündel-Code (optional, hat Vorrang)",
        "create.generate": "Link erzeugen",
        "create.resultLabel": "Fertiger Link",
        "create.done": "Link erzeugt. Er enthält den Hash {hash}...",
        "create.invalidJson": "Manifest ist kein gültiges JSON: {error}",
        "create.missingBundle": "Bitte eine Bündel-URL oder Code einfügen.",
        "create.failed": "Fehler: {error}",
        "import.label": "Aus GitHub-Repo laden (optional)",
        "import.hint": "Repo-Link einfügen. Die Seite sucht nach manifest.json und bundle.js, prüft das Plugin und erzeugt den Link.",
        "import.button": "Repo prüfen",
        "import.loading": "Repo wird geprüft...",
        "import.ready": "Plugin gefunden: {name}. Link wurde erzeugt.",
        "import.failed": "Import fehlgeschlagen: {error}",
        "import.invalidUrl": "Bitte einen GitHub-Repo-Link einfügen.",
        "import.noManifest": "Kein Plugin-Manifest gefunden. Erwartet manifest.json im Repo.",
        "import.noBundle": "Kein Bundle gefunden. Erwartet bundle.js oder plugin.js im Repo.",
        "import.invalidManifest": "Manifest ist unvollständig oder ungültig: {error}",
        "import.invalidBundle": "Die Datei sieht nicht wie ein DevCord-Plugin aus (devcord.register fehlt).",
        "import.openInDevcord": "In DevCord installieren",
        "import.downloadBundle": "Bundle herunterladen",
        "import.openHint": "Der DevCord-Button funktioniert, wenn DevCord auf diesem Gerät installiert ist. Sonst nutze den Link oben über \"Per Link installieren\" im Plugin Store.",
        "create.sampleManifest": `{
    "id": "my-plugin",
    "name": "My Plugin",
    "version": "1.0.0",
    "apiVersion": 1,
    "description": "Beschreibe kurz, was das Plugin macht.",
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
}`,
        "catalog.title": "Katalog für den Store",
        "catalog.text": "Trage diese URL in den Einstellungen unter \"Katalog-URL\" ein, dann erscheinen die öffentlichen Plugins im Store:",
        "catalog.copy": "Kopieren",
        "submit.title": "Plugin einreichen",
        "submit.text": "Öffentliche Plugins gehören in den Katalog. Reiche dein Bündel mit Manifest und Berechtigungen über das Formular ein. Eine Aufnahme ist keine Sicherheitsgarantie.",
        "submit.button": "Formular öffnen",
        "common.copied": "Kopiert.",
        "common.installLinkCopied": "Installationslink kopiert.",
        "common.catalogCopied": "Katalog-URL kopiert.",
        "common.copyPrompt": "Kopieren:",
        "perm.discord": "Discord: {value}",
        "perm.data": "Daten: {value}",
        "perm.network": "Netzwerk: {value}",
        "perm.settings": "Einstellungen: {value}",
        "perm.storage": "Speicher",
        "perm.ui": "Oberfläche",
        "footer.imprint": "Impressum",
        "footer.terms": "Nutzungsbedingungen",
        "footer.privacy": "Datenschutz",
        "footer.disclaimer": "DevCord ist ein Discord-Client-Mod. Nutzung auf eigenes Risiko.",
        "legal.title": "Rechtliches",
        "legal.metaTitle": "Rechtliches - DevCord Plugin Links",
        "legal.metaDescription": "Impressum, Nutzungsbedingungen und Datenschutz für die DevCord Plugin-Links.",
        "legal.intro": "Diese Seite beschreibt, wer die Plugin-Links betreibt, welche Regeln für die Nutzung gelten und welche Daten verarbeitet werden.",
        "legal.updated": "Stand: 5. Dezember 2026",
        "legal.back": "Zurück zu den Plugin-Links",
        "legal.imprint.title": "Impressum",
        "legal.imprint.blocks": [
            "Anbieter: DevCoder (GitHub: DevCoderMC). Das Angebot ist ein privates Open-Source-Projekt ohne kommerzielle Absicht.",
            "Kontakt: ausschließlich über GitHub. Fragen, Fehler und Plugin-Vorschläge gehören in die Issues unter https://github.com/DevCoderMC/DevCord/issues. Ein Kontakt per Post wird nicht angeboten.",
            "Verantwortlich für den Inhalt: DevCoder, erreichbar über das genannte Repository.",
            "Das Projekt steht in keiner Verbindung zu Discord Inc. und wird von Discord nicht unterstützt oder gesponsert.",
            "Hinweis: Dies ist ein privates, nicht kommerzielles Projekt. Eine Postanschrift ist daher nicht angegeben."
        ],
        "legal.terms.title": "Nutzungsbedingungen",
        "legal.terms.blocks": [
            "Die Seite stellt Installationslinks und einen Katalog für DevCord-Plugins bereit. Die Nutzung ist freiwillig und erfolgt auf eigenes Risiko.",
            "Plugins sind fremder Code. Sie laufen in der Sandbox von DevCord und erhalten nur die Berechtigungen aus ihrem Manifest. Eine Prüfung findet nur insoweit statt, wie sie für die Aufnahme in den Katalog nötig ist. Das ist keine Sicherheitsgarantie.",
            "Es besteht kein Anspruch auf Verfügbarkeit, Vollständigkeit oder Fehlerfreiheit. Links und Katalogeinträge können jederzeit geändert oder entfernt werden.",
            "Der Quellcode des Projekts steht unter der GNU General Public License 3.0 oder später. Für eingereichte Plugins gilt die Lizenz aus dem jeweiligen Manifest.",
            "Wer ein Plugin einreicht, versichert, dass die nötigen Rechte vorliegen, dass der Code keine Schadfunktionen enthält und dass keine Rechte Dritter verletzt werden. Der Betreiber darf Einträge ohne Angabe von Gründen ablehnen oder entfernen.",
            "Die Haftung richtet sich nach den gesetzlichen Vorschriften. Für Schäden aus der Nutzung fremder Plugins wird, soweit gesetzlich zulässig, keine Haftung übernommen."
        ],
        "legal.privacy.title": "Datenschutz",
        "legal.privacy.blocks": [
            "Diese Seite ist statisch. Sie setzt keine Cookies, verwendet kein Tracking, keine Analyse und keine Werbung.",
            "Sprache: Die gewählte Sprache wird im localStorage des Browsers gespeichert. Diese Angabe bleibt lokal und wird nicht übertragen. Sie lässt sich jederzeit über die Browsereinstellungen löschen.",
            "Links: Plugin-Daten liegen im Fragment der URL, also hinter dem Zeichen #. Fragmente werden vom Browser nicht an den Server gesendet. Der Server sieht nur den Pfad.",
            "Hosting: Die Seite wird über GitHub Pages bereitgestellt. GitHub kann beim Abruf technische Daten wie IP-Adresse, Zeitpunkt und abgerufene Datei in Server-Logs verarbeiten. Verantwortlich ist GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. Weitere Informationen: https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
            "Plugins: Nach der Installation lädt DevCord das Bündel von dieser Seite oder direkt aus dem Link. Danach läuft das Plugin lokal im Client. Welche Daten ein Plugin verarbeitet, steht in seinem Manifest unter network, data und storage. Der Betreiber dieser Seite erhält davon nichts.",
            "Rechtsgrundlage: Die Verarbeitung der technischen Zugriffsdaten durch den Hoster stützt sich auf berechtigte Interessen an einem sicheren und stabilen Betrieb (Art. 6 Abs. 1 lit. f DSGVO).",
            "Rechte: Betroffene Personen haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Widerspruch. Beschwerden können bei einer Datenschutz-Aufsichtsbehörde eingereicht werden."
        ]
    },
    en: {
        "meta.title": "DevCord Plugin Links",
        "meta.description": "Share DevCord plugins with a link. The link contains the bundle and its hash.",
        "brand.subtitle": "Plugin Links",
        "nav.plugins": "Plugins",
        "nav.create": "Create link",
        "nav.docs": "Documentation",
        "nav.legal": "Legal",
        "nav.request": "Submit a plugin",
        "nav.langLabel": "Language",
        "hero.title": "Share plugins without a store",
        "hero.text": "A link contains the manifest, the bundle and its SHA-256 hash. DevCord checks the hash before it runs anything. You can also host the data as a catalog.",
        "hero.viewPlugins": "Browse plugins",
        "hero.buildLink": "Build your own link",
        "hero.importGithub": "Plugin from GitHub",
        "detail.title": "Shared plugin",
        "detail.copyInstall": "Copy install link",
        "detail.downloadJson": "Download JSON",
        "detail.bundleInline": "The bundle is included in the link.",
        "detail.bundleExternal": "The bundle is loaded from {url}.",
        "detail.hash": "SHA-256: {hash}",
        "detail.noHash": "No hash included. DevCord only installs this link when unsigned plugins are allowed.",
        "plugins.title": "Community plugins",
        "plugins.text": "Only public plugins are listed here. Private plugins stay out of the catalog and are shared as a direct link only.",
        "plugins.loading": "Loading catalog...",
        "plugins.empty": "No public plugins yet.",
        "plugins.count.one": "1 plugin in the catalog.",
        "plugins.count.other": "{count} plugins in the catalog.",
        "plugins.failed": "Could not load the catalog: {error}",
        "plugins.bundleUnreachable": "Bundle not reachable: {status}",
        "plugins.copyLink": "Copy link",
        "plugins.details": "Details",
        "create.title": "Create a link",
        "create.text": "Paste a manifest and either a bundle URL or the JavaScript. Everything stays in the browser, there is no server and no storage.",
        "create.manifestLabel": "Manifest (JSON)",
        "create.bundleUrlLabel": "Bundle URL (optional)",
        "create.bundleCodeLabel": "Bundle code (optional, takes precedence)",
        "create.generate": "Create link",
        "create.resultLabel": "Ready link",
        "create.done": "Link created. It contains the hash {hash}...",
        "create.invalidJson": "Manifest is not valid JSON: {error}",
        "create.missingBundle": "Add a bundle URL or some code.",
        "create.failed": "Error: {error}",
        "import.label": "Load from GitHub repo (optional)",
        "import.hint": "Paste a repo link. The page looks for manifest.json and bundle.js, checks the plugin and creates the link.",
        "import.button": "Check repo",
        "import.loading": "Checking repo...",
        "import.ready": "Plugin found: {name}. Link created.",
        "import.failed": "Import failed: {error}",
        "import.invalidUrl": "Paste a GitHub repo link.",
        "import.noManifest": "No plugin manifest found. Expected manifest.json in the repo.",
        "import.noBundle": "No bundle found. Expected bundle.js or plugin.js in the repo.",
        "import.invalidManifest": "Manifest is incomplete or invalid: {error}",
        "import.invalidBundle": "The file does not look like a DevCord plugin (missing devcord.register).",
        "import.openInDevcord": "Install in DevCord",
        "import.downloadBundle": "Download bundle",
        "import.openHint": "The DevCord button works when DevCord is installed on this device. Otherwise use the link above via \"Install from link\" in the Plugin Store.",
        "create.sampleManifest": `{
    "id": "my-plugin",
    "name": "My Plugin",
    "version": "1.0.0",
    "apiVersion": 1,
    "description": "Describe what the plugin does.",
    "authors": ["Your name"],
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
}`,
        "catalog.title": "Catalog for the store",
        "catalog.text": "Enter this URL in the settings under \"Catalog URL\" to show the public plugins in the store:",
        "catalog.copy": "Copy",
        "submit.title": "Submit a plugin",
        "submit.text": "Public plugins belong in the catalog. Submit your bundle with manifest and permissions through the form. Being listed is not a security guarantee.",
        "submit.button": "Open the form",
        "common.copied": "Copied.",
        "common.installLinkCopied": "Install link copied.",
        "common.catalogCopied": "Catalog URL copied.",
        "common.copyPrompt": "Copy:",
        "perm.discord": "Discord: {value}",
        "perm.data": "Data: {value}",
        "perm.network": "Network: {value}",
        "perm.settings": "Settings: {value}",
        "perm.storage": "Storage",
        "perm.ui": "Interface",
        "footer.imprint": "Imprint",
        "footer.terms": "Terms of use",
        "footer.privacy": "Privacy",
        "footer.disclaimer": "DevCord is a Discord client mod. Use at your own risk.",
        "legal.title": "Legal",
        "legal.metaTitle": "Legal - DevCord Plugin Links",
        "legal.metaDescription": "Imprint, terms of use and privacy for the DevCord plugin links.",
        "legal.intro": "This page explains who runs the plugin links, which rules apply to their use and which data is processed.",
        "legal.updated": "Last updated: 5 December 2026",
        "legal.back": "Back to the plugin links",
        "legal.imprint.title": "Imprint",
        "legal.imprint.blocks": [
            "Provider: DevCoder (GitHub: DevCoderMC). This is a private open source project without a commercial purpose.",
            "Contact: through GitHub only. Questions, bugs and plugin submissions belong in the issues at https://github.com/DevCoderMC/DevCord/issues. There is no contact by mail.",
            "Responsible for the content: DevCoder, reachable through the repository above.",
            "This project is not affiliated with Discord Inc. and is not supported or sponsored by Discord.",
            "Note: this is a private, non-commercial project, so no postal address is published."
        ],
        "legal.terms.title": "Terms of use",
        "legal.terms.blocks": [
            "The site provides install links and a catalog for DevCord plugins. Use is voluntary and at your own risk.",
            "Plugins are third-party code. They run in the DevCord sandbox and only receive the permissions from their manifest. Code is reviewed only as far as needed for a catalog listing. That is not a security guarantee.",
            "There is no claim to availability, completeness or freedom from errors. Links and catalog entries can change or disappear at any time.",
            "The project source is licensed under the GNU General Public License 3.0 or later. Submitted plugins use the license stated in their manifest.",
            "By submitting a plugin you confirm that you hold the necessary rights, that the code contains no malicious behaviour and that no third-party rights are violated. The operator may reject or remove entries without giving a reason.",
            "Liability follows the statutory rules. Liability for damage caused by third-party plugins is excluded as far as legally permitted."
        ],
        "legal.privacy.title": "Privacy",
        "legal.privacy.blocks": [
            "This site is static. It sets no cookies and uses no tracking, analytics or advertising.",
            "Language: the selected language is stored in the browser localStorage. It stays local and is not transmitted. You can delete it through your browser settings at any time.",
            "Links: plugin data lives in the URL fragment, after the # character. Browsers do not send fragments to the server. The server only sees the path.",
            "Hosting: the site is served by GitHub Pages. GitHub may process technical data such as IP address, time and requested file in server logs. The controller is GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. More information: https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
            "Plugins: after installation DevCord loads the bundle from this site or directly from the link. The plugin then runs locally in the client. Which data a plugin processes is declared in its manifest under network, data and storage. The operator of this site receives none of it.",
            "Legal basis: the host processes technical access data based on legitimate interests in a secure and stable operation (Art. 6(1)(f) GDPR).",
            "Rights: data subjects have the right to access, rectification, erasure, restriction of processing and objection. Complaints can be filed with a data protection supervisory authority."
        ]
    }
};

function detectLang() {
    const fromQuery = new URLSearchParams(location.search).get("lang");
    let stored = null;
    try {
        stored = localStorage.getItem(I18N_STORAGE_KEY);
    } catch {
        stored = null;
    }

    const preferred = fromQuery || stored || (navigator.language || "").slice(0, 2);
    return I18N_LANGUAGES.includes(preferred) ? preferred : I18N_DEFAULT;
}

let i18nLang = detectLang();

function i18n(key, vars) {
    const table = I18N_MESSAGES[i18nLang] || I18N_MESSAGES[I18N_DEFAULT];
    let value = table[key] ?? I18N_MESSAGES[I18N_DEFAULT][key] ?? key;

    if (typeof value === "string" && vars) {
        for (const [name, replacement] of Object.entries(vars)) {
            value = value.replaceAll("{" + name + "}", String(replacement));
        }
    }

    return value;
}

function i18nApply(root) {
    const scope = root || document;
    document.documentElement.lang = i18nLang;

    for (const node of scope.querySelectorAll("[data-i18n]")) {
        node.textContent = i18n(node.dataset.i18n);
    }
    for (const node of scope.querySelectorAll("[data-i18n-placeholder]")) {
        node.placeholder = i18n(node.dataset.i18nPlaceholder);
    }
    for (const node of scope.querySelectorAll("[data-i18n-title]")) {
        node.title = i18n(node.dataset.i18nTitle);
    }
    for (const node of scope.querySelectorAll("[data-i18n-content]")) {
        node.content = i18n(node.dataset.i18nContent);
    }
    for (const node of scope.querySelectorAll("[data-i18n-aria-label]")) {
        node.setAttribute("aria-label", i18n(node.dataset.i18nAriaLabel));
    }
    for (const node of scope.querySelectorAll("[data-lang]")) {
        const active = node.dataset.lang === i18nLang;
        node.classList.toggle("active", active);
        node.setAttribute("aria-pressed", String(active));
    }
}

function i18nSetLang(lang) {
    if (!I18N_LANGUAGES.includes(lang)) return;

    i18nLang = lang;
    try {
        localStorage.setItem(I18N_STORAGE_KEY, lang);
    } catch {
        // Storage can be blocked, the page still switches for this visit.
    }

    i18nApply();
    window.dispatchEvent(new CustomEvent("devcord:lang", { detail: { lang } }));
}

document.addEventListener("click", event => {
    const button = event.target instanceof Element ? event.target.closest("[data-lang]") : null;
    if (button) i18nSetLang(button.dataset.lang);
});

i18nApply();

window.DevCordI18n = {
    apply: i18nApply,
    getLang: () => i18nLang,
    languages: I18N_LANGUAGES,
    setLang: i18nSetLang,
    t: i18n
};
