import {buildActorUpdate, buildItemSpecs} from "./parser.js";
import {MODULE_ID, synchronizeItems} from "./importer.js";

const TEMPLATE_UUID = "Compendium.worldofdarkness.splats.Item.DzvMAiNxSLTy1pcH";

// Use the system's installer: a Splat creates and configures more than its Item.
export async function ensureVampireTemplate(actor, dependencies = {}) {
    const settings = actor.system?.settings;
    if (settings?.splat === "vampire" && ["modern", "wod.era.modern"].includes(settings.era)) return;

    const getTemplate = dependencies.getTemplate ?? (async () => {
        const byId = await fromUuid(TEMPLATE_UUID).catch(() => null);
        if (byId?.type === "Splat" && byId.system?.settings?.id === "vampire" && ["modern", "wod.era.modern"].includes(byId.system.settings.era)) return byId;
        const pack = game.packs.get("worldofdarkness.splats");
        const index = await pack?.getIndex();
        const entry = index?.find((item) => item.name === "Vampire [modern]");
        return entry ? pack.getDocument(entry._id) : null;
    });
    const template = await getTemplate();
    if (!template || template.type !== "Splat") throw new Error("Vampire [modern] template was not found in the worldofdarkness Templates compendium.");

    const installer = dependencies.installer ?? (await import(new URL("../../../systems/worldofdarkness/module/scripts/drop-helpers.js", import.meta.url).href)).default;
    await installer.OnDropItem(null, {uuid: template.uuid}, actor);
    if (actor.system?.settings?.splat !== "vampire" || !["modern", "wod.era.modern"].includes(actor.system?.settings?.era)) {
        throw new Error("Vampire [modern] template installation was cancelled or failed.");
    }
}

export async function importPCCharacter(actor, character, dependencies = {}) {
    await ensureVampireTemplate(actor, dependencies);
    const source = buildActorUpdate(character);
    const update = {name: source.name};
    for (const key of ["name", "nature", "demeanor", "concept", "appearance", "background", "notes"]) {
        update[`system.bio.${key}`] = source[`system.${key}`];
    }
    update["system.gear.notes"] = source["system.gear"] ? `<p>${escapeHtml(source["system.gear"])}</p>` : "";
    for (const [key, value] of Object.entries(source)) {
        if (key.startsWith("system.attributes.") || key.startsWith("system.health.damage.")) update[key] = value;
    }
    const fields = actor.system.bio?.splatfields ?? {};
    const bio = {
        clan: character.sheet.profile?.clan,
        sect: character.sheet.profile?.sect,
        sire: source["system.sire"],
        weakness: source["system.weakness"],
        generation: source["system.generation"]
    };
    for (const [key, value] of Object.entries(bio)) {
        if (fields[key]) update[`system.bio.splatfields.${key}.value`] = typeof value === "number" ? value : String(value ?? "").trim();
    }
    if (fields.generation && "mod" in fields.generation) update["system.bio.splatfields.generation.mod"] = 0;
    update[`flags.${MODULE_ID}.sourceVersion`] = character.version;
    update[`flags.${MODULE_ID}.preset`] = character.sheet.preset;
    update[`flags.${MODULE_ID}.lastImportedAt`] = new Date().toISOString();

    const itemUpdates = [];
    for (const [key, value] of Object.entries(source)) {
        const match = key.match(/^system\.abilities\.([^.]+)\.value$/u);
        if (!match) continue;
        const item = actor.items.find((entry) => entry.type === "Ability" && entry.system.id === match[1]);
        if (!item) {
            if (value > 0) throw new Error(`The installed template has no ability: ${match[1]}.`);
            continue;
        }
        itemUpdates.push({_id: item.id, "system.value": value, ...(value > 0 ? {"system.settings.isvisible": true} : {})});
    }
    const advantagePaths = {
        willpower: ["permanent", "temporary"],
        path: ["permanent"],
        bloodpool: ["temporary", "perturn"],
        conscience: ["permanent"],
        selfcontrol: ["permanent"],
        courage: ["permanent"]
    };
    for (const [id, properties] of Object.entries(advantagePaths)) {
        const item = actor.items.find((entry) => entry.type === "Advantage" && entry.system.id === id);
        if (!item) throw new Error(`The installed template has no advantage: ${id}.`);
        const prefix = ["conscience", "selfcontrol", "courage"].includes(id) ? `system.advantages.virtues.${id}` : `system.advantages.${id}`;
        const data = {_id: item.id};
        for (const property of properties) data[`system.${property}`] = source[`${prefix}.${property}`];
        const pathName = String(character.sheet.state?.pathName ?? "").trim();
        if (id === "path" && pathName) data["system.label"] = pathName;
        itemUpdates.push(data);
    }
    await actor.update(update);
    if (itemUpdates.length) await actor.updateEmbeddedDocuments("Item", itemUpdates);
    return synchronizeItems(actor, buildItemSpecs(character));
}

function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;").replace(/\r?\n/gu, "<br>");
}
