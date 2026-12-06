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
                <aside className="dc-docs-list">
                    <TextInput
                        placeholder={t("docs.search")}
                        value={query}
                        onChange={setQuery}
                    />
                    {results.length
                        ? results.map(entry => (
                            <button
                                key={entry.id}
                                className={classes("dc-docs-link", entry.id === page.id && "dc-docs-link-active")}
                                onClick={() => setSelected(entry.id)}
                            >
                                <span>{entry.title}</span>
                                <small>{entry.description}</small>
                            </button>
                        ))
                        : <Empty>{t("docs.noResults")}</Empty>}
                </aside>

                <article
                    className="dc-docs-body"
                    onClick={event => {
                        const anchor = (event.target as HTMLElement).closest("a");
                        const href = anchor?.getAttribute("href");
                        if (!href || /^https?:\/\//.test(href)) return;

                        const id = href.replace(/^#/, "").split("#")[0];
                        if (!getDoc(id)) return;

                        event.preventDefault();
                        setSelected(id);
                    }}
                >
                    <div className="dc-page-actions">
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
