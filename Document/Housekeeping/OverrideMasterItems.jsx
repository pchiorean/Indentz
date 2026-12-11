/*
	Override master items 26.12.11
	(c) 2025-2026 Paul Chiorean <jpeg@basement.ro>

	Overrides master items on all pages.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

// @includepath '.;./lib;../lib;../../lib';
// @include 'overrideMasterItems.jsxinc';

if (!(doc = app.activeDocument)) exit();

app.doScript(main, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, 'Override master items');

function main() {
	var spread, masters, newMaster, i;
	var spreads = doc.spreads.everyItem().getElements();

	doc.layers.everyItem().properties = { locked: false };

	// Override master items
	while ((spread = spreads.shift())) {
		overrideMasterItems(spread);
		spread.appliedMaster = NothingEnum.NOTHING;
	}

	// Delete unused master spreads
	newMaster = doc.masterSpreads.add();
	masters = doc.masterSpreads.everyItem().getElements();
	for (i = masters.length - 1; i >= 0; i--)
		if (masters[i].isValid && masters[i] !== newMaster) masters[i].remove();

	// Select and fit first spread
	app.activeWindow.activeSpread = doc.spreads[0];
	app.activeWindow.zoom(ZoomOptions.FIT_SPREAD);
}
