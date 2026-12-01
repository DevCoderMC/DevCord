/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { createRule, deleteRule, setRuleEnabled, upsertRule } from "@devcord/automation";
import { t, TranslationKey } from "@devcord/i18n";
import { loadRules } from "@devcord/storage";
import { AutomationAction, AutomationRule, AutomationTrigger, TriggerType } from "@devcord/types";
import { React, showToast, TextInput, useEffect, useState } from "@webpack/common";

import { Badge, Empty, Field, Page, Section } from "./shared";

const TriggerTypes: TriggerType[] = ["message", "startup", "channelOpen", "hotkey", "interval"];
const ActionTypes: AutomationAction["type"][] = ["notify", "switchProfile", "setPlugin", "httpRequest", "setLayout", "runCommand"];

function ActionEditor({ action, onChange, onRemove }: { action: AutomationAction; onChange(action: AutomationAction): void; onRemove(): void; }) {
    return (
        <div className="dc-plugin-card">
            <div className="dc-inline-between">
                <select
                    className="dc-select"
                    value={action.type}
                    onChange={e => onChange({ type: e.currentTarget.value as AutomationAction["type"] })}
                >
                    {ActionTypes.map(type => <option value={type} key={type}>{t(("automation.action." + type) as TranslationKey)}</option>)}
                </select>
                <Button size="small" variant="dangerSecondary" onClick={onRemove}>{t("common.delete")}</Button>
            </div>

            {action.type === "notify" && (
                <div className="dc-inline">
                    <TextInput placeholder={t("common.name")} value={action.title ?? ""} onChange={v => onChange({ ...action, title: v })} />
                    <TextInput className="dc-grow" placeholder={t("common.description")} value={action.body ?? ""} onChange={v => onChange({ ...action, body: v })} />
                </div>
            )}

            {action.type === "switchProfile" && (
                <Field label={t("profiles.activeProfile")}>
                    <TextInput value={action.profileId ?? ""} onChange={v => onChange({ ...action, profileId: v })} />
                </Field>
            )}

            {action.type === "setPlugin" && (
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder="pluginId" value={action.pluginId ?? ""} onChange={v => onChange({ ...action, pluginId: v })} />
                    <FormSwitch title={t("common.enabled")} value={Boolean(action.enabled)} onChange={v => onChange({ ...action, enabled: v })} hideBorder />
                </div>
            )}

            {action.type === "httpRequest" && (
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder="https://..." value={action.url ?? ""} onChange={v => onChange({ ...action, url: v })} />
                    <select className="dc-select" value={action.method ?? "POST"} onChange={e => onChange({ ...action, method: e.currentTarget.value })}>
                        <option value="POST">POST</option>
                        <option value="GET">GET</option>
                    </select>
                </div>
            )}

            {action.type === "setLayout" && (
                <select className="dc-select" value={action.layout ?? "cozy"} onChange={e => onChange({ ...action, layout: e.currentTarget.value as AutomationAction["layout"] })}>
                    <option value="compact">{t("automation.layout.compact")}</option>
                    <option value="cozy">{t("automation.layout.cozy")}</option>
                    <option value="custom">{t("automation.layout.custom")}</option>
                </select>
            )}

            {action.type === "runCommand" && (
                <TextInput placeholder="/command" value={action.command ?? ""} onChange={v => onChange({ ...action, command: v })} />
            )}
        </div>
    );
}

function RuleEditor({ rule, onSave, onCancel }: { rule: AutomationRule; onSave(rule: AutomationRule): void; onCancel(): void; }) {
    const [draft, setDraft] = useState<AutomationRule>(rule);

    function updateTrigger(patch: Partial<AutomationTrigger>) {
        setDraft({ ...draft, trigger: { ...draft.trigger, ...patch } });
    }

    function updateAction(index: number, action: AutomationAction) {
        setDraft({ ...draft, actions: draft.actions.map((current, i) => i === index ? action : current) });
    }

    return (
        <Section
            title={t("automation.newRule")}
            actions={(
                <div className="dc-inline">
                    <Button size="small" onClick={() => onSave(draft)}>{t("automation.saveRule")}</Button>
                    <Button size="small" variant="secondary" onClick={onCancel}>{t("common.cancel")}</Button>
                </div>
            )}
        >
            <div className="dc-inline">
                <TextInput className="dc-grow" placeholder={t("automation.ruleName")} value={draft.name} onChange={v => setDraft({ ...draft, name: v })} />
                <FormSwitch title={t("common.enabled")} value={draft.enabled} onChange={v => setDraft({ ...draft, enabled: v })} hideBorder />
            </div>

            <Field label={t("automation.trigger")}>
                <select
                    className="dc-select"
                    value={draft.trigger.type}
                    onChange={e => setDraft({ ...draft, trigger: { type: e.currentTarget.value as TriggerType } })}
                >
                    {TriggerTypes.map(type => <option value={type} key={type}>{t(("automation.trigger." + type) as TranslationKey)}</option>)}
                </select>
            </Field>

            {draft.trigger.type === "message" && (
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("automation.guildId")} value={draft.trigger.guildId ?? ""} onChange={v => updateTrigger({ guildId: v })} />
                    <TextInput className="dc-grow" placeholder={t("automation.channelId")} value={draft.trigger.channelId ?? ""} onChange={v => updateTrigger({ channelId: v })} />
                    <TextInput className="dc-grow" placeholder={t("automation.contains")} value={draft.trigger.contains ?? ""} onChange={v => updateTrigger({ contains: v })} />
                    <FormSwitch title={t("automation.mentionsMe")} value={Boolean(draft.trigger.mentionsMe)} onChange={v => updateTrigger({ mentionsMe: v })} hideBorder />
                </div>
            )}

            {draft.trigger.type === "channelOpen" && (
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("automation.channelId")} value={draft.trigger.channelId ?? ""} onChange={v => updateTrigger({ channelId: v })} />
                    <TextInput className="dc-grow" placeholder={t("automation.guildId")} value={draft.trigger.guildId ?? ""} onChange={v => updateTrigger({ guildId: v })} />
                </div>
            )}

            {draft.trigger.type === "hotkey" && (
                <Field label={t("automation.hotkey")} hint="Ctrl+Shift+Key">
                    <TextInput value={draft.trigger.key ?? ""} onChange={v => updateTrigger({ key: v })} />
                </Field>
            )}

            {draft.trigger.type === "interval" && (
                <Field label={t("automation.seconds")}>
                    <TextInput
                        value={String(draft.trigger.seconds ?? 300)}
                        onChange={v => updateTrigger({ seconds: Math.max(30, Number(v) || 30) })}
                    />
                </Field>
            )}

            <div className="dc-inline-between">
                <strong>{t("automation.actions")}</strong>
                <Button size="small" variant="secondary" onClick={() => setDraft({ ...draft, actions: [...draft.actions, { type: "notify" }] })}>
                    {t("automation.addAction")}
                </Button>
            </div>

            {draft.actions.map((action, index) => (
                <ActionEditor
                    key={index}
                    action={action}
                    onChange={updated => updateAction(index, updated)}
                    onRemove={() => setDraft({ ...draft, actions: draft.actions.filter((_, i) => i !== index) })}
                />
            ))}
        </Section>
    );
}

export function AutomationPage() {
    const [rules, setRules] = useState<AutomationRule[]>([]);
    const [editing, setEditing] = useState<AutomationRule | null>(null);

    async function reload() {
        setRules(await loadRules());
    }

    useEffect(() => {
        reload();
    }, []);

    async function save(rule: AutomationRule) {
        if (!rule.name.trim() || !rule.actions.length) {
            showToast({ text: t("automation.invalidRule"), variant: "critical" });
            return;
        }
        await upsertRule(rule);
        setEditing(null);
        await reload();
        showToast({ text: t("automation.ruleSaved"), variant: "success" });
    }

    return (
        <Page
            title={t("automation.title")}
            subtitle={t("automation.subtitle")}
            actions={<Button size="small" onClick={() => setEditing(createRule())}>{t("automation.newRule")}</Button>}
        >
            <Section title={t("automation.enable")}>
                <FormSwitch
                    title={t("automation.enable")}
                    value={true}
                    onChange={() => undefined}
                    disabled
                />
                <p className="dc-muted">{t("automation.subtitle")}</p>
            </Section>

            {editing && <RuleEditor rule={editing} onSave={save} onCancel={() => setEditing(null)} />}

            {rules.length
                ? rules.map(rule => (
                    <Section
                        key={rule.id}
                        title={(
                            <span className="dc-inline">
                                {rule.name}
                                <Badge tone={rule.enabled ? "success" : "neutral"}>{rule.enabled ? t("common.enabled") : t("common.disabled")}</Badge>
                            </span>
                        )}
                        description={t(("automation.trigger." + rule.trigger.type) as TranslationKey)}
                        actions={(
                            <div className="dc-inline">
                                <Button size="small" variant="secondary" onClick={() => setRuleEnabled(rule.id, !rule.enabled).then(setRules)}>
                                    {rule.enabled ? t("common.disable") : t("common.enable")}
                                </Button>
                                <Button size="small" variant="secondary" onClick={() => setEditing(rule)}>{t("common.edit")}</Button>
                                <Button size="small" variant="dangerSecondary" onClick={() => deleteRule(rule.id).then(setRules)}>{t("common.delete")}</Button>
                            </div>
                        )}
                    >
                        <div className="dc-chips">
                            {rule.actions.map((action, index) => (
                                <span className="dc-chip" key={index}>{t(("automation.action." + action.type) as TranslationKey)}</span>
                            ))}
                        </div>
                    </Section>
                ))
                : !editing && <Empty>{t("automation.noRules")}</Empty>}
        </Page>
    );
}
