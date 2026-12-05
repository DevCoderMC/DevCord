/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy, findStoreLazy } from "@webpack";
import { ChannelRouter, ChannelStore, Menu, PresenceStore, SelectedChannelStore, UserStore } from "@webpack/common";

const SoundModule = findByPropsLazy("playSound");
const VoiceStateStore = findStoreLazy("VoiceStateStore");

const settings = definePluginSettings({
    exemptUsers: {
        type: OptionType.CUSTOM,
        default: [] as string[],
        description: "User-IDs, die DND umgehen dürfen"
    },
    serverMentions: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Auch Erwähnungen (@du) dieser Leute auf Servern durchlassen"
    },
    playSound: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Töne abspielen"
    },
    useDiscordSound: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Discords eigene Töne nutzen (sonst eingebaute Töne)"
    },
    calls: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Klingelton bei Anrufen dieser Leute abspielen"
    },
    volume: {
        type: OptionType.SLIDER,
        default: 0.5,
        description: "Lautstärke",
        markers: [0, 0.25, 0.5, 0.75, 1],
        stickToMarkers: false
    },
    listSetting: {
        type: OptionType.COMPONENT,
        component: () => <ExemptList />
    }
});

function isExempt(id: string) {
    return settings.store.exemptUsers.includes(id);
}

function toggleExempt(id: string) {
    const list = settings.store.exemptUsers;
    settings.store.exemptUsers = list.includes(id)
        ? list.filter(x => x !== id)
        : [...list, id];
}

function beep(volume: number, freqs: number[] = [880, 660]) {
    try {
        const ctx = new AudioContext();
        freqs.forEach((freq, i) => {
            const start = i * 0.15;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
            gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.001) * 0.5, ctx.currentTime + start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + 0.25);
            osc.connect(gain).connect(ctx.destination);
            osc.start(ctx.currentTime + start);
            osc.stop(ctx.currentTime + start + 0.3);
        });
        setTimeout(() => ctx.close(), 1200);
    } catch (e) {
        console.error("[DndExceptions] Beep fehlgeschlagen", e);
    }
}

function playNamedSound(name: string, fallbackFreqs: number[]) {
    if (!settings.store.playSound) return;
    const { volume } = settings.store;

    if (settings.store.useDiscordSound) {
        try {
            SoundModule.playSound(name, volume);
            return;
        } catch (e) {
            console.warn("[DndExceptions] Discord-Sound nicht verfügbar, nutze Ersatzton", e);
        }
    }
    beep(volume, fallbackFreqs);
}

const playMessageSound = () => playNamedSound("message1", [880, 660]);
const playRingSound = () => playNamedSound("call_ringing", [740, 990, 740, 990]);

const activeCalls = new Map<string, { interval: ReturnType<typeof setInterval>; timeout: ReturnType<typeof setTimeout>; }>();

function stopRinging(channelId: string) {
    const call = activeCalls.get(channelId);
    if (!call) return;
    clearInterval(call.interval);
    clearTimeout(call.timeout);
    activeCalls.delete(channelId);
}

function getCallerIds(channelId: string): string[] {
    const ids = new Set<string>();
    try {
        const states = VoiceStateStore.getVoiceStatesForChannel(channelId) ?? {};
        Object.keys(states).forEach(id => ids.add(id));
    } catch { }

    if (!ids.size) {
        const channel = ChannelStore.getChannel(channelId);
        channel?.recipients?.forEach((id: string) => ids.add(id));
    }

    ids.delete(UserStore.getCurrentUser()?.id);
    return [...ids];
}

function handleCall(channelId: string, ringing: string[] | undefined) {
    const me = UserStore.getCurrentUser();
    if (!me) return;

    if (!ringing?.includes(me.id)) {
        stopRinging(channelId);
        return;
    }

    if (!settings.store.calls) return;
    if (activeCalls.has(channelId)) return;
    if (PresenceStore.getStatus(me.id) !== "dnd") return;
    if (SelectedChannelStore.getVoiceChannelId() === channelId) return;
    if (!getCallerIds(channelId).some(isExempt)) return;

    activeCalls.set(channelId, {
        interval: setInterval(playRingSound, 3500),
        timeout: setTimeout(() => stopRinging(channelId), 60_000)
    });
    playRingSound();
}

function ExemptList() {
    const { exemptUsers } = settings.use(["exemptUsers"]);

    if (!exemptUsers.length)
        return <div style={{ opacity: 0.7 }}>Noch niemand ausgenommen. Rechtsklick auf einen User, dann "Von DND ausnehmen".</div>;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {exemptUsers.map(id => {
                const u = UserStore.getUser(id);
                return (
                    <div key={id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span>{u ? `${u.globalName ?? u.username} (${u.username})` : id}</span>
                        <button style={{ cursor: "pointer" }} onClick={() => toggleExempt(id)}>
                            Entfernen
                        </button>
                    </div>
                );
            })}
        </div>
    );
}

export default definePlugin({
    name: "DndExceptions",
    description: "Füge Leute hinzu, deren Nachrichten und Anrufe dein DND umgehen.",
    tags: ["Notifications", "Voice"],
    authors: [Devs.DevCordContributors],
    settings,

    stop() {
        [...activeCalls.keys()].forEach(stopRinging);
    },

    contextMenus: {
        "user-context"(children, { user }: { user?: { id: string; } }) {
            if (!user || user.id === UserStore.getCurrentUser()?.id) return;

            const exempt = isExempt(user.id);
            children.push(
                <Menu.MenuSeparator />,
                <Menu.MenuItem
                    id="vc-dnd-exception"
                    label={exempt ? "Von DND-Ausnahmen entfernen" : "Von DND ausnehmen"}
                    color={exempt ? "danger" : undefined}
                    action={() => toggleExempt(user.id)}
                />
            );
        }
    },

    flux: {
        CALL_CREATE({ channelId, ringing }: any) {
            handleCall(channelId, ringing);
        },
        CALL_UPDATE({ channelId, ringing }: any) {
            handleCall(channelId, ringing);
        },
        CALL_DELETE({ channelId }: any) {
            stopRinging(channelId);
        },
        VOICE_CHANNEL_SELECT({ channelId }: any) {
            if (channelId) stopRinging(channelId);
        },

        MESSAGE_CREATE({ message, optimistic, channelId }: any) {
            if (optimistic || !message?.author) return;

            const me = UserStore.getCurrentUser();
            if (!me || message.author.id === me.id) return;
            if (!isExempt(message.author.id)) return;

            if (PresenceStore.getStatus(me.id) !== "dnd") return;

            const channel = ChannelStore.getChannel(channelId);
            if (!channel) return;

            const isDm = channel.isDM() || channel.isGroupDM();
            const mentionsMe = !!message.mentions?.some((m: any) => m.id === me.id);

            if (!isDm && !(settings.store.serverMentions && mentionsMe)) return;

            if (document.hasFocus() && SelectedChannelStore.getChannelId() === channelId) return;

            const author = UserStore.getUser(message.author.id) ?? message.author;
            const name = author.globalName ?? author.username;
            const title = isDm
                ? (channel.isGroupDM() ? `${name} in ${channel.name || "Gruppe"}` : name)
                : `${name} (#${channel.name})`;

            playMessageSound();

            showNotification({
                title,
                body: message.content || (message.attachments?.length ? "📎 Anhang" : "Neue Nachricht"),
                icon: author.getAvatarURL?.(undefined, 128, false),
                onClick: () => ChannelRouter.transitionToChannel(channelId)
            });
        }
    }
});
