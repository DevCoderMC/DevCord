/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { React } from "@webpack/common";
import type { ReactNode } from "react";

function linkify(url: string, label: ReactNode, key: string) {
    const external = /^https?:\/\//.test(url);
    return (
        <a
            key={key}
            href={url}
            onClick={event => {
                if (external) {
                    event.preventDefault();
                    DevCordNative.native.openExternal(url);
                }
            }}
        >
            {label}
        </a>
    );
}

export function renderInline(text: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    let rest = text;
    let index = 0;

    while (rest.length) {
        const match = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)]\(([^)\s]+)\)/.exec(rest);
        if (!match) {
            nodes.push(rest);
            break;
        }

        if (match.index > 0) nodes.push(rest.slice(0, match.index));

        const token = match[0];
        if (match[1] != null) {
            nodes.push(<code key={`c${index++}`}>{match[1]}</code>);
        } else if (match[2] != null) {
            nodes.push(<strong key={`b${index++}`}>{renderInline(match[2])}</strong>);
        } else if (match[3] != null) {
            nodes.push(<em key={`i${index++}`}>{renderInline(match[3])}</em>);
        } else if (match[4] != null && match[5] != null) {
            nodes.push(linkify(match[5], renderInline(match[4]), `l${index++}`));
        }

        rest = rest.slice(match.index + token.length);
    }

    return nodes;
}

interface Block {
    type: "heading" | "paragraph" | "list" | "code" | "quote" | "rule";
    level?: number;
    ordered?: boolean;
    items?: string[];
    text?: string;
}

function parseBlocks(source: string): Block[] {
    const lines = source.replace(/\r\n/g, "\n").split("\n");
    const blocks: Block[] = [];
    let paragraph: string[] = [];
    let list: { ordered: boolean; items: string[]; } | null = null;

    function flushParagraph() {
        if (!paragraph.length) return;
        blocks.push({ type: "paragraph", text: paragraph.join(" ").trim() });
        paragraph = [];
    }

    function flushList() {
        if (!list) return;
        blocks.push({ type: "list", ordered: list.ordered, items: list.items });
        list = null;
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (line.startsWith("```")) {
            flushParagraph();
            flushList();

            const code: string[] = [];
            i++;
            while (i < lines.length && !lines[i].startsWith("```")) {
                code.push(lines[i]);
                i++;
            }
            blocks.push({ type: "code", text: code.join("\n") });
            continue;
        }

        const heading = /^(#{1,6})\s+(.*)$/.exec(line);
        if (heading) {
            flushParagraph();
            flushList();
            blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
            continue;
        }

        if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
            flushParagraph();
            flushList();
            blocks.push({ type: "rule" });
            continue;
        }

        if (line.startsWith("> ")) {
            flushParagraph();
            flushList();
            blocks.push({ type: "quote", text: line.slice(2) });
            continue;
        }

        const listItem = /^\s*([-*+]|\d+\.)\s+(.*)$/.exec(line);
        if (listItem) {
            flushParagraph();
            const ordered = /\d/.test(listItem[1]);
            if (!list || list.ordered !== ordered) {
                flushList();
                list = { ordered, items: [] };
            }
            list.items.push(listItem[2]);
            continue;
        }

        if (!line.trim()) {
            flushParagraph();
            flushList();
            continue;
        }

        flushList();
        paragraph.push(line.trim());
    }

    flushParagraph();
    flushList();
    return blocks;
}

export function Markdown({ source }: { source: string; }) {
    const blocks = React.useMemo(() => parseBlocks(source), [source]);

    return (
        <div className="dc-markdown">
            {blocks.map((block, index) => {
                switch (block.type) {
                    case "heading": {
                        const Tag = `h${Math.min(6, block.level ?? 2)}` as "h1";
                        return <Tag key={index}>{renderInline(block.text ?? "")}</Tag>;
                    }
                    case "paragraph":
                        return <p key={index}>{renderInline(block.text ?? "")}</p>;
                    case "list": {
                        const items = (block.items ?? []).map((item, itemIndex) => (
                            <li key={itemIndex}>{renderInline(item)}</li>
                        ));
                        return block.ordered
                            ? <ol key={index}>{items}</ol>
                            : <ul key={index}>{items}</ul>;
                    }
                    case "code":
                        return <pre key={index}><code>{block.text}</code></pre>;
                    case "quote":
                        return <blockquote key={index}>{renderInline(block.text ?? "")}</blockquote>;
                    case "rule":
                        return <hr key={index} />;
                }
            })}
        </div>
    );
}
