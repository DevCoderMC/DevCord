/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Margins } from "@utils/margins";
import { classes } from "@utils/misc";
import { React, useState } from "@webpack/common";
import type { PropsWithChildren, ReactNode } from "react";

export function Page({ title, subtitle, actions, children }: PropsWithChildren<{
    title: string;
    subtitle?: string;
    actions?: ReactNode;
}>) {
    return (
        <div className="dc-page">
            <div className="dc-page-header">
                <div>
                    <Heading>{title}</Heading>
                    {subtitle && <Paragraph className="dc-muted">{subtitle}</Paragraph>}
                </div>
                {actions && <div className="dc-page-actions">{actions}</div>}
            </div>
            {children}
        </div>
    );
}

export function Section({ title, description, actions, children, className }: PropsWithChildren<{
    title?: ReactNode;
    description?: string;
    actions?: ReactNode;
    className?: string;
}>) {
    return (
        <Card className={classes("dc-section", className)}>
            {(title || actions) && (
                <div className="dc-section-header">
                    <div>
                        {title && <Heading className="dc-section-title">{title}</Heading>}
                        {description && <Paragraph className="dc-muted">{description}</Paragraph>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </Card>
    );
}

export function Row({ label, hint, children }: PropsWithChildren<{ label: ReactNode; hint?: ReactNode; }>) {
    return (
        <div className="dc-row">
            <div className="dc-row-label">
                <span>{label}</span>
                {hint && <Paragraph className="dc-muted dc-row-hint">{hint}</Paragraph>}
            </div>
            <div className="dc-row-control">{children}</div>
        </div>
    );
}

export function Field({ label, hint, children }: PropsWithChildren<{ label: ReactNode; hint?: ReactNode; }>) {
    return (
        <label className="dc-field">
            <span className="dc-field-label">{label}</span>
            {children}
            {hint && <Paragraph className="dc-muted dc-field-hint">{hint}</Paragraph>}
        </label>
    );
}

export function Badge({ children, tone = "neutral" }: PropsWithChildren<{ tone?: "neutral" | "success" | "warning" | "danger" | "brand" | "info"; }>) {
    return <span className={`dc-badge dc-badge-${tone}`}>{children}</span>;
}

export function Empty({ children }: PropsWithChildren) {
    return <Paragraph className="dc-empty dc-muted">{children}</Paragraph>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string; }) {
    return (
        <div className="dc-stat">
            <span className="dc-stat-value">{value}</span>
            <span className="dc-stat-label">{label}</span>
            {hint && <span className="dc-stat-hint">{hint}</span>}
        </div>
    );
}

export function Toolbar({ children }: PropsWithChildren) {
    return <div className="dc-toolbar">{children}</div>;
}

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: Array<{ id: T; label: string; badge?: ReactNode; }>; active: T; onChange(id: T): void; }) {
    return (
        <div className="dc-tabs" role="tablist">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    role="tab"
                    aria-selected={tab.id === active}
                    className={classes("dc-tab", tab.id === active && "dc-tab-active")}
                    onClick={() => onChange(tab.id)}
                >
                    {tab.label}
                    {tab.badge != null && <span className="dc-tab-badge">{tab.badge}</span>}
                </button>
            ))}
        </div>
    );
}

/** Local state mirror so pages rerender after mutating the settings store. */
export function useRerender() {
    const [, setVersion] = useState(0);
    return () => setVersion(v => v + 1);
}

export function useAsyncData<T>(loader: () => Promise<T>, deps: unknown[] = []) {
    const [state, setState] = useState<{ loading: boolean; data?: T; error?: string; }>({ loading: true });

    React.useEffect(() => {
        let cancelled = false;
        setState({ loading: true });

        loader()
            .then(data => {
                if (!cancelled) setState({ loading: false, data });
            })
            .catch(error => {
                if (!cancelled) setState({ loading: false, error: String(error?.message ?? error) });
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return state;
}

export function Spinner({ label }: { label?: string; }) {
    return (
        <div className="dc-loading">
            <div className="dc-spinner" />
            {label && <Paragraph className="dc-muted">{label}</Paragraph>}
        </div>
    );
}

export function KeyValue({ items }: { items: Array<[ReactNode, ReactNode]>; }) {
    return (
        <div className="dc-keyvalue">
            {items.map(([key, value], index) => (
                <React.Fragment key={index}>
                    <span className="dc-keyvalue-key">{key}</span>
                    <span className="dc-keyvalue-value">{value}</span>
                </React.Fragment>
            ))}
        </div>
    );
}

export { Margins };
