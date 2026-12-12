import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scriptRoots = [ 'Document', 'Objects', 'Other' ];
const releaseFiles = [ 'README.md', 'FILES.md', 'NEWS.md', 'CHANGELOG.md', 'LICENSE.txt' ];
const releaseFolders = [ 'Samples', '.img' ];

export async function buildRelease(repositoryRoot, releaseRoot = path.join(repositoryRoot, 'release')) {
	var entries = [];
	var tempRoot = path.join(path.dirname(releaseRoot), '.release-' + process.pid);
	var root, i;

	await removePath(tempRoot);
	await fs.mkdir(tempRoot, { recursive: true });

	try {
		for (i = 0; i < scriptRoots.length; i++)
			entries.push.apply(entries, await listFiles(path.join(repositoryRoot, scriptRoots[i]), '.jsx'));

		entries.sort();
		for (i = 0; i < entries.length; i++) {
			var relative = path.relative(repositoryRoot, entries[i]);
			await writeFile(
				path.join(tempRoot, relative),
				await bundleScript(entries[i], repositoryRoot)
			);
		}

		for (i = 0; i < releaseFiles.length; i++)
			await copyFile(path.join(repositoryRoot, releaseFiles[i]), path.join(tempRoot, releaseFiles[i]));
		for (i = 0; i < releaseFolders.length; i++) {
			root = path.join(repositoryRoot, releaseFolders[i]);
			await copyTree(root, path.join(tempRoot, releaseFolders[i]));
		}

		await removePath(releaseRoot);
		await fs.rename(tempRoot, releaseRoot);
		return entries;
	} catch (error) {
		await removePath(tempRoot);
		throw error;
	}
}

export async function bundleScript(entryPath, repositoryRoot = path.resolve(path.dirname(entryPath), '../..')) {
	var modules = [];
	var active = [];
	var seen = new Set();
	var expanded = await expandFile(entryPath, repositoryRoot, [], modules, active, seen, true);
	var entry = stripDirectives(expanded);
	var host = findHostCallback(entry);

	validateModules(modules);

	return insertHelpers(entry, host, modules);
}

async function expandFile(filePath, repositoryRoot, inheritedPaths, modules, active, seen, isEntry) {
	var absolute = path.resolve(filePath);
	var relative = displayPath(repositoryRoot, absolute);
	var source;
	var includePaths = inheritedPaths.slice();
	var output = [];
	var lines, i, match;

	if (active.indexOf(absolute) !== -1)
		throw new Error('Circular @include: ' + active.concat([ absolute ]).map(
			function (item) { return displayPath(repositoryRoot, item); }
		).join(' -> '));

	active.push(absolute);
	try {
		source = await fs.readFile(absolute, 'utf8');
		lines = source.split(/(\r?\n)/);
		for (i = 0; i < lines.length; i += 2) {
			match = lines[i].match(/^\s*\/\/\s*@includepath\s+(['"])(.*?)\1\s*;?\s*$/);
			if (match) {
				includePaths = parseIncludePaths(match[2], path.dirname(absolute));
				output.push(lines[i], lines[i + 1] || '');
				continue;
			}

			match = lines[i].match(/^\s*\/\/\s*@include\s+(['"])(.*?)\1\s*;?\s*$/);
			if (match) {
				var includedPath = await resolveInclude(match[2], absolute, includePaths);
				var moduleKey = path.resolve(includedPath);
				output.push(lines[i], lines[i + 1] || '');
				if (active.indexOf(moduleKey) !== -1)
					throw new Error('Circular @include: ' + active.concat([ moduleKey ]).map(
						function (item) { return displayPath(repositoryRoot, item); }
					).join(' -> '));
				if (seen.has(moduleKey)) continue;
				seen.add(moduleKey);
				modules.push.apply(
					modules,
					await expandIncludedFile(moduleKey, repositoryRoot, includePaths, active, seen)
				);
				continue;
			}

			if (/^\s*\/\/\s*@(include|includepath)\b/.test(lines[i]))
				throw new Error(relative + ': unsupported directive "' + lines[i].trim() + '"');
			output.push(lines[i], lines[i + 1] || '');
		}
	} catch (error) {
		if (error.code === 'ENOENT') throw new Error(relative + ': file not found');
		throw error;
	} finally {
		active.pop();
	}

	if (isEntry) return output.join('');
	return {
		path: absolute,
		name: path.basename(absolute),
		source: stripDirectives(output.join(''))
	};
}

async function expandIncludedFile(filePath, repositoryRoot, inheritedPaths, active, seen) {
	var expanded = [];
	var marker = path.resolve(filePath);
	var module = await expandFile(marker, repositoryRoot, inheritedPaths, expanded, active, seen, false);
	expanded.push(module);
	return expanded;
}

function validateModules(modules) {
	for (var i = 0; i < modules.length; i++) {
		var unexpected = findUnexpectedTopLevelCode(modules[i].source);
		if (unexpected)
			throw new Error(modules[i].name + ': unexpected top-level code "' + unexpected + '"');
	}
}

function insertHelpers(source, host, modules) {
	var helpers = renderModules(modules, host ? host.indent + '\t' : '');
	var result;

	if (modules.length === 0) return normalizeBlankLines(source);
	if (!host) {
		return normalizeBlankLines(source.replace(/\s*$/, '') + '\n\n'
			+ helpers
			+ '\n');
	}

	var helperText = '\n\n'
		+ helpers
		+ '\n';
	result = source.slice(0, host.close)
		+ helperText
		+ source.slice(host.close);
	return normalizeBlankLines(result);
}

function renderModules(modules, indent) {
	var blocks = [];
	for (var i = 0; i < modules.length; i++) {
		var body = modules[i].source.replace(/^\s+|\s+$/g, '');
		blocks.push(indentLines(body, indent));
	}
	return blocks.join('\n\n');
}

function normalizeBlankLines(source) {
	return source.replace(/\r?\n(?:[ \t]*\r?\n){2,}/g, '\n\n');
}

function findHostCallback(source) {
	var masked = maskNonCode(source);
	var call = /app\s*\.\s*doScript\s*\(\s*([A-Za-z_$][\w$]*)\s*,/.exec(masked);
	var functionMatch, name, start, open, close, lineStart;

	if (!call) return null;
	name = call[1];
	functionMatch = new RegExp('\\bfunction\\s+' + escapeRegExp(name) + '\\s*\\([^)]*\\)\\s*\\{').exec(masked);
	if (!functionMatch)
		throw new Error('Cannot locate app.doScript callback function "' + name + '"');

	start = functionMatch.index;
	open = masked.indexOf('{', start + functionMatch[0].length - 1);
	close = findMatchingBrace(masked, open);
	if (close === -1) throw new Error('Cannot find closing brace for app.doScript callback "' + name + '"');
	lineStart = source.lastIndexOf('\n', start) + 1;
	return {
		name: name,
		open: open,
		close: close,
		indent: source.slice(lineStart, start).match(/^[ \t]*/)[0]
	};
}

function findMatchingBrace(masked, open) {
	var depth = 0;
	for (var i = open; i < masked.length; i++) {
		if (masked[i] === '{') depth++;
		else if (masked[i] === '}' && --depth === 0) return i;
	}
	return -1;
}

function maskNonCode(source) {
	var output = source.split('');
	var i = 0;
	var quote, escaped, comment, regex, charClass;

	while (i < source.length) {
		if (quote) {
			if (source[i] === '\n') {
				quote = null;
			} else {
				escaped = source[i] === '\\';
				output[i] = ' ';
				if (escaped && i + 1 < source.length) {
					output[++i] = ' ';
				} else if (source[i] === quote) quote = null;
			}
			i++;
			continue;
		}

		if (comment === 'line') {
			if (source[i] === '\n') comment = null;
			else output[i] = ' ';
			i++;
			continue;
		}
		if (comment === 'block') {
			if (source[i] === '*' && source[i + 1] === '/') {
				output[i++] = ' ';
				output[i] = ' ';
				comment = null;
			} else if (source[i] !== '\n') output[i] = ' ';
			i++;
			continue;
		}
		if (regex) {
			if (source[i] === '\n') regex = null;
			else {
				escaped = source[i] === '\\';
				if (source[i] === '[') charClass = true;
				else if (source[i] === ']') charClass = false;
				if (source[i] === '/' && !charClass && !escaped) regex = null;
				output[i] = ' ';
				if (escaped && i + 1 < source.length) output[++i] = ' ';
			}
			i++;
			continue;
		}

		if (source[i] === '\'' || source[i] === '"') {
			quote = source[i];
			output[i] = ' ';
		} else if (source[i] === '/' && source[i + 1] === '/') {
			output[i++] = ' ';
			output[i] = ' ';
			comment = 'line';
		} else if (source[i] === '/' && source[i + 1] === '*') {
			output[i++] = ' ';
			output[i] = ' ';
			comment = 'block';
		} else if (source[i] === '/' && isRegexStart(source, i)) {
			output[i] = ' ';
			regex = true;
			charClass = false;
		}
		i++;
	}

	return output.join('');
}

function isRegexStart(source, index) {
	var previous = '';
	var keyword, match, i;
	for (i = index - 1; i >= 0 && /\s/.test(source[i]); i--) {}
	previous = source[i] || '';
	if (/[\(\[\{,:;=!?&|+\-*%]/.test(previous)) return true;
	keyword = source.slice(0, i + 1).match(/([A-Za-z_$][\w$]*)$/);
	match = keyword && /^(case|delete|do|else|in|instanceof|new|return|throw|typeof|void|yield)$/.test(keyword[1]);
	return !!match;
}

function findUnexpectedTopLevelCode(source) {
	var masked = maskNonCode(source);
	var i = 0;
	while (i < masked.length) {
		i += (masked.slice(i).match(/^\s*/)[0] || '').length;
		if (masked[i] === ';') {
			i++;
			continue;
		}
		if (masked.slice(i).match(/^function\b/)) {
			var open = masked.indexOf('{', i);
			if (open === -1) return masked.slice(i).trim().split('\n')[0];
			var close = findMatchingBrace(masked, open);
			if (close === -1) return masked.slice(i).trim().split('\n')[0];
			i = close + 1;
			continue;
		}
		return masked.slice(i).trim().split('\n')[0];
	}
	return '';
}

async function resolveInclude(includeName, includingPath, includePaths) {
	var candidates = [ path.resolve(path.dirname(includingPath), includeName) ];
	for (var i = 0; i < includePaths.length; i++)
		candidates.push(path.resolve(includePaths[i], includeName));

	for (i = 0; i < candidates.length; i++) {
		try {
			if ((await fs.stat(candidates[i])).isFile()) return candidates[i];
		} catch (error) {
			if (error.code !== 'ENOENT') throw error;
		}
	}
	throw new Error(displayPath(path.dirname(includingPath), includingPath)
		+ ': cannot resolve @include "' + includeName + '"');
}

function parseIncludePaths(value, base) {
	return value.split(';').filter(Boolean).map(function (item) {
		return path.resolve(base, item);
	});
}

function stripDirectives(source) {
	return source.replace(/^[ \t]*\/\/[ \t]*@(include|includepath)\b.*(?:\r?\n|$)/gm, '');
}

function indentLines(text, indent) {
	return text.split('\n').map(function (line) {
		return line ? indent + line : '';
	}).join('\n');
}

function escapeRegExp(text) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function displayPath(root, file) {
	return path.relative(root, file) || path.basename(file);
}

async function listFiles(folder, extension) {
	var result = [];
	var entries = await fs.readdir(folder, { withFileTypes: true });
	for (var i = 0; i < entries.length; i++) {
		var absolute = path.join(folder, entries[i].name);
		if (entries[i].isDirectory()) result.push.apply(result, await listFiles(absolute, extension));
		else if (entries[i].isFile()
			&& path.extname(entries[i].name) === extension
			&& !/-dev\.jsx$/i.test(entries[i].name)) result.push(absolute);
	}
	return result;
}

async function copyTree(source, destination) {
	var stats = await fs.stat(source);
	if (stats.isDirectory()) {
		await fs.mkdir(destination, { recursive: true });
		var entries = await fs.readdir(source);
		for (var i = 0; i < entries.length; i++) {
			if (entries[i] === '.DS_Store') continue;
			await copyTree(path.join(source, entries[i]), path.join(destination, entries[i]));
		}
	} else {
		await copyFile(source, destination);
	}
}

async function copyFile(source, destination) {
	await fs.mkdir(path.dirname(destination), { recursive: true });
	await fs.copyFile(source, destination);
}

async function writeFile(filePath, content) {
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(filePath, content);
}

async function removePath(filePath) {
	await fs.rm(filePath, { force: true, recursive: true });
}

async function main() {
	var repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
	var entries = await buildRelease(repositoryRoot);
	process.stdout.write('Built ' + entries.length + ' scripts in '
		+ path.join(repositoryRoot, 'release') + '\n');
}

if (process.argv[1]
	&& pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
	main().catch(function (error) {
		process.stderr.write(error.stack + '\n');
		process.exitCode = 1;
	});
}
