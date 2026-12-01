/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { t } from "@devcord/i18n";
import { loadAudit, loadInstalled, loadProfiles, loadRules } from "@devcord/storage";
import { React, useEffect, useState } from "@webpack/common";

import Plugins from "~plugins";

import { Badge, Empty, Page, Section, Spinner, Stat } from "./shared";

export type DevCordPage = "overview" | "store" | "profiles" | "automation" | "permissions" | "privacy" | "ai" | "developer" | "docs" | "general" | "system";

interface OverviewData {
    builtin: number;
    installed: number;
    enabled: number;
    profiles: number;
    rules: number;
    activeProfile: string | null;
    favorites: string[];
    audit: Awaited<ReturnType<typeof loadAudit>>;
}

async function loadOverview(): Promise<OverviewData> {
    const [installed, profiles, rules, audit] = await Promise.all([
        loadInstalled(),
        loadProfiles(),
        loadRules(),
        loadAudit()
    ]);

    const pluginNames = Object.keys(Plugins);
    const installedIds = new Set(installed.map(p => p.manifest.id));
    const enabledBuiltin = pluginNames.filter(name => Settings.plugins[name]?.enabled && !Plugins[name].required).length;
    const enabledExternal = installed.filter(p => p.enabled).length;

    const active = profiles.find(p => p.id === Settings.devcord.activeProfileId);

    return {
        builtin: pluginNames.filter(name => !Plugins[name].required && !Plugins[name].hidden).length,
        installed: installedIds.size,
        enabled: enabledBuiltin + enabledExternal,
        profiles: profiles.length,
        rules: rules.filter(rule => rule.enabled).length,
        activeProfile: active?.name ?? null,
        favorites: [...Settings.devcord.favorites],
        audit: audit.slice(0, 8)
    };
}

export function DashboardPage({ onNavigate }: { onNavigate(page: DevCordPage): void; }) {
    const [data, setData] = useState<OverviewData | null>(null);

    useEffect(() => {
        loadOverview().then(setData).catch(() => setData(null));
    }, []);

    if (!data) return <Page title={t("dashboard.title")} subtitle={t("dashboard.subtitle")}><Spinner label={t("common.loading")} /></Page>;

    return (
        <Page
            title={t("dashboard.title")}
            subtitle={t("dashboard.subtitle")}
            actions={(
                <>
                    <Button size="small" onClick={() => onNavigate("store")}>{t("dashboard.openStore")}</Button>
                    <Button size="small" variant="secondary" onClick={() => onNavigate("profiles")}>{t("dashboard.createProfile")}</Button>
                </>
            )}
        >
            <Section title={t("dashboard.welcome")} description={t("dashboard.welcomeBody")}>
                <div className="dc-stats">
                    <Stat label={t("dashboard.stats.plugins")} value={data.builtin + data.installed} hint={t("store.builtin") + ": " + data.builtin} />
                    <Stat label={t("dashboard.stats.enabled")} value={data.enabled} />
                    <Stat label={t("dashboard.stats.profiles")} value={data.profiles} />
                    <Stat label={t("dashboard.stats.rules")} value={data.rules} />
                </div>
            </Section>

            <Section
                title={t("dashboard.activeProfile")}
                actions={<Button size="small" variant="secondary" onClick={() => onNavigate("profiles")}>{t("common.open")}</Button>}
            >
                {data.activeProfile
                    ? <div className="dc-inline"><Badge tone="success">{t("profiles.active")}</Badge><span>{data.activeProfile}</span></div>
                    : <Empty>{t("dashboard.noProfile")}</Empty>}
            </Section>

            <Section
                title={t("dashboard.favorites")}
                actions={<Button size="small" variant="secondary" onClick={() => onNavigate("general")}>{t("common.edit")}</Button>}
            >
                {data.favorites.length
                    ? <div className="dc-chips">{data.favorites.map(id => <span className="dc-chip" key={id}>{id}</span>)}</div>
                    : <Empty>{t("dashboard.favoritesEmpty")}</Empty>}
            </Section>

            <Section
                title={t("dashboard.recentActivity")}
                actions={<Button size="small" variant="secondary" onClick={() => onNavigate("privacy")}>{t("privacy.auditLog")}</Button>}
            >
                {data.audit.length
                    ? (
                        <div className="dc-scroll">
                            {data.audit.map(entry => (
                                <div className="dc-log-row" key={entry.id}>
                                    <span className="dc-log-time">{new Date(entry.at).toLocaleTimeString()}</span>
                                    <span>
                                        <span className="dc-log-plugin">{entry.pluginId}</span>{" "}
                                        <span className="dc-log-detail">{entry.action}{entry.detail ? ` · ${entry.detail}` : ""}</span>
                                    </span>
                                    <Badge tone={entry.allowed ? "success" : "danger"}>
                                        {entry.allowed ? t("permissions.allowed") : t("permissions.blocked")}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    )
                    : <Empty>{t("dashboard.noActivity")}</Empty>}
            </Section>

            <Section title={t("dashboard.getStarted")} description={t("dashboard.getStartedBody")}>
                <div className="dc-inline">
                    <Button size="small" onClick={() => onNavigate("docs")}>{t("dashboard.readDocs")}</Button>
                    <Button size="small" variant="secondary" onClick={() => onNavigate("permissions")}>{t("nav.permissions")}</Button>
                </div>
            </Section>
        </Page>
    );
}
