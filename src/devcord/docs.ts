/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import automation from "file://../../docs/automation.md";
import developing from "file://../../docs/developing.md";
import faq from "file://../../docs/faq.md";
import gettingStarted from "file://../../docs/getting-started.md";
import handbuch from "file://../../docs/handbuch.md";
import index from "file://../../docs/index.md";
import permissions from "file://../../docs/permissions.md";
import pluginAuthoring from "file://../../docs/plugin-authoring.md";
import pluginStore from "file://../../docs/plugin-store.md";
import privacy from "file://../../docs/privacy.md";
import profiles from "file://../../docs/profiles.md";
import repair from "file://../../docs/repair.md";
import sdk from "file://../../docs/sdk.md";

export interface DocPage {
    id: string;
    title: string;
    description: string;
    body: string;
}

export const DocPages: DocPage[] = [
    { id: "index", title: "DevCord", description: "Overview and first steps", body: index },
    { id: "handbuch", title: "Handbuch", description: "Komplette Anleitung zu DevCord, Plugins und Veröffentlichung", body: handbuch },
    { id: "getting-started", title: "Getting started", description: "Install and build", body: gettingStarted },
    { id: "plugin-store", title: "Plugin store", description: "Catalog, install and collections", body: pluginStore },
    { id: "profiles", title: "Profiles", description: "Save and switch configurations", body: profiles },
    { id: "permissions", title: "Permissions", description: "What plugins may access", body: permissions },
    { id: "automation", title: "Automation", description: "Rules, triggers and actions", body: automation },
    { id: "privacy", title: "Privacy", description: "Local data and network access", body: privacy },
    { id: "plugin-authoring", title: "Plugin authoring", description: "Write a compiled plugin", body: pluginAuthoring },
    { id: "sdk", title: "SDK", description: "Write a runtime plugin", body: sdk },
    { id: "developing", title: "Developing DevCord", description: "Repository and commands", body: developing },
    { id: "repair", title: "Repair", description: "Recover a broken install", body: repair },
    { id: "faq", title: "FAQ", description: "Common questions", body: faq }
];

export function getDoc(id: string): DocPage | undefined {
    return DocPages.find(page => page.id === id);
}

export function searchDocs(query: string): DocPage[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return DocPages;

    return DocPages.filter(page =>
        page.title.toLowerCase().includes(needle)
        || page.body.toLowerCase().includes(needle)
    );
}

export function docUrl(id: string): string {
    return `https://github.com/DevCoderMC/DevCord/blob/master/docs/${id}.md`;
}
