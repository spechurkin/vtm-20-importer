const ABILITY_ALIASES = {
    crafts: "craft",
    martialArts: "martialarts",
    hearthWisdom: "hearthwisdom",
    enigmas_mta: "enigmas"
};

const VAMPIRE_ABILITY_KEYS = new Set([
    "academics", "alertness", "animalken", "art", "athletics", "awareness",
    "brawl", "bureaucracy", "computer", "cosmology", "craft", "demolitions",
    "dodge", "drive", "empathy", "enigmas", "esoterica", "etiquette",
    "expression", "finance", "firearms", "gremayre", "intimidation",
    "intuition", "investigation", "kenning", "larceny", "law", "leadership",
    "linguistics", "martialarts", "medicine", "meditation", "melee", "occult",
    "performance", "persuasion", "politics", "primalurge", "religion",
    "research", "rituals", "science", "security", "stealth", "streetwise",
    "subterfuge", "survival", "technology"
]);

// Extra Dark Ages abilities exist as Ability items on PC [dark ages] but not in Actor template.json.
const DARK_AGES_SECONDARY_ABILITIES = {
    legerdemain: {name: "Legerdemain", type: "wod.types.talentsecondability"},
    ride: {name: "Ride", type: "wod.types.skillsecondability"},
    archery: {name: "Archery", type: "wod.types.skillsecondability"},
    commerce: {name: "Commerce", type: "wod.types.skillsecondability"},
    hearthwisdom: {name: "Hearth Wisdom", type: "wod.types.knowledgesecondability"},
    theology: {name: "Theology", type: "wod.types.knowledgesecondability"},
    seneschal: {name: "Seneschal", type: "wod.types.knowledgesecondability"}
};

const VAMPIRE_DA_ABILITY_KEYS = new Set([
    "alertness", "athletics", "awareness", "brawl", "empathy", "expression",
    "intimidation", "leadership", "subterfuge", "animalken", "craft",
    "etiquette", "melee", "performance", "stealth", "survival", "academics",
    "investigation", "law", "medicine", "occult", "politics", "enigmas",
    ...Object.keys(DARK_AGES_SECONDARY_ABILITIES)
]);

const MAGE_ABILITY_KEYS = new Set([
    "alertness", "art", "athletics", "awareness", "brawl", "empathy",
    "expression", "intimidation", "leadership", "streetwise", "subterfuge",
    "craft", "etiquette", "firearms", "martialarts", "meditation", "melee",
    "research", "stealth", "survival", "technology", "drive", "academics",
    "computer", "cosmology", "enigmas", "esoterica", "investigation", "law",
    "medicine", "occult", "politics", "science"
]);

const CHANGELING_ABILITY_KEYS = new Set([
    "alertness", "athletics", "brawl", "empathy", "intimidation", "kenning",
    "leadership", "streetwise", "subterfuge", "animalken", "craft", "drive",
    "etiquette", "larceny", "melee", "performance", "stealth", "survival",
    "academics", "computer", "enigmas", "gremayre", "investigation", "law",
    "medicine", "politics", "science", "technology", "firearms", "expression"
]);

export const SPHERE_KEYS = [
    "correspondence", "entropy", "forces", "life", "matter",
    "mind", "prime", "spirit", "time"
];

export const REALM_KEYS = [
    "actor", "fae", "nature", "prop", "scene", "time"
];

const COURT_CHOICES = {
    "wod.bio.changeling.seelie": ["seelie", "благой"],
    "wod.bio.changeling.unseelie": ["unseelie", "неблагой"]
};

const SEEMING_CHOICES = {
    "wod.bio.changeling.childling": ["childling", "дитя"],
    "wod.bio.changeling.wilder": ["wilder", "юноша", "дикий"],
    "wod.bio.changeling.grump": ["grump", "старец", "ворчун", "старший"]
};

export const PRESETS = {
    vampire_v20: {
        kind: "vampire",
        actorType: "Vampire",
        fallbackName: "Unnamed vampire",
        abilities: VAMPIRE_ABILITY_KEYS,
        template: {
            uuid: "Compendium.worldofdarkness.splats.Item.DzvMAiNxSLTy1pcH",
            name: "Vampire [modern]",
            splat: "vampire",
            eras: ["modern", "wod.era.modern"],
            variant: "general"
        }
    },
    vampire_da_v20: {
        kind: "vampire",
        actorType: "Vampire",
        fallbackName: "Unnamed vampire",
        era: "wod.era.darkages",
        useRoad: true,
        abilities: VAMPIRE_DA_ABILITY_KEYS,
        secondaryAbilities: DARK_AGES_SECONDARY_ABILITIES,
        template: {
            uuid: "Compendium.worldofdarkness.splats.Item.FLiKCjmYj8nrLAKs",
            name: "Vampire [dark ages]",
            splat: "vampire",
            eras: ["darkages", "wod.era.darkages"],
            variant: "general"
        }
    },
    mage_v20: {
        kind: "mage",
        actorType: "Mage",
        fallbackName: "Unnamed mage",
        abilities: MAGE_ABILITY_KEYS,
        template: {
            uuid: "Compendium.worldofdarkness.splats.Item.wDkSXq0D3pPzKUhA",
            name: "Mage [modern]",
            splat: "mage",
            eras: ["modern", "wod.era.modern"],
            variant: "general"
        }
    },
    changeling_v20: {
        kind: "changeling",
        actorType: "Changeling",
        fallbackName: "Unnamed changeling",
        abilities: CHANGELING_ABILITY_KEYS,
        template: {
            uuid: "Compendium.worldofdarkness.splats.Item.wGlOJcpYocWAbkvB",
            name: "Changeling [modern]",
            splat: "changeling",
            eras: ["modern", "wod.era.modern"],
            variant: "general"
        }
    }
};

export const SIMPLE_ACTOR_TYPES = [...new Set(Object.values(PRESETS).map((preset) => preset.actorType))];

export function getPresetConfig(character) {
    const preset = typeof character === "string" ? character : character?.sheet?.preset;
    return PRESETS[preset] ?? null;
}

const SECONDARY_ABILITY_GROUPS = [
    {
        namePrefix: "talentName",
        valuePrefix: "talentValue",
        type: "wod.types.talentsecondability"
    },
    {
        namePrefix: "skillName",
        valuePrefix: "skillValue",
        type: "wod.types.skillsecondability"
    },
    {
        namePrefix: "knowledgeName",
        valuePrefix: "knowledgeValue",
        type: "wod.types.knowledgesecondability"
    }
];

const HEALTH_LEVELS = [
    "bruised",
    "hurt",
    "injured",
    "wounded",
    "mauled",
    "crippled",
    "incapacitated"
];

export function parseCharacterExport(raw) {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    const sheet = data?.Charsheet;

    if (!sheet || typeof sheet !== "object") {
        throw new Error("The JSON does not contain a Charsheet object.");
    }

    const config = PRESETS[sheet.preset];
    if (!config) {
        throw new Error(`Unsupported character preset: ${sheet.preset ?? "unknown"}.`);
    }

    if (!sheet.profile || !sheet.attributes || !sheet.abilities) {
        throw new Error(`The ${sheet.preset} character data is incomplete.`);
    }

    return {
        version: String(data.Version ?? ""),
        sheet
    };
}

export function getCharacterName(character) {
    const config = getPresetConfig(character);
    return cleanText(character?.sheet?.profile?.name) || config?.fallbackName || "Unnamed character";
}

export function buildActorUpdate(character) {
    const sheet = character.sheet;
    const config = getPresetConfig(character);
    const profile = sheet.profile ?? {};
    const state = sheet.state ?? {};
    const update = {
        name: getCharacterName(character),
        "system.name": getCharacterName(character),
        "system.player": cleanText(profile.player),
        "system.nature": cleanText(profile.nature),
        "system.demeanor": cleanText(profile.demeanor),
        "system.concept": cleanText(profile.concept),
        "system.appearance": textToHtml(sheet.appearanceDescription),
        "system.background": textToHtml(sheet.charHistory),
        "system.notes": buildNotesHtml(sheet, config),
        "system.gear": cleanText(sheet.possessions),
        "system.settings.isupdated": false,
        "system.advantages.willpower.permanent": clampNumber(state.willpowerRating, 0, 10),
        "system.advantages.willpower.temporary": clampNumber(state.willpowerPool, 0, 10)
    };

    if (config.era) {
        update["system.settings.era"] = config.era;
    }

    if (config.kind === "vampire") {
        applyVampireUpdate(update, sheet, config);
    } else if (config.kind === "mage") {
        applyMageUpdate(update, sheet);
    } else if (config.kind === "changeling") {
        applyChangelingUpdate(update, sheet);
    }

    for (const [key, rawValue] of Object.entries(sheet.attributes ?? {})) {
        update[`system.attributes.${key}.value`] = clampNumber(rawValue, 0, 10);
    }

    const abilities = new Map();
    for (const [sourceKey, rawValue] of Object.entries(sheet.abilities ?? {})) {
        const key = ABILITY_ALIASES[sourceKey] ?? sourceKey;
        if (!config.abilities.has(key)) continue;
        const value = clampNumber(rawValue, 0, 10);
        // Keep the highest value when an alias collides (e.g. enigmas and enigmas_mta).
        abilities.set(key, Math.max(abilities.get(key) ?? 0, value));
    }
    for (const [key, value] of abilities) {
        update[`system.abilities.${key}.value`] = value;
        if (value > 0) update[`system.abilities.${key}.isvisible`] = true;
    }

    const damage = countHealthDamage(sheet.health);
    update["system.health.damage.bashing"] = damage.bashing;
    update["system.health.damage.lethal"] = damage.lethal;
    update["system.health.damage.aggravated"] = damage.aggravated;

    return update;
}

function applyVampireUpdate(update, sheet, config) {
    const profile = sheet.profile ?? {};
    const state = sheet.state ?? {};
    const virtues = sheet.virtues ?? {};
    const roadName = cleanText(state.roadName);
    const legacyPathName = cleanText(state.pathName);
    const useRoad = config.useRoad && (Number(state.roadValue) > 0 || (roadName && !legacyPathName));
    const pathValue = clampNumber(useRoad ? state.roadValue : state.humanity, 0, 10);
    const pathName = useRoad ? roadName : legacyPathName;
    const bearingName = cleanText(config.useRoad ? (state.auraName || state.bearingName) : state.bearingName);
    const bearingRaw = config.useRoad ? (state.auraModifier || state.bearingModifier) : state.bearingModifier;

    update["system.sire"] = cleanText(profile.sire);
    update["system.weakness"] = cleanText(state.weakness);
    update["system.generation"] = clampNumber(parseFirstNumber(profile.generation), 4, 15, 13);
    update["system.generationmod"] = 0;
    update["system.advantages.path.permanent"] = pathValue;
    update["system.advantages.path.value"] = pathValue;
    update["system.advantages.bloodpool.temporary"] = clampNumber(state.bloodpool, 0, 50);
    update["system.advantages.bloodpool.perturn"] = clampNumber(state.bloodPerTurn, 0, 20);
    update["system.advantages.virtues.conscience.permanent"] = clampNumber(virtues.conscience, 0, 5);
    update["system.advantages.virtues.selfcontrol.permanent"] = clampNumber(virtues.self_control, 0, 5);
    update["system.advantages.virtues.courage.permanent"] = clampNumber(virtues.courage, 0, 5);

    if (pathName) {
        update["system.advantages.path.label"] = "custom";
        update["system.advantages.path.custom"] = pathName;
    }
    if (bearingName) {
        update["system.advantages.path.bearingtext"] = bearingName;
    }
    if (cleanText(bearingRaw)) {
        update["system.advantages.path.bearing"] = clampNumber(parseSignedNumber(bearingRaw), -5, 5, 0);
    }
}

function applyMageUpdate(update, sheet) {
    const profile = sheet.profile ?? {};
    const state = sheet.state ?? {};

    update["system.essence"] = cleanText(profile.essence);
    update["system.advantages.arete.permanent"] = clampNumber(state.arete, 0, 10);
    update["system.quintessence.temporary"] = clampNumber(state.quintessence, 0, 20);
    update["system.paradox.temporary"] = clampNumber(state.paradox, 0, 20);

    for (const key of SPHERE_KEYS) {
        update[`system.spheres.${key}.value`] = clampNumber(sheet.spheres?.[key], 0, 10);
    }
}

function applyChangelingUpdate(update, sheet) {
    const profile = sheet.profile ?? {};
    const state = sheet.state ?? {};

    update["system.court"] = resolveChangelingChoice(profile.court, COURT_CHOICES);
    update["system.seeming"] = resolveChangelingChoice(profile.seeming, SEEMING_CHOICES);
    update["system.house"] = cleanText(profile.house);
    update["system.legacyseelie"] = textToHtml(profile.primaryLegacy);
    update["system.legacyunseelie"] = textToHtml(profile.secondaryLegacy);
    update["system.antithesis"] = cleanText(state.antithesis);
    update["system.threshold"] = textToHtml(state.thresholds);
    update["system.birthright1"] = textToHtml(state.birthrightsFrailties);
    update["system.advantages.glamour.permanent"] = clampNumber(state.glamourRating, 0, 10);
    update["system.advantages.glamour.temporary"] = clampNumber(state.glamourPool, 0, 10);
    update["system.advantages.banality.permanent"] = clampNumber(state.banalityRating, 0, 10);
    update["system.advantages.banality.temporary"] = clampNumber(state.banalityPool, 0, 10);
    update["system.advantages.nightmare.temporary"] = clampNumber(state.nightmare, 0, 10);

    const chimerical = countHealthDamage(sheet.healthChimerical);
    update["system.health.damage.chimerical.bashing"] = chimerical.bashing;
    update["system.health.damage.chimerical.lethal"] = chimerical.lethal;
    update["system.health.damage.chimerical.aggravated"] = chimerical.aggravated;
}

export function buildItemSpecs(character, options = {}) {
    const sheet = character.sheet;
    const config = getPresetConfig(character);
    const isPC = Boolean(options.isPC);
    const specs = [];

    for (const entry of sheet.backgrounds ?? []) {
        const name = cleanText(entry?.name);
        if (!name) continue;
        specs.push(featureSpec("background", name, entry.value));
    }

    for (const entry of sheet.merits ?? []) {
        const parsed = parseRatedName(entry);
        if (parsed.name) specs.push(featureSpec("merit", parsed.name, parsed.value));
    }

    for (const entry of sheet.flaws ?? []) {
        const parsed = parseRatedName(entry);
        if (parsed.name) specs.push(featureSpec("flaw", parsed.name, parsed.value));
    }

    if (config.kind === "vampire") {
        const disciplineMax = getDisciplineMax(parseFirstNumber(sheet.profile?.generation));
        for (const entry of sheet.disciplines ?? []) {
            const name = cleanText(entry?.name);
            if (!name) continue;
            specs.push({
                sourceKey: makeSourceKey("discipline", name),
                name,
                type: "Power",
                system: {
                    game: "vampire",
                    type: "wod.types.discipline",
                    value: clampNumber(entry.value, 0, 10),
                    max: disciplineMax,
                    level: 0
                }
            });
        }

        for (const entry of sheet.rituals ?? []) {
            const parsed = typeof entry === "string" ? parseRatedName(entry) : {
                name: cleanText(entry?.name),
                value: clampNumber(entry?.value ?? entry?.level, 0, 10)
            };
            if (!parsed.name) continue;
            specs.push({
                sourceKey: makeSourceKey("ritual", parsed.name),
                name: parsed.name,
                type: "Power",
                system: {
                    game: "vampire",
                    type: "wod.types.ritual",
                    level: parsed.value
                }
            });
        }

        if (!isPC && config.secondaryAbilities) {
            for (const [key, meta] of Object.entries(config.secondaryAbilities)) {
                const value = getAbilityValue(sheet.abilities, key);
                if (value <= 0) continue;
                specs.push(secondaryAbilitySpec(meta.type, meta.name, value));
            }
        }
    }

    if (config.kind === "changeling") {
        for (const entry of sheet.arts ?? []) {
            const name = cleanText(entry?.name);
            if (!name) continue;
            specs.push({
                sourceKey: makeSourceKey("art", name),
                name,
                type: "Power",
                system: {
                    game: "changeling",
                    type: "wod.types.art",
                    value: clampNumber(entry.value, 0, 10),
                    max: 5,
                    level: 0
                }
            });
        }

        if (!isPC && sheet.realms) {
            for (const key of REALM_KEYS) {
                specs.push({
                    sourceKey: makeSourceKey("realm", key),
                    name: key.charAt(0).toUpperCase() + key.slice(1),
                    type: "Trait",
                    system: {
                        type: "wod.types.realms",
                        label: `wod.realms.${key}`,
                        value: clampNumber(sheet.realms?.[key], 0, 10),
                        max: 5
                    }
                });
            }
        }
    }

    const extension = sheet.abilitiesExtension ?? {};
    for (const group of SECONDARY_ABILITY_GROUPS) {
        for (let index = 1; index <= 2; index += 1) {
            const name = cleanText(extension[`${group.namePrefix}${index}`]);
            if (!name) continue;
            specs.push(secondaryAbilitySpec(group.type, name, extension[`${group.valuePrefix}${index}`]));
        }
    }

    const experience = clampNumber(sheet.state?.experience, 0, Number.MAX_SAFE_INTEGER);
    if (experience > 0) {
        specs.push({
            sourceKey: "experience:available",
            name: "Imported experience",
            type: "Experience",
            system: {
                amount: experience,
                type: "wod.types.expgained",
                description: `Imported from ${sheet.preset} JSON`
            }
        });
    }

    return specs;
}

export function getRealmValues(character) {
    const realms = {};
    for (const key of REALM_KEYS) {
        realms[key] = clampNumber(character?.sheet?.realms?.[key], 0, 10);
    }
    return realms;
}

function getAbilityValue(abilities, targetKey) {
    let value = 0;
    for (const [sourceKey, rawValue] of Object.entries(abilities ?? {})) {
        if ((ABILITY_ALIASES[sourceKey] ?? sourceKey) !== targetKey) continue;
        value = Math.max(value, clampNumber(rawValue, 0, 10));
    }
    return value;
}

function secondaryAbilitySpec(type, name, value) {
    return {
        sourceKey: makeSourceKey(type, name),
        name,
        type: "Trait",
        system: {
            type,
            value: clampNumber(value, 0, 10),
            max: 5,
            isvisible: true
        }
    };
}

function resolveChangelingChoice(rawValue, choices) {
    const normalized = normalizeName(rawValue);
    if (!normalized) return "";
    for (const [key, aliases] of Object.entries(choices)) {
        const localized = globalThis.game?.i18n?.localize?.(key);
        if (
            normalizeName(key) === normalized ||
            (localized && normalizeName(localized) === normalized) ||
            aliases.some((alias) => normalizeName(alias) === normalized)
        ) {
            return key;
        }
    }
    return "";
}

export function parseRatedName(value) {
    const text = cleanText(value);
    const match = text.match(/\s*\((\d+)\s*(?:пункт(?:а|ов)?|point(?:s)?|pts?)\)\s*$/iu);
    if (!match) return {name: text, value: 0};
    return {
        name: text.slice(0, match.index).trim(),
        value: clampNumber(match[1], 0, 10)
    };
}

export function countHealthDamage(health = {}) {
    const result = {bashing: 0, lethal: 0, aggravated: 0};
    for (const level of HEALTH_LEVELS) {
        const value = health?.[level];
        const normalized = typeof value === "string" ? value.trim().toLowerCase() : value;
        if (normalized === 1 || normalized === "1" || normalized === "bashing") result.bashing += 1;
        if (normalized === 2 || normalized === "2" || normalized === "lethal") result.lethal += 1;
        if (normalized === 3 || normalized === "3" || normalized === "aggravated") result.aggravated += 1;
    }
    return result;
}

function featureSpec(category, name, value) {
    return {
        sourceKey: makeSourceKey(category, name),
        name,
        type: "Feature",
        system: {
            type: `wod.types.${category}`,
            level: clampNumber(value, 0, 10)
        }
    };
}

function makeSourceKey(category, name) {
    return `${category}:${normalizeName(name)}`;
}

function normalizeName(value) {
    return cleanText(value).toLocaleLowerCase().replace(/\s+/gu, " ");
}

function parseFirstNumber(value) {
    const match = String(value ?? "").match(/\d+/u);
    return match ? Number(match[0]) : undefined;
}

function parseSignedNumber(value) {
    const match = String(value ?? "").replace("−", "-").match(/[+-]?\d+/u);
    return match ? Number(match[0]) : undefined;
}

function getDisciplineMax(generation) {
    if (generation === 15) return 3;
    if (generation === 14) return 4;
    if (generation === 7) return 6;
    if (generation === 6) return 7;
    if (generation === 5) return 8;
    if (generation === 4) return 9;
    return 5;
}

function clampNumber(value, min, max, fallback = 0) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.trunc(number)));
}

function cleanText(value) {
    return String(value ?? "").trim();
}

function textToHtml(value) {
    const text = cleanText(value);
    if (!text) return "";
    return `<p>${escapeHtml(text).replace(/\r?\n/gu, "<br>")}</p>`;
}

function buildNotesHtml(sheet, config) {
    const profile = sheet.profile ?? {};
    const sections = [];
    const identity = [
        ["Player", profile.player],
        ["Chronicle", profile.chronicle],
        ["Age", profile.age],
        ["Sex", profile.sex],
        ...(config?.kind === "changeling" ? [["Motley", profile.motley]] : [])
    ].filter(([, value]) => cleanText(value));

    if (identity.length > 0) {
        const rows = identity.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(cleanText(value))}`);
        sections.push(`<p>${rows.join("<br>")}</p>`);
    }

    addTextSection(sections, "Notes", sheet.notes);
    addTextSection(sections, "Goals", sheet.goals);
    addTextSection(sections, "Allies and contacts", sheet.alliesAndContacts);
    if (config?.kind === "vampire") {
        addCollectionSection(sections, "Discipline paths", sheet.disciplinePaths);
    }
    addCollectionSection(sections, "Other traits", sheet.otherTraits);
    addCollectionSection(sections, "Numina and other traits", sheet.numinaAndOtherTraits);
    return sections.join("\n");
}

function addTextSection(sections, title, value) {
    const text = cleanText(value);
    if (!text) return;
    sections.push(`<h2>${title}</h2><p>${escapeHtml(text).replace(/\r?\n/gu, "<br>")}</p>`);
}

function addCollectionSection(sections, title, values) {
    if (!Array.isArray(values) || values.length === 0) return;
    const rows = values.map((entry) => {
        if (typeof entry === "string") return cleanText(entry);
        const name = cleanText(entry?.name);
        const value = entry?.value ?? entry?.level;
        return value === undefined ? name : `${name}: ${value}`;
    }).filter(Boolean);
    if (rows.length === 0) return;
    sections.push(`<h2>${title}</h2><p>${rows.map(escapeHtml).join("<br>")}</p>`);
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
