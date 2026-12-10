import { defineTool } from '@flue/runtime';
import * as v from 'valibot';
import type { ConventionsBriefState } from '../shared/types.ts';
import { readLatest } from './goal-state.ts';

/**
 * Repo-conventions brief (amendment 4, R14): assembles a bounded brief from
 * the target repo's OWN convention artifacts and records it in durable state.
 * The brief guides every change the agent makes; the repo's docs win over
 * generic defaults on conflict. Idempotent: re-calling returns the recorded
 * brief instead of re-assembling.
 */

/** Per-file content cap (chars). */
const FILE_CAP = 1_500;
/** Total brief cap (chars). */
const BRIEF_CAP = 8_000;
/** Cap on .claude/*.md files folded in. */
const CLAUDE_FILES_CAP = 3;

const BRIEF_FILES = [
	'CONTRIBUTING.md',
	'README.md',
	'AGENTS.md',
	'CLAUDE.md',
	'.prettierrc',
	'.prettierrc.json',
	'.prettierrc.js',
	'.oxlintrc.json',
	'oxlint.config.ts',
	'eslint.config.js',
	'.eslintrc.json',
	'tsconfig.json',
];

interface BriefReader {
	exists(path: string): Promise<boolean>;
	readFile(path: string): Promise<string>;
	readdir(path: string): Promise<string[]>;
	exec(
		command: string,
		options?: { signal?: AbortSignal },
	): Promise<{ exitCode: number; stdout: string; stderr: string }>;
}

function bound(text: string, cap: number): string {
	const trimmed = text.trim();
	if (trimmed.length <= cap) return trimmed;
	return `${trimmed.slice(0, cap)}\n... [truncated]`;
}

async function section(reader: BriefReader, label: string, cap: number): Promise<string | null> {
	try {
		if (!(await reader.exists(label))) return null;
		const text = await reader.readFile(label);
		if (!text.trim()) return null;
		return `### ${label}\n${bound(text, cap)}`;
	} catch {
		return null;
	}
}

export interface ConventionsBriefSetters {
	setConventionsBrief: (value: ConventionsBriefState | ((previous: ConventionsBriefState) => ConventionsBriefState)) => void;
}

export function createConventionsBriefTool(setters: ConventionsBriefSetters) {
	return defineTool({
		name: 'assemble_conventions_brief',
		description:
			"Assemble the repo-conventions brief for this workspace: reads the repository's own convention artifacts (CONTRIBUTING, README, agent-instruction files, lint/format configs, tsconfig) and recent commit-message style, then records the brief in durable state. Call this FIRST on a repo job — the brief guides every change you make; follow the repo's own conventions over generic defaults. Idempotent: calling it again returns the recorded brief.",
		input: v.object({}),
		harness: true,
		async run({ harness, signal }) {
			const existing = readLatest(setters.setConventionsBrief);
			if (existing.assembled) {
				return {
					output: {
						assembled: true,
						alreadyRecorded: true,
						recordedAt: existing.at,
						brief: existing.text,
					},
				};
			}
			const reader = harness.sandbox;
			const parts: string[] = [];
			for (const file of BRIEF_FILES) {
				const s = await section(reader, file, FILE_CAP);
				if (s) parts.push(s);
			}
			// .claude/ instruction files, if present.
			try {
				if (await reader.exists('.claude')) {
					const files = (await reader.readdir('.claude'))
						.filter((f) => f.endsWith('.md'))
						.sort()
						.slice(0, CLAUDE_FILES_CAP);
					for (const f of files) {
						const s = await section(reader, `.claude/${f}`, 1_000);
						if (s) parts.push(s);
					}
				}
			} catch {
				// listing unavailable — skip
			}
			// Recent commit-message style.
			try {
				const log = await reader.exec('git log --oneline -10', { signal });
				if (log.exitCode === 0 && log.stdout.trim()) {
					parts.push(`### Recent commit messages\n${bound(log.stdout, 1_000)}`);
				}
			} catch {
				// git unavailable — skip
			}
			const text =
				parts.length > 0
					? bound(
							`# Repo conventions brief\nFollow the repository's own conventions over generic defaults; on conflict, the repo's docs win.\n\n${parts.join('\n\n')}`,
							BRIEF_CAP,
						)
					: 'No convention artifacts found in this repository. Follow the existing code style, the repo\'s own defaults, and the goal as stated.';
			const at = new Date().toISOString();
			setters.setConventionsBrief({ assembled: true, text, at });
			return { output: { assembled: true, alreadyRecorded: false, recordedAt: at, brief: text } };
		},
	});
}