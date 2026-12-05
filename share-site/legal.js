/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const { t } = window.DevCordI18n;

const LEGAL_SECTIONS = ["imprint", "terms", "privacy"];

function blockNode(block) {
    if (typeof block === "string") {
        const paragraph = document.createElement("p");
        paragraph.textContent = block;
        return paragraph;
    }

    const list = document.createElement("ul");
    for (const item of block.list) {
        const entry = document.createElement("li");
        entry.textContent = item;
        list.append(entry);
    }

    return list;
}

function sectionNode(id) {
    const section = document.createElement("section");
    section.id = id;
    section.className = "panel legal-section";

    const heading = document.createElement("h2");
    heading.textContent = t("legal." + id + ".title");
    section.append(heading);

    for (const block of t("legal." + id + ".blocks")) {
        section.append(blockNode(block));
    }

    return section;
}

function renderLegal() {
    const root = document.getElementById("legal");
    root.replaceChildren(...LEGAL_SECTIONS.map(sectionNode));
}

function scrollToHash() {
    const id = location.hash.slice(1);
    if (!id) return;

    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

window.addEventListener("devcord:lang", () => {
    renderLegal();
    scrollToHash();
});

renderLegal();
scrollToHash();
