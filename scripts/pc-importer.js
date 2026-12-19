import {SPHERE_KEYS, buildActorUpdate, buildItemSpecs, getPresetConfig, getRealmValues} from "./parser.js";
import {MODULE_ID, synchronizeItems} from "./importer.js";

const PC_MAPPINGS = {
    vampire: {
        getBio: (character, source) => ({
            clan: character.sheet.profile?.clan,
            sect: character.sheet.profile?.sect,
            sire: source["system.sire"],
            weakness: source["system.weakness"],
            generation: source["system.generation"]
        }),
        advantages: [
            {id: "willpower", prefix: "system.advantages.willpower", properties: ["permanent", "temporary"]},
            {id: "path", prefix: "system.advantages.path", properties: ["permanent"]},
            {id: "bloodpool", prefix: "system.advantages.bloodpool", properties: ["temporary", "perturn"]},
            {id: "conscience", prefix: "system.advantages.virtues.conscience", properties: ["permanent"]},
            {id: "selfcontrol", prefix: "system.advantages.virtues.selfcontrol", properties: ["permanent"]},
            {id: "courage", prefix: "system.advantages.virtues.courage", properties: ["permanent"]}
        ]
    },
    mage: {
        getBio: (character, source) => ({
            affiliation: character.sheet.profile?.affiliation,
            sect: character.sheet.profile?.sect,
            essence: source["system.essence"]
        }),
        advantages: [
            {id: "arete", prefix: "system.advantages.arete", properties: ["permanent"]},
            {id: "willpower", prefix: "system.advantages.willpower", properties: ["permanent", "temporary"]},
            {id: "quintessence", prefix: "system.quintessence", properties: ["temporary"]},
            {id: "paradox", prefix: "system.paradox", properties: ["temporary"]}
        ],
        ratedItems: (character, source) => ({
            type: "Sphere",
            label: "sphere",
            entries: SPHERE_KEYS.map((id) => [id, source[`system.spheres.${id}.value`]])
        })
    },
    changeling: {
        getBio: (character, source) => ({
            seeming: source["system.seeming"],
            kith: character.sheet.profile?.kith,
            antithesis: source["system.antithesis"],
            court: source["system.court"],
            birthrights: source["system.birthright1"],
            ravaging: source["system.threshold"],
            house: source["system.house"],
            seelie: source["system.legacyseelie"],
            unseelie: source["system.legacyunseelie"]
        }),
        advantages: [
            {id: "willpower", prefix: "system.advantages.willpower", properties: ["permanent", "temporary"]},
            {id: "glamour", prefix: "system.advantages.glamour", properties: ["permanent", "temporary"]},
            {id: "banality", prefix: "system.advantages.banality", properties: ["permanent", "temporary"]},
            {id: "nightmare", prefix: "system.advantages.nightmare", properties: ["temporary"]}
        ],
        ratedItems: (character) => ({
            type: "Realm",
            label: "realm",
            entries: Object.entries(getRealmValues(character))
        })
    }
};

function matchesTemplate(settings, template) {
    return settings?.splat === template.splat
        && template.eras.includes(settings.era)
        && (!template.variant || !settings.variant || settings.variant === template.variant);
}

// Use the system's installer: a Splat creates and configures more than its Item.
export async function ensureTemplate(actor, template, dependencies = {}) {
    if (matchesTemplate(actor.system?.settings, template)) return;

    const getTemplate = dependencies.getTemplate ?? (async () => {
        const byId = await fromUuid(template.uuid).catch(() => null);
        const byIdSettings = byId?.system?.settings;
        if (byId?.type === "Splat" && matchesTemplate({...byIdSettings, splat: byIdSettings?.id}, template)) return byId;
        const pack = game.packs.get("worldofdarkness.splats");
        const index = await pack?.getIndex();
        const entry = index?.find((item) => item.name === template.name);
        return entry ? pack.getDocument(entry._id) : null;
    });
    const splat = await getTemplate();
    if (!splat || splat.type !== "Splat") {
        throw new Error(`${template.name} template was not found in the worldofdarkness Templates compendium.`);
    }

    const installer = dependencies.installer ?? (await import(new URL("../../../systems/worldofdarkness/module/scripts/drop-helpers.js", import.meta.url).href)).default;
    await installer.OnDropItem(null, {uuid: splat.uuid}, actor);
    if (!matchesTemplate(actor.system?.settings, template)) {
        throw new Error(`${template.name} template installation was cancelled or failed.`);
    }
}

export async function importPCCharacter(actor, character, dependencies = {}) {
    const config = getPresetConfig(character);
    if (!config) {
        throw new Error(`Unsupported character preset: ${character?.sheet?.preset ?? "unknown"}.`);
    }

    const mapping = PC_MAPPINGS[config.kind];
    await ensureTemplate(actor, config.template, dependencies);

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
    for (const [key, value] of Object.entries(mapping.getBio(character, source))) {
        if (fields[key]) update[`system.bio.splatfields.${key}.value`] = typeof value === "number" ? value : String(value ?? "").trim();
    }
    if (config.kind === "vampire" && fields.generation && "mod" in fields.generation) {
        update["system.bio.splatfields.generation.mod"] = 0;
    }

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

    for (const {id, prefix, properties} of mapping.advantages) {
        const item = actor.items.find((entry) => entry.type === "Advantage" && entry.system.id === id);
        if (!item) throw new Error(`The installed template has no advantage: ${id}.`);
        const data = {_id: item.id};
        for (const property of properties) data[`system.${property}`] = source[`${prefix}.${property}`];
        if (id === "path") {
            const pathName = source["system.advantages.path.custom"];
            if (pathName) data["system.label"] = pathName;
            if (source["system.advantages.path.bearingtext"]) data["system.bearingtext"] = source["system.advantages.path.bearingtext"];
            if ("system.advantages.path.bearing" in source) data["system.bearing"] = source["system.advantages.path.bearing"];
        }
        itemUpdates.push(data);
    }

    if (mapping.ratedItems) {
        const {type, label, entries} = mapping.ratedItems(character, source);
        for (const [id, value] of entries) {
            const item = actor.items.find((entry) => entry.type === type && entry.system.id === id);
            if (!item) {
                if (value > 0) throw new Error(`The installed template has no ${label}: ${id}.`);
                continue;
            }
            itemUpdates.push({_id: item.id, "system.value": value});
        }
    }

    await actor.update(update);
    if (itemUpdates.length) await actor.updateEmbeddedDocuments("Item", itemUpdates);
    return synchronizeItems(actor, buildItemSpecs(character, {isPC: true}));
}

function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;").replace(/\r?\n/gu, "<br>");
}
