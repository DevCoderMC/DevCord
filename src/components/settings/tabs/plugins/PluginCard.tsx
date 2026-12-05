/*
 * DevCord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NoticeColors, showNotice } from "@api/Notices";
import { hasAnyVisibleSettings, isPluginEnabled, pluginRequiresRestart, startDependenciesRecursive, startPlugin, stopPlugin } from "@api/PluginManager";
import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { CogWheel, InfoIcon, StarFilled, StarOutlined } from "@components/Icons";
import { Plugin } from "@utils/types";
import { React, showToast } from "@webpack/common";

import { cl, logger } from ".";
import { openPluginModal } from "./PluginModal";

interface PluginCardProps extends React.HTMLProps<HTMLDivElement> {
    plugin: Plugin;
    disabled: boolean;
    onRestartNeeded(name: string, key: string): void;
    isNew?: boolean;
}

function initials(name: string) {
    const words = name
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .split(/[\s_-]+/)
        .filter(Boolean);

    return (words.map(word => word[0]).join("").slice(0, 2) || name.slice(0, 2)).toUpperCase();
}

function iconStyle(name: string) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    }

    const hue = hash % 360;
    return {
        background: `linear-gradient(135deg, hsl(${hue} 62% 56%), hsl(${(hue + 38) % 360} 62% 42%))`
    };
}

export function PluginCard({ plugin, disabled, onRestartNeeded, onMouseEnter, onMouseLeave, isNew }: PluginCardProps) {
    const settings = Settings.plugins[plugin.name];

    const isEnabled = () => isPluginEnabled(plugin.name);

    function toggleEnabled() {
        const wasEnabled = isEnabled();

        // If we're enabling a plugin, make sure all deps are enabled recursively.
        if (!wasEnabled) {
            const { restartNeeded, failures } = startDependenciesRecursive(plugin);

            if (failures.length) {
                logger.error(`Failed to start dependencies for ${plugin.name}: ${failures.join(", ")}`);
                showNotice({
                    message: "Failed to start dependencies: " + failures.join(", "),
                    color: NoticeColors.DANGER
                });

                return;
            }

            if (restartNeeded) {
                // If any dependencies have patches, don't start the plugin yet.
                settings.enabled = true;
                onRestartNeeded(plugin.name, "enabled");
                return;
            }
        }

        // if the plugin requires a restart, don't use stopPlugin/startPlugin. Wait for restart to apply changes.
        if (pluginRequiresRestart(plugin)) {
            settings.enabled = !wasEnabled;
            onRestartNeeded(plugin.name, "enabled");
            return;
        }

        // If the plugin is enabled, but hasn't been started, then we can just toggle it off.
        if (wasEnabled && !plugin.started) {
            settings.enabled = !wasEnabled;
            return;
        }

        const result = wasEnabled ? stopPlugin(plugin) : startPlugin(plugin);

        if (!result) {
            settings.enabled = false;

            const msg = `Error while ${wasEnabled ? "stopping" : "starting"} plugin ${plugin.name}`;
            showToast({ text: msg, variant: "critical", position: "bottom" });

            return;
        }

        settings.enabled = !wasEnabled;
    }

    const enabled = isEnabled();
    const favorite = settings.isFavorite ?? false;
    const author = plugin.authors?.map(a => a.name).join(", ");

    return (
        <div
            className={cl("card", { "card-disabled": disabled, "card-enabled": enabled })}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            <div className={cl("card-header")}>
                <div className={cl("icon")} style={iconStyle(plugin.name)} aria-hidden>
                    {initials(plugin.name)}
                </div>

                <div className={cl("card-titles")}>
                    <div className={cl("card-title-row")}>
                        <span className={cl("card-title")} title={plugin.name}>{plugin.name}</span>
                        {isNew && <span className={cl("badge-new")}>NEW</span>}
                    </div>
                    {author && <span className={cl("card-author")}>{author}</span>}
                </div>

                <button
                    role="switch"
                    aria-checked={favorite}
                    title={favorite ? "Remove from favorites" : "Add to favorites"}
                    className={cl("favorite", { "favorite-active": favorite })}
                    onClick={() => (settings.isFavorite = !favorite)}
                >
                    {favorite ? <StarFilled /> : <StarOutlined />}
                </button>
            </div>

            <p className={cl("card-description")}>{plugin.description}</p>

            <div className={cl("card-tags")}>
                {plugin.tags?.slice(0, 2).map(tag => (
                    <span key={tag} className={cl("tag")}>{tag}</span>
                ))}
            </div>

            <div className={cl("card-footer")}>
                <Button
                    variant={enabled ? "secondary" : "primary"}
                    size="small"
                    disabled={disabled}
                    onClick={toggleEnabled}
                    className={cl("install-button")}
                >
                    {disabled ? "Required" : enabled ? "Enabled" : "Enable"}
                </Button>

                <button
                    role="switch"
                    onClick={() => openPluginModal(plugin, onRestartNeeded)}
                    className={cl("info-button")}
                    title={hasAnyVisibleSettings(plugin) ? "Plugin settings" : "Plugin details"}
                >
                    {hasAnyVisibleSettings(plugin)
                        ? <CogWheel className={cl("info-icon")} />
                        : <InfoIcon className={cl("info-icon")} />
                    }
                </button>
            </div>
        </div>
    );
}
