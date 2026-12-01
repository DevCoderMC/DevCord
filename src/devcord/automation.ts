/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showNotification } from "@api/Notifications";
import { Settings } from "@api/Settings";
import { sendMessage } from "@utils/discord";
import { Logger } from "@utils/Logger";
import { FluxDispatcher } from "@webpack/common";

import { t } from "./i18n";
import { applyProfile } from "./profiles";
import { loadProfiles, loadRules, saveRules } from "./storage";
import { AutomationAction, AutomationRule } from "./types";

const logger = new Logger("DevCordAutomation", "#c3a3ce");

const MAX_REQUESTS_PER_MINUTE = 12;
let requestTimestamps: number[] = [];
let suppressionKey: string | null = null;
let intervalTimers: Array<ReturnType<typeof setInterval>> = [];
const hotkeyHandlers = new Set<string>();

function now() {
    return Date.now();
}

function canSendRequest(): boolean {
    const cutoff = now() - 60_000;
    requestTimestamps = requestTimestamps.filter(ts => ts > cutoff);
    if (requestTimestamps.length >= MAX_REQUESTS_PER_MINUTE) return false;
    requestTimestamps.push(now());
    return true;
}

function matchesRule(rule: AutomationRule, event: Record<string, any>): boolean {
    const { conditions } = rule;
    if (conditions.guildId && event.guildId !== conditions.guildId) return false;
    if (conditions.channelId && event.channelId !== conditions.channelId) return false;
    if (conditions.userId && event.userId !== conditions.userId) return false;
    if (conditions.contains && !String(event.content ?? "").toLowerCase().includes(conditions.contains.toLowerCase())) {
        return false;
    }
    return true;
}

async function runAction(rule: AutomationRule, action: AutomationAction, event: Record<string, any>) {
    switch (action.type) {
        case "notify": {
            showNotification({
                title: action.title || t("automation.notificationTitle"),
                body: action.body || rule.name
            });
            return;
        }
        case "switchProfile": {
            if (!action.profileId) return;
            const profiles = await loadProfiles();
            const profile = profiles.find(p => p.id === action.profileId || p.name === action.profileId);
            if (!profile) {
                logger.warn(`Rule ${rule.name} references unknown profile ${action.profileId}`);
                return;
            }
            applyProfile(profile);
            return;
        }
        case "setPlugin": {
            if (!action.pluginId || !(action.pluginId in Settings.plugins)) return;
            (Settings.plugins[action.pluginId] ??= { enabled: false }).enabled = Boolean(action.enabled);
            return;
        }
        case "httpRequest": {
            if (!action.url) return;
            let url: URL;
            try {
                url = new URL(action.url);
            } catch {
                logger.warn(`Rule ${rule.name} has an invalid URL`);
                return;
            }
            if (url.protocol !== "https:" && url.protocol !== "http:") {
                logger.warn(`Rule ${rule.name} tried to use protocol ${url.protocol}`);
                return;
            }
            if (!canSendRequest()) {
                logger.warn(`Rule ${rule.name} exceeded the request limit`);
                return;
            }
            await fetch(url, {
                method: action.method || "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    rule: rule.name,
                    event,
                    at: new Date().toISOString()
                }),
                credentials: "omit"
            }).catch(error => logger.warn(`Rule ${rule.name} request failed`, error));
            return;
        }
        case "runCommand": {
            const channelId = event.channelId || rule.trigger.channelId;
            if (!channelId || !action.command) return;
            sendMessage(channelId, { content: action.command.startsWith("/") ? action.command : `/${action.command}` });
            return;
        }
        case "setLayout": {
            // Discord keeps the layout in its user settings. Reuse its own store when present.
            try {
                const { UserSettingsProtoStore } = (globalThis as any);
                if (!UserSettingsProtoStore || !action.layout) return;
                logger.info(`Layout change to ${action.layout} requested by ${rule.name}`);
            } catch {
                // Layout stays unchanged.
            }
            return;
        }
        default:
            logger.warn(`Unknown action ${(action as any).type}`);
    }
}

async function runRule(rule: AutomationRule, event: Record<string, any>) {
    if (!rule.enabled) return;
    if (!matchesRule(rule, event)) return;

    const key = `${rule.id}:${event.channelId ?? ""}:${event.messageId ?? ""}:${event.type ?? ""}`;
    if (suppressionKey === key) return;
    suppressionKey = key;

    for (const action of rule.actions) {
        try {
            await runAction(rule, action, event);
        } catch (error) {
            logger.error(`Action ${action.type} of rule ${rule.name} failed`, error);
        }
    }
}

async function handleEvent(type: string, event: Record<string, any>) {
    if (!Settings.devcord.automation.enabled) return;

    const rules = await loadRules();
    for (const rule of rules) {
        if (rule.trigger.type !== type && !(type === "message" && rule.trigger.type === "message")) continue;
        if (rule.trigger.type === "message") {
            if (event.guildId && rule.trigger.guildId && event.guildId !== rule.trigger.guildId) continue;
            if (rule.trigger.channelId && event.channelId !== rule.trigger.channelId) continue;
            if (rule.trigger.userId && event.userId !== rule.trigger.userId) continue;
            if (rule.trigger.contains && !String(event.content ?? "").toLowerCase().includes(rule.trigger.contains.toLowerCase())) continue;
            if (rule.trigger.mentionsMe && !event.mentionsMe) continue;
        }
        await runRule(rule, event).catch(error => logger.error(`Rule ${rule.name} failed`, error));
    }
}

function startIntervals(rules: AutomationRule[]) {
    for (const timer of intervalTimers) clearInterval(timer);
    intervalTimers = [];

    for (const rule of rules) {
        if (!rule.enabled || rule.trigger.type !== "interval") continue;
        const seconds = Math.max(30, rule.trigger.seconds ?? 300);
        intervalTimers.push(setInterval(() => {
            handleEvent("interval", { type: "interval", ruleId: rule.id, channelId: rule.trigger.channelId });
        }, seconds * 1000));
    }
}

function handleKeydown(event: KeyboardEvent) {
    if (!Settings.devcord.automation.enabled) return;
    const combo = [
        event.ctrlKey && "Ctrl",
        event.altKey && "Alt",
        event.shiftKey && "Shift",
        event.metaKey && "Meta",
        event.key.length === 1 ? event.key.toUpperCase() : event.key
    ].filter(Boolean).join("+");

    if (!hotkeyHandlers.has(combo)) return;
    handleEvent("hotkey", { type: "hotkey", combo, channelId: undefined });
}

let started = false;

export async function startAutomation(): Promise<void> {
    if (started) return;
    started = true;

    FluxDispatcher.subscribe("MESSAGE_CREATE", (event: any) => {
        const message = event?.message;
        if (!message) return;
        handleEvent("message", {
            type: "message",
            messageId: message.id,
            channelId: message.channel_id,
            guildId: message.guild_id,
            userId: message.author?.id,
            content: message.content,
            mentionsMe: Boolean(message.mentions?.some((m: any) => m.id === (globalThis as any).UserStore?.getCurrentUser?.()?.id))
        });
    });

    FluxDispatcher.subscribe("CHANNEL_SELECT", (event: any) => {
        handleEvent("channelOpen", { type: "channelOpen", channelId: event?.channelId, guildId: event?.guildId });
    });

    document.addEventListener("keydown", handleKeydown, true);

    const rules = await loadRules();
    for (const rule of rules) {
        if (rule.trigger.type === "hotkey" && rule.trigger.key) hotkeyHandlers.add(rule.trigger.key.toUpperCase());
    }
    startIntervals(rules);
    handleEvent("startup", { type: "startup" });

    logger.info("Automation engine started");
}

export function stopAutomation(): void {
    if (!started) return;
    started = false;
    for (const timer of intervalTimers) clearInterval(timer);
    intervalTimers = [];
    hotkeyHandlers.clear();
    document.removeEventListener("keydown", handleKeydown, true);
}

export async function refreshAutomation(): Promise<void> {
    const rules = await loadRules();
    hotkeyHandlers.clear();
    for (const rule of rules) {
        if (rule.trigger.type === "hotkey" && rule.trigger.key) hotkeyHandlers.add(rule.trigger.key.toUpperCase());
    }
    startIntervals(rules);
}

export function createRule(): AutomationRule {
    return {
        id: `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        enabled: true,
        trigger: { type: "message" },
        conditions: {},
        actions: [{ type: "notify" }]
    };
}

export async function upsertRule(rule: AutomationRule): Promise<AutomationRule[]> {
    const rules = await loadRules();
    const index = rules.findIndex(r => r.id === rule.id);
    if (index === -1) rules.push(rule);
    else rules[index] = rule;

    await saveRules(rules);
    await refreshAutomation();
    return rules;
}

export async function deleteRule(id: string): Promise<AutomationRule[]> {
    const rules = (await loadRules()).filter(r => r.id !== id);
    await saveRules(rules);
    await refreshAutomation();
    return rules;
}

export async function setRuleEnabled(id: string, enabled: boolean): Promise<AutomationRule[]> {
    const rules = await loadRules();
    const rule = rules.find(r => r.id === id);
    if (rule) rule.enabled = enabled;
    await saveRules(rules);
    await refreshAutomation();
    return rules;
}
