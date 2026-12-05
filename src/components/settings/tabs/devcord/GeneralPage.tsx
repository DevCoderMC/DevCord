/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { getAvailableLocales, t } from "@devcord/i18n";
import { DevCordSettings } from "@devcord/types";
import { React, showToast, TextInput, useState } from "@webpack/common";

import { Field, Page, Section } from "./shared";

function defaultDevCordSettings(): DevCordSettings {
    return {
        language: "auto",
        favorites: [],
        activeProfileId: null,
        autoUpdatePlugins: false,
        privacy: {
            auditLog: true,
            auditLimit: 200,
            blockTrackers: true,
            clearPluginDataOnUninstall: true
        },
        store: {
            catalogUrl: "https://devcodermc.github.io/DevCord/catalog.json",
            shareBaseUrl: "https://devcodermc.github.io/DevCord",
            allowUnsigned: false,
            allowPrerelease: false
        },
        automation: {
            enabled: true
        },
        ai: {
            enabled: false,
            provider: "openai",
            baseUrl: "https://api.openai.com/v1",
            apiKey: "",
            model: "gpt-4o-mini",
            temperature: 0.3,
            maxTokens: 800,
            askBeforeSending: true,
            disabledGuilds: [],
            disabledChannels: []
        },
        developer: {
            enabled: false,
            devServerUrl: "http://127.0.0.1:8790",
            verboseLogs: false
        },
        runtime: {
            enabled: true
        },
        repair: {
            attempts: 3,
            installerCommand: ""
        }
    };
}

export function GeneralPage() {
    const settings = Settings.devcord;
    const [favorite, setFavorite] = useState("");

    function addFavorite() {
        const value = favorite.trim();
        if (!value || settings.favorites.includes(value)) return;
        settings.favorites = [...settings.favorites, value];
        setFavorite("");
    }

    return (
        <Page title={t("general.title")}>
            <Section title={t("general.language")} description={t("dashboard.subtitle")}>
                <Field label={t("general.language")} hint={t("general.languageAuto")}>
                    <select
                        className="dc-select"
                        value={settings.language}
                        onChange={e => settings.language = e.currentTarget.value}
                    >
                        {getAvailableLocales().map(locale => (
                            <option key={locale.id} value={locale.id}>{locale.label}</option>
                        ))}
                    </select>
                </Field>
            </Section>

            <Section title={t("general.favorites")}>
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("general.favorites")} value={favorite} onChange={setFavorite} />
                    <Button size="small" onClick={addFavorite}>{t("common.add")}</Button>
                </div>
                <div className="dc-chips">
                    {settings.favorites.map(id => (
                        <span className="dc-chip" key={id}>
                            {id}
                            <button
                                className="dc-chip-remove"
                                onClick={() => settings.favorites = settings.favorites.filter(f => f !== id)}
                                aria-label={t("common.delete")}
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            </Section>

            <Section title={t("common.enable")}>
                <FormSwitch title={t("general.autoUpdate")} value={settings.autoUpdatePlugins} onChange={v => settings.autoUpdatePlugins = v} />
                <FormSwitch title={t("automation.enable")} value={settings.automation.enabled} onChange={v => settings.automation.enabled = v} />
                <FormSwitch title={t("general.runtime")} value={settings.runtime.enabled} onChange={v => settings.runtime.enabled = v} />
                <FormSwitch title={t("developer.title")} description={t("developer.subtitle")} value={settings.developer.enabled} onChange={v => settings.developer.enabled = v} />
            </Section>

            <Section title={t("general.store")}>
                <Field label={t("store.catalogUrl")}>
                    <TextInput
                        value={settings.store.catalogUrl}
                        onChange={v => settings.store.catalogUrl = v}
                        placeholder="https://example.com/devcord-store.json"
                    />
                </Field>
                <Field label={t("store.shareBaseUrl")} hint={t("store.shareBaseUrlHint")}>
                    <TextInput
                        value={settings.store.shareBaseUrl}
                        onChange={v => settings.store.shareBaseUrl = v}
                        placeholder="https://devcodermc.github.io/DevCord"
                    />
                </Field>
                <FormSwitch title={t("store.unsigned")} description={t("store.unsignedHint")} value={settings.store.allowUnsigned} onChange={v => settings.store.allowUnsigned = v} />
                <FormSwitch title={t("store.new")} value={settings.store.allowPrerelease} onChange={v => settings.store.allowPrerelease = v} />
            </Section>

            <Section title={t("privacy.title")}>
                <Field label={t("privacy.auditLog")}>
                    <TextInput
                        value={String(settings.privacy.auditLimit)}
                        onChange={v => settings.privacy.auditLimit = Math.max(20, Number(v) || 20)}
                    />
                </Field>
                <p className="dc-muted">{t("privacy.localDataBody")}</p>
            </Section>

            <Section title={t("general.repair")}>
                <Field label={t("general.repairAttempts")}>
                    <TextInput
                        value={String(settings.repair.attempts)}
                        onChange={v => settings.repair.attempts = Math.min(10, Math.max(1, Number(v) || 3))}
                    />
                </Field>
                <Field label={t("general.installerCommand")} hint={t("repair.attempt", { current: 1, max: settings.repair.attempts })}>
                    <TextInput
                        value={settings.repair.installerCommand}
                        onChange={v => settings.repair.installerCommand = v}
                        placeholder="pnpm repair"
                    />
                </Field>
            </Section>

            <Section title={t("general.resetSettings")}>
                <Button
                    size="small"
                    variant="dangerSecondary"
                    onClick={() => {
                        Object.assign(settings, defaultDevCordSettings());
                        showToast({ text: t("general.saved"), variant: "success" });
                    }}
                >
                    {t("common.reset")}
                </Button>
            </Section>

            <Section title={t("general.devServerUrl")}>
                <Field label={t("general.devServerUrl")} hint={t("developer.devServerHint")}>
                    <TextInput value={settings.developer.devServerUrl} onChange={v => settings.developer.devServerUrl = v} />
                </Field>
                <FormSwitch title={t("general.verboseLogs")} value={settings.developer.verboseLogs} onChange={v => settings.developer.verboseLogs = v} />
            </Section>
        </Page>
    );
}
