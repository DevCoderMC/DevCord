/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "share-site", "catalog.json"), "utf8"));

if (catalog.schema !== "devcord.store" || catalog.version !== 1) {
    console.error("catalog.json must use schema devcord.store and version 1");
    process.exit(1);
}

const { plugins = [] } = catalog;
const errors = [];
const ids = new Set();

for (const entry of plugins) {
    const manifest = entry?.manifest ?? {};
    const id = manifest.id || "(missing id)";

    if (!manifest.id) errors.push("entry without manifest.id");
    if (ids.has(manifest.id)) errors.push(`duplicate plugin id ${manifest.id}`);
    ids.add(manifest.id);

    if (entry.visibility === "private") {
        errors.push(`${id} is private and must not be in the public catalog`);
    }
    if (entry.bundleUrl && !entry.bundleSha256) {
        errors.push(`${id} has a bundleUrl without a bundleSha256`);
    }
    if (entry.bundleSha256 && !/^[a-f0-9]{64}$/i.test(entry.bundleSha256)) {
        errors.push(`${id} has an invalid bundleSha256`);
    }
}

if (errors.length) {
    for (const error of errors) console.error(`catalog: ${error}`);
    process.exit(1);
}

console.log(`catalog ok: ${ids.size} public plugin(s)`);
