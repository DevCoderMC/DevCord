/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addContextMenuPatch, findGroupChildrenByChildId, NavContextMenuPatchCallback, removeContextMenuPatch } from "@api/ContextMenu";
import { Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import { Menu, React } from "@webpack/common";

import { t } from "./i18n";
import { hasGrant, isHostAllowed } from "./permissions";
import { loadInstalled, loadPermissions, loadPluginData, savePluginData } from "./storage";
import { InstalledPlugin } from "./types";

const logger = new Logger("DevCordRuntime", "#5865f2");

interface RuntimeHandle {
    pluginId: string;
    iframe: HTMLIFrameElement;
    url: string;
    ready: boolean;
    startedAt: number;
    timers: number[];
}

const handles = new Map<string, RuntimeHandle>();
const performance = new Map<string, number>();

const BOOTSTRAP = `
(function () {
    "use strict";
    var pending = new Map();
    var nextId = 1;
    var listeners = new Map();
    var container = null;

    function call(method, args) {
        return new Promise(function (resolve, reject) {
            var id = nextId++;
            pending.set(id, { resolve: resolve, reject: reject });
            parent.postMessage({ source: "devcord-plugin", id: id, method: method, args: args }, "*");
        });
    }

    function on(method, fn) {
        var list = listeners.get(method) || [];
        list.push(fn);
        listeners.set(method, list);
    }

    var api = {
        notify: function (title, body) { return call("notify", [title, body]); },
        storage: {
            get: function (key) { return call("storage.get", [key]); },
            set: function (key, value) { return call("storage.set", [key, value]); }
        },
        settings: {
            get: function () { return call("settings.get", []); },
            set: function (values) { return call("settings.set", [values]); }
        },
        http: function (url, init) { return call("http", [url, init]); },
        log: function () { return call("log", Array.prototype.slice.call(arguments)); },
        on: function (event, handler) { on(event, handler); },
        render: function (element) {
            if (!container) {
                container = document.createElement("div");
                document.body.appendChild(container);
            }
            container.replaceChildren(element);
        },
        menu: {
            addTextareaItem: function (item) {
                on("menu:" + item.id, function () {
                    try { item.onSelect(); } catch (error) { console.error(error); }
                });
                return call("menu.addTextareaItem", [{ id: item.id, label: item.label }]);
            }
        },
        chat: {
            insertText: function (text) { return call("chat.insertText", [text]); }
        },
        guilds: {
            getSelectedId: function () { return call("guilds.getSelectedId", []); },
            getEmoji: function (guildId, name) { return call("guilds.getEmoji", [guildId, name]); }
        }
    };

    var registration = null;

    window.devcord = {
        register: function (def) {
            registration = def;
            parent.postMessage({ source: "devcord-plugin", method: "registered" }, "*");
        }
    };

    window.addEventListener("message", function (event) {
        var data = event.data;
        if (!data || data.source !== "devcord-host") return;

        if (data.type === "reply" && pending.has(data.id)) {
            var entry = pending.get(data.id);
            pending.delete(data.id);
            if (data.error) entry.reject(new Error(data.error));
            else entry.resolve(data.result);
            return;
        }

        if (data.type === "event") {
            var list = listeners.get(data.event) || [];
            for (var i = 0; i < list.length; i++) {
                try { list[i](data.payload); } catch (error) { console.error(error); }
            }
            return;
        }

        if (data.type === "start") {
            if (!registration || typeof registration.start !== "function") {
                parent.postMessage({ source: "devcord-plugin", method: "started", error: "Plugin did not register a start function" }, "*");
                return;
            }
            Promise.resolve()
                .then(function () { return registration.start(api); })
                .then(function () {
                    parent.postMessage({ source: "devcord-plugin", method: "started" }, "*");
                })
                .catch(function (error) {
                    parent.postMessage({ source: "devcord-plugin", method: "started", error: String(error && error.message || error) }, "*");
                });
            return;
        }

        if (data.type === "stop") {
            try {
                if (registration && typeof registration.stop === "function") registration.stop();
            } catch (error) {
                console.error(error);
            }
            parent.postMessage({ source: "devcord-plugin", method: "stopped" }, "*");
        }
    });

    parent.postMessage({ source: "devcord-plugin", method: "hello" }, "*");
})();
`;

function buildDocument(code: string): string {
    const safeCode = code.replaceAll("</script", "<\\/script");
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
</head>
<body>
<script>${BOOTSTRAP}</script>
<script>${safeCode}</script>
</body>
</html>`;
}

function reply(target: Window, id: number, result?: unknown, error?: string) {
    target.postMessage({ source: "devcord-host", type: "reply", id, result, error }, "*");
}

interface RegisteredMenuItem {
    pluginId: string;
    itemId: string;
    patch: NavContextMenuPatchCallback;
}

const menuItems = new Map<string, RegisteredMenuItem[]>();

function sendEvent(handle: RuntimeHandle, event: string, payload?: unknown) {
    handle.iframe.contentWindow?.postMessage({ source: "devcord-host", type: "event", event, payload }, "*");
}

function registerTextareaItem(handle: RuntimeHandle, itemId: string, label: string) {
    const items = menuItems.get(handle.pluginId) ?? [];
    if (items.some(item => item.itemId === itemId)) return;

    const patch: NavContextMenuPatchCallback = children => {
        const item = React.createElement(Menu.MenuItem, {
            id: `devcord-runtime-${handle.pluginId}-${itemId}`,
            label,
            action: () => sendEvent(handle, `menu:${itemId}`)
        });

        const group = findGroupChildrenByChildId("paste", children);
        if (group) group.push(item);
        else children.push(React.createElement(Menu.MenuSeparator), item);
    };

    addContextMenuPatch("textarea-context", patch);
    items.push({ pluginId: handle.pluginId, itemId, patch });
    menuItems.set(handle.pluginId, items);
}

function unregisterMenuItems(pluginId: string) {
    const items = menuItems.get(pluginId);
    if (!items) return;

    for (const item of items) removeContextMenuPatch("textarea-context", item.patch);
    menuItems.delete(pluginId);
}

async function handleCall(handle: RuntimeHandle, record: InstalledPlugin, method: string, args: unknown[]): Promise<unknown> {
    const { permissions } = record.manifest;

    switch (method) {
        case "notify": {
            const { showNotification } = await import("@api/Notifications");
            showNotification({
                title: String(args[0] ?? record.manifest.name),
                body: String(args[1] ?? "")
            });
            return true;
        }
        case "storage.get": {
            if (!permissions.storage) throw new Error("Permission denied: storage");
            const data = await loadPluginData(record.manifest.id);
            return data[String(args[0])] ?? null;
        }
        case "storage.set": {
            if (!permissions.storage) throw new Error("Permission denied: storage");
            const key = String(args[0]);
            if (!key || key.length > 128) throw new Error("Invalid storage key");
            const data = await loadPluginData(record.manifest.id);
            data[key] = args[1];
            await savePluginData(record.manifest.id, data);
            return true;
        }
        case "settings.get": {
            if (permissions.settings === "none") throw new Error("Permission denied: settings");
            return { ...(Settings.plugins[record.manifest.id] ?? {}) };
        }
        case "settings.set": {
            if (permissions.settings !== "write") throw new Error("Permission denied: settings");
            if (!args[0] || typeof args[0] !== "object") throw new Error("Invalid settings");
            const state = Settings.plugins[record.manifest.id] ??= { enabled: true };
            Object.assign(state, args[0]);
            return true;
        }
        case "http": {
            const url = String(args[0] ?? "");
            if (!permissions.network.length) throw new Error("Permission denied: network");
            if (!isHostAllowed(url, permissions.network)) {
                const { logAccess } = await import("./storage");
                logAccess({ pluginId: record.manifest.id, action: "network", detail: url, allowed: false });
                throw new Error(`Host not allowed: ${url}`);
            }
            const { logAccess } = await import("./storage");
            logAccess({ pluginId: record.manifest.id, action: "network", detail: url, allowed: true });

            const init = (args[1] && typeof args[1] === "object" ? args[1] : {}) as RequestInit;
            const response = await fetch(url, { ...init, credentials: "omit" });
            return {
                status: response.status,
                ok: response.ok,
                body: await response.text()
            };
        }
        case "menu.addTextareaItem": {
            if (!permissions.ui) throw new Error("Permission denied: ui");
            const item = args[0] as { id?: unknown; label?: unknown; } | undefined;
            const itemId = String(item?.id ?? "");
            const label = String(item?.label ?? "");
            if (!itemId || !label) throw new Error("Invalid menu item");
            registerTextareaItem(handle, itemId, label);
            return true;
        }
        case "chat.insertText": {
            if (!permissions.ui) throw new Error("Permission denied: ui");
            const text = String(args[0] ?? "");
            if (!text) return false;
            const { insertTextIntoChatInputBox } = await import("@utils/discord");
            insertTextIntoChatInputBox(text);
            return true;
        }
        case "guilds.getSelectedId": {
            if (!permissions.discord.includes("guilds")) throw new Error("Permission denied: guilds");
            const { SelectedGuildStore } = await import("@webpack/common");
            return SelectedGuildStore.getGuildId() ?? null;
        }
        case "guilds.getEmoji": {
            if (!permissions.discord.includes("guilds")) throw new Error("Permission denied: guilds");
            const guildId = String(args[0] ?? "");
            const name = String(args[1] ?? "").toLowerCase();
            if (!guildId || !name) return null;

            const { EmojiStore } = await import("@webpack/common");
            const emoji = (EmojiStore.getGuildEmoji(guildId) ?? []).find(e => e.name?.toLowerCase() === name);
            if (!emoji) return null;
            return `<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>`;
        }
        case "log": {
            logger.info(`[plugin:${record.manifest.id}]`, ...args);
            return true;
        }
        default:
            throw new Error(`Unknown method ${method}`);
    }
}

function attachMessageHandler(handle: RuntimeHandle, record: InstalledPlugin) {
    const onMessage = async (event: MessageEvent) => {
        if (event.source !== handle.iframe.contentWindow) return;
        const { data } = event;
        if (!data || data.source !== "devcord-plugin") return;

        if (data.method === "registered") {
            handle.ready = true;
            return;
        }

        if (data.method === "hello") {
            handle.iframe.contentWindow?.postMessage({
                source: "devcord-host",
                type: "start"
            }, "*");
            return;
        }

        if (data.method === "started") {
            if (data.error) {
                logger.error(`Plugin ${record.manifest.id} failed to start`, data.error);
                stopRuntimePlugin(record.manifest.id);
            } else {
                performance.set(record.manifest.id, Date.now() - handle.startedAt);
                logger.info(`Plugin ${record.manifest.id} started`);
            }
            return;
        }

        if (typeof data.id === "number") {
            try {
                const result = await handleCall(handle, record, data.method, Array.isArray(data.args) ? data.args : []);
                reply(handle.iframe.contentWindow!, data.id, result);
            } catch (error) {
                reply(handle.iframe.contentWindow!, data.id, undefined, String((error as Error)?.message ?? error));
            }
        }
    };

    window.addEventListener("message", onMessage);
    (handle as any).detach = () => window.removeEventListener("message", onMessage);
}

export async function startRuntimePlugin(record: InstalledPlugin): Promise<boolean> {
    if (!Settings.devcord.runtime.enabled) return false;
    if (handles.has(record.manifest.id)) return true;

    const grants = await loadPermissions();
    if (!hasGrant(grants, record.manifest)) {
        logger.warn(`Not starting ${record.manifest.id}: permissions are not granted`);
        return false;
    }

    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";

    const blob = new Blob([buildDocument(record.code)], { type: "text/html" });
    const url = URL.createObjectURL(blob);

    const handle: RuntimeHandle = {
        pluginId: record.manifest.id,
        iframe,
        url,
        ready: false,
        startedAt: Date.now(),
        timers: []
    };

    handles.set(record.manifest.id, handle);
    attachMessageHandler(handle, record);

    iframe.src = url;
    document.body.appendChild(iframe);
    return true;
}

export function stopRuntimePlugin(id: string): void {
    const handle = handles.get(id);
    if (!handle) return;

    try {
        handle.iframe.contentWindow?.postMessage({ source: "devcord-host", type: "stop" }, "*");
    } catch {
        // Frame may already be gone.
    }

    (handle as any).detach?.();
    unregisterMenuItems(id);
    handle.iframe.remove();
    URL.revokeObjectURL(handle.url);
    for (const timer of handle.timers) clearInterval(timer);
    handles.delete(id);
}

export async function reloadRuntimePlugin(id: string): Promise<boolean> {
    stopRuntimePlugin(id);

    const record = (await loadInstalled()).find(p => p.manifest.id === id);
    if (!record || !record.enabled) return false;
    return startRuntimePlugin(record);
}

export async function startRuntimePlugins(): Promise<void> {
    if (!Settings.devcord.runtime.enabled) return;

    const installed = await loadInstalled();
    for (const record of installed) {
        if (!record.enabled) continue;
        await startRuntimePlugin(record);
    }
}

export function stopRuntimePlugins(): void {
    for (const id of [...handles.keys()]) stopRuntimePlugin(id);
}

export function getRuntimeState(): Array<{ id: string; startedAt: number; setupMs: number; }> {
    return [...handles.values()].map(handle => ({
        id: handle.pluginId,
        startedAt: handle.startedAt,
        setupMs: performance.get(handle.pluginId) ?? 0
    }));
}

export function runtimeHelp(): string {
    return t("developer.perfHint");
}
