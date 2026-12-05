/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const CATALOG_URL = new URL("catalog.json", location.href).href;
const REQUEST_URL = "https://github.com/DevCoderMC/DevCord/issues/new?template=plugin-submission.yml";

const $ = id => document.getElementById(id);

function toast(message) {
    const node = $("toast");
    node.textContent = message;
    node.classList.remove("hidden");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.add("hidden"), 2600);
}

function toBase64Url(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);

    return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(value) {
    const base64 = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));

    return new TextDecoder().decode(bytes);
}

async function sha256(text) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function readPayload() {
    const { hash } = location;
    if (!hash.startsWith("#p=")) return null;

    try {
        return JSON.parse(fromBase64Url(decodeURIComponent(hash.slice(3))));
    } catch {
        return null;
    }
}

async function copy(text, message) {
    try {
        await navigator.clipboard.writeText(text);
        toast(message || "Kopiert.");
    } catch {
        window.prompt("Kopieren:", text);
    }
}

function linkFor(payload) {
    return location.origin + location.pathname + "#p=" + toBase64Url(JSON.stringify(payload));
}

function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.assign(node, props || {});
    for (const child of children || []) {
        node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
}

function permissionList(permissions) {
    const list = [];
    for (const area of permissions.discord || []) list.push("Discord: " + area);
    for (const scope of permissions.data || []) list.push("Daten: " + scope);
    for (const host of permissions.network || []) list.push("Netzwerk: " + host);
    if (permissions.settings && permissions.settings !== "none") list.push("Einstellungen: " + permissions.settings);
    if (permissions.storage) list.push("Speicher");
    if (permissions.ui) list.push("Oberfläche");
    return list;
}

async function bundleFor(plugin) {
    if (plugin.bundle) return plugin.bundle;
    const response = await fetch(plugin.bundleUrl);
    if (!response.ok) throw new Error("Bündel nicht erreichbar: " + response.status);

    return response.text();
}

async function sharePayload(plugin) {
    const bundle = await bundleFor(plugin);
    const bundleSha256 = await sha256(bundle);

    return {
        schema: "devcord.plugin",
        version: 1,
        manifest: plugin.manifest,
        bundle,
        bundleSha256
    };
}

function catalogPayload(plugin) {
    return {
        schema: "devcord.plugin",
        version: 1,
        manifest: plugin.manifest,
        bundleUrl: plugin.bundleUrl,
        bundleSha256: plugin.bundleSha256
    };
}

function pluginCard(plugin) {
    const { manifest } = plugin;
    const perms = permissionList(manifest.permissions);

    const card = el("article", { className: "card" }, [
        el("div", { className: "card-top" }, [
            el("h3", {}, [manifest.name]),
            el("span", { className: "version" }, ["v" + manifest.version])
        ]),
        el("p", { className: "muted" }, [manifest.description]),
        el("p", { className: "authors" }, [(manifest.authors || []).join(", ")]),
        el("div", { className: "chips" }, perms.map(item => el("span", { className: "chip" }, [item]))),
        el("div", { className: "row" }, [
            el("button", {
                className: "button",
                onclick: async event => {
                    const button = event.currentTarget;
                    button.disabled = true;
                    try {
                        const link = linkFor(await sharePayload(plugin));
                        await copy(link, "Installationslink kopiert.");
                    } catch (error) {
                        toast(error.message);
                    } finally {
                        button.disabled = false;
                    }
                }
            }, ["Link kopieren"]),
            el("a", {
                className: "button ghost",
                href: "#p=" + toBase64Url(JSON.stringify(catalogPayload(plugin))),
                onclick: () => setTimeout(showDetail, 0)
            }, ["Details"])
        ])
    ]);

    return card;
}

async function loadCatalog() {
    const status = $("catalog-status");
    const grid = $("plugin-grid");

    try {
        const response = await fetch(CATALOG_URL);
        if (!response.ok) throw new Error("HTTP " + response.status);
        const catalog = await response.json();
        const plugins = (Array.isArray(catalog.plugins) ? catalog.plugins : []).filter(plugin => plugin.visibility !== "private");

        status.textContent = plugins.length
            ? plugins.length + (plugins.length === 1 ? " Plugin im Katalog." : " Plugins im Katalog.")
            : "Noch keine öffentlichen Plugins. Private Plugins teilst du direkt per Link.";
        grid.replaceChildren(...plugins.map(pluginCard));
    } catch (error) {
        status.textContent = "Katalog konnte nicht geladen werden: " + error.message;
    }
}

function showDetail() {
    const payload = readPayload();
    const panel = $("detail");
    const body = $("detail-body");
    if (!payload || !payload.manifest) {
        panel.classList.add("hidden");
        return;
    }

    const { manifest } = payload;
    const perms = permissionList(manifest.permissions);

    body.replaceChildren(
        el("h3", {}, [manifest.name + " " + manifest.version]),
        el("p", {}, [manifest.description]),
        el("p", { className: "authors" }, [(manifest.authors || []).join(", ")]),
        el("div", { className: "chips" }, perms.map(item => el("span", { className: "chip" }, [item]))),
        el("div", { className: "row" }, [
            el("button", { className: "button", onclick: () => copy(location.href, "Installationslink kopiert.") }, ["Installationslink kopieren"]),
            el("button", { className: "button ghost", onclick: () => downloadPayload(payload) }, ["JSON herunterladen"])
        ]),
        el("p", { className: "muted" }, [
            payload.bundle ? "Das Bündel ist im Link enthalten." : "Das Bündel liegt unter " + (payload.bundleUrl || "einer externen URL") + "."
        ]),
        el("p", { className: "muted" }, [
            payload.bundleSha256
                ? "SHA-256: " + payload.bundleSha256
                : "Kein Hash enthalten. DevCord installiert den Link nur, wenn unsignierte Plugins erlaubt sind."
        ])
    );

    panel.classList.remove("hidden");
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function downloadPayload(payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = (payload.manifest?.id || "plugin") + ".devcord.json";
    link.click();
    URL.revokeObjectURL(link.href);
}

async function generate() {
    const status = $("create-status");
    const result = $("result");

    let manifest;
    try {
        manifest = JSON.parse($("manifest").value);
    } catch (error) {
        status.textContent = "Manifest ist kein gültiges JSON: " + error.message;
        return;
    }

    const code = $("bundle-code").value.trim();
    const bundleUrl = $("bundle-url").value.trim();

    if (!code && !bundleUrl) {
        status.textContent = "Bitte eine Bündel-URL oder Code einfügen.";
        return;
    }

    try {
        const plugin = { manifest };
        if (code) plugin.bundle = code;
        else plugin.bundleUrl = bundleUrl;

        const payload = await sharePayload(plugin);
        $("share-link").value = linkFor(payload);
        result.classList.remove("hidden");
        $("download").disabled = false;
        $("download").onclick = () => downloadPayload(payload);
        status.textContent = "Link erzeugt. Er enthält den Hash " + payload.bundleSha256.slice(0, 12) + "...";
    } catch (error) {
        status.textContent = "Fehler: " + error.message;
    }
}

function init() {
    $("request-link").href = REQUEST_URL;
    $("catalog-url").value = CATALOG_URL;

    $("copy-catalog").addEventListener("click", () => copy($("catalog-url").value, "Katalog-URL kopiert."));
    $("generate").addEventListener("click", generate);
    $("copy-link").addEventListener("click", () => copy($("share-link").value, "Installationslink kopiert."));
    window.addEventListener("hashchange", () => {
        if (readPayload()) showDetail();
        else $("detail").classList.add("hidden");
    });

    loadCatalog().then(() => {
        if (readPayload()) showDetail();
    });
}

init();
