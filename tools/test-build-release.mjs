import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { bundleScript } from './build-release.mjs';

var tests = [];

tests.push([ 'bundles nested helpers once inside the host callback', async function () {
	var fixture = await makeFixture({
		'Test.jsx': [
			"// @includepath './lib';",
			"// @include 'outer.jsxinc';",
			"// @include 'outer.jsxinc';",
			'var result;',
			'app.doScript(main, ScriptLanguage.JAVASCRIPT);',
			'function main() {',
			'\tresult = outer();',
			'',
			'',
			'\t// Closing up',
			'}'
		].join('\n'),
		'lib/outer.jsxinc': [
			"// @include 'inner.jsxinc';",
			'function outer() { return inner(); }'
		].join('\n'),
		'lib/inner.jsxinc': 'function inner() { return 42; }'
	});

	var bundled = await bundleScript(fixture.file('Test.jsx'), fixture.root);
	assert.equal((bundled.match(/function outer\(/g) || []).length, 1);
	assert.equal((bundled.match(/function inner\(/g) || []).length, 1);
	assert.equal(bundled.includes('@include'), false);
	assert.equal(/Bundled helpers|BEGIN .*\.jsxinc|END .*\.jsxinc/.test(bundled), false);
	assert.equal(/\r?\n[ \t]*\r?\n[ \t]*\r?\n/.test(bundled), false);
	assert.ok(bundled.indexOf('function outer') > bundled.indexOf('result = outer()'));
	assert.equal(bundled.includes('\n\t// Closing up'), true);
	assert.equal(bundled.includes('\n\tfunction outer'), true);

	var context = {};
	context.app = { doScript: function (callback) { callback(); } };
	context.ScriptLanguage = { JAVASCRIPT: 1 };
	vm.runInNewContext(bundled, context);
	assert.equal(context.result, 42);
	await fixture.cleanup();
} ]);

tests.push([ 'rejects unexpected helper-level declarations', async function () {
	var fixture = await makeFixture({
		'Test.jsx': [
			"// @includepath './lib';",
			"// @include 'unexpected.jsxinc';",
			'app.doScript(main, ScriptLanguage.JAVASCRIPT);',
			'function main() {}'
		].join('\n'),
		'lib/unexpected.jsxinc': [
			'var hiddenState = [];',
			'function helper() {}'
		].join('\n')
	});

	await assert.rejects(
		bundleScript(fixture.file('Test.jsx'), fixture.root),
		/unexpected top-level code/
	);
	await fixture.cleanup();
} ]);

tests.push([ 'reports missing and circular includes', async function () {
	var missing = await makeFixture({
		'Test.jsx': [
			"// @include 'missing.jsxinc';",
			'app.doScript(main, ScriptLanguage.JAVASCRIPT);',
			'function main() {}'
		].join('\n')
	});
	await assert.rejects(
		bundleScript(missing.file('Test.jsx'), missing.root),
		/cannot resolve @include "missing\.jsxinc"/
	);
	await missing.cleanup();

	var circular = await makeFixture({
		'Test.jsx': [
			"// @includepath './lib';",
			"// @include 'a.jsxinc';",
			'app.doScript(main, ScriptLanguage.JAVASCRIPT);',
			'function main() {}'
		].join('\n'),
		'lib/a.jsxinc': "// @include 'b.jsxinc';\nfunction a() {}",
		'lib/b.jsxinc': "// @include 'a.jsxinc';\nfunction b() {}"
	});
	await assert.rejects(
		bundleScript(circular.file('Test.jsx'), circular.root),
		/Circular @include/
	);
	await circular.cleanup();
} ]);

tests.push([ 'rejects unsupported include syntax', async function () {
	var fixture = await makeFixture({
		'Test.jsx': [
			'// @include helper.jsxinc',
			'app.doScript(main, ScriptLanguage.JAVASCRIPT);',
			'function main() {}'
		].join('\n')
	});

	await assert.rejects(
		bundleScript(fixture.file('Test.jsx'), fixture.root),
		/unsupported directive/
	);
	await fixture.cleanup();
} ]);

tests.push([ 'keeps helpers global for scripts without a host callback', async function () {
	var fixture = await makeFixture({
		'Test.jsx': [
			"// @includepath './lib';",
			"// @include 'helper.jsxinc';",
			'app.doScript("helper()", ScriptLanguage.JAVASCRIPT);'
		].join('\n'),
		'lib/helper.jsxinc': 'function helper() {}'
	});

	var bundled = await bundleScript(fixture.file('Test.jsx'), fixture.root);
	assert.ok(bundled.indexOf('function helper()') > bundled.indexOf('app.doScript'));
	await fixture.cleanup();
} ]);

async function makeFixture(files) {
	var root = await fs.mkdtemp(path.join(os.tmpdir(), 'indentz-build-'));
	var entries = Object.keys(files);
	for (var i = 0; i < entries.length; i++) {
		var file = path.join(root, entries[i]);
		await fs.mkdir(path.dirname(file), { recursive: true });
		await fs.writeFile(file, files[entries[i]]);
	}
	return {
		root: root,
		file: function (relative) { return path.join(root, relative); },
		cleanup: function () { return fs.rm(root, { recursive: true, force: true }); }
	};
}

var failures = 0;
for (var i = 0; i < tests.length; i++) {
	try {
		await tests[i][1]();
		process.stdout.write('ok - ' + tests[i][0] + '\n');
	} catch (error) {
		failures++;
		process.stderr.write('not ok - ' + tests[i][0] + '\n' + error.stack + '\n');
	}
}

if (failures > 0) process.exitCode = 1;
