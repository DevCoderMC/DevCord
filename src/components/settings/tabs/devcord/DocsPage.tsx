/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { DocPages, docUrl, getDoc, searchDocs } from "@devcord/docs";
import { t } from "@devcord/i18n";
import { classes } from "@utils/misc";
import { React, TextInput, useState } from "@webpack/common";

import { Markdown } from "./Markdown";
import { Empty, Page } from "./shared";

export function DocsPage() {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState(DocPages[0].id);

    const results = searchDocs(query);
    const page = getDoc(selected) ?? results[0] ?? DocPages[0];

    return (
        <Page title={t("docs.title")} subtitle={t("docs.subtitle")}>
            <div className="dc-docs">
                <aside className="dc-doc-nav">
                    <TextInput
                        placeholder={t("common.search")}
                        value={query}
                        onChange={setQuery}
                    />
                    <div className="dc-doc-list">
                        {results.length
                            ? results.map(entry => (
                                <button
                                    key={entry.id}
                                    className={classes("dc-doc-link", entry.id === page.id && "dc-doc-link-active")}
                                    onClick={() => setSelected(entry.id)}
                                >
                                    <span>{entry.title}</span>
                                    <small>{entry.description}</small>
                                </button>
                            ))
                            : <Empty>{t("common.noResults")}</Empty>}
                    </div>
                </aside>

                <article className="dc-doc-content">
                    <div className="dc-doc-actions">
                        <Button
                            size="small"
                            variant="secondary"
                            onClick={() => DevCordNative.native.openExternal(docUrl(page.id))}
                        >
                            {t("docs.openOnGitHub")}
                        </Button>
                    </div>
                    <Markdown source={page.body} />
                </article>
            </div>
        </Page>
    );
}
