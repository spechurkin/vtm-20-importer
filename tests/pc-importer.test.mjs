import test from "node:test";
import assert from "node:assert/strict";
import {importPCCharacter} from "../scripts/pc-importer.js";
import {parseCharacterExport} from "../scripts/parser.js";

const character = parseCharacterExport({Version: "1", Charsheet: {
    preset: "vampire_v20",
    profile: {name: "Test", clan: "Brujah", generation: "10"},
    attributes: {strength: 3}, abilities: {alertness: 2},
    state: {willpowerRating: 5, willpowerPool: 3, humanity: 6, bloodpool: 4},
    virtues: {conscience: 2, self_control: 3, courage: 4},
    disciplines: [{name: "Celerity", value: 2}]
}});

function makeActor({advantages = ["willpower", "path", "bloodpool", "conscience", "selfcontrol", "courage"], abilities = ["alertness"], spheres = [], realms = [], splatfields = {clan: {}, generation: {mod: 0}}} = {}) {
    const items = [
        ...advantages.map((id) => ({id, type: "Advantage", system: {id}, getFlag: () => undefined})),
        ...abilities.map((id) => ({id, type: "Ability", system: {id}, getFlag: () => undefined})),
        ...spheres.map((id) => ({id: `sphere-${id}`, type: "Sphere", system: {id}, getFlag: () => undefined})),
        ...realms.map((id) => ({id: `realm-${id}`, type: "Realm", system: {id}, getFlag: () => undefined}))
    ];
    return {
        type: "PC", system: {settings: {}, bio: {splatfields}}, items,
        async update(data) { this.lastUpdate = data; },
        async updateEmbeddedDocuments(_type, data) { this.lastItemUpdates = data; },
        async createEmbeddedDocuments(_type, data) {
            for (const entry of data) {
                const item = {...entry, id: `created-${this.items.length}`};
                item.getFlag = (module, key) => item.flags?.[module]?.[key];
                this.items.push(item);
            }
        },
        async deleteEmbeddedDocuments() { assert.fail("No item should be removed"); }
    };
}

test("installs Vampire [modern], maps PC data and reuses the template", async () => {
    const actor = makeActor();
    let installations = 0;
    const dependencies = {
        getTemplate: async () => ({type: "Splat", uuid: "Compendium.example.Item.vampire"}),
        installer: {async OnDropItem(_event, data, target) {
            assert.equal(data.uuid, "Compendium.example.Item.vampire");
            installations++;
            target.system.settings = {splat: "vampire", era: "modern"};
        }}
    };
    assert.deepEqual(await importPCCharacter(actor, character, dependencies), {updated: 0, created: 1, removed: 0});
    assert.equal(actor.lastUpdate["system.bio.splatfields.clan.value"], "Brujah");
    assert.equal(actor.lastUpdate["system.attributes.strength.value"], 3);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "alertness")["system.value"], 2);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "willpower")["system.permanent"], 5);
    assert.deepEqual(await importPCCharacter(actor, character, dependencies), {updated: 1, created: 0, removed: 0});
    assert.equal(installations, 1);
});

test("installs Vampire [dark ages] on PC and updates Dark Ages abilities as Ability items", async () => {
    const daCharacter = parseCharacterExport({Version: "0.7.0", Charsheet: {
        preset: "vampire_da_v20",
        profile: {name: "DA PC", clan: "Lasombra", generation: "7"},
        attributes: {strength: 4},
        abilities: {melee: 3, ride: 4, hearthWisdom: 2},
        state: {roadValue: 6, roadName: "Road of Night", bloodpool: 5, willpowerRating: 7, willpowerPool: 4},
        virtues: {conscience: 2, self_control: 3, courage: 4}
    }});
    const actor = makeActor({abilities: ["melee", "ride", "hearthwisdom"]});
    await importPCCharacter(actor, daCharacter, {
        getTemplate: async () => ({type: "Splat", uuid: "Compendium.example.Item.vampire-da"}),
        installer: {async OnDropItem(_event, _data, target) {
            target.system.settings = {splat: "vampire", era: "darkages", variant: "general"};
        }}
    });
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "ride")["system.value"], 4);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "hearthwisdom")["system.value"], 2);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "path")["system.permanent"], 6);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "path")["system.label"], "Road of Night");
    assert.equal(actor.items.filter((item) => item.type === "Trait").length, 0);
});

test("installs Mage [modern] on PC and updates advantages and spheres", async () => {
    const mage = parseCharacterExport({Version: "0.7.0", Charsheet: {
        preset: "mage_v20",
        profile: {name: "Mage PC", affiliation: "Tradition", sect: "Order of Hermes", essence: "Pattern"},
        attributes: {intelligence: 4},
        abilities: {cosmology: 3, enigmas: 2, enigmas_mta: 0, performance: 3},
        state: {arete: 4, quintessence: 8, paradox: 2, willpowerRating: 6, willpowerPool: 4},
        spheres: {correspondence: 3, forces: 2}
    }});
    const actor = makeActor({
        advantages: ["arete", "willpower", "quintessence", "paradox"],
        abilities: ["cosmology", "enigmas"],
        spheres: ["correspondence", "entropy", "forces", "life", "matter", "mind", "prime", "spirit", "time"],
        splatfields: {affiliation: {}, sect: {}, essence: {}}
    });
    assert.deepEqual(await importPCCharacter(actor, mage, {
        getTemplate: async () => ({type: "Splat", uuid: "Compendium.example.Item.mage"}),
        installer: {async OnDropItem(_event, _data, target) {
            target.system.settings = {splat: "mage", era: "modern", variant: "general"};
        }}
    }), {updated: 0, created: 0, removed: 0});
    assert.equal(actor.lastUpdate["system.bio.splatfields.affiliation.value"], "Tradition");
    assert.equal(actor.lastUpdate["system.bio.splatfields.sect.value"], "Order of Hermes");
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "arete")["system.permanent"], 4);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "quintessence")["system.temporary"], 8);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "paradox")["system.temporary"], 2);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "sphere-correspondence")["system.value"], 3);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "enigmas")["system.value"], 2);
});

test("installs Changeling [modern] on PC and updates realms, arts, and bio", async () => {
    const changeling = parseCharacterExport({Version: "0.7.0", Charsheet: {
        preset: "changeling_v20",
        profile: {name: "Fae PC", court: "Неблагой", seeming: "Юноша", kith: "Вольпертингер", house: "Гвидион", primaryLegacy: "Орхидея", secondaryLegacy: "Крестьянин"},
        attributes: {charisma: 4},
        abilities: {kenning: 2, awareness: 3},
        state: {glamourRating: 5, glamourPool: 3, banalityRating: 2, banalityPool: 1, nightmare: 1, willpowerRating: 6, willpowerPool: 5, birthrightsFrailties: "Flight", thresholds: "Joy"},
        healthChimerical: {bruised: 1},
        arts: [{name: "Фокусы", value: 4}],
        realms: {actor: 2, fae: 1, nature: 3, prop: 2, scene: 5, time: 4}
    }});
    const actor = makeActor({
        advantages: ["willpower", "glamour", "banality", "nightmare"],
        abilities: ["kenning"],
        realms: ["actor", "fae", "nature", "prop", "scene", "time"],
        splatfields: {seeming: {}, kith: {}, court: {}, house: {}, birthrights: {}, ravaging: {}, seelie: {}, unseelie: {}}
    });
    assert.deepEqual(await importPCCharacter(actor, changeling, {
        getTemplate: async () => ({type: "Splat", uuid: "Compendium.example.Item.changeling"}),
        installer: {async OnDropItem(_event, _data, target) {
            target.system.settings = {splat: "changeling", era: "modern", variant: "general"};
        }}
    }), {updated: 0, created: 1, removed: 0});
    assert.equal(actor.lastUpdate["system.bio.splatfields.court.value"], "wod.bio.changeling.unseelie");
    assert.equal(actor.lastUpdate["system.bio.splatfields.seeming.value"], "wod.bio.changeling.wilder");
    assert.equal(actor.lastUpdate["system.bio.splatfields.kith.value"], "Вольпертингер");
    assert.equal(actor.lastUpdate["system.health.damage.chimerical.bashing"], 1);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "glamour")["system.permanent"], 5);
    assert.equal(actor.lastItemUpdates.find((item) => item._id === "realm-scene")["system.value"], 5);
    assert.deepEqual(actor.items.filter((item) => item.type === "Power").map((item) => item.name), ["Фокусы"]);
});

test("does not write the character when template installation is cancelled", async () => {
    const actor = makeActor();
    await assert.rejects(importPCCharacter(actor, character, {
        getTemplate: async () => ({type: "Splat", uuid: "template"}),
        installer: {async OnDropItem() {}}
    }), /cancelled or failed/);
    assert.equal(actor.lastUpdate, undefined);
    assert.equal(actor.lastItemUpdates, undefined);
});
