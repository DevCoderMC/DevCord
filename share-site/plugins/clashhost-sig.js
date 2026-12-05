/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

window.devcord.register({
    start(api) {
        const CLASHHOST_GUILD_ID = "1554742250901217370";
        const FALLBACK_EMOJI = "💻";

        async function signatureEmoji() {
            const guildId = await api.guilds.getSelectedId();
            if (guildId !== CLASHHOST_GUILD_ID) return FALLBACK_EMOJI;

            const emoji = await api.guilds.getEmoji(guildId, "clashhost");
            return emoji || FALLBACK_EMOJI;
        }

        api.menu.addTextareaItem({
            id: "clashhost-sig",
            label: "ClashHost-Sig",
            async onSelect() {
                const emoji = await signatureEmoji();

                await api.chat.insertText(
                    "**Best regards,**\n" +
                    "DevCoderMC | Developer\n" +
                    "-# " + emoji + "  ClashHost"
                );
            }
        });
    }
});
