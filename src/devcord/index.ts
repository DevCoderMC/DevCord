/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";

import { startAutomation } from "./automation";
import { startRuntimePlugins } from "./runtime";
import { DEFAULT_CATALOG_URL, DEFAULT_SHARE_BASE } from "./share";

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

function migrateStoreSettings() {
    const { store } = Settings.devcord;

    if (store.shareBaseUrl === LegacyShareBase) store.shareBaseUrl = DEFAULT_SHARE_BASE;
    if (!store.catalogUrl) store.catalogUrl = DEFAULT_CATALOG_URL;
}

export async function initDevCord(): Promise<void> {
    if (bootstrapped) return;
    bootstrapped = true;

    migrateStoreSettings();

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
