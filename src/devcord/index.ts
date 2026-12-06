/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";

import { startAutomation } from "./automation";
import { startRuntimePlugins } from "./runtime";
import { DEFAULT_CATALOG_URL, DEFAULT_SHARE_BASE, parseShareInput, resolveSharedBundle } from "./share";

export * from "./ai";
export * from "./automation";
export * from "./catalog";
export * from "./collections";
export * from "./docs";
export * from "./i18n";
export * from "./permissions";
export * from "./profiles";
export * from "./registry";
export * from "./security";
export * from "./share";
export * from "./storage";
export * from "./types";
export * from "./versions";

const logger = new Logger("DevCord", "#5865f2");

const LegacyShareBase = "https://devcord-share.vercel.app";

let bootstrapped = false;
let installPromptOpen = false;

async function handleInstallLink(url: string) {
    if (installPromptOpen) return;
    const { plugin, issues } = parseShareInput(url);
    if (!plugin) {
        const { showToast } = await import("@webpack/common");
        showToast({ text: "DevCord: " + (issues[0] || "invalid link"), variant: "critical" });
        return;
    }

    installPromptOpen = true;
    try {
        const { loadPermissions, savePermissions, logAccess } = await import("./storage");
        const { grantPermissions, hasGrant } = await import("./permissions");
        const { installExternal } = await import("./registry");
        const { showToast } = await import("@webpack/common");

        const grants = await loadPermissions();
        let nextGrants = grants;
        if (!hasGrant(grants, plugin.manifest)) {
            const ok = confirm(
                `DevCord Plugin installieren?\n\n${plugin.manifest.name} ${plugin.manifest.version}\n${plugin.manifest.description}\n\nBerechtigungen: ${JSON.stringify(plugin.manifest.permissions)}`
            );
            if (!ok) return;
            nextGrants = grantPermissions(grants, plugin.manifest);
            await savePermissions(nextGrants);
        }

        const bundle = await resolveSharedBundle(plugin);
        await installExternal(plugin.manifest, bundle.code, bundle.hash, "link");
        logAccess({ pluginId: plugin.manifest.id, action: "install", detail: "link", allowed: true });
        showToast({ text: `${plugin.manifest.name} installiert. Bitte Discord neu laden.`, variant: "success" });
    } catch (error) {
        const { showToast } = await import("@webpack/common");
        showToast({ text: `Install: ${(error as Error).message}`, variant: "critical" });
    } finally {
        installPromptOpen = false;
    }
}

function listenForInstallLinks() {
    window.addEventListener("message", event => {
        const data = event?.data;
        if (!data || data.type !== "DEVCORD_INSTALL_LINK" || typeof data.url !== "string") return;
        void handleInstallLink(data.url);
    });

    const { hash } = location;
    if (hash.startsWith("#devcord-install=")) {
        const url = decodeURIComponent(hash.slice("#devcord-install=".length));
        history.replaceState(null, "", location.pathname + location.search);
        void handleInstallLink(url);
    }
}

function migrateStoreSettings() {
    const { store } = Settings.devcord;

    if (store.shareBaseUrl === LegacyShareBase) store.shareBaseUrl = DEFAULT_SHARE_BASE;
    if (!store.catalogUrl) store.catalogUrl = DEFAULT_CATALOG_URL;
}

export async function initDevCord(): Promise<void> {
    if (bootstrapped) return;
    bootstrapped = true;

    migrateStoreSettings();
    listenForInstallLinks();

    try {
        if (Settings.devcord.automation.enabled) {
            await startAutomation();
        }
    } catch (error) {
        logger.error("Failed to start the automation engine", error);
    }

    try {
        if (Settings.devcord.runtime.enabled) {
            await startRuntimePlugins();
        }
    } catch (error) {
        logger.error("Failed to start runtime plugins", error);
    }
}
