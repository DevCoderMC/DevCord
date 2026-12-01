/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";

export interface AiMessage {
    role: "system" | "user" | "assistant";
    content: string;
}

export interface AiResult {
    ok: boolean;
    text?: string;
    error?: string;
}

const DefaultBaseUrls: Record<string, string> = {
    openai: "https://api.openai.com/v1",
    groq: "https://api.groq.com/openai/v1",
    ollama: "http://127.0.0.1:11434/v1",
    custom: ""
};

export function defaultBaseUrl(provider: string): string {
    return DefaultBaseUrls[provider] ?? "";
}

export function isAiConfigured(): boolean {
    const { ai } = Settings.devcord;
    if (!ai.enabled) return false;
    if (ai.provider === "ollama") return Boolean(ai.baseUrl);
    return Boolean(ai.apiKey && (ai.baseUrl || DefaultBaseUrls[ai.provider]));
}

export function isAiAllowed(guildId?: string, channelId?: string): boolean {
    const { ai } = Settings.devcord;
    if (guildId && ai.disabledGuilds.includes(guildId)) return false;
    if (channelId && ai.disabledChannels.includes(channelId)) return false;
    return true;
}

function endpoint(): string {
    const { ai } = Settings.devcord;
    const base = (ai.baseUrl || defaultBaseUrl(ai.provider)).replace(/\/+$/, "");
    if (!base) throw new Error("No base URL configured");
    return `${base}/chat/completions`;
}

export async function chat(messages: AiMessage[], options?: { maxTokens?: number; temperature?: number; signal?: AbortSignal; }): Promise<AiResult> {
    if (!isAiConfigured()) return { ok: false, error: "AI is not configured" };

    const { ai } = Settings.devcord;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (ai.apiKey) headers.Authorization = `Bearer ${ai.apiKey}`;

    try {
        const response = await fetch(endpoint(), {
            method: "POST",
            headers,
            body: JSON.stringify({
                model: ai.model,
                messages,
                temperature: options?.temperature ?? ai.temperature,
                max_tokens: options?.maxTokens ?? ai.maxTokens,
                stream: false
            }),
            signal: options?.signal,
            credentials: "omit"
        });

        if (!response.ok) {
            const text = await response.text();
            return { ok: false, error: `HTTP ${response.status}: ${text.slice(0, 300)}` };
        }

        const data = await response.json() as any;
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text !== "string") return { ok: false, error: "Unexpected response shape" };
        return { ok: true, text };
    } catch (error) {
        return { ok: false, error: String((error as Error)?.message ?? error) };
    }
}

export async function testConnection(): Promise<AiResult> {
    return chat([
        { role: "system", content: "Reply with the single word ok." },
        { role: "user", content: "ping" }
    ], { maxTokens: 8, temperature: 0 });
}

export function taskPrompt(task: "summarize" | "translate" | "rewrite" | "proofread", targetLanguage?: string): string {
    switch (task) {
        case "summarize":
            return "Summarize the following chat log. Keep names, decisions and open questions. Use short bullet points.";
        case "translate":
            return `Translate the following chat log to ${targetLanguage || "English"}. Keep names and code unchanged.`;
        case "rewrite":
            return "Rewrite the following message so it is clear and friendly. Keep the meaning and all facts.";
        case "proofread":
            return "Correct spelling and grammar in the following text. Do not change the meaning or tone.";
    }
}

export function buildChatLog(messages: Array<{ author: string; content: string; }>): string {
    return messages
        .map(message => `${message.author}: ${message.content}`)
        .join("\n")
        .slice(0, 24_000);
}
