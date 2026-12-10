import path from 'node:path';

export interface AgentConfig {
	/** Absolute path to the target repository the agent works in. */
	workspace: string;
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

/**
 * Reads agent configuration from the environment. Called at module load, so
 * `.env` must be loaded first (`flue run` and `vite dev` do that).
 */
export function loadConfig(): AgentConfig {
	const wsEnv = process.env.CODE_AGENT_WORKSPACE?.trim();
	const workspace = path.resolve(
		wsEnv && wsEnv.length > 0 ? wsEnv : path.join(process.cwd(), 'workspaces', 'default'),
	);
	return {
		workspace,
		maxIterations: positiveInt('CODE_AGENT_MAX_ITERATIONS', 12),
		maxSearches: positiveInt('CODE_AGENT_MAX_SEARCHES', 3),
		nodeAttemptCap: positiveInt('CODE_AGENT_NODE_ATTEMPTS', 4),
		connectBaseUrl: process.env.GOROMBO_CONNECT_BASE_URL?.trim() || 'https://connect.gorombo.com/qwen/v1',
	};
}
