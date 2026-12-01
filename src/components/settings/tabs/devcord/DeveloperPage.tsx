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
import { getRuntimeState, reloadRuntimePlugin, stopRuntimePlugins } from "@devcord/runtime";
import { downloadText } from "@devcord/security";
import { loadInstalled } from "@devcord/storage";
import { React, showToast, TextInput, useState } from "@webpack/common";

import { Markdown } from "./Markdown";
import { Badge, Empty, Field, Page, Section, Spinner, useAsyncData } from "./shared";

const SCAFFOLD_MANIFEST = {
    id: "my-plugin",
    name: "My Plugin",
    version: "1.0.0",
    apiVersion: 1,
    description: "A runtime plugin for DevCord",
    authors: ["Your name"],
    license: "GPL-3.0-or-later",
    permissions: {
        discord: [],
        read: [],
        write: [],
        network: []
    },
    dependencies: {},
    conflicts: []
};

const SCAFFOLD_BUNDLE = `window.devcord.register({
    start(api) {
        api.log("My Plugin started");

        // Only hosts declared in permissions.network are reachable through api.http
        return api.storage.get("counter").then(function (value) {
            return api.storage.set("counter", (value || 0) + 1);
        });
    }
});
`;

const SDK_EXAMPLE = `import { definePlugin } from "@devcord/sdk";

export default definePlugin({
    name: "Example",
    description: "Shows a notification on startup",
    authors: ["Your name"],
    start(api) {
        api.notify("Example", "The plugin is running");
    }
});
`;

export function DeveloperPage() {
    const { developer } = Settings.devcord;
    const [reloading, setReloading] = useState<string | null>(null);
    const [pluginId, setPluginId] = useState("");

    const state = useAsyncData(async () => ({
        installed: await loadInstalled(),
        manifests: await allManifests(),
        runtime: getRuntimeState()
    }));

    async function reload(id: string) {
        setReloading(id);
        const ok = await reloadRuntimePlugin(id);
        setReloading(null);
        showToast({
            text: ok ? t("developer.reloaded") : t("developer.reloadFailed"),
            variant: ok ? "success" : "critical"
        });
    }

    function downloadScaffold() {
        downloadText("devcord-plugin.json", JSON.stringify(SCAFFOLD_MANIFEST, null, 2));
        downloadText("index.js", SCAFFOLD_BUNDLE, "application/javascript");
    }

    return (
        <Page title={t("developer.title")} subtitle={t("developer.subtitle")}>
            <Section title={t("developer.title")}>
                <FormSwitch
                    title={t("developer.title")}
                    description={t("developer.subtitle")}
                    value={developer.enabled}
                    onChange={value => developer.enabled = value}
                />
                <FormSwitch
                    title={t("general.verboseLogs")}
                    value={developer.verboseLogs}
                    onChange={value => developer.verboseLogs = value}
                />
                <Field label={t("general.devServerUrl")} hint={t("developer.devServerHint")}>
                    <TextInput value={developer.devServerUrl} onChange={value => developer.devServerUrl = value} />
                </Field>
            </Section>

            <Section
                title={t("developer.runtimeTitle")}
                description={t("developer.runtimeBody")}
                actions={(
                    <div className="dc-inline">
                        <Button size="small" variant="secondary" onClick={downloadScaffold}>{t("developer.scaffold")}</Button>
                        <Button size="small" variant="secondary" onClick={() => {
                            stopRuntimePlugins();
                            showToast({ text: t("developer.stopped"), variant: "success" });
                        }}>{t("developer.stopAll")}</Button>
                    </div>
                )}
            >
                {state.loading
                    ? <Spinner label={t("common.loading")} />
                    : state.error
                        ? <Empty>{state.error}</Empty>
                        : (state.data?.runtime.length
                            ? state.data.runtime.map(entry => (
                                <div className="dc-row" key={entry.id}>
                                    <span className="dc-inline">
                                        <span className="dc-log-plugin">{entry.id}</span>
                                        <Badge tone="success">{t("common.enabled")}</Badge>
                                        <span className="dc-muted">{entry.setupMs} ms</span>
                                    </span>
                                    <Button
                                        size="small"
                                        variant="secondary"
                                        disabled={reloading === entry.id}
                                        onClick={() => reload(entry.id)}
                                    >
                                        {reloading === entry.id ? t("common.loading") : t("developer.hotReload")}
                                    </Button>
                                </div>
                            ))
                            : <Empty>{t("developer.noRuntime")}</Empty>)}
            </Section>

            <Section title={t("developer.manualReload")} description={t("developer.manualReloadBody")}>
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder="plugin-id" value={pluginId} onChange={setPluginId} />
                    <Button size="small" disabled={!pluginId} onClick={() => reload(pluginId)}>{t("developer.hotReload")}</Button>
                </div>
            </Section>

            <Section title={t("developer.sdkTitle")}>
                <Markdown source={SDK_EXAMPLE} />
                <p className="dc-muted">{t("developer.sdkHint")}</p>
            </Section>

            <Section title={t("developer.manifestTitle")} description={t("developer.manifestBody")}>
                <pre className="dc-code">{JSON.stringify(SCAFFOLD_MANIFEST, null, 2)}</pre>
                <Button size="small" variant="secondary" onClick={downloadScaffold}>{t("developer.scaffold")}</Button>
            </Section>
        </Page>
    );
}
