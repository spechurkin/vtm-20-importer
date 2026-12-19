import {
    SIMPLE_ACTOR_TYPES,
    buildActorUpdate,
    buildItemSpecs,
    getCharacterName,
    getPresetConfig,
    parseCharacterExport
} from "./parser.js";
import {importPCCharacter} from "./pc-importer.js";

export const MODULE_ID = "vtm-20-importer";
const SUPPORTED_ACTOR_TYPES = [...SIMPLE_ACTOR_TYPES, "PC"];

export async function chooseAndImportCharacter(actor, sheet) {
    if (!SUPPORTED_ACTOR_TYPES.includes(actor?.type)) {
        ui.notifications.warn(game.i18n.localize("VTM20Importer.Notifications.UnsupportedActor"));
        return;
    }

    const file = await chooseJsonFile();
    if (!file) return;

    let character;
    try {
        character = parseCharacterExport(await file.text());
    } catch (error) {
        console.error(`${MODULE_ID} | Invalid import file`, error);
        ui.notifications.error(game.i18n.format("VTM20Importer.Notifications.InvalidFile", {
            message: error.message
        }));
        return;
    }

    const config = getPresetConfig(character);
    if (actor.type !== "PC" && actor.type !== config.actorType) {
        ui.notifications.error(game.i18n.format("VTM20Importer.Notifications.PresetMismatch", {
            preset: character.sheet.preset,
            expected: config.actorType,
            actual: actor.type
        }));
        return;
    }

    const confirmed = await confirmImport(actor, character);
    if (!confirmed) return;

    try {
        const result = await importCharacter(actor, character);
        sheet?.render?.(true);
        ui.notifications.info(game.i18n.format("VTM20Importer.Notifications.Complete", {
            name: getCharacterName(character),
            created: result.created,
            updated: result.updated
        }));
    } catch (error) {
        console.error(`${MODULE_ID} | Import failed`, error);
        ui.notifications.error(game.i18n.format("VTM20Importer.Notifications.Failed", {
            message: error.message
        }));
    }
}

export async function importCharacter(actor, character) {
    if (actor.type === "PC") {
        return importPCCharacter(actor, character);
    }

    const config = getPresetConfig(character);
    if (!config) {
        throw new Error(`Unsupported character preset: ${character?.sheet?.preset ?? "unknown"}.`);
    }
    if (actor.type !== config.actorType) {
        throw new Error(`Preset ${character.sheet.preset} requires a ${config.actorType} or PC actor, got ${actor.type}.`);
    }

    const update = buildActorUpdate(character);
    // Secondary Dark Ages abilities are imported as Trait items on simple Vampire actors.
    for (const key of Object.keys(config.secondaryAbilities ?? {})) {
        delete update[`system.abilities.${key}.value`];
        delete update[`system.abilities.${key}.isvisible`];
    }

    applySimpleChoices(update, character, config);

    update[`flags.${MODULE_ID}.sourceVersion`] = character.version;
    update[`flags.${MODULE_ID}.preset`] = character.sheet.preset;
    update[`flags.${MODULE_ID}.lastImportedAt`] = new Date().toISOString();
    await actor.update(update);

    return synchronizeItems(actor, buildItemSpecs(character, {isPC: false}));
}

export async function synchronizeItems(actor, specs) {
    const desiredKeys = new Set(specs.map((spec) => spec.sourceKey));
    const importedItems = actor.items.filter((item) => item.getFlag(MODULE_ID, "sourceKey"));
    const staleIds = importedItems
        .filter((item) => !desiredKeys.has(item.getFlag(MODULE_ID, "sourceKey")))
        .map((item) => item.id);

    if (staleIds.length > 0) await actor.deleteEmbeddedDocuments("Item", staleIds);

    const updates = [];
    const creates = [];
    const availableItems = actor.items.filter((item) => !staleIds.includes(item.id));

    for (const spec of specs) {
        const existing = findExistingItem(availableItems, spec);
        const data = {
            name: spec.name,
            type: spec.type,
            system: spec.system,
            flags: {
                [MODULE_ID]: {
                    sourceKey: spec.sourceKey
                }
            }
        };

        if (existing) {
            updates.push({_id: existing.id, ...data});
        } else {
            creates.push(data);
        }
    }

    if (updates.length > 0) await actor.updateEmbeddedDocuments("Item", updates);
    if (creates.length > 0) await actor.createEmbeddedDocuments("Item", creates);
    return {updated: updates.length, created: creates.length, removed: staleIds.length};
}

function findExistingItem(items, spec) {
    return items.find((item) => item.getFlag(MODULE_ID, "sourceKey") === spec.sourceKey);
}

function applySimpleChoices(update, character, config) {
    const profile = character.sheet.profile ?? {};
    const bio = game.worldofdarkness?.bio ?? {};

    if (config.kind === "vampire") {
        applyChoice(update, "clan", profile.clan, bio.clan);
        applyChoice(update, "sect", profile.sect, bio.sect);
    } else if (config.kind === "mage") {
        applyChoice(update, "affiliation", profile.affiliation, bio.affiliation);
        applyChoice(update, "sect", profile.sect, flattenChoices(bio.magesect));
    } else if (config.kind === "changeling") {
        applyChoice(update, "kith", profile.kith, flattenChoices(bio.kith?.general));
    }
}

function flattenChoices(value) {
    if (!value || typeof value !== "object") return [];
    return Object.values(value).flatMap((entry) => (
        entry && typeof entry === "object" ? Object.values(entry) : [entry]
    ));
}

function applyChoice(update, field, rawValue, rawChoices) {
    const value = String(rawValue ?? "").trim();
    if (!value) {
        update[`system.${field}`] = "";
        update[`system.custom.${field}`] = "";
        return;
    }

    const choices = Array.isArray(rawChoices) ? rawChoices : Object.values(rawChoices ?? {});
    const match = choices.find((choice) => {
        const localized = game.i18n.localize(choice);
        return normalizeName(choice) === normalizeName(value) || normalizeName(localized) === normalizeName(value);
    });

    if (match) {
        update[`system.${field}`] = match;
        update[`system.custom.${field}`] = "";
    } else {
        update[`system.${field}`] = "custom";
        update[`system.custom.${field}`] = value;
    }
}

async function confirmImport(actor, character) {
    const name = escapeHtml(getCharacterName(character));
    const actorName = escapeHtml(actor.name);
    const config = getPresetConfig(character);
    const key = actor.type === "PC" ? "VTM20Importer.Dialog.ConfirmPCText" : "VTM20Importer.Dialog.ConfirmText";
    const content = `<p>${game.i18n.format(key, {
        character: name,
        actor: actorName,
        template: escapeHtml(config.template.name)
    })}</p>`;
    const DialogV2 = foundry.applications?.api?.DialogV2;

    if (DialogV2) {
        return DialogV2.confirm({
            window: {title: game.i18n.localize("VTM20Importer.Dialog.Title")},
            content,
            modal: true,
            yes: {label: game.i18n.localize("VTM20Importer.Dialog.ImportButton")},
            no: {label: game.i18n.localize("VTM20Importer.Dialog.CancelButton")}
        });
    }

    return Dialog.confirm({
        title: game.i18n.localize("VTM20Importer.Dialog.Title"),
        content,
        yes: () => true,
        no: () => false,
        defaultYes: false
    });
}

function chooseJsonFile() {
    return new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.className = "vtm20-importer-file-input";
        input.addEventListener("change", () => {
            const file = input.files?.[0] ?? null;
            input.remove();
            resolve(file);
        }, {once: true});
        input.addEventListener("cancel", () => {
            input.remove();
            resolve(null);
        }, {once: true});
        document.body.append(input);
        input.click();
    });
}

function normalizeName(value) {
    return String(value ?? "").trim().toLocaleLowerCase().replace(/\s+/gu, " ");
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
