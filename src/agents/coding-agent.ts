'use agent';
import { createProvider } from '@earendil-works/pi-ai';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
import {
	setProvider,
	useAgentFinish,
	useModel,
	usePersistentState,
	useSandbox,
	useSkill,
	useTool,
} from '@flue/runtime';
import { local } from '@flue/runtime/node';
import { loadConfig } from '../shared/config.ts';
import type { GoalState, LastCheck } from '../shared/types.ts';
import {
	createMarkTaskCompleteTool,
	createReportBlockedTool,
	NEVER_RAN,
} from '../tools/goal-state.ts';
import { createRunChecksTool } from '../tools/run-checks.ts';
import { createWebSearchTool } from '../tools/web-search.ts';
import taskCompletionSkill from '../skills/task-completion/SKILL.md';

const config = loadConfig();

// ---------------------------------------------------------------------------
// Model provider: Gorombo Connect qwen4-35b-a3b-512k (D2), an
// OpenAI-compatible endpoint. Registered at module top level (not app.ts) so
// `flue run` — which loads only the agent module — works too.
//
// Note (spike S1): the endpoint echoes the model as `qwen4-35b-a3b-512k-test`
// (test alias). Verified live 2026-12-09: non-streaming, SSE streaming, and
// tool calling all work. If the runtime ever rejects the echoed model id,
// declare the model under the echoed id instead.
// ---------------------------------------------------------------------------
setProvider(
	createProvider({
		id: 'gorombo-connect',
		auth: {
			apiKey: {
				name: 'Gorombo Connect API key',
				resolve: async () => {
					const apiKey = process.env.GOROMBO_CONNECT_API_KEY;
					if (!apiKey) {
						throw new Error(
							'GOROMBO_CONNECT_API_KEY is not set. Add it to .env (never to the repo).',
						);
					}
					return { auth: { apiKey } };
				},
			},
		},
		models: [
			{
				id: 'qwen4-35b-a3b-512k',
				name: 'Qwen4 35B A3B (Gorombo Connect, 512k context)',
				api: 'openai-completions',
				provider: 'gorombo-connect',
				baseUrl: 'https://connect.gorombo.com/qwen/v1',
				reasoning: false,
				input: ['text'],
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
				contextWindow: 512_000,
				maxTokens: 16_384,
			},
		],
		api: openAICompletionsApi(),
	}),
);

const INITIAL_GOAL: GoalState = {
	phase: 'working',
	iteration: 0,
	noProgressStreak: 0,
	lastSignature: null,
	evidence: null,
	reason: null,
};

/**
 * The goal-completion coding agent (D1): works a goal in a target repository
 * until it is evidenced done or honestly escalated. The loop is bounded three
 * ways — an iteration cap, a no-progress detector, and the framework's own
 * 32-continuation-cycle ceiling — so it can never run eternally.
 */
export function CodingAgent() {
	useModel('gorombo-connect/qwen4-35b-a3b-512k');
	// D4: local() sandbox scoped to the target repo. Trusted host only —
	// this is a workspace scope, not a security isolation boundary.
	useSandbox(local({ cwd: config.workspace }));

	const [goal, setGoal] = usePersistentState<GoalState>('goal', INITIAL_GOAL);
	// Never-ran checks are an explicit sentinel, not undefined: state values
	// are JSON and cannot be unset (a finish-hook identity read would throw).
	const [, setLastCheck] = usePersistentState<LastCheck>('lastCheck', NEVER_RAN);
	const [, setSearches] = usePersistentState<number>('searches', 0);

	useSkill(taskCompletionSkill);
	useTool(createRunChecksTool({ setLastCheck }));
	useTool(createMarkTaskCompleteTool({ setGoal, setLastCheck }));
	useTool(createReportBlockedTool({ setGoal }));
	useTool(
		createWebSearchTool({
			setSearches,
			maxSearches: config.maxSearches,
			coordinatorUrl: config.coordinatorUrl,
			coordinatorModel: config.coordinatorModel,
		}),
	);

	// -------------------------------------------------------------------------
	// The enforcement seam: runs at every would-stop point. If the goal is not
	// evidenced complete and budget remains, append a signal sending the model
	// back to work within the same response. Done/stuck settle immediately.
	// -------------------------------------------------------------------------
	useAgentFinish((ctx) => {
		// Render-time snapshots can be stale inside a long response; the
		// identity-updater reads resolve through the attempt's write buffer.
		let latestGoal: GoalState | undefined;
		setGoal((previous) => {
			latestGoal = previous;
			return previous;
		});
		let latestCheck: LastCheck = NEVER_RAN;
		setLastCheck((previous) => {
			latestCheck = previous;
			return previous;
		});
		const current = latestGoal as GoalState;
		if (current.phase !== 'working') return; // done or stuck: settle

		const iteration = current.iteration + 1;
		const noProgressStreak =
			latestCheck.signature !== '' && latestCheck.signature === current.lastSignature
				? current.noProgressStreak + 1
				: 0;
		const lastSignature =
			latestCheck.signature !== '' ? latestCheck.signature : current.lastSignature;
		const next: GoalState = { ...current, iteration, noProgressStreak, lastSignature };

		// Bound 1: iteration cap.
		if (iteration > config.maxIterations) {
			setGoal({ ...next, phase: 'stuck' });
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-budget-exhausted',
				tagName: 'goal-loop',
				body: `The iteration budget (${config.maxIterations} recheck cycles) is exhausted. Stop working now. Report to the operator: what you completed, what remains, what blocked you, and the current state of the checks.`,
			});
			return;
		}

		// Bound 2: no-progress detector — identical check results three times
		// running means the model is not changing anything that matters.
		if (noProgressStreak >= 3) {
			setGoal({ ...next, phase: 'stuck' });
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-no-progress',
				tagName: 'goal-loop',
				body: 'Three consecutive check runs produced identical results — you are not making progress. Stop working. Report to the operator what you tried, what the checks show, and what you believe is blocking you.',
			});
			return;
		}

		setGoal(next);

		// Bound 3 (backstop): the framework itself caps continuation cycles at
		// 32 per response and fails the submission loudly beyond that.

		if (latestCheck.signature === '') {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-continue',
				tagName: 'goal-loop',
				body: 'The task is not evidenced complete yet. Run run_checks now. If the checks pass and the goal is met, call mark_task_complete with your evidence. If you cannot proceed, call report_blocked with a precise reason.',
			});
			return;
		}
		if (!latestCheck.passed) {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-checks-failing',
				tagName: 'goal-loop',
				body: 'The project checks are failing (see the run_checks output above). Fix the failures, then run run_checks again. Do not declare completion until the checks pass on the current state of the workspace.',
			});
			return;
		}
		ctx.append({
			kind: 'signal',
			type: 'goal-loop-declare',
			tagName: 'goal-loop',
			body: 'The checks are green. If the goal is met, call mark_task_complete with evidence: what you changed and why it satisfies the goal. If not, keep working.',
		});
	});

	return [
		`You are a coding agent. Your workspace is the target repository at ${config.workspace}. Everything you do happens there; never touch files outside it.`,
		'',
		'## Working agreement',
		'1. Understand the goal from the user\'s message. Investigate the repository before changing anything (read, grep, glob).',
		'2. Make the smallest set of changes that satisfies the goal.',
		'3. Verify with run_checks after every meaningful change. Read failures carefully and fix them.',
		'4. When the checks pass and the goal is met, call mark_task_complete with evidence: what you changed, why it meets the goal, and the check results.',
		'5. If you cannot proceed (missing information, a decision only the operator can make, an environment failure), call report_blocked with a precise reason. Do not guess, and do not loop.',
		'',
		'## Hard rules',
		'- Never declare completion without green checks. mark_task_complete refuses otherwise.',
		'- Keep every change inside the workspace. Git is the audit trail.',
		'- web_search is for public facts only (library versions, docs, current events). Never put private file contents, credentials, or anything secret from this repository into a search query. Cite only URLs the search actually returned.',
		`- Your recheck budget is ${config.maxIterations} cycles. The framework stops you if you loop; investigate deeply before editing and verify after every change so you spend them well.`,
		'- A clear blocked report beats an eternal loop. When stuck, report honestly and stop.',
	].join('\n');
}
