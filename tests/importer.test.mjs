import test from "node:test";
import assert from "node:assert/strict";
import {importCharacter} from "../scripts/importer.js";
import {parseCharacterExport} from "../scripts/parser.js";

function makeSimpleActor(type) {
    return {
        type,
        items: [],
        async update(data) { this.lastUpdate = data; },
        async createEmbeddedDocuments(_type, data) {
            for (const entry of data) {
                const item = {...entry, id: String(this.items.length + 1)};
                item.getFlag = (module, key) => item.flags?.[module]?.[key];
                this.items.push(item);
            }
        },
        async updateEmbeddedDocuments(_type, data) { this.updatedItems = data; },
        async deleteEmbeddedDocuments() { assert.fail("No imported items should be deleted"); }
    };
}

const character = parseCharacterExport({
    Version: "1",
    Charsheet: {
        preset: "vampire_v20",
        profile: {name: "Test Vampire", clan: "Custom clan", generation: "10"},
        attributes: {strength: 3},
        abilities: {alertness: 2},
        backgrounds: [{name: "Resources", value: 3}],
        disciplines: [{name: "Auspex", value: 2}]
    }
});

test("imports and reimports a Vampire without duplicating items", async () => {
    globalThis.game = {worldofdarkness: {}, i18n: {localize: (value) => value}};
    const actor = makeSimpleActor("Vampire");

    assert.deepEqual(await importCharacter(actor, character), {updated: 0, created: 2, removed: 0});
    assert.equal(actor.lastUpdate["system.attributes.strength.value"], 3);
    assert.equal(actor.lastUpdate["system.abilities.alertness.value"], 2);
    assert.equal(actor.lastUpdate["system.custom.clan"], "Custom clan");
    assert.deepEqual(actor.items.map((item) => item.type), ["Feature", "Power"]);
    assert.deepEqual(await importCharacter(actor, character), {updated: 2, created: 0, removed: 0});
});

test("imports vampire_da_v20 into Vampire with Dark Ages road and secondary abilities", async () => {
    globalThis.game = {worldofdarkness: {}, i18n: {localize: (value) => value}};
    const daCharacter = parseCharacterExport({
        Version: "0.7.0",
        Charsheet: {
            preset: "vampire_da_v20",
            profile: {name: "DA Vampire", clan: "Истинные Бруха", generation: "8-е"},
            attributes: {strength: 4},
            abilities: {melee: 4, ride: 3, hearthWisdom: 2, theology: 1, performance: 3},
            state: {roadValue: 5, roadName: "Дорога Крови", humanity: 0, auraName: "Cold", auraModifier: "-1"},
            disciplines: [{name: "Темпорис", value: 5}],
            arts: [{name: "Should be ignored", value: 3}]
        }
    });
    const actor = makeSimpleActor("Vampire");
    assert.deepEqual(await importCharacter(actor, daCharacter), {updated: 0, created: 4, removed: 0});
    assert.equal(actor.lastUpdate["system.settings.era"], "wod.era.darkages");
    assert.equal(actor.lastUpdate["system.advantages.path.permanent"], 5);
    assert.equal(actor.lastUpdate["system.advantages.path.custom"], "Дорога Крови");
    assert.equal(actor.lastUpdate["system.advantages.path.bearingtext"], "Cold");
    assert.equal(actor.lastUpdate["system.advantages.path.bearing"], -1);
    assert.equal(actor.lastUpdate["system.abilities.melee.value"], 4);
    assert.equal(actor.lastUpdate["system.abilities.ride.value"], undefined);
    assert.deepEqual(
        actor.items.map((item) => [item.type, item.name, item.system.type]),
        [
            ["Power", "Темпорис", "wod.types.discipline"],
            ["Trait", "Ride", "wod.types.skillsecondability"],
            ["Trait", "Hearth Wisdom", "wod.types.knowledgesecondability"],
            ["Trait", "Theology", "wod.types.knowledgesecondability"]
        ]
    );
});

test("imports mage_v20 into Mage ignoring cross-preset fields", async () => {
    globalThis.game = {worldofdarkness: {bio: {affiliation: {tradition: "wod.bio.mage.tradition"}}}, i18n: {localize: (value) => value}};
    const mage = parseCharacterExport({
        Version: "0.7.0",
        Charsheet: {
            preset: "mage_v20",
            profile: {name: "Test Mage", affiliation: "wod.bio.mage.tradition", sect: "Hermes", essence: "Dynamic", clan: "Brujah"},
            attributes: {intelligence: 4},
            abilities: {enigmas: 2, enigmas_mta: 0, performance: 3, ride: 4, cosmology: 3},
            state: {arete: 6, quintessence: 10, paradox: 4, willpowerRating: 7, willpowerPool: 5},
            spheres: {correspondence: 4, forces: 3, time: 2},
            disciplines: [{name: "Should be ignored", value: 5}],
            arts: [{name: "Should be ignored", value: 3}]
        }
    });
    const actor = makeSimpleActor("Mage");
    assert.deepEqual(await importCharacter(actor, mage), {updated: 0, created: 0, removed: 0});
    assert.equal(actor.lastUpdate["system.affiliation"], "wod.bio.mage.tradition");
    assert.equal(actor.lastUpdate["system.custom.sect"], "Hermes");
    assert.equal(actor.lastUpdate["system.essence"], "Dynamic");
    assert.equal(actor.lastUpdate["system.advantages.arete.permanent"], 6);
    assert.equal(actor.lastUpdate["system.quintessence.temporary"], 10);
    assert.equal(actor.lastUpdate["system.paradox.temporary"], 4);
    assert.equal(actor.lastUpdate["system.spheres.correspondence.value"], 4);
    assert.equal(actor.lastUpdate["system.abilities.enigmas.value"], 2);
    assert.equal(actor.lastUpdate["system.abilities.cosmology.value"], 3);
    assert.equal(actor.lastUpdate["system.abilities.performance.value"], undefined);
    assert.equal(actor.lastUpdate["system.abilities.ride.value"], undefined);
    assert.equal(actor.lastUpdate["system.clan"], undefined);
});

test("imports changeling_v20 into Changeling with arts, realms, and chimerical health", async () => {
    globalThis.game = {worldofdarkness: {bio: {kith: {general: {pooka: "wod.bio.changeling.pooka"}}}}, i18n: {localize: (value) => value}};
    const changeling = parseCharacterExport({
        Version: "0.7.0",
        Charsheet: {
            preset: "changeling_v20",
            profile: {name: "Test Fae", court: "Неблагой", seeming: "Юноша", kith: "Вольпертингер", house: "Гвидион", primaryLegacy: "Орхидея", secondaryLegacy: "Крестьянин"},
            attributes: {charisma: 5},
            abilities: {kenning: 3, awareness: 3, ride: 4},
            state: {glamourRating: 5, glamourPool: 4, banalityRating: 2, banalityPool: 1, nightmare: 3, birthrightsFrailties: "Flight", thresholds: "Joy"},
            healthChimerical: {bruised: 1, hurt: 2},
            arts: [{name: "Метаморфозы", value: 3}],
            realms: {actor: 2, fae: 1, nature: 3, prop: 2, scene: 5, time: 4},
            disciplines: [{name: "Should be ignored", value: 5}]
        }
    });
    const actor = makeSimpleActor("Changeling");
    assert.deepEqual(await importCharacter(actor, changeling), {updated: 0, created: 7, removed: 0});
    assert.equal(actor.lastUpdate["system.court"], "wod.bio.changeling.unseelie");
    assert.equal(actor.lastUpdate["system.seeming"], "wod.bio.changeling.wilder");
    assert.equal(actor.lastUpdate["system.kith"], "custom");
    assert.equal(actor.lastUpdate["system.custom.kith"], "Вольпертингер");
    assert.equal(actor.lastUpdate["system.house"], "Гвидион");
    assert.equal(actor.lastUpdate["system.advantages.glamour.permanent"], 5);
    assert.equal(actor.lastUpdate["system.advantages.glamour.temporary"], 4);
    assert.equal(actor.lastUpdate["system.advantages.banality.permanent"], 2);
    assert.equal(actor.lastUpdate["system.advantages.nightmare.temporary"], 3);
    assert.equal(actor.lastUpdate["system.health.damage.chimerical.bashing"], 1);
    assert.equal(actor.lastUpdate["system.health.damage.chimerical.lethal"], 1);
    assert.equal(actor.lastUpdate["system.abilities.kenning.value"], 3);
    assert.equal(actor.lastUpdate["system.abilities.awareness.value"], undefined);
    assert.equal(actor.items[0].type, "Power");
    assert.equal(actor.items[0].system.type, "wod.types.art");
    assert.deepEqual(actor.items.slice(1).map((item) => item.system.label), [
        "wod.realms.actor", "wod.realms.fae", "wod.realms.nature",
        "wod.realms.prop", "wod.realms.scene", "wod.realms.time"
    ]);
});

test("rejects mismatched preset on simple actor", async () => {
    const actor = makeSimpleActor("Mage");
    await assert.rejects(importCharacter(actor, character), /requires a Vampire or PC actor, got Mage/);
});
