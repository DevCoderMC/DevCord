/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const { t } = window.DevCordI18n;

const CATALOG_URL = new URL("catalog.json", location.href).href;
const REQUEST_URL = "https://github.com/DevCoderMC/DevCord/issues/new?template=plugin-submission.yml";

const $ = id => document.getElementById(id);

let catalogPlugins = [];
let catalogLoaded = false;
let catalogError = null;
let sharedPayload = null;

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
        toast(message || t("common.copied"));
    } catch {
        window.prompt(t("common.copyPrompt"), text);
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
    const {
        discord = [],
        data = [],
        network = [],
        settings = "none",
        storage = false,
        ui = false
    } = permissions || {};
    const list = [];

    for (const area of discord) list.push(t("perm.discord", { value: area }));
    for (const scope of data) list.push(t("perm.data", { value: scope }));
    for (const host of network) list.push(t("perm.network", { value: host }));
    if (settings && settings !== "none") list.push(t("perm.settings", { value: settings }));
    if (storage) list.push(t("perm.storage"));
    if (ui) list.push(t("perm.ui"));

    return list;
}

async function bundleFor(plugin) {
    if (plugin.bundle) return plugin.bundle;
    const response = await fetch(plugin.bundleUrl);
    if (!response.ok) throw new Error(t("plugins.bundleUnreachable", { status: response.status }));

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

    return el("article", { className: "card" }, [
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
                        await copy(link, t("common.installLinkCopied"));
                    } catch (error) {
                        toast(error.message);
                    } finally {
                        button.disabled = false;
                    }
                }
            }, [t("plugins.copyLink")]),
            el("a", {
                className: "button ghost",
                href: "#p=" + toBase64Url(JSON.stringify(catalogPayload(plugin))),
                onclick: () => setTimeout(() => updateDetail(true), 0)
            }, [t("plugins.details")])
        ])
    ]);
}

function renderCatalog() {
    const status = $("catalog-status");
    const grid = $("plugin-grid");

    if (!catalogLoaded) {
        status.textContent = t("plugins.loading");
        return;
    }
    if (catalogError) {
        status.textContent = t("plugins.failed", { error: catalogError });
        return;
    }
    if (!catalogPlugins.length) {
        status.textContent = t("plugins.empty");
        grid.replaceChildren();
        return;
    }

    status.textContent = catalogPlugins.length === 1
        ? t("plugins.count.one")
        : t("plugins.count.other", { count: catalogPlugins.length });
    grid.replaceChildren(...catalogPlugins.map(pluginCard));
}

async function loadCatalog() {
    try {
        const response = await fetch(CATALOG_URL);
        if (!response.ok) throw new Error("HTTP " + response.status);
        const catalog = await response.json();
        catalogPlugins = (Array.isArray(catalog.plugins) ? catalog.plugins : [])
            .filter(plugin => plugin.visibility !== "private");
    } catch (error) {
        catalogError = error.message;
    } finally {
        catalogLoaded = true;
        renderCatalog();
    }
}

function renderDetail() {
    const panel = $("detail");
    const body = $("detail-body");

    if (!sharedPayload || !sharedPayload.manifest) {
        panel.classList.add("hidden");
        return;
    }

    const { manifest } = sharedPayload;
    const perms = permissionList(manifest.permissions);

    body.replaceChildren(
        el("h3", {}, [manifest.name + " " + manifest.version]),
        el("p", {}, [manifest.description]),
        el("p", { className: "authors" }, [(manifest.authors || []).join(", ")]),
        el("div", { className: "chips" }, perms.map(item => el("span", { className: "chip" }, [item]))),
        el("div", { className: "row" }, [
            el("button", { className: "button", onclick: () => copy(location.href, t("common.installLinkCopied")) }, [t("detail.copyInstall")]),
            el("button", { className: "button ghost", onclick: () => downloadPayload(sharedPayload) }, [t("detail.downloadJson")])
        ]),
        el("p", { className: "muted" }, [
            sharedPayload.bundle
                ? t("detail.bundleInline")
                : t("detail.bundleExternal", { url: sharedPayload.bundleUrl || "" })
        ]),
        el("p", { className: "muted" }, [
            sharedPayload.bundleSha256
                ? t("detail.hash", { hash: sharedPayload.bundleSha256 })
                : t("detail.noHash")
        ])
    );

    panel.classList.remove("hidden");
}

function updateDetail(scroll) {
    sharedPayload = readPayload();
    renderDetail();
    if (scroll && sharedPayload) {
        $("detail").scrollIntoView({ behavior: "smooth", block: "start" });
    }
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
        status.textContent = t("create.invalidJson", { error: error.message });
        return;
    }

    const code = $("bundle-code").value.trim();
    const bundleUrl = $("bundle-url").value.trim();

    if (!code && !bundleUrl) {
        status.textContent = t("create.missingBundle");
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
        status.textContent = t("create.done", { hash: payload.bundleSha256.slice(0, 12) });
    } catch (error) {
        status.textContent = t("create.failed", { error: error.message });
    }
}

function applyManifestSample() {
    const field = $("manifest");
    if (field.dataset.touched) return;

    field.value = t("create.sampleManifest");
}

function init() {
    $("request-link").href = REQUEST_URL;
    $("submit-link").href = REQUEST_URL;
    $("catalog-url").value = CATALOG_URL;

    $("manifest").addEventListener("input", event => {
        event.currentTarget.dataset.touched = "1";
    });
    $("copy-catalog").addEventListener("click", () => copy($("catalog-url").value, t("common.catalogCopied")));
    $("generate").addEventListener("click", generate);
    $("copy-link").addEventListener("click", () => copy($("share-link").value, t("common.installLinkCopied")));
    window.addEventListener("hashchange", () => updateDetail(true));
    window.addEventListener("devcord:lang", () => {
        applyManifestSample();
        renderCatalog();
        renderDetail();
    });

    applyManifestSample();
    loadCatalog().then(() => updateDetail(false));
}

init();
