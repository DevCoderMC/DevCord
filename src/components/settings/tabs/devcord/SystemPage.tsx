/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { useSettings } from "@api/Settings";
import { FormSwitch } from "@components/FormSwitch";
import { FolderIcon, GithubIcon, LogIcon, PaintbrushIcon, RestartIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { QuickAction, QuickActionCard } from "@components/settings/QuickAction";
import { openPluginModal } from "@components/settings/tabs/plugins/PluginModal";
import NoTrack from "@plugins/_core/noTrack";
import SettingsPlugin from "@plugins/_core/settings";
import { gitRemote } from "@shared/devcordUserAgent";
import { IS_WINDOWS } from "@utils/constants";
import { relaunch } from "@utils/native";
import { promptToRestart } from "@utils/promptToRestart";

import { MacOSVibrancySettings } from "./MacVibrancySettings";
import { NotificationSection } from "./NotificationSettings";
import { openPlayground } from "./playground";
import { Page, Section } from "./shared";
import { WindowsMaterialSettings } from "./WindowsMaterialSettings";

type BooleanKeys = {
    [K in keyof ReturnType<typeof useSettings>]: ReturnType<typeof useSettings>[K] extends boolean ? K : never;
}[keyof ReturnType<typeof useSettings>];

function Switches() {
    const settings = useSettings(["useQuickCss", "disableBackgroundOptimization", "enableReactDevtools", "frameless", "nativeTitleBar", "transparent", "winCtrlQ", "disableMinSize"]);
    const { disableAnalytics } = NoTrack.settings.use(["disableAnalytics"]);

    const entries = [
        {
            key: "useQuickCss" as BooleanKeys,
            title: "Enable Custom CSS",
            description: "Apply your configured QuickCSS"
        },
        {
            value: disableAnalytics,
            updateSetting(newValue: boolean) {
                NoTrack.settings.store.disableAnalytics = newValue;
            },
            reactKey: "NoTrack::disableAnalytics",
            key: null!,
            title: "Block Discord Analytics",
            description: NoTrack.settings.def.disableAnalytics.description,
            restartRequired: NoTrack.settings.def.disableAnalytics.restartNeeded
        },
        IS_DISCORD_DESKTOP && {
            key: "disableBackgroundOptimization" as BooleanKeys,
            title: "Disable background optimization",
            description: "Keeps the window updating when it is not focused. Solves Discord unloading or disconnecting.",
            restartRequired: true
        },
        IS_DISCORD_DESKTOP && {
            key: "nativeTitleBar" as BooleanKeys,
            title: "Show the system title bar in addition to Discord's own",
            restartRequired: true
        },
        !IS_WEB && {
            key: "transparent" as BooleanKeys,
            title: "Enable window transparency",
            description: "Requires a theme that supports transparency. The window becomes resizable as a side effect.",
            restartRequired: true
        },
        IS_DISCORD_DESKTOP && {
            key: "disableMinSize" as BooleanKeys,
            title: "Disable the minimum window size",
            restartRequired: true
        },
        !IS_WEB && IS_WINDOWS && {
            key: "winCtrlQ" as BooleanKeys,
            title: "Register Ctrl+Q to close Discord",
            restartRequired: true
        },
        !IS_WEB && {
            key: "enableReactDevtools" as BooleanKeys,
            title: "Enable React Developer Tools",
            description: "Only useful for plugin development.",
            restartRequired: true
        }
    ].filter(Boolean) as Array<{
        key: BooleanKeys;
        reactKey?: string;
        title: string;
        description?: string;
        restartRequired?: boolean;
        updateSetting?(newValue: boolean): void;
        value?: boolean;
    }>;

    return (
        <>
            {entries.map(setting => {
                const { reactKey, key, value, title, description, restartRequired, updateSetting = v => (settings[key] = v) } = setting;

                return (
                    <FormSwitch
                        key={reactKey ?? key}
                        title={title}
                        description={description}
                        value={value ?? settings[key]}
                        hideBorder
                        onChange={v => {
                            updateSetting(v);
                            if (restartRequired) promptToRestart("relaunch");
                        }}
                    />
                );
            })}
        </>
    );
}

export default function SystemPage() {
    return (
        <Page title="System" subtitle="Quick actions and client level settings.">
            <Section title="Quick actions">
                <QuickActionCard>
                    <QuickAction Icon={LogIcon} text="Notification log" action={openNotificationLogModal} />
                    <QuickAction Icon={PaintbrushIcon} text="Edit QuickCSS" action={() => DevCordNative.quickCss.openEditor()} />
                    {!IS_WEB && (
                        <>
                            <QuickAction Icon={RestartIcon} text="Relaunch Discord" action={relaunch} />
                            <QuickAction Icon={FolderIcon} text="Open settings folder" action={() => DevCordNative.settings.openFolder()} />
                        </>
                    )}
                    <QuickAction
                        Icon={GithubIcon}
                        text="View source code"
                        action={() => DevCordNative.native.openExternal(`https://github.com/${gitRemote}`)}
                    />
                    {IS_DEV && <QuickAction Icon={PaintbrushIcon} text="Component playground" action={openPlayground} />}
                </QuickActionCard>
            </Section>

            <Section
                title="Client settings"
                description="These switches change how DevCord hooks into Discord."
            >
                <div className="vc-settings-switches">
                    <Switches />
                </div>
                <Paragraph className="dc-muted">
                    The position of this settings section can be changed in the{" "}
                    <a onClick={() => openPluginModal(SettingsPlugin)}>Settings plugin</a>.
                </Paragraph>
            </Section>

            <MacOSVibrancySettings />
            <WindowsMaterialSettings />
            <NotificationSection />
        </Page>
    );
}
