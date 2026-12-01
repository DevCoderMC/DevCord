/*
 * DevCord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import DonateButton from "@components/settings/DonateButton";
import BadgeAPI from "@plugins/_api/badges";
import { DEVCORD_GUILD_ID,DONOR_ROLE_ID } from "@utils/constants";
import { GuildMemberStore } from "@webpack/common";

export const isDonor = (userId: string) => !!(
    (BadgeAPI.getDonorBadges(userId)?.length ?? 0) > 0
    || GuildMemberStore?.getMember(DEVCORD_GUILD_ID, userId)?.roles.includes(DONOR_ROLE_ID)
);

export function DonateButtonComponent() {
    return (
        <DonateButton
            variant="overlayPrimary"
            style={{ marginTop: "1em" }}
        />
    );
}
