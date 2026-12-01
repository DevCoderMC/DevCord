/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { t } from "@devcord/i18n";
import {
    applyProfile,
    captureProfile,
    deleteProfile,
    exportConfig,
    exportProfile,
    importProfile,
    refreshProfile,
    saveProfile
} from "@devcord/profiles";
import { downloadText, encryptBackup, pickTextFile } from "@devcord/security";
import { loadProfiles } from "@devcord/storage";
import { DevCordProfile } from "@devcord/types";
import { React, showToast, TextInput, useEffect, useState } from "@webpack/common";

import { Badge, Empty, Field, Page, Section } from "./shared";

export function ProfilesPage() {
    const [profiles, setProfiles] = useState<DevCordProfile[]>([]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [renaming, setRenaming] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState("");
    const [passphrase, setPassphrase] = useState("");
    const [encrypt, setEncrypt] = useState(false);

    async function reload() {
        setProfiles(await loadProfiles());
    }

    useEffect(() => {
        reload();
    }, []);

    async function create() {
        const profile = captureProfile(name || `Profile ${profiles.length + 1}`, description);
        await saveProfile(profile);
        setName("");
        setDescription("");
        await reload();
        showToast({ text: t("profiles.updated"), variant: "success" });
    }

    async function update(profile: DevCordProfile) {
        await saveProfile(refreshProfile(profile));
        await reload();
        showToast({ text: t("profiles.updated"), variant: "success" });
    }

    async function apply(profile: DevCordProfile) {
        applyProfile(profile);
        await reload();
        showToast({ text: t("profiles.applied", { name: profile.name }), variant: "success" });
    }

    async function remove(profile: DevCordProfile) {
        await deleteProfile(profile.id);
        await reload();
    }

    async function duplicate(profile: DevCordProfile) {
        const copy: DevCordProfile = {
            ...JSON.parse(JSON.stringify(profile)),
            id: `profile-${Date.now().toString(36)}`,
            name: `${profile.name} (copy)`,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        await saveProfile(copy);
        await reload();
    }

    async function doImport() {
        const text = await pickTextFile();
        if (!text) return;

        const profile = await importProfile(text);
        if (!profile) {
            showToast({ text: t("profiles.invalidFile"), variant: "critical" });
            return;
        }

        await reload();
        showToast({ text: t("profiles.imported", { name: profile.name }), variant: "success" });
    }

    async function exportAll() {
        const contents = exportConfig();
        if (!encrypt) {
            downloadText("devcord-config.json", contents);
            return;
        }
        if (!passphrase) {
            showToast({ text: t("privacy.backupPassphrase"), variant: "critical" });
            return;
        }
        downloadText("devcord-config.enc.json", await encryptBackup(contents, passphrase));
    }

    return (
        <Page
            title={t("profiles.title")}
            subtitle={t("profiles.subtitle")}
            actions={(
                <>
                    <Button size="small" variant="secondary" onClick={doImport}>{t("profiles.importProfile")}</Button>
                    <Button size="small" variant="secondary" onClick={exportAll}>{t("profiles.exportConfig")}</Button>
                </>
            )}
        >
            <Section title={t("profiles.new")} description={t("profiles.captureHint")}>
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("profiles.name")} value={name} onChange={setName} />
                    <TextInput className="dc-grow" placeholder={t("profiles.description")} value={description} onChange={setDescription} />
                    <Button size="small" onClick={create}>{t("profiles.capture")}</Button>
                </div>
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("privacy.backupPassphrase")} value={passphrase} onChange={setPassphrase} type="password" />
                    <FormSwitch title={t("privacy.encryptedBackup")} value={encrypt} onChange={setEncrypt} hideBorder />
                </div>
            </Section>

            {profiles.length
                ? (
                    <div className="dc-list">
                        {profiles.map(profile => {
                            const active = profile.id === Settings.devcord.activeProfileId;
                            return (
                                <Section
                                    key={profile.id}
                                    title={(
                                        <span className="dc-inline">
                                            {profile.name}
                                            {active && <Badge tone="success">{t("profiles.active")}</Badge>}
                                        </span>
                                    )}
                                    description={profile.description || t("common.none")}
                                    actions={(
                                        <div className="dc-inline">
                                            <Button size="small" onClick={() => apply(profile)}>{t("profiles.apply")}</Button>
                                            <Button size="small" variant="secondary" onClick={() => update(profile)}>{t("common.save")}</Button>
                                            <Button size="small" variant="secondary" onClick={() => duplicate(profile)}>{t("profiles.duplicate")}</Button>
                                            <Button size="small" variant="secondary" onClick={() => downloadText(`${profile.name}.json`, exportProfile(profile))}>{t("common.export")}</Button>
                                            <Button size="small" variant="secondary" onClick={() => {
                                                setRenaming(profile.id);
                                                setRenameValue(profile.name);
                                            }}>{t("profiles.rename")}</Button>
                                            <Button size="small" variant="dangerSecondary" onClick={() => remove(profile)}>{t("common.delete")}</Button>
                                        </div>
                                    )}
                                >
                                    <div className="dc-chips">
                                        <span className="dc-chip">{t("profiles.plugins", { count: Object.keys(profile.plugins).length })}</span>
                                        <span className="dc-chip">{new Date(profile.updatedAt).toLocaleString()}</span>
                                    </div>
                                    {renaming === profile.id && (
                                        <div className="dc-inline">
                                            <TextInput value={renameValue} onChange={setRenameValue} />
                                            <Button size="small" onClick={async () => {
                                                await saveProfile({ ...profile, name: renameValue, updatedAt: Date.now() });
                                                setRenaming(null);
                                                await reload();
                                            }}>{t("common.save")}</Button>
                                            <Button size="small" variant="secondary" onClick={() => setRenaming(null)}>{t("common.cancel")}</Button>
                                        </div>
                                    )}
                                </Section>
                            );
                        })}
                    </div>
                )
                : <Empty>{t("profiles.noProfiles")}</Empty>}

            <Section title={t("profiles.importVencord")} description={t("profiles.importHint")}>
                <Field label={t("profiles.importProfile")}>
                    <div className="dc-inline">
                        <Button size="small" variant="secondary" onClick={doImport}>{t("common.import")}</Button>
                        <Button size="small" variant="secondary" onClick={exportAll}>{t("common.export")}</Button>
                    </div>
                </Field>
            </Section>
        </Page>
    );
}
