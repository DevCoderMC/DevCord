/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { t, TranslationKey } from "@devcord/i18n";
import { classes } from "@utils/misc";
import { React, useState } from "@webpack/common";

import { AiPage } from "./AiPage";
import { AutomationPage } from "./AutomationPage";
import { DashboardPage, DevCordPage } from "./DashboardPage";
import { DeveloperPage } from "./DeveloperPage";
import { DocsPage } from "./DocsPage";
import { GeneralPage } from "./GeneralPage";
import { PermissionsPage } from "./PermissionsPage";
import { PrivacyPage } from "./PrivacyPage";
import { ProfilesPage } from "./ProfilesPage";
import { StorePage } from "./StorePage";
import SystemPage from "./SystemPage";

const NAV: Array<{ id: DevCordPage; label: TranslationKey; }> = [
    { id: "overview", label: "nav.dashboard" },
    { id: "store", label: "nav.store" },
    { id: "docs", label: "nav.docs" },
    { id: "profiles", label: "nav.profiles" },
    { id: "permissions", label: "nav.permissions" },
    { id: "automation", label: "nav.automation" },
    { id: "privacy", label: "nav.privacy" },
    { id: "developer", label: "nav.developer" },
    { id: "ai", label: "nav.ai" },
    { id: "general", label: "nav.general" },
    { id: "system", label: "nav.system" }
];

function renderPage(page: DevCordPage, navigate: (page: DevCordPage) => void) {
    switch (page) {
        case "overview": return <DashboardPage onNavigate={navigate} />;
        case "store": return <StorePage />;
        case "docs": return <DocsPage />;
        case "profiles": return <ProfilesPage />;
        case "permissions": return <PermissionsPage />;
        case "automation": return <AutomationPage />;
        case "privacy": return <PrivacyPage />;
        case "developer": return <DeveloperPage />;
        case "ai": return <AiPage />;
        case "general": return <GeneralPage />;
        case "system": return <SystemPage />;
    }
}

export function DashboardShell() {
    const [page, setPage] = useState<DevCordPage>("overview");

    return (
        <div className="dc-shell">
            <nav className="dc-nav" role="tablist">
                {NAV.map(item => (
                    <button
                        key={item.id}
                        role="tab"
                        aria-selected={page === item.id}
                        className={classes("dc-nav-item", page === item.id && "dc-nav-item-active")}
                        onClick={() => setPage(item.id)}
                    >
                        {t(item.label)}
                    </button>
                ))}
            </nav>
            <div className="dc-content">
                {renderPage(page, setPage)}
            </div>
        </div>
    );
}
