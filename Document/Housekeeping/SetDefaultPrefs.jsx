/*
	Set default preferences 26.12.12
	(c) 2020-2026 Paul Chiorean <jpeg@basement.ro>

	Sets opinionated default preferences. Preferences added after CS6 are
	applied only when available; unavailable preferences are reported.
	Hold Ctrl while running to also report applied preferences.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

// @includepath '.;./lib;../lib;../../lib';
// @include 'report.jsxinc';

var title = 'Set default preferences';
var doc, appPreferences, docPreferences;
var appStatus = { unavailable: [], applied: [] };
var docStatus = { unavailable: [], applied: [] };
var VERBOSE = !!ScriptUI.environment.keyboardState.ctrlKey;

// Application preferences

app.doScript(function () {
	// Available in CS6
	appPreferences = {
		activeWindow: {
			screenMode: ScreenModeOptions.PREVIEW_OFF,
			transformReferencePoint: AnchorPoint.CENTER_ANCHOR
		},
		clipboardPreferences: { pasteRemembersLayers: true },
		displayPerformancePreferences: { persistLocalSettings: true },
		generalPreferences: {
			includePreview: true,
			// pageNumbering: PageNumberingOptions.ABSOLUTE,
			preventSelectingLockedItems: true
		},
		guidePreferences: { guidesSnapto: true },
		interactivePDFExportPreferences: { viewPDF: false },
		pdfExportPreferences: { viewPDF: false },
		preflightOptions: { preflightOff: true },
		smartGuidePreferences: { enabled: true },
		textWrapPreferences: { textWrapMode: TextWrapModes.NONE },
		transformPreferences: {
			adjustStrokeWeightWhenScaling: true,
			whenScaling: WhenScalingOptions.APPLY_TO_CONTENT
		}
	};
	app.properties = appPreferences;
	if (VERBOSE) recordApplied(appPreferences, '', appStatus.applied);

	// Added after CS6
	setIfAvailable(app, 'generalPreferences.ungroupRemembersLayers', true, appStatus);
	setIfAvailable(app, 'transformPreferences.adjustEffectsWhenScaling', true, appStatus);
},
ScriptLanguage.JAVASCRIPT, undefined,
UndoModes.ENTIRE_SCRIPT, 'Set application preferences');

// Document preferences

if (app.documents.length > 0) {
		app.doScript(function () {
		doc = app.activeDocument;

		// Available in CS6
		docPreferences = {
			documentPreferences: {
				allowPageShuffle: false,
				intent: DocumentIntentOptions.PRINT_INTENT,
				overprintBlack: true,
				preserveLayoutWhenShuffling: true
			},
			gridPreferences: {
				baselineColor: [ 230, 230, 230 ]
				// gridColor: UIColors.LIGHT_GRAY
			},
			guidePreferences: {
				guidesLocked: false,
				guidesShown: true,
				guidesSnapto: true
			},
			layoutAdjustmentPreferences: { enableLayoutAdjustment: false },
			pageItemDefaults: {
				fillColor: 'None',
				fillTint: '-1',
				nonprinting: false,
				strokeColor: 'None',
				strokeTint: '-1',
				transparencySettings: {
					blendingSettings: {
						blendMode: BlendMode.NORMAL,
						opacity: 100
					}
				}
			},
			pasteboardPreferences: { previewBackgroundColor: UIColors.LIGHT_GRAY },
			selection: [],
			textPreferences: {
				baselineShiftKeyIncrement: '0.1pt',
				highlightSubstitutedFonts: true,
				highlightSubstitutedGlyphs: true,
				kerningKeyIncrement: 5,
				leadingKeyIncrement: '0.5pt',
				typographersQuotes: true,
				useParagraphLeading: true,
				zOrderTextWrap: true
			},
			textWrapPreferences: { textWrapMode: TextWrapModes.NONE },
			transparencyPreferences: { blendingSpace: BlendingSpace.CMYK },
			viewPreferences: {
				cursorKeyIncrement: '0.2mm',
				horizontalMeasurementUnits: MeasurementUnits.MILLIMETERS,
				verticalMeasurementUnits: MeasurementUnits.MILLIMETERS,
				showFrameEdges: true,
				showRulers: true,
				rulerOrigin: RulerOrigin.SPREAD_ORIGIN,
				strokeMeasurementUnits: MeasurementUnits.POINTS,
				textSizeMeasurementUnits: MeasurementUnits.POINTS,
				typographicMeasurementUnits: MeasurementUnits.POINTS
			},
			zeroPoint: [ 0, 0 ]
		};
		doc.properties = docPreferences;
		if (VERBOSE) recordApplied(docPreferences, '', docStatus.applied);

		// Added after CS6
		setIfAvailable(doc, 'adjustLayoutPreferences.allowFontSizeAndLeadingAdjustment', false, docStatus);
		setIfAvailable(doc, 'adjustLayoutPreferences.allowLockedObjectsToAdjust', false, docStatus);
		setIfAvailable(doc, 'adjustLayoutPreferences.enableAdjustLayout', false, docStatus);
		setIfAvailable(doc, 'adjustLayoutPreferences.enableAutoAdjustMargins', false, docStatus);
		setIfAvailable(doc, 'textDefaults.paragraphShadingOn', false, docStatus);
		setIfAvailable(doc, 'viewPreferences.showAltTextIcon', false, docStatus);
	},
	ScriptLanguage.JAVASCRIPT, undefined,
	UndoModes.ENTIRE_SCRIPT, 'Set document preferences');
}

showReport();

function setIfAvailable(target, path, value, status) {
	var parts = path.split('.');
	var i;
	for (i = 0; i < parts.length; i++) {
		if (!target.reflect.find(parts[i])) {
			if (VERBOSE > 0) status.unavailable.push(formatPreference(path, value));
			return;
		}
		if (i < parts.length - 1) target = target[parts[i]];
	}
	target[parts[parts.length - 1]] = value;
	if (VERBOSE > 1) status.applied.push(formatPreference(path, value));
}

function recordApplied(preferences, prefix, applied) {
	var key, value, path;
	for (key in preferences) {
		if (!Object.prototype.hasOwnProperty.call(preferences, key)) continue;
		value = preferences[key];
		path = prefix + key;
		if (value && value.constructor === Object) recordApplied(value, path + '.', applied);
		else applied.push(formatPreference(path, value) + ' [CS6]');
	}
}

function formatPreference(path, value) {
	var values, i;
	if (value && value.constructor === Array) {
		values = [];
		for (i = 0; i < value.length; i++) values.push(formatValue(value[i]));
		return path + ' = [' + (values.length ? ' ' + values.join(', ') + ' ' : '') + ']';
	}
	return path + ' = ' + formatValue(value);
}

function formatValue(value) {
	if (typeof value === 'string') return '\'' + value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'') + '\'';
	return String(value);
}

function showReport() {
	var messages = [];
	addSection('Application', appStatus);
	addSection('Document', docStatus);
	if (messages.length) report(messages, title, 'auto');

	function addSection(name, status) {
		if (!status.unavailable.length && !status.applied.length) return;
		if (messages.length) messages.push('');
		messages.push(name + ':');
		for (var i = 0; i < status.applied.length; i++) messages.push('  ' + status.applied[i]);
		if (status.unavailable.length) {
			if (status.applied.length) messages.push('');
			messages.push('  Not available:');
			for (var j = 0; j < status.unavailable.length; j++) messages.push('    ' + status.unavailable[j]);
		}
	}
}

	/*
	app.smartGuidePreferences.guideColor:  UIColors.GRID_GREEN
	documentPreferences.columnGuideColor:  UIColors.VIOLET
	documentPreferences.marginGuideColor:  UIColors.MAGENTA
	gridPreferences.baselineColor:         [ 215, 215, 215 ]
	gridPreferences.gridColor:             UIColors.LIGHT_GRAY
	pasteboardPreferences.bleedGuideColor: UIColors.FIESTA
	pasteboardPreferences.slugGuideColor:  UIColors.GRID_BLUE
	*/
