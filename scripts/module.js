import {chooseAndImportCharacter} from "./importer.js";
import {SIMPLE_ACTOR_TYPES} from "./parser.js";

Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => {
    const actor = sheet.actor ?? sheet.object;
    if (game.system.id !== "worldofdarkness") return;
    if (!SIMPLE_ACTOR_TYPES.includes(actor?.type) || !actor.isOwner) return;
    if (buttons.some((button) => button.class === "vtm20-import-character")) return;

    buttons.unshift({
        label: game.i18n.localize("VTM20Importer.Dialog.ImportButton"),
        icon: "fa-solid fa-file-import",
        class: "vtm20-import-character",
        onclick: () => chooseAndImportCharacter(actor, sheet)
    });
});

Hooks.on("getHeaderControlsPCActorSheet", (sheet, controls) => {
    const actor = sheet.actor ?? sheet.document;
    if (game.system.id !== "worldofdarkness" || actor?.type !== "PC" || !actor.isOwner) return;
    if (controls.some((control) => control.action === "vtm20-import-character")) return;

    controls.unshift({
        action: "vtm20-import-character",
        label: game.i18n.localize("VTM20Importer.Dialog.ImportButton"),
        icon: "fa-solid fa-file-import",
        onClick: () => chooseAndImportCharacter(actor, sheet)
    });
});

