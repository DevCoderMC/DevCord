/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";

import Plugins from "~plugins";

import { captureProfile } from "./profiles";
import { DevCordProfile } from "./types";

export interface DevCordCollection {
    id: string;
    icon: string;
    plugins: string[];
}

export const Collections: DevCordCollection[] = [
    {
        id: "gaming",
        icon: "controller",
        plugins: [
            "gameActivityToggle",
            "customRPC",
            "spotifyControls",
            "voiceMessages",
            "volumeBooster",
            "callTimer",
            "pictureInPicture",
            "streamerModeOnStream",
            "platformIndicators",
            "memberCount"
        ]
    },
    {
        id: "developer",
        icon: "terminal",
        plugins: [
            "viewRaw",
            "consoleShortcuts",
            "experiments",
            "startupTimings",
            "shikiCodeblocks",
            "previewMessage",
            "messageLogger",
            "permissionsViewer",
            "reactErrorDecoder",
            "devCompanion"
        ]
    },
    {
        id: "minimal",
        icon: "feather",
        plugins: [
            "anonymiseFileNames",
            "clearURLs",
            "keepCurrentChannel",
            "noReplyMention",
            "silentTyping",
            "noMosaic"
        ]
    },
    {
        id: "privacy",
        icon: "shield",
        plugins: [
            "clearURLs",
            "anonymiseFileNames",
            "ignoreActivities",
            "noDevtoolsWarning",
            "noTrack"
        ]
    },
    {
        id: "community",
        icon: "users",
        plugins: [
            "memberCount",
            "serverInfo",
            "permissionsViewer",
            "readAllNotificationsButton",
            "relationshipNotifier",
            "serverListIndicators",
            "newGuildSettings",
            "mentionAvatars",
            "typingIndicator",
            "sortFriendRequests"
        ]
    },
    {
        id: "power",
        icon: "bolt",
        plugins: [
            "messageLogger",
            "betterSearch",
            "fullSearchContext",
            "quickReply",
            "pinDms",
            "betterFolders",
            "themeAttributes",
            "textReplace",
            "sendTimestamps",
            "imageZoom",
            "reviewDB"
        ]
    }
];

export function getCollection(id: string): DevCordCollection | undefined {
    return Collections.find(c => c.id === id);
}

export function collectionPlugins(id: string): string[] {
    return (getCollection(id)?.plugins ?? []).filter(name => Plugins[name] && !Plugins[name].hidden);
}

export function applyCollection(id: string, replace = false): string[] {
    const targets = new Set(collectionPlugins(id));

    for (const name of Object.keys(Plugins)) {
        if (Plugins[name].required || Plugins[name].hidden) continue;
        if (Plugins[name].isDependency) continue;

        const state = Settings.plugins[name] ??= { enabled: false };
        if (targets.has(name)) state.enabled = true;
        else if (replace) state.enabled = false;
    }

    return [...targets];
}

export function collectionProfile(id: string): DevCordProfile | null {
    const collection = getCollection(id);
    if (!collection) return null;

    const targets = new Set(collectionPlugins(id));
    const profile = captureProfile(
        `collection.${id}.name`,
        `collection.${id}.description`,
        collection.icon
    );

    for (const [name, state] of Object.entries(profile.plugins)) {
        state.enabled = targets.has(name);
    }

    return profile;
}
