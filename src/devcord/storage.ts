/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { Settings } from "@api/Settings";

import { AuditEntry, AutomationRule, DevCordProfile, InstalledPlugin, PermissionGrant } from "./types";

const Keys = {
    profiles: "devcord:profiles",
    permissions: "devcord:permissions",
    audit: "devcord:audit",
    installed: "devcord:installed",
    reviews: "devcord:reviews",
    reports: "devcord:reports",
    automation: "devcord:automation",
    localPlugins: "devcord:localPlugins",
    pluginDataPrefix: "devcord:data:"
} as const;

const cache = new Map<string, any>();
const listeners = new Map<string, Set<() => void>>();

export const StorageKeys = Keys;

export function subscribe(key: string, listener: () => void): () => void {
    const set = listeners.get(key) ?? new Set();
    set.add(listener);
    listeners.set(key, set);

    return () => {
        set.delete(listener);
        if (!set.size) listeners.delete(key);
    };
}

function notify(key: string) {
    listeners.get(key)?.forEach(listener => {
        try {
            listener();
        } catch {
            // A broken listener must not break storage.
        }
    });
}

export async function read<T>(key: string, fallback: T): Promise<T> {
    if (cache.has(key)) return cache.get(key) as T;

    const value = await DataStore.get<T>(key);
    const resolved = value ?? fallback;
    cache.set(key, resolved);
    return resolved;
}

export function cached<T>(key: string, fallback: T): T {
    return (cache.get(key) as T | undefined) ?? fallback;
}

export async function write<T>(key: string, value: T): Promise<T> {
    cache.set(key, value);
    await DataStore.set(key, value);
    notify(key);
    return value;
}

export async function remove(key: string): Promise<void> {
    cache.delete(key);
    await DataStore.del(key);
    notify(key);
}

export const loadProfiles = () => read<DevCordProfile[]>(Keys.profiles, []);
export const saveProfiles = (profiles: DevCordProfile[]) => write(Keys.profiles, profiles);

export const loadPermissions = () => read<PermissionGrant[]>(Keys.permissions, []);
export const savePermissions = (grants: PermissionGrant[]) => write(Keys.permissions, grants);

export const loadInstalled = () => read<InstalledPlugin[]>(Keys.installed, []);
export const saveInstalled = (plugins: InstalledPlugin[]) => write(Keys.installed, plugins);

export const loadReviews = () => read<Record<string, Array<{ rating: number; text: string; at: number; author: string; }>>>(Keys.reviews, {});
export const saveReviews = (reviews: Awaited<ReturnType<typeof loadReviews>>) => write(Keys.reviews, reviews);

export const loadReports = () => read<Array<{ pluginId: string; reason: string; at: number; }>>(Keys.reports, []);
export const saveReports = (reports: Awaited<ReturnType<typeof loadReports>>) => write(Keys.reports, reports);

export const loadRules = () => read<AutomationRule[]>(Keys.automation, []);
export const saveRules = (rules: AutomationRule[]) => write(Keys.automation, rules);

export const loadPluginData = (pluginId: string) => read<Record<string, any>>(`${Keys.pluginDataPrefix}${pluginId}`, {});
export const savePluginData = (pluginId: string, data: Record<string, any>) => write(`${Keys.pluginDataPrefix}${pluginId}`, data);

export async function deletePluginData(pluginId: string): Promise<void> {
    await remove(`${Keys.pluginDataPrefix}${pluginId}`);
}

let auditQueue: Promise<AuditEntry[]> = Promise.resolve([]);

export async function loadAudit(): Promise<AuditEntry[]> {
    return read<AuditEntry[]>(Keys.audit, []);
}

export function logAccess(entry: Omit<AuditEntry, "id" | "at">): void {
    if (!Settings.devcord?.privacy.auditLog) return;

    auditQueue = auditQueue.then(async () => {
        const current = await loadAudit();
        const next: AuditEntry = {
            ...entry,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            at: Date.now()
        };
        const limit = Math.max(20, Settings.devcord.privacy.auditLimit);
        const trimmed = [next, ...current].slice(0, limit);
        await write(Keys.audit, trimmed);
        return trimmed;
    }).catch(() => []);

    auditQueue.catch(() => undefined);
}

export async function clearAudit(): Promise<void> {
    auditQueue = Promise.resolve([]);
    await write(Keys.audit, []);
}

export async function clearPluginData(): Promise<number> {
    const keys = await DataStore.keys<string>();
    const pluginKeys = keys.filter(key => key.startsWith(Keys.pluginDataPrefix));
    await DataStore.delMany(pluginKeys);

    for (const key of pluginKeys) cache.delete(key);
    await write(Keys.installed, []);
    await write(Keys.reviews, {});
    await write(Keys.reports, []);

    return pluginKeys.length;
}
