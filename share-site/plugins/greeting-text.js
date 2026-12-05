/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

window.devcord.register({
    start(api) {
        api.menu.addTextareaItem({
            id: "greeting-text",
            label: "Begrüßung (EN/DE)",
            onSelect() {
                api.chat.insertText(
                    "🇺🇸 Hey, what can I do for you?\n" +
                    "🇩🇪 Hi, was kann ich für dich tun?"
                );
            }
        });
    }
});
