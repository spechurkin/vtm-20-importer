import test from "node:test";
import assert from "node:assert/strict";

const hooks = new Map();
globalThis.Hooks = {on: (name, callback) => hooks.set(name, callback)};
globalThis.game = {system: {id: "worldofdarkness"}, i18n: {localize: (key) => key}};
await import("../scripts/module.js");

test("adds the import control to owned PC sheets only", () => {
    const hook = hooks.get("getHeaderControlsPCActorSheet");
    const controls = [];
    const sheet = {actor: {type: "PC", isOwner: true}};
    hook(sheet, controls);
    hook(sheet, controls);
    assert.equal(controls.length, 1);
    assert.equal(controls[0].action, "vtm20-import-character");
    assert.equal(typeof controls[0].onClick, "function");
    const unowned = [];
    hook({actor: {type: "PC", isOwner: false}}, unowned);
    assert.deepEqual(unowned, []);
});
