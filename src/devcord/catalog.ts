/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import Plugins from "~plugins";

import { emptyPermissions, normalizePermissions, validateManifest } from "./permissions";
import { Catalog, CatalogPlugin, DevCordPermissions, DevCordPluginManifest } from "./types";

export const CategoryIds = [
    "chat",
    "media",
    "appearance",
    "servers",
    "voice",
    "privacy",
    "developer",
    "productivity",
    "automation",
    "other"
] as const;

export type CategoryId = typeof CategoryIds[number];

const CategoryOverrides: Record<string, CategoryId> = {
    messageLogger: "chat",
    messageLinkEmbeds: "chat",
    messageClickActions: "chat",
    quickReply: "chat",
    silentTyping: "chat",
    typingIndicator: "chat",
    typingTweaks: "chat",
    textReplace: "chat",
    unindent: "chat",
    betterSearch: "productivity",
    fullSearchContext: "productivity",
    sendTimestamps: "productivity",
    reviewDB: "servers",
    serverInfo: "servers",
    memberCount: "servers",
    permissionsViewer: "servers",
    showHiddenChannels: "servers",
    betterRoleContext: "servers",
    betterRoleDot: "servers",
    sortFriendRequests: "servers",
    serverListIndicators: "servers",
    voiceMessages: "voice",
    volumeBooster: "voice",
    callTimer: "voice",
    vcNarrator: "voice",
    vcDoubleClick: "voice",
    userVoiceShow: "voice",
    spotifyControls: "media",
    musicRichPresence: "media",
    betterGifPicker: "media",
    gifPaste: "media",
    gifProviderSwitcher: "media",
    imageZoom: "media",
    imageLink: "media",
    imageFilename: "media",
    fixImagesQuality: "media",
    pictureInPicture: "media",
    voiceDownload: "media",
    themeAttributes: "appearance",
    clientTheme: "appearance",
    colorSighted: "appearance",
    ircColors: "appearance",
    noMosaic: "appearance",
    noProfileThemes: "appearance",
    fakeProfileThemes: "appearance",
    usrbg: "appearance",
    decor: "appearance",
    clearURLs: "privacy",
    anonymiseFileNames: "privacy",
    noTrack: "privacy",
    viewRaw: "developer",
    consoleJanitor: "developer",
    consoleShortcuts: "developer",
    experiments: "developer",
    startupTimings: "developer",
    shikiCodeblocks: "developer",
    previewMessage: "developer",
    devCompanion: "developer",
    reactErrorDecoder: "developer",
    f8break: "developer",
    noDevtoolsWarning: "developer",
    customCommands: "automation",
    webKeybinds: "automation",
    keepCurrentChannel: "productivity",
    pinDms: "productivity",
    betterFolders: "productivity",
    betterSettings: "productivity",
    betterUploadButton: "productivity",
    favoriteEmojiFirst: "productivity",
    favEmojiFirst: "productivity",
    quickMention: "productivity"
};

const ChatWords = /message|chat|reply|typing|mention|nickname|emoji|sticker/i;
const MediaWords = /image|gif|video|audio|media|spotify|stream|picture|camera|attachment/i;
const AppearanceWords = /theme|color|css|font|layout|appearance|transparen|blur|animation|role dot/i;
const ServerWords = /server|guild|role|member|channel|invite|moder|permission/i;
const VoiceWords = /voice|call|sound|volume|microphone|speaker/i;
const PrivacyWords = /privacy|track|analytics|url|anonym|telemetry|cookie/i;
const DeveloperWords = /debug|console|dev|source|raw|experiment|patch|error|codeblock/i;
const AutomationWords = /keybind|shortcut|command|rule|automation|macro/i;

export function categorize(plugin: Pick<DevCordPluginManifest, "id" | "description" | "categories">): CategoryId {
    if (plugin.categories?.length) {
        const explicit = plugin.categories.find(c => (CategoryIds as readonly string[]).includes(c));
        if (explicit) return explicit as CategoryId;
    }

    const override = CategoryOverrides[plugin.id];
    if (override) return override;

    const text = `${plugin.id} ${plugin.description}`;
    if (DeveloperWords.test(text)) return "developer";
    if (AutomationWords.test(text)) return "automation";
    if (PrivacyWords.test(text)) return "privacy";
    if (VoiceWords.test(text)) return "voice";
    if (AppearanceWords.test(text)) return "appearance";
    if (MediaWords.test(text)) return "media";
    if (ServerWords.test(text)) return "servers";
    if (ChatWords.test(text)) return "chat";
    return "other";
}

const PermissionOverrides: Record<string, Partial<DevCordPermissions>> = {
    messageLogger: {
        discord: ["messages"],
        data: ["messageContent"],
        storage: true,
        ui: true
    },
    messageLinkEmbeds: {
        discord: ["messages", "channels", "guilds", "users"],
        data: ["messageContent", "guildData", "channelData"],
        ui: true
    },
    reviewDB: {
        discord: ["users"],
        data: ["userData"],
        network: ["reviewdb.app"],
        ui: true
    },
    translate: {
        discord: ["messages"],
        data: ["messageContent", "settings"],
        network: ["translate.googleapis.com"],
        settings: "read",
        ui: true
    },
    spotifyControls: {
        discord: ["users"],
        network: ["api.spotify.com", "accounts.spotify.com"],
        ui: true
    },
    musicRichPresence: {
        data: ["settings"],
        network: ["ws.audioscrobbler.com", "api.listenbrainz.org"],
        settings: "write"
    },
    serverInfo: {
        discord: ["guilds", "channels", "members"],
        data: ["guildData", "channelData", "userData"],
        ui: true
    },
    permissionsViewer: {
        discord: ["guilds", "channels", "members"],
        data: ["guildData", "channelData"],
        ui: true
    },
    showHiddenChannels: {
        discord: ["channels", "guilds"],
        data: ["channelData"],
        ui: true
    },
    viewRaw: {
        discord: ["messages", "channels", "guilds", "users"],
        data: ["messageContent", "userData", "guildData"],
        ui: true
    },
    experiments: {
        data: ["settings"],
        settings: "write"
    },
    quickReply: {
        discord: ["messages"],
        data: ["messageContent"],
        ui: true
    },
    customCommands: {
        discord: ["commands"],
        data: ["messageContent"],
        storage: true,
        ui: true
    }
};

export function inferPermissions(pluginId: string): DevCordPermissions {
    return normalizePermissions(PermissionOverrides[pluginId] ?? emptyPermissions());
}

function builtinManifest(name: string): DevCordPluginManifest {
    const plugin = Plugins[name];
    return {
        id: name,
        name,
        version: "1.0.0",
        apiVersion: 1,
        description: plugin.description,
        authors: plugin.authors?.map(a => a.name) ?? ["DevCord Contributors"],
        permissions: inferPermissions(name),
        dependencies: Object.fromEntries((plugin.dependencies ?? []).map(d => [d, "*"])),
        conflicts: [],
        license: "GPL-3.0-or-later",
        categories: [categorize({ id: name, description: plugin.description, categories: [] })]
    };
}

export function getBuiltinCatalog(): CatalogPlugin[] {
    return Object.keys(Plugins)
        .filter(name => {
            const plugin = Plugins[name];
            return !plugin.required && !plugin.hidden;
        })
        .map(name => ({
            manifest: builtinManifest(name),
            builtin: true,
            verified: true,
            rating: undefined,
            reviewCount: undefined,
            downloads: undefined
        }));
}

export function mergeCatalog(builtin: CatalogPlugin[], external: CatalogPlugin[]): CatalogPlugin[] {
    const byId = new Map<string, CatalogPlugin>();
    for (const plugin of builtin) byId.set(plugin.manifest.id, plugin);
    for (const plugin of external) byId.set(plugin.manifest.id, plugin);
    return [...byId.values()];
}

export function parseCatalog(input: unknown): Catalog | null {
    const raw = input as Record<string, any>;
    if (!raw || raw.schema !== "devcord.store" || !Array.isArray(raw.plugins)) return null;

    const plugins: CatalogPlugin[] = [];
    for (const entry of raw.plugins) {
        if (!entry || typeof entry !== "object") continue;
        const manifest = validateManifest(entry.manifest);
        if (!manifest.manifest) continue;

        plugins.push({
            manifest: manifest.manifest,
            builtin: Boolean(entry.builtin),
            verified: Boolean(entry.verified),
            visibility: entry.visibility === "private" ? "private" : "public",
            downloads: typeof entry.downloads === "number" ? entry.downloads : undefined,
            rating: typeof entry.rating === "number" ? entry.rating : undefined,
            reviewCount: typeof entry.reviewCount === "number" ? entry.reviewCount : undefined,
            bundleUrl: typeof entry.bundleUrl === "string" ? entry.bundleUrl : undefined,
            bundleSha256: typeof entry.bundleSha256 === "string" ? entry.bundleSha256 : undefined,
            versionHistory: Array.isArray(entry.versionHistory)
                ? entry.versionHistory
                    .filter((v: any) => v && typeof v.version === "string")
                    .map((v: any) => ({
                        version: v.version,
                        changelog: String(v.changelog ?? ""),
                        releasedAt: String(v.releasedAt ?? ""),
                        bundleUrl: typeof v.bundleUrl === "string" ? v.bundleUrl : undefined,
                        bundleSha256: typeof v.bundleSha256 === "string" ? v.bundleSha256 : undefined
                    }))
                : undefined
        });
    }

    return { schema: "devcord.store", version: 1, generatedAt: raw.generatedAt, plugins };
}

export function filterCatalog(plugins: CatalogPlugin[], query: string, category: string | null): CatalogPlugin[] {
    const needle = query.trim().toLowerCase();

    return plugins.filter(plugin => {
        if (category && categorize(plugin.manifest) !== category) return false;
        if (!needle) return true;

        const haystack = [
            plugin.manifest.name,
            plugin.manifest.id,
            plugin.manifest.description,
            ...plugin.manifest.authors,
            ...(plugin.manifest.categories ?? [])
        ].join(" ").toLowerCase();

        return haystack.includes(needle);
    });
}
