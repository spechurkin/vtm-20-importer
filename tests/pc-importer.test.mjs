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

function makeActor() {
    const items = ["willpower", "path", "bloodpool", "conscience", "selfcontrol", "courage"].map((id) => ({
        id, type: "Advantage", system: {id}, getFlag: () => undefined
    }));
    items.push({id: "alertness", type: "Ability", system: {id: "alertness"}, getFlag: () => undefined});
    return {
        type: "PC", system: {settings: {}, bio: {splatfields: {clan: {}, generation: {mod: 0}}}}, items,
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

test("does not write the character when template installation is cancelled", async () => {
    const actor = makeActor();
    await assert.rejects(importPCCharacter(actor, character, {
        getTemplate: async () => ({type: "Splat", uuid: "template"}),
        installer: {async OnDropItem() {}}
    }), /cancelled or failed/);
    assert.equal(actor.lastUpdate, undefined);
    assert.equal(actor.lastItemUpdates, undefined);
});
