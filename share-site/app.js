/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const { t } = window.DevCordI18n;

const CATALOG_URL = new URL("catalog.json", location.href).href;
const REQUEST_URL = "https://github.com/DevCoderMC/DevCord/issues/new?template=plugin-submission.yml";
const MANIFEST_NAMES = ["manifest.json", "devcord.plugin.json", "plugin.json"];
const BUNDLE_NAMES = ["bundle.js", "plugin.js", "index.js", "dist/bundle.js", "dist/plugin.js"];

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

function installLinkFor(payload) {
    return "devcord://install?p=" + toBase64Url(JSON.stringify(payload));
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

const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function manifestIssues(manifest) {
    const issues = [];

    if (typeof manifest.id !== "string" || !ID_PATTERN.test(manifest.id)) issues.push("id");
    if (typeof manifest.name !== "string" || manifest.name.trim().length < 2) issues.push("name");
    if (typeof manifest.version !== "string" || !VERSION_PATTERN.test(manifest.version)) issues.push("version");
    if (manifest.apiVersion !== 1) issues.push("apiVersion");
    if (typeof manifest.description !== "string" || manifest.description.trim().length < 10) issues.push("description");
    if (!Array.isArray(manifest.authors) || !manifest.authors.length || manifest.authors.some(author => typeof author !== "string")) issues.push("authors");
    if (manifest.permissions == null || typeof manifest.permissions !== "object") issues.push("permissions");

    return issues;
}

function parseGithubRepo(input) {
    const trimmed = input.trim().replace(/\.git$/, "").replace(/\/$/, "");
    const match = trimmed.match(/^(?:https?:\/\/github\.com\/|github:)([^/\s]+)\/([^/\s#]+?)(?:\/(?:tree|blob)\/([^/\s]+)(?:\/(.*))?)?$/i);
    if (match) {
        return {
            owner: match[1],
            repo: match[2],
            ref: match[3] || "HEAD",
            path: (match[4] || "").replace(/\/$/, "")
        };
    }

    const short = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
    if (short) return { owner: short[1], repo: short[2], ref: "HEAD", path: "" };

    return null;
}

function rawGithubUrl(repo, filePath, ref) {
    return `https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/${ref || repo.ref}/${filePath}`;
}

async function fetchGithubJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
}

async function fetchGithubText(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.text();
}

async function resolveGithubRef(repo) {
    if (repo.ref && repo.ref !== "HEAD") return repo.ref;

    for (const ref of ["main", "master"]) {
        const response = await fetch(rawGithubUrl(repo, "README.md", ref), { method: "HEAD" });
        if (response.ok) return ref;
    }
    return "main";
}

async function importFromGithub(input) {
    const repo = parseGithubRepo(input);
    if (!repo) throw new Error(t("import.invalidUrl"));

    const ref = await resolveGithubRef(repo);
    const basePath = repo.path ? repo.path.replace(/^\/+|\/+$/g, "") : "";
    const prefixes = basePath ? [basePath + "/"] : ["", "share/", "plugin/", "src/"];

    let manifest = null;
    let manifestUrl = "";
    for (const prefix of prefixes) {
        for (const name of MANIFEST_NAMES) {
            const url = rawGithubUrl(repo, prefix + name, ref);
            try {
                manifest = await fetchGithubJson(url);
                manifestUrl = url;
                break;
            } catch {
                // try next name
            }
        }
        if (manifest) break;
    }

    if (!manifest || typeof manifest !== "object") {
        throw new Error(t("import.noManifest"));
    }

    const manifestDir = manifestUrl.slice(0, manifestUrl.lastIndexOf("/") + 1);
    let bundle = null;
    let bundleUrl = "";

    const bundleCandidates = [];
    for (const value of [manifest.bundle, manifest.bundleUrl]) {
        if (typeof value !== "string" || !value.trim()) continue;
        if (/^https?:\/\//.test(value)) bundleCandidates.push(value);
        else bundleCandidates.push(new URL(value.replace(/^\.\//, ""), manifestDir).href);
    }

    for (const name of BUNDLE_NAMES) {
        bundleCandidates.push(manifestDir + name);
    }

    for (const url of [...new Set(bundleCandidates)]) {
        try {
            const candidate = await fetchGithubText(url);
            if (!candidate.includes("devcord.register")) continue;
            bundle = candidate;
            bundleUrl = url;
            break;
        } catch {
            // try next
        }
    }

    if (!bundle) throw new Error(t("import.noBundle"));

    const cleanManifest = { ...manifest };
    delete cleanManifest.bundle;
    delete cleanManifest.bundleUrl;
    delete cleanManifest.bundleSha256;

    const required = ["id", "name", "version", "apiVersion", "description", "authors", "permissions"];
    const missing = required.filter(key => cleanManifest[key] == null);
    const issues = manifestIssues(cleanManifest);
    if (missing.length || issues.length) {
        throw new Error(t("import.invalidManifest", { error: [...new Set([...missing, ...issues])].join(", ") }));
    }
    if (!String(bundle).includes("devcord.register")) {
        throw new Error(t("import.invalidBundle"));
    }

    return { manifest: cleanManifest, bundle, bundleUrl, source: `https://github.com/${repo.owner}/${repo.repo}${basePath ? "/" + basePath : ""}` };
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
    const payload = catalogPayload(plugin);

    const actions = [
        el("a", { className: "button", href: installLinkFor(payload) }, [t("import.openInDevcord")]),
        el("button", {
            className: "button ghost",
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
            href: "#p=" + toBase64Url(JSON.stringify(payload)),
            onclick: () => setTimeout(() => updateDetail(true), 0)
        }, [t("plugins.details")])
    ];

    if (plugin.bundleUrl) {
        actions.push(el("a", {
            className: "button ghost",
            href: plugin.bundleUrl,
            download: (manifest.id || "plugin") + ".js"
        }, [t("import.downloadBundle")]));
    }

    return el("article", { className: "card" }, [
        el("div", { className: "card-top" }, [
            el("h3", {}, [manifest.name]),
            el("span", { className: "version" }, ["v" + manifest.version])
        ]),
        el("p", { className: "muted" }, [manifest.description]),
        el("p", { className: "authors" }, [(manifest.authors || []).join(", ")]),
        el("div", { className: "chips" }, perms.map(item => el("span", { className: "chip" }, [item]))),
        el("div", { className: "row" }, actions)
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
    const actions = [
        el("button", { className: "button", onclick: () => copy(location.href, t("common.installLinkCopied")) }, [t("detail.copyInstall")]),
        el("a", { className: "button", href: installLinkFor(sharedPayload) }, [t("import.openInDevcord")]),
        el("button", { className: "button ghost", onclick: () => downloadPayload(sharedPayload) }, [t("detail.downloadJson")])
    ];

    if (sharedPayload.bundleUrl) {
        actions.push(el("a", {
            className: "button ghost",
            href: sharedPayload.bundleUrl,
            download: (manifest.id || "plugin") + ".js"
        }, [t("import.downloadBundle")]));
    }

    body.replaceChildren(
        el("h3", {}, [manifest.name + " " + manifest.version]),
        el("p", {}, [manifest.description]),
        el("p", { className: "authors" }, [(manifest.authors || []).join(", ")]),
        el("div", { className: "chips" }, perms.map(item => el("span", { className: "chip" }, [item]))),
        el("div", { className: "row" }, actions),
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
        const link = linkFor(payload);
        $("share-link").value = link;
        result.classList.remove("hidden");
        $("download").disabled = false;
        $("download").onclick = () => downloadPayload(payload);

        const devcordLink = $("open-devcord");
        devcordLink.href = installLinkFor(payload);

        const bundleDownload = $("download-bundle");
        if (payload.bundle) {
            const bundleBlob = new Blob([payload.bundle], { type: "application/javascript" });
            bundleDownload.href = URL.createObjectURL(bundleBlob);
            bundleDownload.download = (manifest.id || "plugin") + ".js";
        } else {
            bundleDownload.href = payload.bundleUrl;
            bundleDownload.removeAttribute("download");
        }

        status.textContent = t("create.done", { hash: payload.bundleSha256.slice(0, 12) });
    } catch (error) {
        status.textContent = t("create.failed", { error: error.message });
    }
}

async function importGithub() {
    const input = $("github-url").value.trim();
    const status = $("import-status");
    const button = $("import-github");

    if (!input) {
        status.textContent = t("import.invalidUrl");
        return;
    }

    button.disabled = true;
    status.textContent = t("import.loading");

    try {
        const imported = await importFromGithub(input);
        $("manifest").value = JSON.stringify(imported.manifest, null, 4);
        $("manifest").dataset.touched = "1";
        $("bundle-code").value = imported.bundle;
        $("bundle-url").value = "";
        status.textContent = t("import.ready", { name: imported.manifest.name || imported.manifest.id || "plugin" });
        await generate();

        if (imported.bundleUrl) {
            const bundleSha256 = await sha256(imported.bundle);
            $("open-devcord").href = installLinkFor({
                schema: "devcord.plugin",
                version: 1,
                manifest: imported.manifest,
                bundleUrl: imported.bundleUrl,
                bundleSha256
            });
        }

        $("result").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
        status.textContent = t("import.failed", { error: error.message });
    } finally {
        button.disabled = false;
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
    $("import-github").addEventListener("click", importGithub);
    $("github-url").addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            importGithub();
        }
    });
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
