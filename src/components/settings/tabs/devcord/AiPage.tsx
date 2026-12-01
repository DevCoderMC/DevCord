/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Settings } from "@api/Settings";
import { Button } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { Paragraph } from "@components/Paragraph";
import { buildChatLog, chat, isAiAllowed, isAiConfigured, taskPrompt, testConnection } from "@devcord/ai";
import { t } from "@devcord/i18n";
import { Margins } from "@utils/margins";
import { ConfirmModal, openModal, React, RestAPI, showToast, TextInput, useState } from "@webpack/common";

import { Field, Page, Section } from "./shared";

type Task = "summarize" | "translate" | "rewrite" | "proofread";

export function AiPage() {
    const { ai } = Settings.devcord;
    const [channelId, setChannelId] = useState("");
    const [task, setTask] = useState<Task>("summarize");
    const [language, setLanguage] = useState("English");
    const [result, setResult] = useState("");
    const [busy, setBusy] = useState(false);

    async function runTest() {
        setBusy(true);
        const response = await testConnection();
        setBusy(false);
        showToast({
            text: response.ok ? t("ai.testSuccess") : t("ai.testFailed", { error: response.error ?? "" }),
            variant: response.ok ? "success" : "critical"
        });
    }

    async function runWithConsent(count: number, provider: string, action: () => Promise<void>) {
        if (!ai.askBeforeSending) {
            await action();
            return;
        }

        openModal(props => (
            <ConfirmModal
                {...props}
                title={t("ai.consentTitle")}
                confirmText={t("ai.send")}
                cancelText={t("common.cancel")}
                variant="primary"
                onConfirm={() => action()}
            >
                <Paragraph>{t("ai.consentBody", { count, provider })}</Paragraph>
            </ConfirmModal>
        ));
    }

    async function runTask() {
        if (!isAiConfigured()) {
            showToast({ text: t("ai.noKey"), variant: "critical" });
            return;
        }
        if (!channelId.trim()) return;
        if (!isAiAllowed(undefined, channelId.trim())) {
            showToast({ text: t("ai.disabledHere"), variant: "critical" });
            return;
        }

        setBusy(true);
        try {
            const response = await RestAPI.get({
                url: `/channels/${channelId.trim()}/messages`,
                query: { limit: 50 }
            });
            const messages = Array.isArray(response?.body) ? response.body : [];
            if (!messages.length) {
                showToast({ text: t("common.noResults"), variant: "critical" });
                return;
            }

            const log = buildChatLog(messages
                .slice()
                .reverse()
                .map((message: any) => ({
                    author: message.author?.global_name || message.author?.username || "unknown",
                    content: message.content ?? ""
                })));

            const { provider } = ai;
            await runWithConsent(messages.length, provider, async () => {
                const prompt = task === "translate"
                    ? taskPrompt(task, language)
                    : taskPrompt(task);

                const response = await chat([
                    { role: "system", content: prompt },
                    { role: "user", content: log }
                ]);

                setBusy(false);
                if (!response.ok) {
                    showToast({ text: t("ai.testFailed", { error: response.error ?? "" }), variant: "critical" });
                    return;
                }
                setResult(response.text ?? "");
            });
        } catch (error) {
            setBusy(false);
            showToast({ text: String((error as Error).message), variant: "critical" });
        }
    }

    return (
        <Page title={t("ai.title")} subtitle={t("ai.subtitle")}>
            <Section title={t("ai.title")}>
                <FormSwitch title={t("ai.enabled")} value={ai.enabled} onChange={v => ai.enabled = v} />
                <FormSwitch title={t("ai.askBeforeSending")} value={ai.askBeforeSending} onChange={v => ai.askBeforeSending = v} />
            </Section>

            <Section title={t("ai.provider")}>
                <Field label={t("ai.provider")}>
                    <select className="dc-select" value={ai.provider} onChange={e => ai.provider = e.currentTarget.value as typeof ai.provider}>
                        <option value="openai">{t("ai.provider.openai")}</option>
                        <option value="groq">{t("ai.provider.groq")}</option>
                        <option value="ollama">{t("ai.provider.ollama")}</option>
                        <option value="custom">{t("ai.provider.custom")}</option>
                    </select>
                </Field>
                <Field label={t("ai.baseUrl")}>
                    <TextInput value={ai.baseUrl} onChange={v => ai.baseUrl = v} placeholder="https://api.openai.com/v1" />
                </Field>
                <Field label={t("ai.apiKey")}>
                    <TextInput value={ai.apiKey} onChange={v => ai.apiKey = v} type="password" />
                </Field>
                <Field label={t("ai.model")}>
                    <TextInput value={ai.model} onChange={v => ai.model = v} />
                </Field>
                <Field label={t("ai.maxTokens")}>
                    <TextInput value={String(ai.maxTokens)} onChange={v => ai.maxTokens = Math.max(1, Number(v) || 1)} />
                </Field>
                <Field label={t("ai.temperature")}>
                    <TextInput value={String(ai.temperature)} onChange={v => ai.temperature = Math.min(2, Math.max(0, Number(v) || 0))} />
                </Field>
                <div className="dc-inline">
                    <Button size="small" variant="secondary" onClick={runTest} disabled={busy}>{t("ai.test")}</Button>
                    <Button size="small" variant="secondary" onClick={() => {
                        ai.baseUrl = ai.provider === "openai" ? "https://api.openai.com/v1"
                            : ai.provider === "groq" ? "https://api.groq.com/openai/v1"
                                : ai.provider === "ollama" ? "http://127.0.0.1:11434/v1"
                                    : ai.baseUrl;
                    }}>{t("common.reset")}</Button>
                </div>
            </Section>

            <Section title={t("ai.disabledGuilds")} description={t("ai.subtitle")}>
                <Field label={t("ai.disabledGuilds")}>
                    <TextInput
                        value={ai.disabledGuilds.join(", ")}
                        onChange={v => ai.disabledGuilds = v.split(",").map(s => s.trim()).filter(Boolean)}
                        placeholder="1234567890, 0987654321"
                    />
                </Field>
                <Field label={t("ai.disabledChannels")}>
                    <TextInput
                        value={ai.disabledChannels.join(", ")}
                        onChange={v => ai.disabledChannels = v.split(",").map(s => s.trim()).filter(Boolean)}
                        placeholder="1234567890, 0987654321"
                    />
                </Field>
            </Section>

            <Section title={t("ai.contextTitle")} description={t("ai.contextHint")}>
                <div className="dc-inline">
                    <TextInput className="dc-grow" placeholder={t("ai.channelId")} value={channelId} onChange={setChannelId} />
                    <select className="dc-select" value={task} onChange={e => setTask(e.currentTarget.value as Task)}>
                        <option value="summarize">{t("ai.summarize")}</option>
                        <option value="translate">{t("ai.translate")}</option>
                        <option value="proofread">{t("ai.proofread")}</option>
                        <option value="rewrite">{t("ai.rewrite")}</option>
                    </select>
                </div>
                {task === "translate" && (
                    <Field label={t("ai.translate")}>
                        <TextInput value={language} onChange={setLanguage} placeholder="English" />
                    </Field>
                )}
                <Button size="small" onClick={runTask} disabled={busy}>{busy ? t("common.loading") : t("ai.run")}</Button>
            </Section>

            {result && (
                <Section title={t("ai.result")}>
                    <Paragraph style={{ whiteSpace: "pre-wrap" }} className={Margins.top8}>{result}</Paragraph>
                    <div className="dc-inline">
                        <Button size="small" variant="secondary" onClick={() => navigator.clipboard.writeText(result)}>{t("common.copy")}</Button>
                        <Button size="small" variant="secondary" onClick={() => setResult("")}>{t("common.close")}</Button>
                    </div>
                </Section>
            )}
        </Page>
    );
}
