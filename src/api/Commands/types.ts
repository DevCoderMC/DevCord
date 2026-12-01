/*
 * DevCord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Command } from "@devcord/discord-types";
export { ApplicationCommandInputType, ApplicationCommandOptionType, ApplicationCommandType } from "@devcord/discord-types/enums";

export interface DevCordCommand extends Command {
    isDevCordCommand?: boolean;
    rootCommand?: DevCordCommand;
}
