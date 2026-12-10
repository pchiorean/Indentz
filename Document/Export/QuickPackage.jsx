/*
	Quick package 26.12.8
	(c) 2026 Paul Chiorean <jpeg@basement.ro>

	Packages open .indd documents or a folder.

	Hold Opt/Alt to package the documents directly into the selected destination,
	sharing 'Links', 'Document fonts' and other asset folders.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/

	Permission is hereby granted, free of charge, to any person obtaining a copy
	of this software and associated documentation files (the "Software"), to deal
	in the Software without restriction, including without limitation the rights
	to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
	copies of the Software, and to permit persons to whom the Software is
	furnished to do so, subject to the following conditions:

	The above copyright notice and this permission notice shall be included in all
	copies or substantial portions of the Software.

	THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
	IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
	FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
	AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
	LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
	OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
	SOFTWARE.
*/

// @includepath '.;./lib;../lib;../../lib';
// @include 'progressBar.jsxinc';
// @include 'report.jsxinc';

app.doScript(QuickPackage, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, 'QuickPackage');

function QuickPackage() {
	var title = 'Quick Package';
	var VERBOSE = ScriptUI.environment.keyboardState.ctrlKey; // Ctrl: Show the final report
	var ADV = ScriptUI.environment.keyboardState.altKey;      // Opt/Alt: Flat structure (common asset folders)
	var folderMode = app.documents.length === 0;
	var inputs, sourceFolder, destFolder, i;

	if (folderMode) {
		sourceFolder = Folder.selectDialog('Select source folder of InDesign documents');
		if (!sourceFolder) return;
		inputs = sourceFolder.getFiles(function (file) { return file instanceof File && /\.indd$/i.test(file.name); });
		if (!inputs.length) { alert('No .indd files found in the selected folder.'); return; }
	} else {
		inputs = app.documents.everyItem().getElements();
	}
	destFolder = Folder.selectDialog('Select destination folder');
	if (!destFolder) return;

	var old = {
		interactionLevel: app.scriptPreferences.userInteractionLevel,
		redraw: app.scriptPreferences.enableRedraw,
		pageRange: app.pdfExportPreferences.pageRange,
		viewPDF: app.pdfExportPreferences.viewPDF
	};
	var messages = [];
	var names = {};
	var completed = 0;
	var preset = makePDFPreset();
	var progressBar = inputs.length > 1 ? new ProgressBar(title, inputs.length, 60) : null;
	var exportFolders = inputs.length > 3;

	app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
	app.scriptPreferences.enableRedraw = false;
	app.pdfExportPreferences.pageRange = PageRange.ALL_PAGES;
	app.pdfExportPreferences.viewPDF = false;

	try {
		for (i = 0; i < inputs.length; i++) {
			if (progressBar) progressBar.msg(decodeURI(inputs[i].name));
			try {
				if (processDocument(inputs[i])) completed++;
			} catch (e) {
				messages.push(decodeURI(inputs[i].name) + ': ERROR: ' + e.message);
			}
			if (progressBar) progressBar.update();
		}
	} finally {
		app.pdfExportPreferences.pageRange = old.pageRange;
		app.pdfExportPreferences.viewPDF = old.viewPDF;
		app.scriptPreferences.enableRedraw = old.redraw;
		app.scriptPreferences.userInteractionLevel = old.interactionLevel;
		if (preset) preset.remove();
		if (progressBar) progressBar.close();
	}

	if (messages.length) {
		var log = new File(destFolder.fsName + '/Package report.txt');
		log.encoding = 'UTF-8';
		if (log.open('w')) { log.write(messages.join('\n')); log.close(); }
	}
	if (messages.length)
		report(messages, title + ': ' + completed + '/' + inputs.length + ' completed', 'auto');
	else if (VERBOSE)
		alert(title + '\n' + completed + '/' + inputs.length + ' documents packaged.');

	function processDocument(input) {
		var doc, base, name, packageFolder, issues, idml, pdf;
		var tempCopy = null;
		var file = input;
		if (!folderMode) {
			name = decodeURI(input.name);
			if (input.converted) {
				file = new File(input.filePath + '/' + input.name);
				input.save(file);
				messages.push(name + ': Converted from a previous version.');
			} else if (input.saved) {
				file = input.fullName;
				if (input.modified) {
					input.save();
					messages.push(name + ': Unsaved changes were saved.');
				}
			} else {
				file = new File(destFolder.fsName + '/' + input.name.replace(/\.indd$/i, '') + '.indd');
				input.save(file);
				messages.push(name + ': Unsaved document saved as ' + file.fsName);
				if (!ADV) tempCopy = file;
			}
		}
		name = decodeURI(file.name);
		base = name.replace(/\.indd$/i, '');
		if (names[base.toLowerCase()]) {
			messages.push(name + ': Skipped, another document with the same name was already packaged.');
			return false;
		}
		names[base.toLowerCase()] = true;

		if (ADV) {
			packageFolder = destFolder; // InDesign merges into the common folders and overwrites by itself
		} else {
			packageFolder = new Folder(destFolder.fsName + '/' + base);
			if (isInside(file, packageFolder)) {
				messages.push(name + ': Skipped, the document is inside its own package folder.');
				return false;
			}
			if (packageFolder.exists) removeFolder(packageFolder);
			packageFolder.create();
		}

		doc = folderMode ? app.open(file, false) : input;
		try {
			issues = missingAssets(doc);
			doc.packageForPrint(
				packageFolder, // destination
				true,          // copy fonts
				true,          // copy linked graphics
				true,          // copy color profiles
				true,          // update graphics links to the package
				true,          // include hidden layers
				true,          // ignore preflight errors
				false,         // create report (we write our own)
				false,         // include IDML
				false,         // include PDF
				'',            // PDF preset
				false,         // use document hyphenation exceptions only
				'',            // version comments
				false          // force save a version
			);
			idml = targetFolder(base, 'idml', 'IDMLs');
			doc.exportFile(ExportFormat.INDESIGN_MARKUP, idml, false);
			if (preset) {
				pdf = targetFolder(base, 'pdf', 'PDFs');
				doc.exportFile(ExportFormat.PDF_TYPE, pdf, false, preset);
			}
		} finally {
			if (folderMode && doc.isValid) doc.close(SaveOptions.NO);
		}
		if (issues.length) {
			messages.push(name + ': Packaged, but assets are missing:');
			messages = messages.concat(issues);
			if (!ADV) writeFile(new File(packageFolder.fsName + '/Report.txt'), issues.join('\n'));
		} else if (!folderMode) {
			input.close(SaveOptions.NO);
			if (tempCopy) tempCopy.remove();
		}
		return true;

		function targetFolder(baseName, ext, folderName) {
			var folder = (ADV && exportFolders) ? new Folder(destFolder.fsName + '/' + folderName) : packageFolder;
			if (!folder.exists) folder.create();
			return new File(folder.fsName + '/' + baseName + '.' + ext);
		}
	}

	function makePDFPreset() {
		var base = app.pdfExportPresets.itemByName('[PDF/X-4:2008]');
		var copy;
		if (!base.isValid) { messages.push('PDF export skipped: preset [PDF/X-4:2008] not found.'); return null; }
		copy = base.duplicate();
		copy.colorBitmapSampling = Sampling.BICUBIC_DOWNSAMPLE;
		copy.grayscaleBitmapSampling = Sampling.BICUBIC_DOWNSAMPLE;
		copy.monochromeBitmapSampling = Sampling.BICUBIC_DOWNSAMPLE;
		copy.colorBitmapSamplingDPI = 200;
		copy.grayscaleBitmapSamplingDPI = 200;
		copy.monochromeBitmapSamplingDPI = 200;
		copy.thresholdToCompressColor = 200;
		copy.thresholdToCompressGray = 200;
		copy.thresholdToCompressMonochrome = 200;
		copy.colorBitmapCompression = BitmapCompression.JPEG;
		copy.grayscaleBitmapCompression = BitmapCompression.JPEG;
		copy.colorBitmapQuality = CompressionQuality.HIGH;
		copy.grayscaleBitmapQuality = CompressionQuality.HIGH;
		copy.useDocumentBleedWithPDF = false;
		copy.bleedTop = copy.bleedBottom = copy.bleedInside = copy.bleedOutside = '0 pt';
		copy.cropMarks = copy.bleedMarks = copy.registrationMarks = copy.colorBars = copy.pageInformationMarks = false;
		copy.includeSlugWithPDF = false;
		copy.exportAsSinglePages = false;
		return copy;
	}

	function missingAssets(doc) {
		var issues = [];
		var fonts = doc.fonts.everyItem().getElements();
		var links = doc.links.everyItem().getElements();
		var i;
		for (i = 0; i < fonts.length; i++) {
			if (fonts[i].status !== FontStatus.INSTALLED)
				issues.push('   Font ' + fonts[i].name.replace(/\t/g, ' ') + ': ' + String(fonts[i].status));
		}
		for (i = 0; i < links.length; i++) {
			if (links[i].status === LinkStatus.LINK_MISSING || links[i].status === LinkStatus.LINK_INACCESSIBLE)
				issues.push('   Link ' + links[i].name + ': ' + String(links[i].status));
		}
		return issues;
	}

	function isInside(file, folder) {
		return file.absoluteURI.toLowerCase().indexOf(folder.absoluteURI.toLowerCase().replace(/\/$/, '') + '/') === 0;
	}

	function removeFolder(folder) {
		var entries = folder.getFiles();
		for (var i = 0; i < entries.length; i++) {
			if (entries[i] instanceof Folder && !entries[i].alias) removeFolder(entries[i]);
			else entries[i].remove();
		}
		folder.remove();
	}

	function writeFile(file, text) {
		file.encoding = 'UTF-8';
		if (file.open('w')) { file.write(text); file.close(); }
	}
}
