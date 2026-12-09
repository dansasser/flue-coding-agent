import { defineTool } from '@flue/runtime';
import * as v from 'valibot';
import { allNodesVerified } from '../shared/types.ts';
import type { GoalState, LastCheck, TaskGraph } from '../shared/types.ts';

/** Mirrors Flue's persistent-state setter shape (not re-exported by @flue/runtime). */
type StateSetter<T> = (value: T | ((previous: T) => T)) => void;

/**
 * Sentinel for "checks have never run": state values are JSON and cannot be
 * undefined/unset, so the never-ran case is an explicit empty record.
 */
export const NEVER_RAN: LastCheck = { signature: '', passed: false, ranAt: '', results: [] };

export interface MarkTaskCompleteSetters {
	setGoal: StateSetter<GoalState>;
	setLastCheck: StateSetter<LastCheck>;
	setTaskGraph: StateSetter<TaskGraph>;
}

export interface ReportBlockedSetters {
	setGoal: StateSetter<GoalState>;
}

/**
 * Reads the latest durable value through the updater seam. The render-time
 * snapshot can be stale inside a long response; the updater always resolves
 * through the attempt's write buffer at call time. An identity updater is a
 * documented no-op write (deep-equal => no record), so this is a pure read.
 */
function readLatest<T>(setter: StateSetter<T>): T {
	let latest: T | undefined;
	setter((previous) => {
		latest = previous;
		return previous;
	});
	return latest as T;
}

/**
 * The completion gate: refuses to record completion unless the most recent
 * run_checks passed. This is what makes "done" mean something — the model
 * cannot talk its way past failing or missing checks.
 */
export function createMarkTaskCompleteTool(setters: MarkTaskCompleteSetters) {
	return defineTool({
		name: 'mark_task_complete',
		description:
			"Record that the goal is met and the task is complete. Requires the most recent run_checks to have passed AND every task-graph node to be verified — the call is refused otherwise. Provide evidence: which files you changed, why the change satisfies the goal, and the check results. Call this only after the checks are green on the current state of the workspace.",
		input: v.object({
			evidence: v.pipe(
				v.string(),
				v.minLength(10, 'Evidence must be at least 10 characters.'),
				v.maxLength(4000, 'Evidence must be at most 4000 characters.'),
			),
		}),
		async run({ data }) {
			const lastCheck = readLatest<LastCheck>(setters.setLastCheck);
			const goal = readLatest<GoalState>(setters.setGoal);
			const graph = readLatest<TaskGraph>(setters.setTaskGraph);
			if (goal.phase === 'stuck') {
				throw new Error(
					'This task was already escalated as blocked. Do not declare completion; wait for the operator.',
				);
			}
			if (graph.nodes.length === 0) {
				throw new Error(
					"Refused: no task graph exists yet. Call update_plan first — even a trivial task gets one node — and verify it before declaring completion.",
				);
			}
			if (!allNodesVerified(graph)) {
				const unverified = graph.nodes
					.filter((n) => n.status !== 'verified')
					.map((n) => `${n.id} (${n.status})`)
					.join(', ');
				throw new Error(
					`Refused: task-graph nodes are not all verified: ${unverified}. ` +
						'Finish and verify them (with evidence) before declaring completion.',
				);
			}
			if (!lastCheck.passed) {
				throw new Error(
					'Refused: the most recent run_checks did not pass (or has never run). Run run_checks, fix any failures, and re-run until green before declaring completion.',
				);
			}
			setters.setGoal((previous) => ({
				...previous,
				phase: 'done',
				evidence: data.evidence,
			}));
			return {
				output: {
					accepted: true,
					message:
						'Completion recorded with evidence. Summarize the work for the operator: what changed, why it meets the goal, and the check results.',
				},
			};
		},
	});
}

/**
 * The honest-exit path: the model reports a precise blocker and the loop
 * settles instead of burning budget on retries it cannot win.
 */
export function createReportBlockedTool(setters: ReportBlockedSetters) {
	return defineTool({
		name: 'report_blocked',
		description:
			'Report that the task cannot be completed as asked and stop working. Use when you are missing information, need a decision only the operator can make, or the environment prevents progress. Provide a precise reason: what you tried, the exact blocker, and what the operator would need to provide. After calling this, stop — do not keep working.',
		input: v.object({
			reason: v.pipe(
				v.string(),
				v.minLength(10, 'The reason must be at least 10 characters.'),
				v.maxLength(4000, 'The reason must be at most 4000 characters.'),
			),
		}),
		async run({ data }) {
			setters.setGoal((previous) =>
				previous.phase === 'working'
					? { ...previous, phase: 'stuck', reason: data.reason }
					: previous,
			);
			return {
				output: {
					recorded: true,
					message:
						'Blocked report recorded. The loop will settle. Present your report to the operator clearly.',
				},
			};
		},
	});
}
