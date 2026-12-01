/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { t } from "@devcord/i18n";
import { grantPermissions, hasGrant, permissionKeys, revokePermissions } from "@devcord/permissions";
import { allManifests } from "@devcord/registry";
import { loadAudit, loadInstalled, loadPermissions, savePermissions } from "@devcord/storage";
import { DevCordPluginManifest, PermissionGrant } from "@devcord/types";
import { React, showToast, useEffect, useMemo, useState } from "@webpack/common";

import { permissionLabel } from "./modals";
import { Badge, Empty, Page, Section } from "./shared";

export function PermissionsPage() {
    const [manifests, setManifests] = useState<Record<string, DevCordPluginManifest>>({});
    const [grants, setGrants] = useState<PermissionGrant[]>([]);
    const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
    const [audit, setAudit] = useState<Awaited<ReturnType<typeof loadAudit>>>([]);
    const [filter, setFilter] = useState("");

    async function reload() {
        const [all, grantList, installed, entries] = await Promise.all([
            allManifests(),
            loadPermissions(),
            loadInstalled(),
            loadAudit()
        ]);
        setManifests(all);
        setGrants(grantList);
        setInstalledIds(new Set(installed.map(p => p.manifest.id)));
        setAudit(entries);
    }

    useEffect(() => {
        reload();
    }, []);

    const list = useMemo(() => {
        const needle = filter.toLowerCase();
        return Object.values(manifests)
            .filter(manifest => !needle || manifest.name.toLowerCase().includes(needle) || manifest.id.includes(needle))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [manifests, filter]);

    async function grant(manifest: DevCordPluginManifest) {
        const next = grantPermissions(grants, manifest);
        setGrants(next);
        await savePermissions(next);
        showToast({ text: t("permissions.granted"), variant: "success" });
    }

    async function revoke(manifest: DevCordPluginManifest) {
        const next = revokePermissions(grants, manifest.id);
        setGrants(next);
        await savePermissions(next);
        showToast({ text: t("permissions.revoke"), variant: "success" });
    }

    function renderPermissions(manifest: DevCordPluginManifest) {
        const keys = permissionKeys(manifest.permissions);
        if (!keys.length) return <span className="dc-muted">{t("permissions.none")}</span>;

        return (
            <div className="dc-chips">
                {keys.map(key => <span className="dc-chip" key={key}>{permissionLabel(key)}</span>)}
            </div>
        );
    }

    return (
        <Page title={t("permissions.title")} subtitle={t("permissions.subtitle")}>
            <div className="dc-toolbar">
                <input
                    className="dc-select dc-grow"
                    placeholder={t("common.search")}
                    value={filter}
                    onChange={e => setFilter(e.currentTarget.value)}
                />
            </div>

            {list.length
                ? list.map(manifest => {
                    const external = installedIds.has(manifest.id);
                    const granted = hasGrant(grants, manifest);

                    return (
                        <Section
                            key={manifest.id}
                            title={(
                                <span className="dc-inline">
                                    {manifest.name}
                                    <span className="dc-muted">v{manifest.version}</span>
                                    {external
                                        ? <Badge tone={granted ? "success" : "warning"}>{granted ? t("permissions.granted") : t("permissions.notGranted")}</Badge>
                                        : <Badge tone="brand">{t("permissions.builtinTrusted")}</Badge>}
                                </span>
                            )}
                            description={manifest.description}
                            actions={external && (
                                granted
                                    ? <Button size="small" variant="dangerSecondary" onClick={() => revoke(manifest)}>{t("permissions.revoke")}</Button>
                                    : <Button size="small" onClick={() => grant(manifest)}>{t("permissions.grant")}</Button>
                            )}
                        >
                            {renderPermissions(manifest)}
                            {manifest.permissions.network.length > 0 && (
                                <p className="dc-muted">
                                    <strong>{t("permissions.networkHosts")}:</strong> {manifest.permissions.network.join(", ")}
                                </p>
                            )}
                            {external && !granted && <p className="dc-muted">{t("permissions.unsignedWarning")}</p>}
                        </Section>
                    );
                })
                : <Empty>{t("common.noResults")}</Empty>}

            <Section
                title={t("permissions.audit")}
                description={t("permissions.request")}
                actions={<Button size="small" variant="secondary" onClick={reload}>{t("common.refresh")}</Button>}
            >
                {audit.length
                    ? (
                        <div className="dc-scroll">
                            {audit.map(entry => (
                                <div className="dc-log-row" key={entry.id}>
                                    <span className="dc-log-time">{new Date(entry.at).toLocaleTimeString()}</span>
                                    <span>
                                        <span className="dc-log-plugin">{entry.pluginId}</span>{" "}
                                        <span className="dc-log-detail">{entry.action}{entry.detail ? ` · ${entry.detail}` : ""}</span>
                                    </span>
                                    <Badge tone={entry.allowed ? "success" : "danger"}>{entry.allowed ? t("permissions.allowed") : t("permissions.blocked")}</Badge>
                                </div>
                            ))}
                        </div>
                    )
                    : <Empty>{t("permissions.auditEmpty")}</Empty>}
            </Section>
        </Page>
    );
}
