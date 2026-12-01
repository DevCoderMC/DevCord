/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";

import { startAutomation } from "./automation";
import { startRuntimePlugins } from "./runtime";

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
export * from "./storage";
export * from "./types";
export * from "./versions";

const logger = new Logger("DevCord", "#5865f2");

let bootstrapped = false;

export async function initDevCord(): Promise<void> {
    if (bootstrapped) return;
    bootstrapped = true;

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
