/*
	Batch package 26.12.8
	(c) 2026 Paul Chiorean <jpeg@basement.ro>

	Packages open .indd documents or a folder.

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

app.doScript(BatchPackage, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, 'BatchPackage');

function BatchPackage() {
	var title = 'Batch Package';
	var VERBOSE = ScriptUI.environment.keyboardState.ctrlKey;
	var folderMode = app.documents.length === 0;
	var sourceFolder, destFolder, inputs, inputName, fileMessages, result, i;

	if (folderMode) {
		sourceFolder = Folder.selectDialog('Select source folder of InDesign documents');
		if (!sourceFolder) return;
		inputs = sourceFolder.getFiles(function (file) {
			return file instanceof File && /\.indd$/i.test(file.name);
		});
		if (inputs.length === 0) {
			alert('No .indd files found in the selected folder.');
			return;
		}
	} else {
		inputs = app.documents.everyItem().getElements();
	}

	destFolder = Folder.selectDialog('Select destination folder');
	if (!destFolder) return;

	var oldInteractionLevel = app.scriptPreferences.userInteractionLevel;
	var oldRedraw = app.scriptPreferences.enableRedraw;
	var oldPageRange = app.pdfExportPreferences.pageRange;
	var oldViewPDF = app.pdfExportPreferences.viewPDF;
	var preset = null;
	var progressBar = null;
	var messages = [];
	var completed = 0;
	var hasErrors = false;

	try {
		preset = makePDFPreset();
		progressBar = new ProgressBar(title, inputs.length, 60);
		app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
		app.scriptPreferences.enableRedraw = false;
		app.pdfExportPreferences.pageRange = PageRange.ALL_PAGES;
		app.pdfExportPreferences.viewPDF = false;

		for (i = 0; i < inputs.length; i++) {
			fileMessages = [];
			inputName = decodeURI(inputs[i].name);
			progressBar.msg(inputName);
			try {
				result = processDocument(inputs[i], folderMode, destFolder, preset, fileMessages);
				if (result.skipped) {
					if (VERBOSE) fileMessages.push(result.name + ': Skipped; overwrite declined.');
				} else {
					if (result.hasIssues) hasErrors = true;
					completed++;
					if (VERBOSE && !result.hasIssues) fileMessages.push(result.name + ': Packaged.');
				}
			} catch (e) {
				hasErrors = true;
				fileMessages.push(inputName + ':\n   ERROR: ' + errorMessage(e));
			}
			if (fileMessages.length > 0) {
				if (messages.length > 0) messages.push('');
				messages = messages.concat(fileMessages);
			}
			progressBar.update();
		}
	} catch (e) {
		hasErrors = true;
		messages.push('ERROR: ' + errorMessage(e));
	} finally {
		app.pdfExportPreferences.pageRange = oldPageRange;
		app.pdfExportPreferences.viewPDF = oldViewPDF;
		app.scriptPreferences.enableRedraw = oldRedraw;
		app.scriptPreferences.userInteractionLevel = oldInteractionLevel;
		if (preset && preset.isValid) preset.remove();
		if (progressBar) progressBar.close();
	}

	if (hasErrors || VERBOSE)
		report(messages, title + ': ' + completed + '/' + inputs.length + ' completed', 'auto');

	function makePDFPreset() {
		var base = app.pdfExportPresets.itemByName('[PDF/X-4:2008]');
		var copy;
		if (!base.isValid)
			throw new Error('The built-in [PDF/X-4:2008] PDF preset was not found.');
		copy = base.duplicate();
		try {
			copy.standardsCompliance = PDFXStandards.PDFX42010_STANDARD;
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
			copy.bleedTop = '0 pt';
			copy.bleedBottom = '0 pt';
			copy.bleedInside = '0 pt';
			copy.bleedOutside = '0 pt';
			copy.cropMarks = false;
			copy.bleedMarks = false;
			copy.registrationMarks = false;
			copy.colorBars = false;
			copy.pageInformationMarks = false;
			copy.includeSlugWithPDF = false;
			copy.exportAsSinglePages = false;
			return copy;
		} catch (e) {
			copy.remove();
			throw e;
		}
	}

	function processDocument(input, isFolderMode, destination, pdfPreset, results) {
		var doc = null;
		var docName, displayName, packageFolder, packagedFile, issues, packaged, replace;
		var tempFolder = null;
		var tempFile = null;
		var failure = null;
		var cleanupErrors = [];

		try {
			if (!isFolderMode) input = saveOpenDocument(input);
			docName = input.name.replace(/\.indd$/i, '');
			displayName = decodeURI(input.name);
			packageFolder = new Folder(destination.fsName + '/' + docName);
			replace = packageFolder.exists;
			if (replace && !confirmOverwrite(packageFolder)) return { name: displayName, skipped: true };
			if (isFolderMode) {
				doc = app.open(input, false);
			} else {
				tempFolder = createTempFolder();
				tempFile = new File(tempFolder.fsName + '/' + docName + '.indd');
				input.saveACopy(tempFile);
				doc = app.open(tempFile, false);
			}
			issues = missingAssets(doc);
			if (replace) {
				checkProtectedSources(packageFolder, doc);
				removePackageFolder(packageFolder);
			}
			if (!packageFolder.create())
				throw new Error('Could not create package folder: ' + packageFolder.fsName);

			packaged = doc.packageForPrint(
				packageFolder,     // destination
				true,              // copy fonts
				true,              // copy linked graphics
				true,              // copy color profiles
				true,              // update graphics links to the package
				true,              // include hidden layers
				true,              // ignore preflight errors
				issues.length > 0, // create report for missing assets
				false,             // include IDML
				false,             // include PDF
				'',                // PDF preset
				false,             // use document hyphenation exceptions only
				'',                // version comments
				false              // force save a version
			);
			if (!packaged)
				throw new Error('InDesign did not complete packageForPrint().');
			if (issues.length > 0) {
				renamePackageReport(packageFolder);
				results.push(displayName + ': Packaged, but assets are missing (see Report.txt):');
				for (var i = 0; i < issues.length; i++) results.push('  ' + issues[i]);
			}

			doc.close(SaveOptions.NO);
			doc = null;
			packagedFile = new File(packageFolder.fsName + '/' + docName + '.indd');
			if (!packagedFile.exists)
				throw new Error('Packaged InDesign document was not found: ' + packagedFile.fsName);
			doc = app.open(packagedFile, false);
			doc.exportFile(ExportFormat.INDESIGN_MARKUP,
				new File(packageFolder.fsName + '/' + docName + '.idml'), false);
			doc.exportFile(ExportFormat.PDF_TYPE,
				new File(packageFolder.fsName + '/' + docName + '.pdf'), false, pdfPreset);
		} catch (e) {
			failure = e;
		} finally {
			try {
				if (doc && doc.isValid) doc.close(SaveOptions.NO);
			} catch (e) {
				cleanupErrors.push('Could not close the working document: ' + errorMessage(e));
			}
			try {
				if (tempFile && tempFile.exists && !tempFile.remove())
					cleanupErrors.push('Could not remove temporary document: ' + tempFile.fsName);
			} catch (e) {
				cleanupErrors.push('Could not remove temporary document: ' + errorMessage(e));
			}
			try {
				if (tempFolder && tempFolder.exists && !tempFolder.remove())
					cleanupErrors.push('Could not remove temporary folder: ' + tempFolder.fsName);
			} catch (e) {
				cleanupErrors.push('Could not remove temporary folder: ' + errorMessage(e));
			}
		}
		if (failure || cleanupErrors.length > 0) {
			throw new Error((failure ? errorMessage(failure) : '')
				+ (failure && cleanupErrors.length > 0 ? ' | ' : '')
				+ cleanupErrors.join(' | '));
		}
		if (!isFolderMode && issues.length === 0) {
			if (!input.isValid) throw new Error('The original document is no longer open.');
			if (input.modified) throw new Error('The original document has new unsaved changes and was left open.');
			input.close(SaveOptions.NO);
		}
		return { name: displayName, hasIssues: issues.length > 0 };
	}

	function saveOpenDocument(doc) {
		var file, oldLevel;
		if (doc.converted) {
			doc = doc.save(new File(doc.filePath + '/' + doc.name));
		} else if (!doc.saved) {
			oldLevel = app.scriptPreferences.userInteractionLevel;
			try {
				app.scriptPreferences.userInteractionLevel = UserInteractionLevels.INTERACT_WITH_ALL;
				file = new File(Folder.desktop.fsName + '/' + doc.name.replace(/\.indd$/i, '') + '.indd');
				do {
					file = file.saveDlg('Save the document before packaging', '*.indd');
					if (!file) throw new Error('Save cancelled; document was not packaged.');
					if (/\.indd$/i.test(file.name)) break;
					file = new File(file.fsName + '.indd');
				} while (file.exists);
				doc = doc.save(file);
			} finally {
				app.scriptPreferences.userInteractionLevel = oldLevel;
			}
		} else if (doc.modified) {
			doc.save();
		}
		if (!doc.saved || doc.modified)
			throw new Error('The document could not be saved and was not packaged.');
		return doc;
	}

	function confirmOverwrite(folder) {
		var oldLevel = app.scriptPreferences.userInteractionLevel;
		try {
			app.scriptPreferences.userInteractionLevel = UserInteractionLevels.INTERACT_WITH_ALL;
			return confirm('The package folder already exists:\n' + folder.fsName
				+ '\n\nReplace it? All existing contents will be permanently deleted.', true, title);
		} finally {
			app.scriptPreferences.userInteractionLevel = oldLevel;
		}
	}

	function checkProtectedSources(folder, workingDoc) {
		var i, j, input, doc, links, link;
		for (i = 0; i < inputs.length; i++) {
			input = inputs[i];
			if (folderMode && isInsideFolder(input, folder)) {
				throw new Error('Cannot replace the package folder because it contains a source document: '
					+ input.fsName);
			}
		}
		for (i = 0; i <= app.documents.length; i++) {
			doc = i === app.documents.length ? workingDoc : app.documents[i];
			if (doc.saved && isInsideFolder(doc.fullName, folder)) {
				throw new Error('Cannot replace the package folder because it contains an open document: '
					+ doc.fullName.fsName);
			}
			links = doc.links.everyItem().getElements();
			for (j = 0; j < links.length; j++) {
				link = links[j];
				if (link.status !== LinkStatus.LINK_EMBEDDED && isInsideFolder(new File(link.filePath), folder)) {
					throw new Error('Cannot replace the package folder because it contains a linked asset: '
						+ link.filePath);
				}
			}
		}
	}

	function isInsideFolder(file, folder) {
		var folderURI = folder.absoluteURI.toLowerCase().replace(/\/$/, '') + '/';
		return file.absoluteURI.toLowerCase().indexOf(folderURI) === 0;
	}

	function removePackageFolder(folder) {
		var i;
		var files = [];
		var folders = [];
		collect(folder);
		for (i = 0; i < files.length; i++)
			if (!files[i].remove()) throw new Error('Could not delete file: ' + files[i].fsName);
		for (i = folders.length - 1; i >= 0; i--)
			if (!folders[i].remove()) throw new Error('Could not delete folder: ' + folders[i].fsName);

		function collect(dir) {
			var entries, entry, j;
			if (dir.alias) throw new Error('Cannot replace a package containing an alias: ' + dir.fsName);
			folders.push(dir);
			entries = dir.getFiles();
			for (j = 0; j < entries.length; j++) {
				entry = entries[j];
				if (entry.alias) throw new Error('Cannot replace a package containing an alias: ' + entry.fsName);
				if (entry instanceof Folder) collect(entry);
				else files.push(entry);
			}
		}
	}

	function createTempFolder() {
		var folder, i;
		for (i = 0; i < 10; i++) {
			folder = new Folder(Folder.temp.fsName + '/BatchPackage-' + new Date().getTime()
				+ '-' + Math.floor(Math.random() * 1000000));
			if (!folder.exists && folder.create()) return folder;
		}
		throw new Error('Could not create a temporary folder for the document copy.');
	}

	function renamePackageReport(packageFolder) {
		var reports = packageFolder.getFiles(function (file) {
			return file instanceof File && /^instructions\.txt$/i.test(file.name);
		});
		if (reports.length !== 1)
			throw new Error('Expected one Instructions.txt package report; found ' + reports.length + '.');
		if (!reports[0].rename('Report.txt'))
			throw new Error('Could not rename the package report to Report.txt.');
	}

	function missingAssets(doc) {
		var issues = [];
		var fonts = doc.fonts.everyItem().getElements();
		var links = doc.links.everyItem().getElements();
		var i, font, link;
		for (i = 0; i < fonts.length; i++) {
			font = fonts[i];
			if (font.status !== FontStatus.INSTALLED)
				issues.push('   Font ' + font.name.replace(/\t/g, ' ') + ': ' + String(font.status));
		}
		for (i = 0; i < links.length; i++) {
			link = links[i];
			if (link.status === LinkStatus.LINK_MISSING || link.status === LinkStatus.LINK_INACCESSIBLE)
				issues.push('   Link ' + link.name + ': ' + String(link.status));
		}
		return issues;
	}

	function errorMessage(error) {
		return error && error.message ? error.message : String(error);
	}
}
