/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { Devs } from "@utils/constants";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin from "@utils/types";
import { findStoreLazy } from "@webpack";
import { Menu, SelectedGuildStore } from "@webpack/common";

// Server, auf dem das ClashHost-Emoji liegt
const CLASHHOST_GUILD_ID = "1554742250901217370";
// Name des Emojis auf dem Server (ohne Doppelpunkte)
const EMOJI_NAME = "clashhost";
// Fallback, wenn man nicht auf dem Server ist
const FALLBACK_EMOJI = "💻";

const EmojiStore = findStoreLazy("EmojiStore");

function getEmoji(): string {
    // Nur auf dem ClashHost-Server wird das Custom-Emoji ohne Nitro angezeigt
    if (SelectedGuildStore.getGuildId() !== CLASHHOST_GUILD_ID) return FALLBACK_EMOJI;

    try {
        const emojis: any[] =
            EmojiStore.getGuildEmoji?.(CLASHHOST_GUILD_ID) ??
            EmojiStore.getGuilds?.()[CLASHHOST_GUILD_ID]?.emojis ??
            [];

        const emoji = emojis.find(e => e.name?.toLowerCase() === EMOJI_NAME);
        if (emoji) return `<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>`;

        console.warn(`[ClashHostSig] Emoji "${EMOJI_NAME}" auf dem Server nicht gefunden, nutze Fallback.`);
    } catch (err) {
        console.error("[ClashHostSig] Emoji-Suche fehlgeschlagen:", err);
    }

    return FALLBACK_EMOJI;
}

function buildSignature() {
    return (
        "**Best regards,**\n" +
        "DevCoder | Developer\n" +
        `-# ${getEmoji()}  ClashHost`
    );
}

const textareaContextPatch: NavContextMenuPatchCallback = children => {
    const item = (
        <Menu.MenuItem
            id="vc-clashhost-sig"
            label="ClashHost-Sig"
            action={() => insertTextIntoChatInputBox(buildSignature())}
        />
    );

    const group = findGroupChildrenByChildId("paste", children);
    if (group) group.push(item);
    else children.push(<Menu.MenuSeparator />, item);
};

export default definePlugin({
    name: "ClashHostSig",
    description: "Fügt per Rechtsklick die ClashHost-Signatur ein (Server-Emoji auf dem ClashHost-Server, sonst 💻)",
    tags: ["Chat", "Utility"],
    authors: [Devs.DevCordContributors],

    contextMenus: {
        "textarea-context": textareaContextPatch
    }
});
