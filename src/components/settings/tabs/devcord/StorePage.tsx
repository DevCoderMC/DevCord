/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { categorize, CategoryIds, filterCatalog, getBuiltinCatalog, parseCatalog } from "@devcord/catalog";
import { applyCollection,Collections } from "@devcord/collections";
import { t, TranslationKey } from "@devcord/i18n";
import { grantPermissions, permissionKeys } from "@devcord/permissions";
import {
    checkUpdates,
    disablePlugin,
    enablePlugin,
    installExternal,
    PluginUpdate,
    rollbackPlugin,
    uninstallExternal
} from "@devcord/registry";
import { downloadText, fetchText, sha256Hex } from "@devcord/security";
import { ParsedSharedPlugin, parseShareInput, resolveSharedBundle, shareLinkForRecord } from "@devcord/share";
import {
    loadInstalled,
    loadPermissions,
    loadReports,
    loadReviews,
    savePermissions,
    saveReports,
    saveReviews
} from "@devcord/storage";
import { Catalog, CatalogPlugin, InstalledPlugin } from "@devcord/types";
import { copyToClipboard } from "@utils/clipboard";
import { promptToRestart } from "@utils/promptToRestart";
import { React, showToast, TextInput, useEffect, useMemo, UserStore, useState } from "@webpack/common";

import { openPermissionDialog, permissionLabel } from "./modals";
import { Badge, Empty, Page, Section, Spinner, Tabs } from "./shared";

type StoreTab = "browse" | "collections" | "installed" | "updates" | "link";

interface Review {
    rating: number;
    text: string;
    at: number;
    author: string;
}

function hostOf(url?: string): string {
    if (!url) return "";
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

export function StorePage() {
    const [tab, setTab] = useState<StoreTab>("browse");
    const [builtin, setBuiltin] = useState<CatalogPlugin[]>([]);
    const [external, setExternal] = useState<CatalogPlugin[]>([]);
    const [installed, setInstalled] = useState<InstalledPlugin[]>([]);
    const [grants, setGrants] = useState<Awaited<ReturnType<typeof loadPermissions>>>([]);
    const [reviews, setReviews] = useState<Record<string, Review[]>>({});
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState<string>("");
    const [sort, setSort] = useState<"popular" | "new" | "name">("popular");
    const [selected, setSelected] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [reviewText, setReviewText] = useState("");
    const [reviewRating, setReviewRating] = useState(5);
    const [linkInput, setLinkInput] = useState("");
    const [linkPreview, setLinkPreview] = useState<ParsedSharedPlugin | null>(null);
    const [linkIssues, setLinkIssues] = useState<string[]>([]);
    const [linkBusy, setLinkBusy] = useState(false);

    async function reload() {
        const [installedList, grantList, reviewList] = await Promise.all([
            loadInstalled(),
            loadPermissions(),
            loadReviews()
        ]);
        setInstalled(installedList);
        setGrants(grantList);
        setReviews(reviewList as Record<string, Review[]>);
    }

    async function refreshCatalog() {
        setBuiltin(getBuiltinCatalog());

        if (!Settings.devcord.store.catalogUrl) {
            setExternal([]);
            setLoading(false);
            return;
        }

        try {
            const raw = await fetchText(Settings.devcord.store.catalogUrl);
            const catalog = parseCatalog(JSON.parse(raw)) as Catalog | null;
            setExternal(catalog?.plugins.filter(p => !p.builtin) ?? []);
        } catch (error) {
            showToast({ text: `Catalog: ${(error as Error).message}`, variant: "critical" });
            setExternal([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        Promise.all([refreshCatalog(), reload()]).catch(() => setLoading(false));
    }, []);

    const catalog = useMemo(() => {
        const merged = new Map<string, CatalogPlugin>();
        for (const entry of builtin) merged.set(entry.manifest.id, entry);
        for (const entry of external) merged.set(entry.manifest.id, entry);
        return [...merged.values()];
    }, [builtin, external]);

    const filtered = useMemo(() => {
        const list = filterCatalog(catalog, query, category || null);
        return [...list].sort((a, b) => {
            if (sort === "name") return a.manifest.name.localeCompare(b.manifest.name);
            if (sort === "new") return (b.manifest.version ?? "").localeCompare(a.manifest.version ?? "");
            return (b.downloads ?? 0) - (a.downloads ?? 0) || (b.rating ?? 0) - (a.rating ?? 0);
        });
    }, [catalog, query, category, sort]);

    const installedById = useMemo(() => new Map(installed.map(p => [p.manifest.id, p])), [installed]);
    const grantedIds = useMemo(() => new Set(grants.map(g => g.pluginId)), [grants]);
    const updates = useMemo(() => checkUpdates(installed, catalog), [installed, catalog]);

    async function installEntry(entry: CatalogPlugin) {
        const { manifest } = entry;

        if (entry.builtin) {
            const result = await enablePlugin(manifest.id);
            if (!result.ok) {
                showToast({ text: `Cannot enable ${manifest.name}: ${result.reason}`, variant: "critical" });
                return;
            }
            await reload();
            showToast({ text: t("store.installSuccess", { name: manifest.name }), variant: "success" });
            if (result.requiresRestart) promptToRestart("relaunch");
            return;
        }

        if (!entry.bundleUrl) {
            showToast({ text: `No bundle for ${manifest.name}`, variant: "critical" });
            return;
        }

        try {
            const code = await fetchText(entry.bundleUrl);
            const hash = await sha256Hex(code);

            if (entry.bundleSha256) {
                if (entry.bundleSha256.toLowerCase() !== hash) {
                    showToast({ text: "Bundle hash does not match the catalog", variant: "critical" });
                    return;
                }
            } else if (!Settings.devcord.store.allowUnsigned) {
                showToast({ text: t("store.unsignedHint"), variant: "critical" });
                return;
            }

            openPermissionDialog(manifest, async () => {
                try {
                    await installExternal(manifest, code, hash, entry.bundleUrl!);
                    const nextGrants = grantPermissions(await loadPermissions(), manifest);
                    await savePermissions(nextGrants);
                    await reload();
                    showToast({ text: t("store.installSuccess", { name: manifest.name }), variant: "success" });
                } catch (error) {
                    showToast({ text: t("store.installFailed", { error: String((error as Error).message) }), variant: "critical" });
                }
            });
        } catch (error) {
            showToast({ text: t("store.installFailed", { error: String((error as Error).message) }), variant: "critical" });
        }
    }

    async function applyUpdate(update: PluginUpdate) {
        await installEntry(update.entry);
    }

    function updateLink(value: string) {
        setLinkInput(value);

        if (!value.trim()) {
            setLinkPreview(null);
            setLinkIssues([]);
            return;
        }

        const result = parseShareInput(value);
        setLinkPreview(result.plugin ?? null);
        setLinkIssues(result.issues);
    }

    async function installFromLink() {
        const result = parseShareInput(linkInput);
        if (!result.plugin) {
            setLinkIssues(result.issues);
            return;
        }

        const { manifest } = result.plugin;
        setLinkBusy(true);

        try {
            const { code, hash } = await resolveSharedBundle(result.plugin);

            openPermissionDialog(manifest, async () => {
                try {
                    await installExternal(manifest, code, hash, result.plugin!.bundleUrl ?? "shared link");
                    const nextGrants = grantPermissions(await loadPermissions(), manifest);
                    await savePermissions(nextGrants);
                    await reload();
                    setLinkInput("");
                    setLinkPreview(null);
                    setTab("installed");
                    showToast({ text: t("store.installSuccess", { name: manifest.name }), variant: "success" });
                } catch (error) {
                    showToast({ text: t("store.installFailed", { error: (error as Error).message }), variant: "critical" });
                }
            });
        } catch (error) {
            setLinkIssues([(error as Error).message]);
        } finally {
            setLinkBusy(false);
        }
    }

    async function shareRecord(record: InstalledPlugin) {
        await copyToClipboard(await shareLinkForRecord(record));
        showToast({ text: t("store.shareLinkCopied"), variant: "success" });
    }

    async function removePlugin(id: string) {
        await uninstallExternal(id);
        await reload();
        showToast({ text: t("privacy.dataDeleted"), variant: "success" });
    }

    async function toggleInstalled(record: InstalledPlugin) {
        if (record.enabled) {
            await disablePlugin(record.manifest.id, true);
        } else {
            const result = await enablePlugin(record.manifest.id);
            if (!result.ok) {
                showToast({ text: `Cannot enable: ${result.reason}`, variant: "critical" });
                return;
            }
        }
        await reload();
    }

    async function saveReview(pluginId: string) {
        if (!reviewText.trim()) return;
        const author = UserStore?.getCurrentUser()?.username ?? "anonymous";
        const next = {
            ...reviews,
            [pluginId]: [
                { rating: reviewRating, text: reviewText.trim(), at: Date.now(), author },
                ...(reviews[pluginId] ?? [])
            ]
        };
        setReviews(next);
        await saveReviews(next);
        setReviewText("");
        showToast({ text: t("store.reviewSaved"), variant: "success" });
    }

    async function reportPlugin(pluginId: string) {
        const reports = await loadReports();
        reports.push({ pluginId, reason: "user report", at: Date.now() });
        await saveReports(reports);
        showToast({ text: t("store.reportSent"), variant: "success" });
    }

    function exportAll() {
        downloadText("devcord-store.json", JSON.stringify({ installed, grants, reviews }, null, 2));
    }

    const renderCard = (entry: CatalogPlugin) => {
        const record = installedById.get(entry.manifest.id);
        const enabled = record ? record.enabled : Boolean(Settings.plugins[entry.manifest.id]?.enabled);
        const needsGrant = record && !grantedIds.has(record.manifest.id);

        return (
            <div className="dc-plugin-card" key={entry.manifest.id}>
                <div className="dc-plugin-card-top">
                    <div>
                        <div className="dc-plugin-title">{entry.manifest.name}</div>
                        <div className="dc-plugin-meta">
                            <span>v{entry.manifest.version}</span>
                            <span>· {entry.manifest.authors.join(", ")}</span>
                        </div>
                    </div>
                    <div className="dc-inline">
                        {entry.builtin ? <Badge>{t("store.builtin")}</Badge> : <Badge tone={entry.verified ? "success" : "warning"}>{entry.verified ? t("store.verified") : t("store.unsigned")}</Badge>}
                        {entry.visibility === "private" && <Badge tone="warning">{t("store.private")}</Badge>}
                        {enabled && <Badge tone="brand">{t("common.enabled")}</Badge>}
                        {needsGrant && <Badge tone="warning">{t("permissions.notGranted")}</Badge>}
                    </div>
                </div>
                <div className="dc-plugin-desc">{entry.manifest.description}</div>
                <div className="dc-chips">
                    {(entry.manifest.categories?.length ? entry.manifest.categories : [categorize(entry.manifest)]).map(c => (
                        <span className="dc-chip" key={c}>{t(("category." + c) as TranslationKey)}</span>
                    ))}
                    {entry.downloads != null && <span className="dc-chip">{t("store.downloadCount", { count: entry.downloads })}</span>}
                    {entry.rating != null && <span className="dc-chip">★ {entry.rating.toFixed(1)}</span>}
                </div>
                <div className="dc-plugin-actions">
                    {entry.builtin
                        ? (enabled
                            ? <Button size="small" variant="secondary" onClick={() => disablePlugin(entry.manifest.id, true).then(reload)}>{t("common.disable")}</Button>
                            : <Button size="small" onClick={() => installEntry(entry)}>{t("common.enable")}</Button>)
                        : (record
                            ? <Button size="small" variant="secondary" onClick={() => toggleInstalled(record)}>{record.enabled ? t("common.disable") : t("common.enable")}</Button>
                            : <Button size="small" onClick={() => installEntry(entry)}>{t("common.install")}</Button>)}
                    <Button size="small" variant="secondary" onClick={() => setSelected(selected === entry.manifest.id ? null : entry.manifest.id)}>
                        {t("common.details")}
                    </Button>
                </div>
            </div>
        );
    };

    const selectedEntry = selected ? catalog.find(e => e.manifest.id === selected) : undefined;

    return (
        <Page
            title={t("store.title")}
            subtitle={t("store.subtitle")}
            actions={<Button size="small" variant="secondary" onClick={refreshCatalog}>{t("store.refreshCatalog")}</Button>}
        >
            <Tabs
                active={tab}
                onChange={id => setTab(id as StoreTab)}
                tabs={[
                    { id: "browse", label: t("nav.store") },
                    { id: "collections", label: t("store.collections") },
                    { id: "installed", label: t("common.installed"), badge: installed.length },
                    { id: "updates", label: t("common.update"), badge: updates.length || undefined },
                    { id: "link", label: t("store.installFromLink") }
                ]}
            />

            {tab === "browse" && (
                <>
                    <div className="dc-toolbar">
                        <TextInput
                            className="dc-grow"
                            placeholder={t("store.searchPlaceholder")}
                            value={query}
                            onChange={setQuery}
                        />
                        <select className="dc-select" value={category} onChange={e => setCategory(e.currentTarget.value)}>
                            <option value="">{t("common.all")}</option>
                            {CategoryIds.map(id => <option value={id} key={id}>{t(("category." + id) as TranslationKey)}</option>)}
                        </select>
                        <select className="dc-select" value={sort} onChange={e => setSort(e.currentTarget.value as typeof sort)}>
                            <option value="popular">{t("store.sortPopular")}</option>
                            <option value="new">{t("store.sortNew")}</option>
                            <option value="name">{t("store.sortName")}</option>
                        </select>
                    </div>

                    {loading
                        ? <Spinner label={t("common.loading")} />
                        : filtered.length
                            ? <div className="dc-card-grid">{filtered.map(renderCard)}</div>
                            : <Empty>{t("common.noResults")}</Empty>}

                    {selectedEntry && (
                        <Section
                            title={`${selectedEntry.manifest.name} · ${selectedEntry.manifest.version}`}
                            description={selectedEntry.manifest.description}
                            actions={<Button size="small" variant="secondary" onClick={() => setSelected(null)}>{t("common.close")}</Button>}
                        >
                            <div>
                                <strong>{t("store.permissions")}</strong>
                                {permissionKeys(selectedEntry.manifest.permissions).length
                                    ? (
                                        <ul>
                                            {permissionKeys(selectedEntry.manifest.permissions).map(key => (
                                                <li key={key}>{permissionLabel(key)}</li>
                                            ))}
                                        </ul>
                                    )
                                    : <p className="dc-muted">{t("permissions.none")}</p>}
                            </div>
                            <ul>
                                {selectedEntry.manifest.categories?.map(c => <li key={c}>{t(("category." + c) as TranslationKey)}</li>)}
                            </ul>
                            {selectedEntry.manifest.changelog && (
                                <div>
                                    <strong>{t("store.changelog")}</strong>
                                    <p className="dc-muted" style={{ whiteSpace: "pre-wrap" }}>{selectedEntry.manifest.changelog}</p>
                                </div>
                            )}
                            <div>
                                <strong>{t("store.reviews")}</strong>
                                {(reviews[selectedEntry.manifest.id] ?? []).length
                                    ? (reviews[selectedEntry.manifest.id] ?? []).map((review, i) => (
                                        <div key={i} className="dc-row">
                                            <div>
                                                <span>{"★".repeat(review.rating)}</span>{" "}
                                                <span className="dc-muted">{review.author}</span>
                                                <div>{review.text}</div>
                                            </div>
                                        </div>
                                    ))
                                    : <Empty>{t("common.noResults")}</Empty>}
                                <div className="dc-inline" style={{ marginTop: 8 }}>
                                    <select className="dc-select" value={reviewRating} onChange={e => setReviewRating(Number(e.currentTarget.value))}>
                                        {[5, 4, 3, 2, 1].map(r => <option value={r} key={r}>{"★".repeat(r)}</option>)}
                                    </select>
                                    <TextInput className="dc-grow" placeholder={t("store.writeReview")} value={reviewText} onChange={setReviewText} />
                                    <Button size="small" onClick={() => saveReview(selectedEntry.manifest.id)}>{t("common.save")}</Button>
                                </div>
                            </div>
                            <div className="dc-inline">
                                <Button size="small" variant="dangerSecondary" onClick={() => reportPlugin(selectedEntry.manifest.id)}>{t("store.report")}</Button>
                                <Button size="small" variant="secondary" onClick={exportAll}>{t("common.export")}</Button>
                            </div>
                            <p className="dc-muted">{t("store.verifiedHint")}</p>
                        </Section>
                    )}
                </>
            )}

            {tab === "collections" && (
                <>
                    <p className="dc-muted">{t("store.collectionsSubtitle")}</p>
                    <div className="dc-card-grid">
                        {Collections.map(collection => (
                            <div className="dc-plugin-card" key={collection.id}>
                                <div className="dc-plugin-title">{t(("collection." + collection.id + ".name") as TranslationKey)}</div>
                                <div className="dc-plugin-desc">{t(("collection." + collection.id + ".description") as TranslationKey)}</div>
                                <div className="dc-chips">
                                    {collection.plugins.slice(0, 6).map(name => <span className="dc-chip" key={name}>{name}</span>)}
                                </div>
                                <div className="dc-plugin-actions">
                                    <Button size="small" onClick={() => {
                                        const applied = applyCollection(collection.id);
                                        showToast({ text: t("store.collectionInstalled") + ` (${applied.length})`, variant: "success" });
                                        reload();
                                    }}>{t("store.installCollection")}</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {tab === "installed" && (
                installed.length
                    ? (
                        <div className="dc-list">
                            {installed.map(record => (
                                <Section
                                    key={record.manifest.id}
                                    title={`${record.manifest.name} · ${record.manifest.version}`}
                                    description={`${record.manifest.description} · ${record.source}`}
                                >
                                    <div className="dc-inline">
                                        <Badge tone={record.enabled ? "success" : "neutral"}>{record.enabled ? t("common.enabled") : t("common.disabled")}</Badge>
                                        {!grantedIds.has(record.manifest.id) && <Badge tone="warning">{t("permissions.notGranted")}</Badge>}
                                        <Button size="small" variant="secondary" onClick={() => toggleInstalled(record)}>{record.enabled ? t("common.disable") : t("common.enable")}</Button>
                                        <Button size="small" variant="secondary" onClick={() => rollbackPlugin(record.manifest.id).then(reload)} disabled={record.history.length < 2}>
                                            {t("common.reset")}
                                        </Button>
                                        <Button size="small" variant="secondary" onClick={() => shareRecord(record)}>{t("store.share")}</Button>
                                        <Button size="small" variant="dangerSecondary" onClick={() => removePlugin(record.manifest.id)}>{t("common.remove")}</Button>
                                    </div>
                                </Section>
                            ))}
                        </div>
                    )
                    : <Empty>{t("common.noResults")}</Empty>
            )}

            {tab === "updates" && (
                updates.length
                    ? updates.map(update => (
                        <Section key={update.pluginId} title={update.entry.manifest.name} description={`${update.from} -> ${update.to}`}>
                            <Button size="small" onClick={() => applyUpdate(update)}>{t("common.update")}</Button>
                        </Section>
                    ))
                    : <Empty>{t("common.noResults")}</Empty>
            )}

            {tab === "link" && (
                <>
                    <Section title={t("store.installFromLink")} description={t("store.installFromLinkHint")}>
                        <div className="dc-inline">
                            <TextInput
                                className="dc-grow"
                                placeholder={t("store.pluginLink")}
                                value={linkInput}
                                onChange={updateLink}
                            />
                            <Button disabled={!linkPreview || linkBusy} onClick={installFromLink}>
                                {linkBusy ? t("common.loading") : t("common.install")}
                            </Button>
                        </div>
                        {linkIssues.length > 0 && (
                            <p className="dc-muted">{t("store.invalidLink", { error: linkIssues[0] })}</p>
                        )}
                    </Section>

                    {linkPreview && (
                        <Section
                            title={`${linkPreview.manifest.name} · ${linkPreview.manifest.version}`}
                            description={linkPreview.manifest.description}
                        >
                            <div className="dc-inline">
                                <Badge>{linkPreview.manifest.authors.join(", ")}</Badge>
                                <Badge tone={linkPreview.bundleSha256 ? "success" : "warning"}>
                                    {linkPreview.bundleSha256 ? t("store.verified") : t("store.unsigned")}
                                </Badge>
                            </div>
                            <div className="dc-chips">
                                {permissionKeys(linkPreview.manifest.permissions).map(key => (
                                    <span className="dc-chip" key={key}>{permissionLabel(key)}</span>
                                ))}
                            </div>
                            <p className="dc-muted">
                                {linkPreview.bundle
                                    ? t("store.linkInline")
                                    : t("store.linkRemote", { host: hostOf(linkPreview.bundleUrl) })}
                            </p>
                            <p className="dc-muted">{t("store.linkTrust")}</p>
                        </Section>
                    )}
                </>
            )}
        </Page>
    );
}
