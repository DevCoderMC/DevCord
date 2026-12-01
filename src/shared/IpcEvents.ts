/*
 * DevCord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

export const enum IpcEvents {
    INIT_FILE_WATCHERS = "DevCordInitFileWatchers",

    OPEN_QUICKCSS = "DevCordOpenQuickCss",
    GET_QUICK_CSS = "DevCordGetQuickCss",
    SET_QUICK_CSS = "DevCordSetQuickCss",
    QUICK_CSS_UPDATE = "DevCordQuickCssUpdate",

    GET_SETTINGS = "DevCordGetSettings",
    SET_SETTINGS = "DevCordSetSettings",

    GET_THEMES_LIST = "DevCordGetThemesList",
    GET_THEME_DATA = "DevCordGetThemeData",
    GET_THEME_SYSTEM_VALUES = "DevCordGetThemeSystemValues",
    THEME_UPDATE = "DevCordThemeUpdate",

    OPEN_EXTERNAL = "DevCordOpenExternal",
    OPEN_THEMES_FOLDER = "DevCordOpenThemesFolder",
    OPEN_SETTINGS_FOLDER = "DevCordOpenSettingsFolder",

    UPDATER_LIST_UPDATES = "DevCordGetUpdates",
    UPDATER_GET_REPO = "DevCordGetRepo",
    UPDATER_FETCH_UPDATE = "DevCordUpdate",
    UPDATER_APPLY_UPDATE = "DevCordBuild",

    OPEN_MONACO_EDITOR = "DevCordOpenMonacoEditor",
    GET_MONACO_THEME = "DevCordGetMonacoTheme",

    GET_PLUGIN_IPC_METHOD_MAP = "DevCordGetPluginIpcMethodMap",

    CSP_IS_DOMAIN_ALLOWED = "DevCordCspIsDomainAllowed",
    CSP_REMOVE_OVERRIDE = "DevCordCspRemoveOverride",
    CSP_REQUEST_ADD_OVERRIDE = "DevCordCspRequestAddOverride",

    GET_RENDERER_CSS = "DevCordGetRendererCss",
    RENDERER_CSS_UPDATE = "DevCordRendererCssUpdate",
    PRELOAD_GET_RENDERER_JS = "DevCordPreloadGetRendererJs",

    SUPPORTS_WINDOWS_MATERIAL = "DevCordSupportsWindowsMaterial",
}
