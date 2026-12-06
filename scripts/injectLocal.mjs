#!/usr/bin/node
/*
 * DevCord, a modification for Discord's desktop app
 * Copyright (c) 2024 DevCord Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

// Patches a local Discord installation so it loads this build of DevCord.
// Works without the external installer binary, which makes it usable for
// development and for people who just want to try DevCord.

import { execFileSync, spawn } from "child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "fs";
import { homedir } from "os";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

const SCRIPT = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(SCRIPT), "..");
const DIST = join(ROOT, "dist");

const RUNTIME_FILES = [
    "patcher.js",
    "patcher.js.map",
    "preload.js",
    "preload.js.map",
    "renderer.js",
    "renderer.css",
    "renderer.js.map",
    "renderer.css.map",
    "patcher.js.LEGAL.txt",
    "preload.js.LEGAL.txt",
    "renderer.js.LEGAL.txt"
];

const CHANNELS = ["Discord", "DiscordPTB", "DiscordCanary", "DiscordDevelopment"];

function flatpakId(resources) {
    const match = resources.match(/flatpak\/app\/([^/]+)\//);
    return match ? match[1] : null;
}

// Inside the sandbox only the app's own directories are visible, so the code
// has to live in the flatpak config dir instead of ~/.config.
function installDir(resources) {
    const id = flatpakId(resources);
    if (id) return join(homedir(), ".var/app", id, "config", "DevCord", "dist");
    return join(homedir(), ".config", "DevCord", "dist");
}

function candidateResources() {
    const home = homedir();
    const paths = [];

    if (process.platform === "win32") {
        const localAppData = process.env.LOCALAPPDATA ?? join(home, "AppData", "Local");
        for (const channel of CHANNELS)
            paths.push(join(localAppData, channel, "resources"));
    } else if (process.platform === "darwin") {
        for (const channel of CHANNELS)
            paths.push(`/Applications/${channel}.app/Contents/Resources`);
    } else {
        paths.push("/var/lib/flatpak/app/com.discordapp.Discord/current/active/files/discord/resources");
        paths.push(join(home, ".local/share/flatpak/app/com.discordapp.Discord/current/active/files/discord/resources"));
        paths.push("/snap/discord/current/usr/share/discord/resources");
        paths.push("/opt/discord/resources");
        paths.push("/usr/share/discord/resources");
        paths.push("/usr/lib/discord/resources");
        paths.push(join(home, ".local/share/Discord/resources"));
    }

    return paths;
}

function findResources(explicit) {
    if (explicit) {
        if (!existsSync(explicit)) {
            console.error(`Path does not exist: ${explicit}`);
            process.exit(1);
        }
        // Allow pointing either at the resources folder or at a Discord install
        for (const candidate of [explicit, join(explicit, "resources")]) {
            if (existsSync(join(candidate, "app.asar")) || existsSync(join(candidate, "_app.asar")))
                return candidate;
        }
        console.error(`No app.asar found in ${explicit}`);
        process.exit(1);
    }

    const found = candidateResources().find(dir => existsSync(join(dir, "app.asar")) || existsSync(join(dir, "_app.asar")));
    if (!found) {
        console.error("Could not find a Discord installation. Pass the resources folder with --path <dir>.");
        process.exit(1);
    }
    return found;
}

// Builds a minimal asar archive holding the entry points. The actual code stays
// in INSTALL_DIR so that patcher.js resolves its siblings normally.
function buildAsar(files) {
    let header = "";
    for (let attempt = 0; attempt < 10; attempt++) {
        let offset = 0;
        const entries = {};
        for (const [name, data] of files) {
            entries[name] = { size: data.length, offset: String(offset) };
            offset += data.length;
        }
        const next = JSON.stringify({ files: entries });
        if (next === header) break;
        header = next;
    }

    const json = Buffer.from(header);
    // Payload is a length prefixed string: [string length][json][padding]
    const payloadLength = Math.ceil((4 + json.length) / 4) * 4;
    const headerSize = 4 + payloadLength;

    const sizePickle = Buffer.alloc(8);
    sizePickle.writeUInt32LE(4, 0);
    sizePickle.writeUInt32LE(headerSize, 4);

    const headerPickle = Buffer.alloc(headerSize);
    headerPickle.writeUInt32LE(payloadLength, 0);
    headerPickle.writeUInt32LE(json.length, 4);
    json.copy(headerPickle, 8);

    return Buffer.concat([sizePickle, headerPickle, ...files.values()]);
}

// Mirrors Electron's asar reader closely enough to catch a malformed header
// before it ends up in the Discord installation.
function validateAsar(asar) {
    const headerSize = asar.readUInt32LE(4);
    if (asar.readUInt32LE(0) !== 4 || headerSize > asar.length - 8)
        throw new Error("Invalid asar size header");

    const header = asar.subarray(8, 8 + headerSize);
    const payloadLength = header.readUInt32LE(0);
    if (header.length - payloadLength !== 4)
        throw new Error("Invalid asar payload length");

    const jsonLength = header.readUInt32LE(4);
    if (4 + jsonLength > payloadLength)
        throw new Error("Invalid asar string length");

    const parsed = JSON.parse(header.subarray(8, 8 + jsonLength).toString());

    const bodyStart = 8 + headerSize;
    for (const info of Object.values(parsed.files)) {
        if (bodyStart + Number(info.offset) + info.size > asar.length)
            throw new Error(`Truncated asar entry ${info.offset}`);
    }

    return parsed;
}

// Copies the build next to the DevCord settings. Runs as the normal user, so
// the files stay writable and the entry point is never a root path.
function prepareInstall(resources) {
    if (!existsSync(join(DIST, "patcher.js")) || !existsSync(join(DIST, "renderer.js"))) {
        console.error("dist is missing. Run `pnpm build --dev` first.");
        process.exit(1);
    }

    const target = installDir(resources);
    mkdirSync(target, { recursive: true });
    for (const name of RUNTIME_FILES) {
        const source = join(DIST, name);
        if (existsSync(source)) copyFileSync(source, join(target, name));
    }

    const entry = join(target, "patcher.js");
    if (!existsSync(entry)) {
        console.error(`Entry point missing: ${entry}`);
        process.exit(1);
    }
    return entry;
}

function createAsar(entry) {
    const pkg = JSON.stringify({ name: "discord", main: "index.js" }, null, "\t") + "\n";
    const asar = buildAsar(new Map([
        ["index.js", Buffer.from(`require(${JSON.stringify(entry)})`)],
        ["package.json", Buffer.from(pkg)]
    ]));

    validateAsar(asar);
    return asar;
}

function install(resources, entry) {
    const asar = createAsar(entry);

    const current = join(resources, "app.asar");
    const original = join(resources, "_app.asar");

    // Keep Discord's own archive around, but only the first time
    if (existsSync(current) && !existsSync(original)) renameSync(current, original);

    if (existsSync(original) && statSync(original).size < 4096)
        console.warn(`Warning: ${original} is suspiciously small and is probably not Discord's archive.`);

    writeFileSync(current, asar);
    console.log(`Injected DevCord into ${resources}`);
    console.log(`Entry point: ${entry}`);
}

function uninstall(resources) {
    const current = join(resources, "app.asar");
    const original = join(resources, "_app.asar");

    // A Discord update replaces the whole install and drops our backup. Deleting
    // app.asar then would remove Discord's own archive and break the client.
    if (!existsSync(original)) {
        console.error(`No _app.asar backup in ${resources}, nothing to undo.`);
        process.exit(1);
    }

    if (existsSync(current)) rmSync(current);
    renameSync(original, current);

    console.log(`Removed DevCord from ${resources}`);
}

function start(resources) {
    const id = flatpakId(resources);
    let command, commandArgs;

    if (id) {
        command = "flatpak";
        commandArgs = ["run", id];
    } else if (process.platform === "darwin") {
        command = "open";
        commandArgs = ["-a", "Discord"];
    } else if (process.platform === "win32") {
        command = join(resources, "..", "..", "Discord.exe");
        commandArgs = [];
    } else {
        command = join(resources, "..", "discord");
        commandArgs = [];
    }

    const child = spawn(command, commandArgs, { stdio: "inherit", detached: true });
    child.unref();
    console.log(`Started Discord with DevCord from ${resources}`);
}

// A silent crash with no trace is the worst case, so make sure the sandbox can
// actually reach the injected code before launching Discord.
function verifyAccess(resources, entry) {
    const id = flatpakId(resources);
    if (!id) return;

    try {
        execFileSync("flatpak", ["run", "--command=cat", id, entry], { stdio: "pipe" });
    } catch {
        console.error(`The sandbox cannot read ${entry}. Aborting.`);
        process.exit(1);
    }
}

function canWrite(dir) {
    try {
        const probe = join(dir, `.devcord-${process.pid}`);
        writeFileSync(probe, "");
        rmSync(probe);
        return true;
    } catch {
        return false;
    }
}

const args = process.argv.slice(2);
const getFlag = name => {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
};

const mode = args.find(a => ["--install", "--uninstall", "--start", "--find"].includes(a)) ?? "--install";
const resources = findResources(getFlag("--path") && resolve(getFlag("--path")));

if (mode === "--find") {
    console.log(resources);
    process.exit(0);
}

// Privileged helper step, spawned through sudo. Only writes app.asar and exits,
// everything else stays in the normal user process.
if (args.includes("--write-asar")) {
    install(resources, getFlag("--entry"));
    process.exit(0);
}

// Discord lives under /usr or /var on Linux, so writing app.asar needs root.
// Everything in the user's home is prepared beforehand, and the launch stays
// on the normal user, otherwise flatpak would start as root.
const needsRoot = process.platform !== "win32" && !canWrite(resources);

if (mode === "--uninstall") {
    if (needsRoot) execFileSync("sudo", [process.execPath, SCRIPT, "--uninstall", "--path", resources], { stdio: "inherit" });
    else uninstall(resources);
    process.exit(0);
}

const entry = getFlag("--entry") ?? prepareInstall(resources);

// Check before touching app.asar, so a failed check leaves Discord usable
verifyAccess(resources, entry);

// The entry point rarely changes, so a normal build only replaces the files
// next to the settings. Skip the privileged write in that case.
const currentAsar = join(resources, "app.asar");
const upToDate = existsSync(currentAsar) && readFileSync(currentAsar).equals(createAsar(entry));

if (upToDate) {
    console.log(`DevCord is already injected from ${entry}`);
    console.log("Updated the build next to the settings, app.asar stays unchanged.");
} else if (needsRoot) {
    console.log("Administrator rights are required, asking for your password...");
    execFileSync("sudo", [process.execPath, SCRIPT, "--write-asar", "--path", resources, "--entry", entry], { stdio: "inherit" });
} else {
    install(resources, entry);
}

if (mode === "--start") start(resources);
