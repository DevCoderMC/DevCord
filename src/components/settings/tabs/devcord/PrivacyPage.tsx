/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { t } from "@devcord/i18n";
import { allManifests } from "@devcord/registry";
import { downloadText, encryptBackup } from "@devcord/security";
import {
    clearAudit,
    clearPluginData,
    loadAudit,
    loadInstalled,
    loadProfiles,
    loadReports,
    loadReviews
} from "@devcord/storage";
import { React, showToast, TextInput, useEffect, useState } from "@webpack/common";

import { Badge, Empty, Page, Section } from "./shared";

export function PrivacyPage() {
    const [audit, setAudit] = useState<Awaited<ReturnType<typeof loadAudit>>>([]);
    const [reports, setReports] = useState<Awaited<ReturnType<typeof loadReports>>>([]);
    const [network, setNetwork] = useState<Array<{ id: string; hosts: string[]; }>>([]);
    const [passphrase, setPassphrase] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);

    async function reload() {
        const [entries, storedReports, manifests] = await Promise.all([
            loadAudit(),
            loadReports(),
            allManifests()
        ]);
        setAudit(entries);
        setReports(storedReports);
        setNetwork(
            Object.values(manifests)
                .filter(m => m.permissions.network.length > 0)
                .map(m => ({ id: m.name, hosts: m.permissions.network }))
        );
    }

    useEffect(() => {
        reload();
    }, []);

    async function exportData() {
        const [profiles, installed, reviews, reportList] = await Promise.all([
            loadProfiles(),
            loadInstalled(),
            loadReviews(),
            loadReports()
        ]);

        const payload = JSON.stringify({
            schema: "devcord.export",
            version: 1,
            exportedAt: new Date().toISOString(),
            devcord: Settings.devcord,
            profiles,
            installed: installed.map(p => ({ ...p, code: undefined })),
            reviews,
            reports: reportList,
            audit
        }, null, 2);

        if (passphrase) {
            downloadText("devcord-backup.enc.json", await encryptBackup(payload, passphrase));
        } else {
            downloadText("devcord-backup.json", payload);
        }
    }

    async function deleteData() {
        if (!confirmDelete) {
            setConfirmDelete(true);
            return;
        }
        await clearPluginData();
        setConfirmDelete(false);
        await reload();
        showToast({ text: t("privacy.dataDeleted"), variant: "success" });
    }

    return (
        <Page title={t("privacy.title")} subtitle={t("privacy.subtitle")}>
            <Section title={t("privacy.trackers")} description={t("privacy.trackersBody")}>
                <FormSwitch
                    title={t("privacy.trackers")}
                    value={Settings.devcord.privacy.blockTrackers}
                    onChange={value => Settings.devcord.privacy.blockTrackers = value}
                />
                <FormSwitch
                    title={t("privacy.autoDelete")}
                    value={Settings.devcord.privacy.clearPluginDataOnUninstall}
                    onChange={value => Settings.devcord.privacy.clearPluginDataOnUninstall = value}
                />
                <FormSwitch
                    title={t("privacy.auditLog")}
                    value={Settings.devcord.privacy.auditLog}
                    onChange={value => Settings.devcord.privacy.auditLog = value}
                />
            </Section>

            <Section
                title={t("privacy.auditLog")}
                actions={<Button size="small" variant="dangerSecondary" onClick={async () => { await clearAudit(); await reload(); }}>{t("privacy.clearAudit")}</Button>}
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
                    : <Empty>{t("privacy.auditEmpty")}</Empty>}
            </Section>

            <Section title={t("privacy.networkAccess")}>
                {network.length
                    ? network.map(item => (
                        <div className="dc-row" key={item.id}>
                            <span>{item.id}</span>
                            <span className="dc-chips">{item.hosts.map(host => <span className="dc-chip" key={host}>{host}</span>)}</span>
                        </div>
                    ))
                    : <Empty>{t("privacy.noNetwork")}</Empty>}
            </Section>

            <Section title={t("privacy.localData")} description={t("privacy.localDataBody")}>
                <div className="dc-inline">
                    <Button size="small" variant="secondary" onClick={exportData}>{t("privacy.exportData")}</Button>
                    <Button size="small" variant="dangerSecondary" onClick={deleteData}>
                        {confirmDelete ? t("common.confirm") : t("privacy.deleteData")}
                    </Button>
                </div>
                <TextInput
                    placeholder={t("privacy.backupPassphrase")}
                    value={passphrase}
                    onChange={setPassphrase}
                    type="password"
                />
                <p className="dc-muted">{t("privacy.encryptedBackupBody")}</p>
            </Section>

            <Section title={t("privacy.reports")}>
                {reports.length
                    ? reports.map((report, index) => (
                        <div className="dc-row" key={index}>
                            <span>{report.pluginId}</span>
                            <span className="dc-muted">{new Date(report.at).toLocaleString()}</span>
                        </div>
                    ))
                    : <Empty>{t("privacy.reportsEmpty")}</Empty>}
            </Section>

            <Section title={t("privacy.sandboxTitle")} description={t("privacy.sandboxBody")} />
        </Page>
    );
}
