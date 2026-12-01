/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";

import Plugins from "~plugins";

import { loadProfiles, saveProfiles, saveReviews } from "./storage";
import { DevCordProfile } from "./types";

export function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

export function createId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function capturePlugins(): DevCordProfile["plugins"] {
    const snapshot: DevCordProfile["plugins"] = {};

    for (const name of Object.keys(Plugins)) {
        const state = Settings.plugins[name];
        if (!state) continue;

        const { enabled, ...rest } = state;
        snapshot[name] = { enabled: Boolean(enabled), settings: clone(rest) };
    }

    return snapshot;
}

export function captureProfile(name: string, description = "", icon = "default"): DevCordProfile {
    return {
        schema: "devcord.profile",
        version: 1,
        id: createId("profile"),
        name: name.trim() || "Profile",
        description,
        icon,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        plugins: capturePlugins(),
        themes: {
            enabledThemes: [...Settings.enabledThemes],
            themeLinks: [...Settings.themeLinks]
        },
        devcord: {
            favorites: [...Settings.devcord.favorites],
            automationRules: []
        }
    };
}

export function refreshProfile(profile: DevCordProfile): DevCordProfile {
    const current = captureProfile(profile.name, profile.description, profile.icon);
    return {
        ...current,
        id: profile.id,
        createdAt: profile.createdAt,
        updatedAt: Date.now()
    };
}

export function applyProfile(profile: DevCordProfile): void {
    for (const name of Object.keys(Plugins)) {
        const plugin = Plugins[name];
        if (plugin.required) continue;

        const target = profile.plugins[name];
        const state = Settings.plugins[name] ??= { enabled: false };

        if (target?.settings) {
            Object.assign(state, clone(target.settings));
        }

        state.enabled = target ? Boolean(target.enabled) : false;
        if (plugin.isDependency && !target) state.enabled = true;
    }

    Settings.enabledThemes = [...profile.themes.enabledThemes];
    Settings.themeLinks = [...profile.themes.themeLinks];
    Settings.devcord.favorites = [...profile.devcord.favorites];
    Settings.devcord.activeProfileId = profile.id;
}

export async function saveProfile(profile: DevCordProfile): Promise<DevCordProfile[]> {
    const profiles = await loadProfiles();
    const index = profiles.findIndex(p => p.id === profile.id);
    if (index === -1) profiles.push(profile);
    else profiles[index] = profile;

    await saveProfiles(profiles);
    return profiles;
}

export async function deleteProfile(id: string): Promise<DevCordProfile[]> {
    const profiles = (await loadProfiles()).filter(p => p.id !== id);
    if (Settings.devcord.activeProfileId === id) Settings.devcord.activeProfileId = null;
    await saveProfiles(profiles);
    return profiles;
}

function isPluginState(value: unknown): value is { enabled: boolean; } {
    return Boolean(value) && typeof value === "object" && typeof (value as any).enabled === "boolean";
}

export function convertVencordSettings(input: unknown): DevCordProfile | null {
    if (!input || typeof input !== "object") return null;

    const root = input as Record<string, any>;
    const raw = root.settings && typeof root.settings === "object" ? root.settings : root;
    if (!raw.plugins || typeof raw.plugins !== "object") return null;

    const plugins: DevCordProfile["plugins"] = {};
    for (const [name, state] of Object.entries(raw.plugins)) {
        if (!isPluginState(state)) continue;
        const { enabled, ...rest } = state as Record<string, any>;
        plugins[name] = { enabled, settings: clone(rest) };
    }

    return {
        schema: "devcord.profile",
        version: 1,
        id: createId("import"),
        name: "Vencord import",
        description: "Imported from a Vencord settings.json",
        icon: "import",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        plugins,
        themes: {
            enabledThemes: Array.isArray(raw.enabledThemes) ? clone(raw.enabledThemes) : [],
            themeLinks: Array.isArray(raw.themeLinks) ? clone(raw.themeLinks) : []
        },
        devcord: {
            favorites: [],
            automationRules: []
        }
    };
}

export function normalizeProfile(input: unknown): DevCordProfile | null {
    if (!input || typeof input !== "object") return null;
    const raw = input as Record<string, any>;

    if (raw.schema === "devcord.config" && raw.settings && typeof raw.settings === "object") {
        const { settings } = raw;
        const plugins: DevCordProfile["plugins"] = {};
        for (const [name, state] of Object.entries(settings.plugins ?? {})) {
            if (!isPluginState(state)) continue;
            const { enabled, ...rest } = state as Record<string, any>;
            plugins[name] = { enabled, settings: clone(rest) };
        }

        return {
            schema: "devcord.profile",
            version: 1,
            id: createId("import"),
            name: "DevCord import",
            description: "Imported from a DevCord config export",
            icon: "import",
            createdAt: Date.now(),
            updatedAt: Date.now(),
            plugins,
            themes: {
                enabledThemes: Array.isArray(settings.enabledThemes) ? clone(settings.enabledThemes) : [],
                themeLinks: Array.isArray(settings.themeLinks) ? clone(settings.themeLinks) : []
            },
            devcord: {
                favorites: Array.isArray(settings.devcord?.favorites) ? clone(settings.devcord.favorites) : [],
                automationRules: []
            }
        };
    }

    if (raw.schema !== "devcord.profile") return convertVencordSettings(input);
    if (typeof raw.name !== "string" || !raw.plugins || typeof raw.plugins !== "object") return null;

    const plugins: DevCordProfile["plugins"] = {};
    for (const [name, state] of Object.entries(raw.plugins)) {
        if (!isPluginState(state)) continue;
        const { enabled, ...rest } = state as Record<string, any>;
        plugins[name] = { enabled, settings: rest.settings && typeof rest.settings === "object" ? clone(rest.settings) : {} };
    }

    return {
        schema: "devcord.profile",
        version: 1,
        id: typeof raw.id === "string" ? raw.id : createId("profile"),
        name: raw.name,
        description: typeof raw.description === "string" ? raw.description : "",
        icon: typeof raw.icon === "string" ? raw.icon : "default",
        createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
        updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
        plugins,
        themes: {
            enabledThemes: Array.isArray(raw.themes?.enabledThemes) ? clone(raw.themes.enabledThemes) : [],
            themeLinks: Array.isArray(raw.themes?.themeLinks) ? clone(raw.themes.themeLinks) : []
        },
        devcord: {
            favorites: Array.isArray(raw.devcord?.favorites) ? clone(raw.devcord.favorites) : [],
            automationRules: Array.isArray(raw.devcord?.automationRules) ? clone(raw.devcord.automationRules) : []
        }
    };
}

export function exportConfig(): string {
    return JSON.stringify({
        schema: "devcord.config",
        version: 1,
        exportedAt: new Date().toISOString(),
        settings: clone(Settings),
        profiles: []
    }, null, 2);
}

export function exportProfile(profile: DevCordProfile): string {
    return JSON.stringify(profile, null, 2);
}

export async function importProfile(text: string): Promise<DevCordProfile | null> {
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        return null;
    }

    const profile = normalizeProfile(parsed);
    if (!profile) return null;

    profile.id = createId("profile");
    await saveProfile(profile);
    return profile;
}

export async function resetReviewCache(): Promise<void> {
    await saveReviews({});
}
