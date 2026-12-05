/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const DEVCORD_API_VERSION = 1;

export type DiscordArea =
    | "messages"
    | "channels"
    | "guilds"
    | "users"
    | "members"
    | "presence"
    | "voice"
    | "commands"
    | "ui";

export type DataScope =
    | "messageContent"
    | "userData"
    | "guildData"
    | "channelData"
    | "settings"
    | "clipboard";

export interface DevCordPermissions {
    discord: DiscordArea[];
    data: DataScope[];
    /** Allowed hosts. An empty array means no network access. */
    network: string[];
    settings: "none" | "read" | "write";
    storage: boolean;
    ui: boolean;
}

export interface DevCordPluginManifest {
    id: string;
    name: string;
    version: string;
    apiVersion: number;
    description: string;
    authors: string[];
    permissions: DevCordPermissions;
    dependencies: Record<string, string>;
    conflicts: string[];
    license?: string;
    homepage?: string;
    repository?: string;
    changelog?: string;
    icon?: string;
    screenshots?: string[];
    categories?: string[];
}

/** Metadata attached to plugins compiled into the client. */
export interface DevCordPluginInfo extends Partial<DevCordPluginManifest> {
    builtin: true;
    verified: boolean;
}

export interface CatalogPlugin {
    manifest: DevCordPluginManifest;
    builtin?: boolean;
    verified?: boolean;
    /** Private entries are link-only and must never appear in the public catalog. */
    visibility?: "public" | "private";
    downloads?: number;
    rating?: number;
    reviewCount?: number;
    bundleUrl?: string;
    bundleSha256?: string;
    versionHistory?: Array<{
        version: string;
        changelog: string;
        releasedAt: string;
        bundleUrl?: string;
        bundleSha256?: string;
    }>;
}

export interface Catalog {
    schema: "devcord.store";
    version: 1;
    generatedAt?: string;
    plugins: CatalogPlugin[];
}

export interface InstalledVersion {
    version: string;
    code: string;
    bundleSha256: string;
    installedAt: number;
    manifest: DevCordPluginManifest;
}

export interface InstalledPlugin {
    manifest: DevCordPluginManifest;
    code: string;
    bundleSha256: string;
    installedAt: number;
    source: string;
    enabled: boolean;
    /** Newest first. The head is the currently installed version. */
    history: InstalledVersion[];
}

export interface DevCordProfile {
    schema: "devcord.profile";
    version: 1;
    id: string;
    name: string;
    description: string;
    icon: string;
    createdAt: number;
    updatedAt: number;
    plugins: Record<string, {
        enabled: boolean;
        settings?: Record<string, any>;
    }>;
    themes: {
        enabledThemes: string[];
        themeLinks: string[];
    };
    devcord: {
        favorites: string[];
        automationRules: AutomationRule[];
    };
}

export interface PermissionGrant {
    pluginId: string;
    version: string;
    granted: DevCordPermissions;
    grantedAt: number;
}

export interface AuditEntry {
    id: string;
    at: number;
    pluginId: string;
    action: string;
    detail?: string;
    allowed: boolean;
}

export type TriggerType = "message" | "startup" | "channelOpen" | "hotkey" | "interval";
export type ActionType =
    | "notify"
    | "switchProfile"
    | "setPlugin"
    | "httpRequest"
    | "setLayout"
    | "runCommand";

export interface AutomationTrigger {
    type: TriggerType;
    guildId?: string;
    channelId?: string;
    userId?: string;
    contains?: string;
    mentionsMe?: boolean;
    key?: string;
    seconds?: number;
}

export interface AutomationAction {
    type: ActionType;
    title?: string;
    body?: string;
    profileId?: string;
    pluginId?: string;
    enabled?: boolean;
    url?: string;
    method?: string;
    layout?: "compact" | "cozy" | "custom";
    command?: string;
}

export interface AutomationRule {
    id: string;
    name: string;
    enabled: boolean;
    trigger: AutomationTrigger;
    conditions: {
        guildId?: string;
        channelId?: string;
        userId?: string;
        contains?: string;
    };
    actions: AutomationAction[];
}

export type AiProvider = "openai" | "groq" | "ollama" | "custom";

export interface AiProviderConfig {
    provider: AiProvider;
    baseUrl: string;
    apiKey: string;
    model: string;
    temperature: number;
    maxTokens: number;
}

export interface DevCordSettings {
    language: string;
    favorites: string[];
    activeProfileId: string | null;
    autoUpdatePlugins: boolean;
    privacy: {
        auditLog: boolean;
        auditLimit: number;
        blockTrackers: boolean;
        clearPluginDataOnUninstall: boolean;
    };
    store: {
        catalogUrl: string;
        shareBaseUrl: string;
        allowUnsigned: boolean;
        allowPrerelease: boolean;
    };
    automation: {
        enabled: boolean;
    };
    ai: AiProviderConfig & {
        enabled: boolean;
        askBeforeSending: boolean;
        disabledGuilds: string[];
        disabledChannels: string[];
    };
    developer: {
        enabled: boolean;
        devServerUrl: string;
        verboseLogs: boolean;
    };
    runtime: {
        enabled: boolean;
    };
    repair: {
        attempts: number;
        installerCommand: string;
    };
}
