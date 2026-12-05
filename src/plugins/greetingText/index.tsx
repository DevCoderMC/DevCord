/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { Devs } from "@utils/constants";
import { insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin from "@utils/types";
import { Menu } from "@webpack/common";

const GREETING =
    "🇺🇸 Hey, what can I do for you?\n" +
    "🇩🇪 Hi, was kann ich für dich tun?";

const textareaContextPatch: NavContextMenuPatchCallback = children => {
    const item = (
        <Menu.MenuItem
            id="vc-greeting-text"
            label="Begrüßung (EN/DE)"
            action={() => insertTextIntoChatInputBox(GREETING)}
        />
    );

    const group = findGroupChildrenByChildId("paste", children);
    if (group) group.push(item);
    else children.push(<Menu.MenuSeparator />, item);
};

export default definePlugin({
    name: "GreetingText",
    description: "Fügt per Rechtsklick eine zweisprachige Begrüßung (EN/DE) in die Textzeile ein",
    tags: ["Chat", "Utility"],
    authors: [Devs.DevCordContributors],

    contextMenus: {
        "textarea-context": textareaContextPatch
    }
});
