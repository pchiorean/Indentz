/*
	Release clip 26.12.11
	(c) 2020-2026 Paul Chiorean <jpeg@basement.ro>

	Releases selected objects from their clipping frames.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

if (!(doc = app.activeDocument)) exit();

// @includepath '.;./lib;../lib;../../lib';
// @include 'clipLayers.jsxinc';

app.doScript(main, ScriptLanguage.JAVASCRIPT, undefined,
	UndoModes.ENTIRE_SCRIPT, 'Release clipped objects');

function main() {
	var item;
	var items = (doc.selection.length === 0)
		? app.activeWindow.activeSpread.pageItems.everyItem().getElements()
		: doc.selection;
	var isClippingFrameRE = /^<(auto )?clip(ping)? frame>$/i;
	var isClippingGroupRE = /^<(auto )?clip(ping)? group>$/i;
	var old = {
		URL: app.generalPreferences.ungroupRemembersLayers,
		PRL: app.clipboardPreferences.pasteRemembersLayers
	};

	try {
		// Remember layers when grouping/ungrouping
		app.generalPreferences.ungroupRemembersLayers = true;
		app.clipboardPreferences.pasteRemembersLayers = true;

		// Restore clipped objects
		while ((item = items.shift())) {
			// Ignore embedded objects
			if (!/spread/i.test(item.parent.constructor.name)) {
				app.select(item, SelectionOptions.REMOVE_FROM);
				continue;
			}

			// Ignore objects that are not clipped
			if (!isClippingFrameRE.test(item.name)) {
				app.select(item, SelectionOptions.REMOVE_FROM);
				continue;
			}

			releaseClip(item, isClippingGroupRE);
		}
	} finally {
		app.generalPreferences.ungroupRemembersLayers = old.URL;
		app.clipboardPreferences.pasteRemembersLayers = old.PRL;
	}
}
