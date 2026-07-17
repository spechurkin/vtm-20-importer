import {chooseAndImportCharacter} from "./importer.js";

Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => {
    const actor = sheet.actor ?? sheet.object;
    if (game.system.id !== "worldofdarkness") return;
    if (actor?.type !== "Vampire" || !actor.isOwner) return;
    if (buttons.some((button) => button.class === "vtm20-import-character")) return;

    buttons.unshift({
        label: game.i18n.localize("VTM20Importer.Dialog.ImportButton"),
        icon: "fa-solid fa-file-import",
        class: "vtm20-import-character",
        onclick: () => chooseAndImportCharacter(actor, sheet)
    });
});

