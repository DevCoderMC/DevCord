/*
 * DevCord, a Discord client mod
 * Copyright (c) 2026 DevCord Contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Paragraph } from "@components/Paragraph";
import { t, TranslationKey } from "@devcord/i18n";
import { permissionKeys } from "@devcord/permissions";
import { DevCordPluginManifest } from "@devcord/types";
import { Margins } from "@utils/margins";
import { ConfirmModal, openModal,React } from "@webpack/common";

export function permissionLabel(key: string): string {
    return t(key as TranslationKey);
}

export function openPermissionDialog(manifest: DevCordPluginManifest, onConfirm: () => void) {
    const keys = permissionKeys(manifest.permissions);

    openModal(props => (
        <ConfirmModal
            {...props}
            title={`${manifest.name} ${manifest.version}`}
            confirmText={t("common.install")}
            cancelText={t("common.cancel")}
            variant="primary"
            onConfirm={() => onConfirm()}
        >
            <div>
                <Paragraph>{manifest.description}</Paragraph>
                <Paragraph className={Margins.top16}>
                    {t("permissions.request")}
                </Paragraph>
                {keys.length
                    ? (
                        <ul className={Margins.top8}>
                            {keys.map(key => <li key={key}>{permissionLabel(key)}</li>)}
                        </ul>
                    )
                    : <Paragraph className={Margins.top8}>{t("permissions.none")}</Paragraph>}
                {manifest.permissions.network.length > 0 && (
                    <Paragraph className={Margins.top8}>
                        <strong>{t("permissions.networkHosts")}:</strong> {manifest.permissions.network.join(", ")}
                    </Paragraph>
                )}
                {!manifest.authors.length && <Paragraph>{t("permissions.unsignedWarning")}</Paragraph>}
            </div>
        </ConfirmModal>
    ));
}
