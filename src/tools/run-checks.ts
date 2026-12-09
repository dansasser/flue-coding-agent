import { createHash } from 'node:crypto';
import { defineTool } from '@flue/runtime';
import * as v from 'valibot';
import type { CheckResult, CheckSpec, LastCheck } from '../shared/types.ts';

/** Per-check wall-clock deadline. */
const CHECK_TIMEOUT_MS = 120_000;
/** Signature recorded when a repository has no checks configured. */
export const NO_CHECKS_SIGNATURE = 'no-checks-configured';
/** Failures are returned verbosely (this many chars); success stays terse. */
const FAIL_CAP = 6_000;
const PASS_CAP = 500;

function bound(text: string, cap: number): string {
	if (text.length <= cap) return text;
	return `${text.slice(0, cap)}\n... [truncated ${text.length - cap} chars]`;
}

/**
 * Loads the repository's check configuration from the workspace:
 * `agent-checks.json` takes precedence; otherwise a package.json `test`
 * script becomes a single `test` check run via `npm test`.
 * Returns null when no checks are configured.
 */
async function loadChecks(sandbox: {
	exists(path: string): Promise<boolean>;
	readFile(path: string): Promise<string>;
}): Promise<CheckSpec[] | null> {
	if (await sandbox.exists('agent-checks.json')) {
		let parsed: unknown;
		try {
			parsed = JSON.parse(await sandbox.readFile('agent-checks.json'));
		} catch {
			throw new Error('agent-checks.json is not valid JSON.');
		}
		const checks = (parsed as { checks?: unknown }).checks;
		if (
			!Array.isArray(checks) ||
			checks.length === 0 ||
			!checks.every(
				(c) =>
					typeof c === 'object' && c !== null &&
					typeof (c as CheckSpec).name === 'string' &&
					typeof (c as CheckSpec).command === 'string',
			)
		) {
			throw new Error('agent-checks.json must contain a non-empty "checks" array of {name, command}.');
		}
		return checks as CheckSpec[];
	}
	if (await sandbox.exists('package.json')) {
		let pkg: { scripts?: Record<string, string> };
		try {
			pkg = JSON.parse(await sandbox.readFile('package.json'));
		} catch {
			pkg = {};
		}
		const testScript = pkg.scripts?.test;
		if (testScript && !testScript.includes('no test specified')) {
			return [{ name: 'test', command: 'npm test' }];
		}
	}
	return null;
}

/** Mirrors Flue's persistent-state setter shape (not re-exported by @flue/runtime). */
type StateSetter<T> = (value: T | ((previous: T) => T)) => void;

export interface RunChecksSetters {
	setLastCheck: StateSetter<LastCheck>;
}

/**
 * The deterministic recheck mechanism: runs the repository's configured
 * checks, records the outcome in durable state (for the goal loop and the
 * no-progress detector), and returns bounded output to the model.
 *
 * Success is reported tersely; failures verbosely, so the model can react.
 */
export function createRunChecksTool(setters: RunChecksSetters) {
	return defineTool({
		name: 'run_checks',
		description:
			"Run the target repository's configured project checks (from agent-checks.json, or the package.json test script) and report pass/fail. Call this after every meaningful change to verify the workspace is healthy. Completion cannot be declared while checks fail or have never run. Returns each check's name, exit code, and bounded output.",
		input: v.object({}),
		harness: true,
		timeoutMs: CHECK_TIMEOUT_MS * 4,
		async run({ harness, signal }) {
			const sandbox = harness.sandbox;
			const specs = await loadChecks(sandbox);
			if (specs === null) {
				// Record the no-checks outcome so the goal loop can recognize
				// it (completion can never be evidenced here; the loop should
				// route to an honest blocked report, not burn budget).
				const lastCheck: LastCheck = {
					signature: NO_CHECKS_SIGNATURE,
					passed: false,
					ranAt: new Date().toISOString(),
					results: [
						{
							name: 'configuration',
							exitCode: -1,
							output:
								'No checks are configured for this repository.',
						},
					],
				};
				setters.setLastCheck(lastCheck);
				return {
					output: {
						passed: false,
						configured: false,
						message:
							'No checks are configured for this repository. Add agent-checks.json ({"checks":[{"name":"...","command":"..."}]}) or a package.json test script. Completion cannot be evidenced without checks.',
					},
				};
			}
			const results: CheckResult[] = [];
			for (const spec of specs) {
				const r = await sandbox.exec(spec.command, {
					timeoutMs: CHECK_TIMEOUT_MS,
					signal,
				});
				const combined = [r.stdout, r.stderr].filter((s) => s.length > 0).join('\n');
				results.push({
					name: spec.name,
					exitCode: r.exitCode,
					output: bound(combined, r.exitCode === 0 ? PASS_CAP : FAIL_CAP),
				});
			}
			const passed = results.every((r) => r.exitCode === 0);
			const signature = createHash('sha256')
				.update(results.map((r) => `${r.name}|${r.exitCode}|${r.output.slice(-800)}`).join('\n'))
				.digest('hex')
				.slice(0, 16);
			const lastCheck: LastCheck = {
				signature,
				passed,
				ranAt: new Date().toISOString(),
				results,
			};
			setters.setLastCheck(lastCheck);
			return {
				output: {
					passed,
					configured: true,
					signature,
					checks: results.map(({ name, exitCode, output }) => ({ name, exitCode, output })),
				},
			};
		},
	});
}
