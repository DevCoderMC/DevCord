/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { LocaleStore } from "@webpack/common";

import { de } from "./locales/de";
import { en, TranslationKey, Translations } from "./locales/en";
import { es, fr, ja, pl, pt, ru, tr, zh } from "./locales/partials";

export type { TranslationKey } from "./locales/en";

const locales: Record<string, Translations> = { de, fr, es, pt, ru, ja, zh, tr, pl };

const discordLocaleMap: Record<string, string> = {
    "zh-cn": "zh",
    "zh-sg": "zh",
    "zh-tw": "zh",
    "zh-hk": "zh",
    "pt-br": "pt",
    "pt-pt": "pt",
    "es-419": "es",
    "es-es": "es"
};

function normalizeLocale(locale: string | undefined): string {
    if (!locale) return "en";
    const lower = locale.toLowerCase();
    if (discordLocaleMap[lower]) return discordLocaleMap[lower];
    return lower.split("-")[0];
}

export function getCurrentLocale(): string {
    const configured = Settings.devcord?.language ?? "auto";
    if (configured !== "auto" && configured !== "discord") return normalizeLocale(configured);

    let discordLocale = "";
    try {
        discordLocale = LocaleStore?.locale ?? "";
    } catch {
        // LocaleStore is unavailable before webpack is ready.
    }
    if (!discordLocale) {
        discordLocale = typeof navigator !== "undefined" ? navigator.language : "en";
    }
    return normalizeLocale(discordLocale);
}

export function getAvailableLocales(): Array<{ id: string; label: string; }> {
    return [
        { id: "auto", label: "Discord" },
        { id: "en", label: "English" },
        { id: "de", label: "Deutsch" },
        { id: "fr", label: "Français" },
        { id: "es", label: "Español" },
        { id: "pt", label: "Português" },
        { id: "ru", label: "Русский" },
        { id: "ja", label: "日本語" },
        { id: "zh", label: "中文" },
        { id: "tr", label: "Türkçe" },
        { id: "pl", label: "Polski" }
    ];
}

export function t(key: TranslationKey, values?: Record<string, string | number>): string {
    const locale = getCurrentLocale();
    const table = locales[locale] ?? {};
    let text = table[key] ?? en[key] ?? key;

    if (values) {
        for (const [name, value] of Object.entries(values)) {
            text = text.replaceAll(`{${name}}`, String(value));
        }
    }

    return text;
}
