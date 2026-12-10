'use agent';
import { createProvider } from '@earendil-works/pi-ai';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
import {
	setProvider,
	useAgentFinish,
	useInitialData,
	useModel,
	usePersistentState,
	useSandbox,
	useSkill,
	useTool,
} from '@flue/runtime';
import { local } from '@flue/runtime/node';
import { guardSandboxFactory } from '../shared/guarded-sandbox.ts';
import * as v from 'valibot';
import { loadConfig } from '../shared/config.ts';
import { deriveReady } from '../shared/types.ts';
import type {
	ConventionsBriefState,
	DiscoveredCheckState,
	GoalState,
	LastCheck,
	TaskGraph,
} from '../shared/types.ts';
import { EMPTY_GRAPH, NO_BRIEF, NO_DISCOVERY } from '../shared/types.ts';
import {
	createMarkTaskCompleteTool,
	createReportBlockedTool,
	NEVER_RAN,
} from '../tools/goal-state.ts';
import { createRunChecksTool, NO_CHECKS_SIGNATURE } from '../tools/run-checks.ts';
import { createUpdatePlanTool } from '../tools/update-plan.ts';
import { createWebSearchTool } from '../tools/web-search.ts';
import { createGitSnapshotTool } from '../tools/git-snapshot.ts';
import { createConventionsBriefTool } from '../tools/conventions-brief.ts';
import taskCompletionSkill from '../skills/task-completion/SKILL.md';

const config = loadConfig();

// ---------------------------------------------------------------------------
// Model provider: Gorombo Connect qwen4-35b-a3b-512k (D2), an
// OpenAI-compatible endpoint. Registered at module top level (not app.ts) so
// `flue run` — which loads only the agent module — works too.
//
// Note (spike S1, resolved): the endpoint echoes the model as
// `qwen4-35b-a3b-512k-test` (test alias); the runtime accepted the declared
// id on both CLI and HTTP without complaint.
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
				baseUrl: config.connectBaseUrl,
				reasoning: false,
				input: ['text', 'image'],
				compat: { sendSessionAffinityHeaders: true, sessionAffinityFormat: 'openai-nosession' },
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

/** Optional structured briefing (R12) — a dispatch target's contract. */
interface Briefing {
	goal?: string;
	workspace?: string;
	maxIterations?: number;
}

/**
 * The goal-completion coding agent (D1 + amendment 2): works a goal in a
 * target repository through an evidence-gated task graph until it is done or
 * honestly escalated. The loop is bounded: a global iteration cap, a
 * no-progress detector, per-node attempt caps, and the framework's own
 * 32-continuation-cycle ceiling — it can never run eternally.
 */
export function CodingAgent() {
	const briefing = useInitialData<Briefing | undefined>();
	const maxIterations =
		briefing?.maxIterations && briefing.maxIterations > 0
			? briefing.maxIterations
			: config.maxIterations;
	const workspace = briefing?.workspace?.trim() || config.workspace;

	useModel('gorombo-connect/qwen4-35b-a3b-512k');
	// D4 (amended 2026-12-10): local() sandbox scoped to the target repo,
	// wrapped in a first-party workspace-confinement guard. The guard enforces
	// at the sandbox fs layer that file tools cannot read/write outside the
	// workspace (vanilla local() does not — verified empirically; see
	// src/shared/guarded-sandbox.ts). exec is not confined — that is inherent
	// to giving the agent a shell; this agent runs on any computer the operator
	// chooses, and stronger isolation (container/VM) is a per-deployment
	// operator choice, not a property of the agent.
	useSandbox(guardSandboxFactory(local({ cwd: workspace })));

	const [goal, setGoal] = usePersistentState<GoalState>('goal', INITIAL_GOAL);
	// Never-ran checks are an explicit sentinel, not undefined: state values
	// are JSON and cannot be unset (a finish-hook identity read would throw).
	const [, setLastCheck] = usePersistentState<LastCheck>('lastCheck', NEVER_RAN);
	const [, setSearches] = usePersistentState<number>('searches', 0);
	const [taskGraph, setTaskGraph] = usePersistentState<TaskGraph>('taskGraph', EMPTY_GRAPH);
	// Stage 3 (amendment 4): discovery cache + conventions brief, both with
	// explicit sentinels (never-ran is a value, not undefined).
	const [, setDiscoveredCheck] = usePersistentState<DiscoveredCheckState>(
		'discoveredCheck',
		NO_DISCOVERY,
	);
	const [, setConventionsBrief] = usePersistentState<ConventionsBriefState>(
		'conventionsBrief',
		NO_BRIEF,
	);

	useSkill(taskCompletionSkill);
	useTool(createUpdatePlanTool({ setTaskGraph }));
	useTool(createRunChecksTool({ setLastCheck, setDiscoveredCheck }));
	useTool(
		createMarkTaskCompleteTool(
			{ setGoal, setLastCheck, setTaskGraph },
			{ repoProfile: config.profile === 'repo' },
		),
	);
	useTool(createReportBlockedTool({ setGoal }));
	useTool(createWebSearchTool({ setSearches, maxSearches: config.maxSearches }));
	useTool(createGitSnapshotTool());
	useTool(createConventionsBriefTool({ setConventionsBrief }));

	// -------------------------------------------------------------------------
	// The enforcement seam: runs at every would-stop point. Inspects the task
	// graph and check state; if the goal is not evidenced complete and budget
	// remains, append a signal sending the model back to work — naming the next
	// ready node. Done/stuck settle immediately.
	// -------------------------------------------------------------------------
	useAgentFinish((ctx) => {
		// Render-time snapshots can be stale inside a long response; the
		// identity-updater reads resolve through the attempt's write buffer.
		let latestGoal: GoalState = INITIAL_GOAL;
		setGoal((previous) => {
			latestGoal = previous;
			return previous;
		});
		let latestCheck: LastCheck = NEVER_RAN;
		setLastCheck((previous) => {
			latestCheck = previous;
			return previous;
		});
		let latestGraph: TaskGraph = EMPTY_GRAPH;
		setTaskGraph((previous) => {
			latestGraph = previous;
			return previous;
		});
		let latestBrief: ConventionsBriefState = NO_BRIEF;
		setConventionsBrief((previous) => {
			latestBrief = previous;
			return previous;
		});
		if (latestGoal.phase !== 'working') return; // done or stuck: settle

		const iteration = latestGoal.iteration + 1;
		const noProgressStreak =
			latestCheck.signature !== '' && latestCheck.signature === latestGoal.lastSignature
				? latestGoal.noProgressStreak + 1
				: 0;
		const lastSignature =
			latestCheck.signature !== '' ? latestCheck.signature : latestGoal.lastSignature;
		const next: GoalState = {
			...latestGoal,
			iteration,
			noProgressStreak,
			lastSignature,
		};

		// Bound 1: global iteration cap.
		if (iteration > maxIterations) {
			setGoal({ ...next, phase: 'stuck' });
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-budget-exhausted',
				tagName: 'goal-loop',
				body: `The iteration budget (${maxIterations} recheck cycles) is exhausted. Stop working now. Report to the operator: what you completed, what remains, what blocked you, and the current state of the checks and plan.`,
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

		// Bound 3: per-node attempt caps. Running nodes consume one attempt per
		// would-stop point; exceeding the cap fails the node and escalates.
		let overCapNodeId: string | null = null;
		let attemptsChanged = false;
		const nodesAfterAttempts = latestGraph.nodes.map((n) => {
			if (n.status !== 'running') return n;
			attemptsChanged = true;
			const attempts = n.attempts + 1;
			if (attempts > config.nodeAttemptCap && overCapNodeId === null) {
				overCapNodeId = n.id;
			}
			return { ...n, attempts };
		});
		if (overCapNodeId !== null) {
			const escalated = nodesAfterAttempts.map((n) =>
				n.id === overCapNodeId ? { ...n, status: 'failed' as const } : n,
			);
			setTaskGraph({ ...latestGraph, nodes: escalated });
			setGoal({ ...next, phase: 'stuck' });
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-node-attempt-cap',
				tagName: 'goal-loop',
				body: `Node ${overCapNodeId} exceeded its attempt cap (${config.nodeAttemptCap}) and has been marked failed. Stop retrying it. Report to the operator: what the node was trying to do, what you tried, and what you believe is blocking you — or revise the plan via update_plan if a different approach is warranted.`,
			});
			return;
		}

		setGoal(next);
		if (attemptsChanged) {
			setTaskGraph({ ...latestGraph, nodes: nodesAfterAttempts });
		}

		const checksHaveRun = latestCheck.signature !== '';
		const allVerified =
			latestGraph.nodes.length > 0 &&
			latestGraph.nodes.every((n) => n.status === 'verified');

		// Branch: no plan yet — plan first, even for trivial tasks.
		if (latestGraph.nodes.length === 0) {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-plan-first',
				tagName: 'goal-loop',
				body: 'There is no task plan yet. Call update_plan to create one: break the goal into nodes with dependencies (a trivial task may be a single node). Then start working the ready node. Remember: completion requires every node verified with evidence AND green checks.',
			});
			return;
		}

		// Branch (stage 3): repo job without a conventions brief — orient first.
		if (config.profile === 'repo' && !latestBrief.assembled) {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-conventions-brief',
				tagName: 'goal-loop',
				body: "This is a repo-profile job and no conventions brief has been assembled. Call assemble_conventions_brief first — it reads the repo's own conventions and records them in durable state. Then check git_snapshot: repo work happens on an agent/<task-slug> branch, never on the default branch.",
			});
			return;
		}

		// Branch: no checks are configured or discoverable — completion can
		// never be evidenced here; route to an honest blocked report instead
		// of burning budget.
		if (latestCheck.signature === NO_CHECKS_SIGNATURE) {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-no-checks',
				tagName: 'goal-loop',
				body: 'This repository has no checks configured or discoverable (searched: agent-checks.json, package.json test script, Makefile, CI workflows, jest/vitest/mocha configs), so completion cannot be evidenced with passing checks. Call report_blocked and explain that the operator must configure checks first. Do not retry run_checks — the configuration will not change by itself.',
			});
			return;
		}

		// Branch: checks failing — fix first, then continue the plan.
		if (checksHaveRun && !latestCheck.passed) {
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-checks-failing',
				tagName: 'goal-loop',
				body: 'The project checks are failing (see the run_checks output above). Fix the failures and re-run run_checks. Then continue the plan: work the next ready node. Do not declare completion until the checks pass on the current state of the workspace.',
			});
			return;
		}

		// Branch: everything verified — confirm green, then declare.
		if (allVerified) {
			if (checksHaveRun && latestCheck.passed) {
				ctx.append({
					kind: 'signal',
					type: 'goal-loop-declare',
					tagName: 'goal-loop',
					body: 'All task-graph nodes are verified and the checks are green. Call mark_task_complete with evidence: what you changed, why it satisfies the goal, and the check results.',
				});
			} else {
				ctx.append({
					kind: 'signal',
					type: 'goal-loop-confirm-checks',
					tagName: 'goal-loop',
					body: 'All task-graph nodes are verified, but the checks have not been confirmed green on the current state of the workspace. Run run_checks now. If green, call mark_task_complete with your evidence.',
				});
			}
			return;
		}

		// Branch: work the next ready node.
		const ready = deriveReady(latestGraph);
		if (ready.length > 0) {
			const node = latestGraph.nodes.find((n) => n.id === ready[0])!;
			ctx.append({
				kind: 'signal',
				type: 'goal-loop-next-node',
				tagName: 'goal-loop',
				body: `Next ready node: ${node.id} — ${node.title}. Mark it running via update_plan, do the work, then mark it verified with evidence (or blocked/failed with the reason). ${ready.length > 1 ? `Other ready nodes: ${ready.slice(1).join(', ')}.` : ''}`,
			});
			return;
		}

		// Branch: nothing ready and not everything verified — blocked/failed.
		ctx.append({
			kind: 'signal',
			type: 'goal-loop-unblock',
			tagName: 'goal-loop',
			body: 'No nodes are ready and the graph is not complete. Check the plan via update_plan: blocked or failed nodes must be unblocked (retry), re-planned, or escalated. If the task cannot proceed, call report_blocked with a precise reason.',
		});
	});

	const briefedGoal = briefing?.goal?.trim();
	return [
		briefedGoal
			? `You are a coding agent. Your workspace is the target repository at ${workspace}. The briefed goal: ${briefedGoal}`
			: `You are a coding agent. Your workspace is the target repository at ${workspace}. The user's message states the goal.`,
		'Everything you do happens inside the workspace; never touch files outside it. File-tool access outside the workspace is refused by the runtime, not just by this instruction.',
		'',
		'## Working agreement',
		'1. **Plan first**: call update_plan with the task graph — nodes, dependencies, one node minimum (trivial tasks: one node).',
		'2. **Work ready nodes only**: mark a node running, do the work, mark it verified with evidence (what you changed and why it satisfies the node). Investigate the repository before changing anything (read, grep, glob).',
		'3. **Verify with run_checks** after every meaningful change. Read failures carefully and fix them.',
		'4. **Revise the plan as you learn**: update_plan accepts the whole graph; pass the CURRENT revision (the last accepted result\'s revision — do not increment). Status flow: pending -> running -> verified (with evidence). If a later step contradicts a verified node, reopen it (status back to pending, with a reopenReason) — its dependents reset automatically.',
		'5. **Complete**: when every node is verified and the checks are green, call mark_task_complete with your evidence.',
		'6. **Or stop honestly**: if you cannot proceed (missing information, a decision only the operator can make, an environment failure), call report_blocked with a precise reason. Do not guess, and do not loop.',
		'7. **Repo jobs**: orient before working — call git_snapshot (see the branch state), create or switch to an agent branch `agent/<task-slug>` (never commit on the default branch), and call assemble_conventions_brief (the repo\'s own conventions, recorded in durable state). Checks are auto-discovered (package.json → Makefile → CI workflows → runner configs); run_checks reports what it found and where.',
		'',
		'## Hard rules',
		'- Never declare completion without a verified task graph AND green checks. mark_task_complete refuses otherwise.',
		'- Keep every change inside the workspace. File tools enforce this at runtime (paths outside the workspace are refused); shell commands are NOT confined — treat that as a trust boundary and never use the shell to reach outside the workspace either. Git is the audit trail.',
		'- Git discipline (repo jobs): every commit lands on an agent/<task-slug> branch; never commit to, merge, or push the default branch — the operator merges. mark_task_complete refuses settlement otherwise.',
		'- Never commit build churn: if a check run regenerates tracked files your task did not intend to change (build outputs, generated configs), revert them before committing — unless the task IS to update them. Settlement warns the operator about any dirty tracked files left behind.',
		'- Follow the conventions brief: the repo\'s own conventions (formatting, lint, layout, commit style) win over generic defaults.',
		'- web_search is for public facts only (library versions, docs, current events). Never put private file contents, credentials, or anything secret from this repository into a search query. Cite only URLs the search actually returned.',
		`- Budgets (${config.profile} profile): ${maxIterations} recheck cycles per session, ${config.nodeAttemptCap} attempts per node, ${config.maxSearches} web searches. The framework stops you if you loop; investigate deeply before editing and verify after every change so you spend them well.`,
		'- A clear blocked report beats an eternal loop. When stuck, report honestly and stop.',
	].join('\n');
}

// Optional structured briefing schema (R12): validates initialData at
// creation time WHEN a caller (CLI --data / HTTP) supplies it; the optional
// wrapper keeps plain prose-message runs (no creation data) working.
CodingAgent.initialData = v.optional(
	v.object({
		goal: v.optional(v.pipe(v.string(), v.maxLength(2000))),
		workspace: v.optional(v.pipe(v.string(), v.maxLength(1000))),
		maxIterations: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100))),
	}),
);
