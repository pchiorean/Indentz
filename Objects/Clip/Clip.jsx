/*
	Clip 26.12.11
	(c) 2020-2026 Paul Chiorean <jpeg@basement.ro>

	Clips selected objects in a clipping frame (or releases them if already clipped).

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

if (!(doc = app.activeDocument) || doc.selection.length === 0) exit();

// @includepath '.;./lib;../lib;../../lib';
// @include 'clipLayers.jsxinc';

app.doScript(main, ScriptLanguage.JAVASCRIPT, doc.selection,
	UndoModes.ENTIRE_SCRIPT, 'Clip selected objects');

function main(selection) {
	var bounds, outlines, clipFrame, layerData, layerMetadata, i, n;
	var item = selection[0];
	var items = [];
	var isClippingFrameRE = /^<(auto )?clip(ping)? frame>$/i;
	var isClippingGroupRE = /^<(auto )?clip(ping)? group>$/i;
	var ADV = ScriptUI.environment.keyboardState.altKey;
	var old = {
		URL: app.generalPreferences.ungroupRemembersLayers,
		PRL: app.clipboardPreferences.pasteRemembersLayers
	};

	try {
		// Remember layers when grouping/ungrouping
		app.generalPreferences.ungroupRemembersLayers = true;
		app.clipboardPreferences.pasteRemembersLayers = true;

		// Only clip objects directly on spread
		if (!/spread/i.test(item.parent.constructor.name)) {
			alert('Can\'t clip this, try selecting the parent.');
			return;
		}

		// If already clipped, release objects instead
		if (selection.length === 1 && isClippingFrameRE.test(item.name)) {
			releaseClip(item, isClippingGroupRE);
			return;
		}

		// Remember each item's layer before grouping
		layerData = rememberClipLayers(selection);

		// If multiple objects are selected, group them
		bounds = item.visibleBounds;
		if (selection.length > 1) {
			for (i = 0, n = selection.length; i < n; i++)
				items.push(selection[i]);
			item = doc.groups.add(items);
			item.name = '<auto clipping group>';
			bounds = item.visibleBounds;
		} else if (selection.length === 1 // Special case: text frames
			&& selection[0].constructor.name === 'TextFrame'
			&& (selection[0].contents.replace(/^\s+|\s+$/g, '')).length > 0
			&& item.fillColor.name === 'None') {
			outlines = selection[0].createOutlines(false);
			bounds = [
				item.geometricBounds[0], outlines[0].geometricBounds[1],
				item.geometricBounds[2], outlines[0].geometricBounds[3]
			];
			outlines[0].remove();
		}

		// Read the items' final order
		layerMetadata = finalizeClipLayers(layerData, item);

		// Create clipping frame
		clipFrame = doc.rectangles.add(
			item.itemLayer,
			LocationOptions.AFTER, item,
			{
				name: '<clipping frame>',
				label: item.label,
				fillColor: ADV ? addSwatch('Grid', [ 50, 0, 100, 0 ]) : 'None',
				strokeColor: 'None',
				transparencySettings: { blendingSettings: { opacity: ADV ? 90 : 100 } },
				bottomLeftCornerOption:  CornerOptions.NONE,
				bottomRightCornerOption: CornerOptions.NONE,
				topLeftCornerOption:     CornerOptions.NONE,
				topRightCornerOption:    CornerOptions.NONE,
				geometricBounds: bounds
			}
		);

		// Save layer metadata
		clipFrame.insertLabel('clippedItemLayers', layerMetadata);

		// Clip objects
		clipFrame.sendToBack(item);
		app.select(item); app.cut();
		app.select(clipFrame); app.pasteInto();
	} finally {
		app.generalPreferences.ungroupRemembersLayers = old.URL;
		app.clipboardPreferences.pasteRemembersLayers = old.PRL;
	}

	function addSwatch(name, values) {
		if (values) {
			if (!doc.colors.itemByName(name).isValid) {
				doc.colors.add({
					name:       name,
					colorValue: values,
					model:      ColorModel.PROCESS,
					space:      ColorSpace.CMYK
				});
			}
		}
		return doc.colors.itemByName(name);
	}
}
