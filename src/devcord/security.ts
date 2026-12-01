/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export async function sha256Hex(text: string): Promise<string> {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function fetchText(url: string, init?: RequestInit, timeoutMs = 20_000): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, { ...init, signal: controller.signal, credentials: "omit" });
        if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
        return await response.text();
    } finally {
        clearTimeout(timer);
    }
}

export async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
    return JSON.parse(await fetchText(url, init)) as T;
}

export function downloadText(fileName: string, contents: string, type = "application/json") {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5_000);
}

export function pickTextFile(accept = ".json,application/json"): Promise<string | null> {
    return new Promise(resolve => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = accept;
        input.style.display = "none";

        input.addEventListener("change", async () => {
            const file = input.files?.[0];
            input.remove();
            if (!file) return resolve(null);
            resolve(await file.text());
        }, { once: true });

        document.body.appendChild(input);
        input.click();
    });
}

function toBase64(bytes: Uint8Array): string {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
    const binary = atob(value);
    return Uint8Array.from(binary, c => c.charCodeAt(0));
}

interface EncryptedBackup {
    schema: "devcord.backup";
    version: 1;
    salt: string;
    iv: string;
    data: string;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
    const saltBytes = salt as unknown as BufferSource;
    const base = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(passphrase),
        "PBKDF2",
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: saltBytes, iterations: 150_000, hash: "SHA-256" },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

export async function encryptBackup(contents: string, passphrase: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(contents)
    );

    const payload: EncryptedBackup = {
        schema: "devcord.backup",
        version: 1,
        salt: toBase64(salt),
        iv: toBase64(iv),
        data: toBase64(new Uint8Array(encrypted))
    };

    return JSON.stringify(payload, null, 2);
}

export async function decryptBackup(contents: string, passphrase: string): Promise<string> {
    const payload = JSON.parse(contents) as EncryptedBackup;
    if (payload.schema !== "devcord.backup") throw new Error("Unsupported backup format");

    const key = await deriveKey(passphrase, fromBase64(payload.salt));
    const ivBytes = fromBase64(payload.iv) as unknown as BufferSource;
    const dataBytes = fromBase64(payload.data) as unknown as BufferSource;
    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: ivBytes },
        key,
        dataBytes
    );

    return new TextDecoder().decode(decrypted);
}
