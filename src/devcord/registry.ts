/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";

import Plugins from "~plugins";

import { inferPermissions, mergeCatalog } from "./catalog";
import { hasGrant, normalizePermissions } from "./permissions";
import { loadInstalled, loadPermissions, logAccess, saveInstalled } from "./storage";
import {
    Catalog,
    CatalogPlugin,
    DevCordPluginManifest,
    InstalledPlugin,
    PermissionGrant
} from "./types";
import { detectConflicts, resolveDependencies, satisfies } from "./versions";

export interface EnableResult {
    ok: boolean;
    reason?: "missing" | "permissions" | "conflict" | "unknown" | "unsatisfied";
    requiresRestart?: boolean;
    missing?: string[];
    conflicts?: string[];
}

export function builtinManifest(name: string): DevCordPluginManifest | null {
    const plugin = Plugins[name];
    if (!plugin) return null;

    const declared = (plugin as any).devcord as Partial<DevCordPluginManifest> | undefined;
    return {
        id: name,
        name,
        version: declared?.version ?? "1.0.0",
        apiVersion: declared?.apiVersion ?? 1,
        description: declared?.description ?? plugin.description,
        authors: declared?.authors ?? plugin.authors?.map(a => a.name) ?? ["DevCord Contributors"],
        permissions: normalizePermissions(declared?.permissions ?? inferPermissions(name)),
        dependencies: declared?.dependencies ?? Object.fromEntries((plugin.dependencies ?? []).map(d => [d, "*"])),
        conflicts: declared?.conflicts ?? [],
        license: declared?.license ?? "GPL-3.0-or-later",
        categories: declared?.categories ?? []
    };
}

export async function allManifests(): Promise<Record<string, DevCordPluginManifest>> {
    const manifests: Record<string, DevCordPluginManifest> = {};

    for (const name of Object.keys(Plugins)) {
        const manifest = builtinManifest(name);
        if (manifest) manifests[name] = manifest;
    }

    for (const installed of await loadInstalled()) {
        manifests[installed.manifest.id] = installed.manifest;
    }

    return manifests;
}

export function builtinEnabled(name: string): boolean {
    return Boolean(Plugins[name] && (Plugins[name].required || Plugins[name].isDependency || Settings.plugins[name]?.enabled));
}

export async function checkEnable(id: string): Promise<EnableResult> {
    const manifests = await allManifests();
    const manifest = manifests[id];
    if (!manifest) return { ok: false, reason: "unknown" };

    const installed = (await loadInstalled()).find(p => p.manifest.id === id);
    if (installed) {
        const grants = await loadPermissions();
        if (!hasGrant(grants, manifest)) return { ok: false, reason: "permissions" };
    }

    const enabled: Record<string, DevCordPluginManifest> = {};
    for (const [name, m] of Object.entries(manifests)) {
        if (name !== id && builtinEnabled(name)) enabled[name] = m;
    }

    const conflicts = detectConflicts(manifest, enabled);
    if (conflicts.length) {
        return { ok: false, reason: "conflict", conflicts: conflicts.flatMap(c => c.with) };
    }

    const resolution = resolveDependencies(id, manifests);
    if (resolution.missing.length) {
        return { ok: false, reason: "missing", missing: resolution.missing.map(m => m.id) };
    }
    if (resolution.incompatible.length) {
        return { ok: false, reason: "unsatisfied", missing: resolution.incompatible.map(m => m.id) };
    }

    let requiresRestart = Boolean(Plugins[id]?.patches?.length);
    for (const dependency of resolution.order) {
        if (dependency !== id && Plugins[dependency]?.patches?.length) requiresRestart = true;
    }

    return { ok: true, requiresRestart };
}

export async function enablePlugin(id: string): Promise<EnableResult> {
    const result = await checkEnable(id);
    if (!result.ok) return result;

    const manifests = await allManifests();
    const resolution = resolveDependencies(id, manifests);

    for (const dependency of resolution.order) {
        if (dependency === id) continue;
        if (Plugins[dependency]) {
            (Settings.plugins[dependency] ??= { enabled: false }).enabled = true;
        }
    }

    const installed = (await loadInstalled()).find(p => p.manifest.id === id);
    if (installed) {
        installed.enabled = true;
        await saveInstalled((await loadInstalled()).map(p => p.manifest.id === id ? installed : p));
    } else {
        (Settings.plugins[id] ??= { enabled: false }).enabled = true;
    }

    logAccess({ pluginId: id, action: "plugin.enable", allowed: true });
    return result;
}

export async function disablePlugin(id: string, force = false): Promise<{ ok: boolean; dependents?: string[]; }> {
    const manifests = await allManifests();
    const dependents: string[] = [];

    for (const [name, manifest] of Object.entries(manifests)) {
        if (name === id || !builtinEnabled(name)) continue;
        if (satisfies(manifest.version, "*") && Object.keys(manifest.dependencies).includes(id)) {
            dependents.push(name);
        }
    }

    if (dependents.length && !force) return { ok: false, dependents };

    const installed = await loadInstalled();
    const external = installed.find(p => p.manifest.id === id);
    if (external) {
        external.enabled = false;
        await saveInstalled(installed);
    } else if (Plugins[id] && !Plugins[id].required) {
        (Settings.plugins[id] ??= { enabled: false }).enabled = false;
    }

    for (const dependent of dependents) {
        if (Plugins[dependent]) {
            (Settings.plugins[dependent] ??= { enabled: false }).enabled = false;
        }
    }

    logAccess({ pluginId: id, action: "plugin.disable", allowed: true });
    return { ok: true };
}

export async function installExternal(
    manifest: DevCordPluginManifest,
    code: string,
    bundleSha256: string,
    source: string
): Promise<InstalledPlugin> {
    const installed = await loadInstalled();
    const now = Date.now();
    const version = {
        version: manifest.version,
        code,
        bundleSha256,
        installedAt: now,
        manifest
    };

    const existing = installed.find(p => p.manifest.id === manifest.id);
    const record: InstalledPlugin = existing
        ? {
            ...existing,
            manifest,
            code,
            bundleSha256,
            installedAt: now,
            source,
            enabled: existing.enabled,
            history: [version, ...existing.history.filter(v => v.version !== manifest.version)].slice(0, 6)
        }
        : {
            manifest,
            code,
            bundleSha256,
            installedAt: now,
            source,
            enabled: false,
            history: [version]
        };

    const next = existing
        ? installed.map(p => p.manifest.id === manifest.id ? record : p)
        : [...installed, record];

    await saveInstalled(next);
    logAccess({ pluginId: manifest.id, action: existing ? "plugin.update" : "plugin.install", allowed: true, detail: manifest.version });
    return record;
}

export async function uninstallExternal(id: string): Promise<boolean> {
    const installed = await loadInstalled();
    const next = installed.filter(p => p.manifest.id !== id);
    if (next.length === installed.length) return false;

    await saveInstalled(next);
    logAccess({ pluginId: id, action: "plugin.uninstall", allowed: true });
    return true;
}

export async function rollbackPlugin(id: string): Promise<InstalledPlugin | null> {
    const installed = await loadInstalled();
    const record = installed.find(p => p.manifest.id === id);
    if (!record || record.history.length < 2) return null;

    const target = record.history[1];
    const next: InstalledPlugin = {
        ...record,
        manifest: target.manifest,
        code: target.code,
        bundleSha256: target.bundleSha256,
        installedAt: target.installedAt,
        source: record.source,
        history: [target, ...record.history.filter((_, index) => index !== 1)]
    };

    await saveInstalled(installed.map(p => p.manifest.id === id ? next : p));
    logAccess({ pluginId: id, action: "plugin.rollback", allowed: true, detail: target.version });
    return next;
}

export async function pluginPermissions(id: string): Promise<PermissionGrant | undefined> {
    return (await loadPermissions()).find(g => g.pluginId === id);
}

export function catalogWithBuiltins(builtin: CatalogPlugin[], external: Catalog | null): CatalogPlugin[] {
    return mergeCatalog(builtin, external?.plugins ?? []);
}

export interface PluginUpdate {
    pluginId: string;
    from: string;
    to: string;
    entry: CatalogPlugin;
}

export function checkUpdates(installed: InstalledPlugin[], catalog: CatalogPlugin[]): PluginUpdate[] {
    const updates: PluginUpdate[] = [];

    for (const record of installed) {
        const entry = catalog.find(p => p.manifest.id === record.manifest.id);
        if (!entry) continue;
        if (entry.manifest.version !== record.manifest.version) {
            updates.push({
                pluginId: record.manifest.id,
                from: record.manifest.version,
                to: entry.manifest.version,
                entry
            });
        }
    }

    return updates;
}
