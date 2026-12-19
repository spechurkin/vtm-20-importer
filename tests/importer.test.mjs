import test from "node:test";
import assert from "node:assert/strict";
import {importCharacter} from "../scripts/importer.js";
import {parseCharacterExport} from "../scripts/parser.js";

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
        const actor = {
            type: "Vampire",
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

        assert.deepEqual(await importCharacter(actor, character), {updated: 0, created: 2, removed: 0});
        assert.equal(actor.lastUpdate["system.attributes.strength.value"], 3);
        assert.equal(actor.lastUpdate["system.abilities.alertness.value"], 2);
        assert.equal(actor.lastUpdate["system.custom.clan"], "Custom clan");
        assert.deepEqual(actor.items.map((item) => item.type), ["Feature", "Power"]);
        assert.deepEqual(await importCharacter(actor, character), {updated: 2, created: 0, removed: 0});
    });
