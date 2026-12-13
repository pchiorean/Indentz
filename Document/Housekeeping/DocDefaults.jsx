/*
	Document defaults 26.12.12
	(c) 2020-2026 Paul Chiorean <jpeg@basement.ro>

	Sets default preferences, prepares layers, swatches, fonts, and the
	color profiles, and detects the page dimensions of the active document.

	The opposite of DocCleanup.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

if (!(doc = app.activeDocument)) exit();

// @includepath '.;./lib;../lib;../../lib';
// @include 'progressBar.jsxinc';

var script = (function () { try { return app.activeScript; } catch (e) { return new File(e.fileName); } }());
var progressBar = new ProgressBar('Set document defaults', 7);

progressBar.update();
app.doScript(File(script.path + '/SetDefaultPrefs.jsx'),
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Set preferences');

progressBar.update();
app.doScript(function () {
	app.doScript(File(script.path + '../Assets/AddLayers.jsx'),
	ScriptLanguage.JAVASCRIPT, undefined,
	UndoModes.ENTIRE_SCRIPT, 'Add layers');
	doc.layers.everyItem().locked = false;
},
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Add layers');

progressBar.update();
app.doScript(File(script.path + '../Assets/AddSwatches.jsx'),
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Add swatches');

progressBar.update();
app.doScript(File(script.path + '../Assets/ReplaceFonts.jsx'),
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Replace fonts');

progressBar.update();
doc.textPreferences.showInvisibles = true;

progressBar.update();
app.doScript(function () {
	doc.rgbProfile = 'sRGB IEC61966-2.1';
	try {
		doc.cmykProfile = 'ISO Coated v2 (ECI)';
	} catch (e) {
		doc.cmykProfile = 'Coated FOGRA39 (ISO 12647-2:2004)';
	}
},
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Set color preferences');

progressBar.update();
app.doScript(function () {
	app.doScript(File(script.path + '../Layout/PageSizeFromFilename.jsx'),
	ScriptLanguage.JAVASCRIPT, undefined,
	UndoModes.ENTIRE_SCRIPT, 'Set page dimensions');
	doc.pasteboardPreferences.pasteboardMargins = [ -1, (doc.pages[0].bounds[2] - doc.pages[0].bounds[0]) / 4 ];
},
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Set page/pasteboard size');
