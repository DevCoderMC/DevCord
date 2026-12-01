/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DevCordPluginManifest } from "./types";

interface ParsedVersion {
    major: number;
    minor: number;
    patch: number;
    prerelease: string;
}

export function parseVersion(version: string): ParsedVersion | null {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(version.trim());
    if (!match) return null;
    return {
        major: Number(match[1]),
        minor: Number(match[2]),
        patch: Number(match[3]),
        prerelease: match[4] ?? ""
    };
}

export function compareVersions(a: string, b: string): number {
    const left = parseVersion(a);
    const right = parseVersion(b);
    if (!left || !right) return 0;

    for (const key of ["major", "minor", "patch"] as const) {
        if (left[key] !== right[key]) return left[key] - right[key];
    }

    // A release is newer than a prerelease of the same version.
    if (left.prerelease === right.prerelease) return 0;
    if (!left.prerelease) return 1;
    if (!right.prerelease) return -1;
    return left.prerelease.localeCompare(right.prerelease);
}

export function satisfies(version: string, range: string): boolean {
    const cleaned = range.trim();
    if (!cleaned || cleaned === "*" || cleaned === "latest") return true;

    const current = parseVersion(version);
    if (!current) return false;

    return cleaned.split(/\s+/).every(part => {
        if (!part) return true;

        const match = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(part);
        if (!match) return false;

        const operator = match[1] ?? "=";
        const target = parseVersion(match[2]);
        if (!target) return false;

        const delta = compareVersions(version, match[2]);

        switch (operator) {
            case "=":
                return delta === 0;
            case ">":
                return delta > 0;
            case ">=":
                return delta >= 0;
            case "<":
                return delta < 0;
            case "<=":
                return delta <= 0;
            case "~":
                return delta >= 0
                    && current.major === target.major
                    && current.minor === target.minor;
            case "^":
                if (delta < 0) return false;
                if (target.major > 0) return current.major === target.major;
                if (target.minor > 0) return current.major === 0 && current.minor === target.minor;
                return current.major === 0 && current.minor === 0 && current.patch === target.patch;
            default:
                return false;
        }
    });
}

export interface DependencyResolution {
    order: string[];
    missing: Array<{ id: string; range: string; requestedBy: string; }>;
    incompatible: Array<{ id: string; range: string; found: string; requestedBy: string; }>;
    cycles: string[][];
}

export function resolveDependencies(
    rootId: string,
    available: Record<string, DevCordPluginManifest>
): DependencyResolution {
    const order: string[] = [];
    const missing: DependencyResolution["missing"] = [];
    const incompatible: DependencyResolution["incompatible"] = [];
    const cycles: string[][] = [];
    const visiting = new Set<string>();
    const done = new Set<string>();

    function visit(id: string, parent: string, stack: string[]) {
        if (done.has(id)) return;

        if (visiting.has(id)) {
            const start = stack.indexOf(id);
            cycles.push([...stack.slice(start), id]);
            return;
        }

        const manifest = available[id];
        if (!manifest) {
            missing.push({ id, range: "*", requestedBy: parent });
            return;
        }

        visiting.add(id);
        stack.push(id);

        for (const [dependencyId, range] of Object.entries(manifest.dependencies)) {
            const dependency = available[dependencyId];
            if (!dependency) {
                missing.push({ id: dependencyId, range, requestedBy: id });
                continue;
            }
            if (!satisfies(dependency.version, range)) {
                incompatible.push({ id: dependencyId, range, found: dependency.version, requestedBy: id });
                continue;
            }
            visit(dependencyId, id, stack);
        }

        stack.pop();
        visiting.delete(id);
        done.add(id);
        order.push(id);
    }

    visit(rootId, "user", []);

    return { order, missing, incompatible, cycles };
}

export interface ConflictReport {
    id: string;
    with: string[];
    reason: "declared" | "duplicate-permission";
}

export function detectConflicts(
    manifest: DevCordPluginManifest,
    enabled: Record<string, DevCordPluginManifest>
): ConflictReport[] {
    const reports: ConflictReport[] = [];

    for (const otherId of Object.keys(enabled)) {
        if (otherId === manifest.id) continue;
        const other = enabled[otherId];
        const declared = manifest.conflicts.includes(otherId) || other.conflicts.includes(manifest.id);
        if (declared) {
            reports.push({ id: manifest.id, with: [otherId], reason: "declared" });
        }
    }

    return reports;
}

export function latestVersion(versions: string[]): string | undefined {
    return [...versions].sort(compareVersions).at(-1);
}
