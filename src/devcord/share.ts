/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";

import { validateManifest } from "./permissions";
import { fetchText, sha256Hex } from "./security";
import { DevCordPluginManifest, InstalledPlugin } from "./types";

export const SHARE_SCHEMA = "devcord.plugin";
export const DEFAULT_SHARE_BASE = "https://devcodermc.github.io/DevCord";
export const DEFAULT_CATALOG_URL = `${DEFAULT_SHARE_BASE}/catalog.json`;

export interface SharedPluginLink {
    schema: typeof SHARE_SCHEMA;
    version: 1;
    manifest: DevCordPluginManifest;
    bundle?: string;
    bundleUrl?: string;
    bundleSha256?: string;
}

export interface ParsedSharedPlugin {
    manifest: DevCordPluginManifest;
    bundle?: string;
    bundleUrl?: string;
    bundleSha256?: string;
}

export interface SharedPluginResult {
    plugin?: ParsedSharedPlugin;
    issues: string[];
}

export interface ResolvedBundle {
    code: string;
    hash: string;
}

function toBase64Url(text: string): string {
    const bytes = new TextEncoder().encode(text);
    let binary = "";

    for (const byte of bytes) binary += String.fromCharCode(byte);

    return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
    const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));

    return new TextDecoder().decode(bytes);
}

export function buildSharePayload(plugin: ParsedSharedPlugin): SharedPluginLink {
    return {
        schema: SHARE_SCHEMA,
        version: 1,
        manifest: plugin.manifest,
        bundle: plugin.bundle,
        bundleUrl: plugin.bundleUrl,
        bundleSha256: plugin.bundleSha256
    };
}

export function encodeSharePayload(payload: SharedPluginLink): string {
    return toBase64Url(JSON.stringify(payload));
}

export function buildShareLink(plugin: ParsedSharedPlugin, base = Settings.devcord.store.shareBaseUrl || DEFAULT_SHARE_BASE): string {
    const root = base.replace(/\/+$/, "");

    return `${root}/#p=${encodeSharePayload(buildSharePayload(plugin))}`;
}

export async function shareLinkForRecord(record: InstalledPlugin): Promise<string> {
    const hash = record.bundleSha256 || await sha256Hex(record.code);

    return buildShareLink({
        manifest: record.manifest,
        bundle: record.code,
        bundleSha256: hash
    });
}

export function shareLinkForBundle(manifest: DevCordPluginManifest, code: string, hash: string): string {
    return buildShareLink({ manifest, bundle: code, bundleSha256: hash });
}

function extractPayload(input: string): string | null {
    let url: URL;
    try {
        url = new URL(input);
    } catch {
        const marker = input.indexOf("#p=");
        if (marker !== -1) return input.slice(marker + 3);
        if (input.startsWith("p=")) return input.slice(2);

        return input;
    }

    if (url.protocol === "data:") {
        const comma = input.indexOf(",");
        return comma === -1 ? null : input.slice(comma + 1);
    }

    if (url.hash.startsWith("#p=")) return decodeURIComponent(url.hash.slice(3));

    const param = url.searchParams.get("p") ?? url.searchParams.get("plugin");
    if (param) return param;

    return null;
}

function decodePayload(value: string): unknown {
    const cleaned = decodeURIComponent(value).trim();
    const json = cleaned.startsWith("{") ? cleaned : fromBase64Url(cleaned);

    return JSON.parse(json);
}

export function parseSharedPlugin(input: unknown): SharedPluginResult {
    const raw = input as Record<string, any>;
    if (!raw || raw.schema !== SHARE_SCHEMA) {
        return { issues: ["Not a DevCord plugin link"] };
    }

    const { manifest, issues } = validateManifest(raw.manifest);
    if (!manifest || issues.length) {
        return { issues: issues.map(issue => `${issue.field}: ${issue.message}`) };
    }

    const bundle = typeof raw.bundle === "string" && raw.bundle.trim() ? raw.bundle : undefined;
    const bundleUrl = typeof raw.bundleUrl === "string" && raw.bundleUrl.trim() ? raw.bundleUrl : undefined;
    const bundleSha256 = typeof raw.bundleSha256 === "string" && raw.bundleSha256.trim() ? raw.bundleSha256 : undefined;

    if (!bundle && !bundleUrl) {
        return { issues: ["Plugin link contains neither bundle nor bundleUrl"] };
    }

    return { plugin: { manifest, bundle, bundleUrl, bundleSha256 }, issues: [] };
}

export function parseShareInput(input: string): SharedPluginResult {
    const trimmed = input.trim();
    if (!trimmed) return { issues: ["Empty link"] };

    try {
        if (trimmed.startsWith("{")) return parseSharedPlugin(JSON.parse(trimmed));

        const payload = extractPayload(trimmed);
        if (!payload) return { issues: ["No plugin payload found in the link"] };

        return parseSharedPlugin(decodePayload(payload));
    } catch (error) {
        return { issues: [(error as Error).message] };
    }
}

export async function resolveSharedBundle(plugin: ParsedSharedPlugin): Promise<ResolvedBundle> {
    const code = plugin.bundle ?? await fetchText(plugin.bundleUrl!);
    const hash = await sha256Hex(code);

    if (plugin.bundleSha256) {
        if (plugin.bundleSha256.toLowerCase() !== hash) {
            throw new Error("Bundle hash does not match the link");
        }
    } else if (!Settings.devcord.store.allowUnsigned) {
        throw new Error("Unsigned plugin links are disabled");
    }

    return { code, hash };
}
