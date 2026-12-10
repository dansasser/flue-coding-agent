import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discoverCheck } from '../src/tools/check-discovery.ts';

/** In-memory reader over a file map + directory map. */
function reader(
	files: Record<string, string>,
	dirs: Record<string, string[]> = {},
) {
	return {
		async exists(p: string) {
			return p in files || p in dirs;
		},
		async readFile(p: string) {
			if (p in files) return files[p];
			throw new Error(`ENOENT: ${p}`);
		},
		async readdir(p: string) {
			if (p in dirs) return dirs[p];
			throw new Error(`ENOENT: ${p}`);
		},
	};
}

const PKG_TEST = JSON.stringify({ name: 'x', scripts: { test: 'ubq', build: 'tsc' } });

test('package.json test script -> npm test (no lockfile)', async () => {
	const found = await discoverCheck(reader({ 'package.json': PKG_TEST }));
	assert.ok(found);
	assert.equal(found.command, 'npm test');
	assert.match(found.source, /package\.json scripts\.test/);
	assert.equal(found.manifestHash.length, 16);
});

test('pnpm-lock.yaml -> pnpm test', async () => {
	const found = await discoverCheck(
		reader({ 'package.json': PKG_TEST, 'pnpm-lock.yaml': 'lockfileVersion: 9' }),
	);
	assert.ok(found);
	assert.equal(found.command, 'pnpm test');
});

test('yarn.lock -> yarn test', async () => {
	const found = await discoverCheck(
		reader({ 'package.json': PKG_TEST, 'yarn.lock': '# yarn lockfile' }),
	);
	assert.ok(found);
	assert.equal(found.command, 'yarn test');
});

test('bun.lock -> bun test', async () => {
	const found = await discoverCheck(
		reader({ 'package.json': PKG_TEST, 'bun.lock': '{}' }),
	);
	assert.ok(found);
	assert.equal(found.command, 'bun test');
});

test('placeholder test script falls through to Makefile', async () => {
	const found = await discoverCheck(
		reader({
			'package.json': JSON.stringify({
				name: 'x',
				scripts: { test: 'echo "Error: no test specified" && exit 1' },
			}),
			Makefile: 'all:\n\techo hi\n\ntest:\n\tnode --test\n',
		}),
	);
	assert.ok(found);
	assert.equal(found.command, 'make test');
	assert.match(found.source, /Makefile/);
});

test('Makefile without test target is not confident', async () => {
	const found = await discoverCheck(
		reader({ 'Makefile': 'all:\n\techo hi\ntesting:\n\techo t\n' }),
	);
	assert.equal(found, null);
});

test('CI workflow test step discovered', async () => {
	const found = await discoverCheck(
		reader(
			{ '.github/workflows/ci.yml': 'jobs:\n  test:\n    steps:\n      - run: npm test\n' },
			{ '.github/workflows': ['ci.yml'] },
		),
	);
	assert.ok(found);
	assert.equal(found.command, 'npm test');
	assert.match(found.source, /ci\.yml/);
});

test('CI workflow with no test run is not confident', async () => {
	const found = await discoverCheck(
		reader(
			{ '.github/workflows/ci.yml': 'jobs:\n  build:\n    steps:\n      - run: npm run build\n' },
			{ '.github/workflows': ['ci.yml'] },
		),
	);
	assert.equal(found, null);
});

test('jest config -> npx jest', async () => {
	const found = await discoverCheck(reader({ 'jest.config.js': 'module.exports = {};' }));
	assert.ok(found);
	assert.equal(found.command, 'npx jest');
});

test('vitest config -> npx vitest run', async () => {
	const found = await discoverCheck(reader({ 'vitest.config.ts': 'export default {};' }));
	assert.ok(found);
	assert.equal(found.command, 'npx vitest run');
});

test('mocharc -> npx mocha', async () => {
	const found = await discoverCheck(reader({ '.mocharc.yml': 'spec: test/' }));
	assert.ok(found);
	assert.equal(found.command, 'npx mocha');
});

test('precedence: package.json beats Makefile beats runners', async () => {
	const found = await discoverCheck(
		reader({
			'package.json': PKG_TEST,
			Makefile: 'test:\n\techo t\n',
			'jest.config.js': 'module.exports = {};',
		}),
	);
	assert.ok(found);
	assert.equal(found.command, 'npm test');
	assert.match(found.source, /package\.json/);
});

test('empty repo -> null', async () => {
	const found = await discoverCheck(reader({ 'README.md': '# hi' }));
	assert.equal(found, null);
});

test('malformed package.json falls through without crashing', async () => {
	const found = await discoverCheck(
		reader({ 'package.json': '{ not json', Makefile: 'test:\n\techo t\n' }),
	);
	assert.ok(found);
	assert.equal(found.command, 'make test');
});

test('manifestHash is content-keyed and stable', async () => {
	const a = await discoverCheck(reader({ 'package.json': PKG_TEST }));
	const b = await discoverCheck(reader({ 'package.json': PKG_TEST }));
	const c = await discoverCheck(reader({ 'package.json': PKG_TEST.replace('ubq', 'uvu') }));
	assert.ok(a && b && c);
	assert.equal(a.manifestHash, b.manifestHash);
	assert.notEqual(a.manifestHash, c.manifestHash);
});

test('no package.json -> empty manifestHash', async () => {
	const found = await discoverCheck(reader({ Makefile: 'test:\n\techo t\n' }));
	assert.ok(found);
	assert.equal(found.manifestHash, '');
});