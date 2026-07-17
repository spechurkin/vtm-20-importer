const ABILITY_ALIASES = {
    crafts: "craft",
    martialArts: "martialarts"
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

    if (sheet.preset !== "vampire_v20") {
        throw new Error(`Unsupported character preset: ${sheet.preset ?? "unknown"}.`);
    }

    if (!sheet.profile || !sheet.attributes || !sheet.abilities) {
        throw new Error("The vampire_v20 character data is incomplete.");
    }

    return {
        version: String(data.Version ?? ""),
        sheet
    };
}

export function getCharacterName(character) {
    return cleanText(character?.sheet?.profile?.name) || "Unnamed vampire";
}

export function buildActorUpdate(character) {
    const sheet = character.sheet;
    const profile = sheet.profile ?? {};
    const state = sheet.state ?? {};
    const virtues = sheet.virtues ?? {};
    const update = {
        name: getCharacterName(character),
        "system.name": getCharacterName(character),
        "system.player": cleanText(profile.player),
        "system.nature": cleanText(profile.nature),
        "system.demeanor": cleanText(profile.demeanor),
        "system.concept": cleanText(profile.concept),
        "system.sire": cleanText(profile.sire),
        "system.weakness": cleanText(state.weakness),
        "system.generation": clampNumber(parseFirstNumber(profile.generation), 4, 15, 13),
        "system.generationmod": 0,
        "system.appearance": textToHtml(sheet.appearanceDescription),
        "system.background": textToHtml(sheet.charHistory),
        "system.notes": buildNotesHtml(sheet),
        "system.gear": cleanText(sheet.possessions),
        "system.settings.isupdated": false,
        "system.advantages.willpower.permanent": clampNumber(state.willpowerRating, 0, 10),
        "system.advantages.willpower.temporary": clampNumber(state.willpowerPool, 0, 10),
        "system.advantages.path.permanent": clampNumber(state.humanity, 0, 10),
        "system.advantages.path.value": clampNumber(state.humanity, 0, 10),
        "system.advantages.bloodpool.temporary": clampNumber(state.bloodpool, 0, 50),
        "system.advantages.bloodpool.perturn": clampNumber(state.bloodPerTurn, 0, 20),
        "system.advantages.virtues.conscience.permanent": clampNumber(virtues.conscience, 0, 5),
        "system.advantages.virtues.selfcontrol.permanent": clampNumber(virtues.self_control, 0, 5),
        "system.advantages.virtues.courage.permanent": clampNumber(virtues.courage, 0, 5)
    };

    const pathName = cleanText(state.pathName);
    if (pathName) {
        update["system.advantages.path.label"] = "custom";
        update["system.advantages.path.custom"] = pathName;
    }

    for (const [key, rawValue] of Object.entries(sheet.attributes ?? {})) {
        update[`system.attributes.${key}.value`] = clampNumber(rawValue, 0, 10);
    }

    for (const [sourceKey, rawValue] of Object.entries(sheet.abilities ?? {})) {
        const key = ABILITY_ALIASES[sourceKey] ?? sourceKey;
        if (!VAMPIRE_ABILITY_KEYS.has(key)) continue;
        const value = clampNumber(rawValue, 0, 10);
        update[`system.abilities.${key}.value`] = value;
        if (value > 0) update[`system.abilities.${key}.isvisible`] = true;
    }

    const damage = countHealthDamage(sheet.health);
    update["system.health.damage.bashing"] = damage.bashing;
    update["system.health.damage.lethal"] = damage.lethal;
    update["system.health.damage.aggravated"] = damage.aggravated;

    return update;
}

export function buildItemSpecs(character) {
    const sheet = character.sheet;
    const specs = [];
    const disciplineMax = getDisciplineMax(parseFirstNumber(sheet.profile?.generation));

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

    const extension = sheet.abilitiesExtension ?? {};
    for (const group of SECONDARY_ABILITY_GROUPS) {
        for (let index = 1; index <= 2; index += 1) {
            const name = cleanText(extension[`${group.namePrefix}${index}`]);
            if (!name) continue;
            specs.push({
                sourceKey: makeSourceKey(group.type, name),
                name,
                type: "Trait",
                system: {
                    type: group.type,
                    value: clampNumber(extension[`${group.valuePrefix}${index}`], 0, 10),
                    max: 5,
                    isvisible: true
                }
            });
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
                description: "Imported from vampire_v20 JSON"
            }
        });
    }

    return specs;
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

function buildNotesHtml(sheet) {
    const profile = sheet.profile ?? {};
    const sections = [];
    const identity = [
        ["Player", profile.player],
        ["Chronicle", profile.chronicle],
        ["Age", profile.age],
        ["Sex", profile.sex]
    ].filter(([, value]) => cleanText(value));

    if (identity.length > 0) {
        const rows = identity.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(cleanText(value))}`);
        sections.push(`<p>${rows.join("<br>")}</p>`);
    }

    addTextSection(sections, "Notes", sheet.notes);
    addTextSection(sections, "Goals", sheet.goals);
    addTextSection(sections, "Allies and contacts", sheet.alliesAndContacts);
    addCollectionSection(sections, "Discipline paths", sheet.disciplinePaths);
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
