import fs from 'node:fs';
import path from 'node:path';

/**
 * Budget profile (amendment 4, R15): repo-level jobs run under larger caps
 * than task-level jobs. Selected explicitly (`CODE_AGENT_PROFILE=repo|task`)
 * or auto-detected (workspace root has `.git` + a package manifest).
 */
export type BudgetProfile = 'repo' | 'task';

/** Manifests that mark a workspace as a package repo (auto-detection). */
const PACKAGE_MANIFESTS = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod'];

function detectRepoProfile(workspace: string): boolean {
	try {
		if (!fs.existsSync(path.join(workspace, '.git'))) return false;
		return PACKAGE_MANIFESTS.some((m) => fs.existsSync(path.join(workspace, m)));
	} catch {
		return false;
	}
}

export interface AgentConfig {
	/** Absolute path to the target repository the agent works in. */
	workspace: string;
	/** Budget profile in effect (amendment 4, R15). */
	profile: BudgetProfile;
	/** Max recheck cycles (finish points where work continues) before escalation. */
	maxIterations: number;
	/** Max web_search calls per session. */
	maxSearches: number;
	/** Max finish-point attempts per running node before it is failed + escalated. */
	nodeAttemptCap: number;
	/** OpenAI-compatible Gorombo Connect base URL. */
	connectBaseUrl: string;
}

function positiveInt(name: string, fallback: number): number {
	const raw = process.env[name]?.trim();
	if (!raw) return fallback;
	const n = Number.parseInt(raw, 10);
	return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Profile cap defaults (amendment 4; env overrides win). */
const PROFILE_CAPS: Record<BudgetProfile, { maxIterations: number; maxSearches: number; nodeAttemptCap: number }> = {
	task: { maxIterations: 12, maxSearches: 3, nodeAttemptCap: 4 },
	repo: { maxIterations: 24, maxSearches: 5, nodeAttemptCap: 6 },
};

/**
 * Reads agent configuration from the environment. Called at module load, so
 * `.env` must be loaded first (`flue run` and `vite dev` do that).
 */
export function loadConfig(): AgentConfig {
	const wsEnv = process.env.CODE_AGENT_WORKSPACE?.trim();
	const workspace = path.resolve(
		wsEnv && wsEnv.length > 0 ? wsEnv : path.join(process.cwd(), 'workspaces', 'default'),
	);
	const profileEnv = process.env.CODE_AGENT_PROFILE?.trim().toLowerCase();
	const profile: BudgetProfile =
		profileEnv === 'repo' || profileEnv === 'task'
			? profileEnv
			: detectRepoProfile(workspace)
				? 'repo'
				: 'task';
	const caps = PROFILE_CAPS[profile];
	return {
		workspace,
		profile,
		maxIterations: positiveInt('CODE_AGENT_MAX_ITERATIONS', caps.maxIterations),
		maxSearches: positiveInt('CODE_AGENT_MAX_SEARCHES', caps.maxSearches),
		nodeAttemptCap: positiveInt('CODE_AGENT_NODE_ATTEMPTS', caps.nodeAttemptCap),
		connectBaseUrl: process.env.GOROMBO_CONNECT_BASE_URL?.trim() || 'https://connect.gorombo.com/qwen/v1',
	};
}
