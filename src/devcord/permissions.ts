/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DEVCORD_API_VERSION, DevCordPermissions, DevCordPluginManifest, PermissionGrant } from "./types";

const DiscordAreas = ["messages", "channels", "guilds", "users", "members", "presence", "voice", "commands", "ui"] as const;
const DataScopes = ["messageContent", "userData", "guildData", "channelData", "settings", "clipboard"] as const;

export function emptyPermissions(): DevCordPermissions {
    return {
        discord: [],
        data: [],
        network: [],
        settings: "none",
        storage: false,
        ui: false
    };
}

export function normalizePermissions(input: Partial<DevCordPermissions> | undefined): DevCordPermissions {
    const perms = emptyPermissions();
    if (!input) return perms;

    if (Array.isArray(input.discord)) {
        perms.discord = input.discord.filter((p): p is typeof DiscordAreas[number] => (DiscordAreas as readonly string[]).includes(p));
    }
    if (Array.isArray(input.data)) {
        perms.data = input.data.filter((p): p is typeof DataScopes[number] => (DataScopes as readonly string[]).includes(p));
    }
    if (Array.isArray(input.network)) {
        perms.network = input.network
            .filter(h => typeof h === "string" && h.trim())
            .map(h => h.trim().toLowerCase());
    }
    if (input.settings === "read" || input.settings === "write" || input.settings === "none") {
        perms.settings = input.settings;
    }
    perms.storage = Boolean(input.storage);
    perms.ui = Boolean(input.ui);

    return perms;
}

export function permissionsFingerprint(perms: DevCordPermissions): string {
    return JSON.stringify({
        discord: [...perms.discord].sort(),
        data: [...perms.data].sort(),
        network: [...perms.network].sort(),
        settings: perms.settings,
        storage: perms.storage,
        ui: perms.ui
    });
}

export function hasGrant(grants: PermissionGrant[], manifest: DevCordPluginManifest): boolean {
    const grant = grants.find(g => g.pluginId === manifest.id);
    if (!grant) return false;
    return grant.version === manifest.version
        && permissionsFingerprint(grant.granted) === permissionsFingerprint(normalizePermissions(manifest.permissions));
}

export function grantPermissions(grants: PermissionGrant[], manifest: DevCordPluginManifest): PermissionGrant[] {
    const next = grants.filter(g => g.pluginId !== manifest.id);
    next.push({
        pluginId: manifest.id,
        version: manifest.version,
        granted: normalizePermissions(manifest.permissions),
        grantedAt: Date.now()
    });
    return next;
}

export function revokePermissions(grants: PermissionGrant[], pluginId: string): PermissionGrant[] {
    return grants.filter(g => g.pluginId !== pluginId);
}

export function isHostAllowed(url: string, allowedHosts: string[]): boolean {
    let host: string;
    try {
        host = new URL(url).hostname.toLowerCase();
    } catch {
        return false;
    }

    return allowedHosts.some(rule => {
        const allowed = rule.toLowerCase().trim();
        if (!allowed) return false;
        if (allowed === host) return true;
        if (allowed.startsWith("*.")) {
            const suffix = allowed.slice(2);
            return host === suffix || host.endsWith("." + suffix);
        }
        return false;
    });
}

export interface ManifestIssue {
    field: string;
    message: string;
}

const IdPattern = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const VersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export function validateManifest(input: unknown): { manifest?: DevCordPluginManifest; issues: ManifestIssue[]; } {
    const issues: ManifestIssue[] = [];
    const raw = input as Record<string, any>;

    if (!raw || typeof raw !== "object") {
        return { issues: [{ field: "manifest", message: "Manifest muss ein Objekt sein." }] };
    }

    if (typeof raw.id !== "string" || !IdPattern.test(raw.id)) {
        issues.push({ field: "id", message: "id muss aus Kleinbuchstaben, Ziffern, Punkt, Bindestrich oder Unterstrich bestehen (2 bis 64 Zeichen)." });
    }
    if (typeof raw.name !== "string" || raw.name.trim().length < 2) {
        issues.push({ field: "name", message: "name fehlt oder ist zu kurz." });
    }
    if (typeof raw.version !== "string" || !VersionPattern.test(raw.version)) {
        issues.push({ field: "version", message: "version muss semantisch sein, zum Beispiel 1.2.0." });
    }
    if (raw.apiVersion !== DEVCORD_API_VERSION) {
        issues.push({ field: "apiVersion", message: `apiVersion muss ${DEVCORD_API_VERSION} sein.` });
    }
    if (typeof raw.description !== "string" || raw.description.trim().length < 10) {
        issues.push({ field: "description", message: "description fehlt oder ist zu kurz." });
    }
    if (!Array.isArray(raw.authors) || raw.authors.length === 0 || raw.authors.some((a: unknown) => typeof a !== "string")) {
        issues.push({ field: "authors", message: "authors muss mindestens einen Namen enthalten." });
    }

    const permissions = normalizePermissions(raw.permissions);
    if (raw.permissions == null) {
        issues.push({ field: "permissions", message: "permissions fehlt. Ein Plugin muss seine Berechtigungen angeben." });
    }
    if (permissions.network.length > 0 && !raw.permissions?.network) {
        issues.push({ field: "permissions.network", message: "Netzwerkzugriff ist nicht deklariert." });
    }

    const dependencies = raw.dependencies && typeof raw.dependencies === "object" ? raw.dependencies : {};
    for (const [id, range] of Object.entries(dependencies)) {
        if (typeof range !== "string") {
            issues.push({ field: `dependencies.${id}`, message: "Versionsbereich muss ein String sein." });
            continue;
        }
        if (!IdPattern.test(id)) {
            issues.push({ field: `dependencies.${id}`, message: "Ungültige Plugin-ID." });
        }
    }

    const conflicts = Array.isArray(raw.conflicts)
        ? raw.conflicts.filter((c: unknown): c is string => typeof c === "string")
        : [];

    if (issues.length) return { issues };

    return {
        issues,
        manifest: {
            id: raw.id,
            name: raw.name.trim(),
            version: raw.version,
            apiVersion: raw.apiVersion,
            description: raw.description.trim(),
            authors: raw.authors,
            permissions,
            dependencies,
            conflicts,
            license: typeof raw.license === "string" ? raw.license : undefined,
            homepage: typeof raw.homepage === "string" ? raw.homepage : undefined,
            repository: typeof raw.repository === "string" ? raw.repository : undefined,
            changelog: typeof raw.changelog === "string" ? raw.changelog : undefined,
            icon: typeof raw.icon === "string" ? raw.icon : undefined,
            screenshots: Array.isArray(raw.screenshots) ? raw.screenshots.filter((s: unknown): s is string => typeof s === "string") : undefined,
            categories: Array.isArray(raw.categories) ? raw.categories.filter((c: unknown): c is string => typeof c === "string") : undefined
        }
    };
}

export function permissionKeys(perms: DevCordPermissions): string[] {
    const keys: string[] = [];

    for (const area of perms.discord) keys.push(`permission.discord.${area}`);
    for (const scope of perms.data) keys.push(`permission.data.${scope}`);

    if (perms.network.length) keys.push("permission.network");
    if (perms.settings !== "none") keys.push(`permission.settings.${perms.settings}`);
    if (perms.storage) keys.push("permission.storage");
    if (perms.ui) keys.push("permission.ui");

    return keys;
}
