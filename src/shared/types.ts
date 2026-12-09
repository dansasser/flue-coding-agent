/** Durable goal-loop state, keyed 'goal' in persistent state. */
export interface GoalState {
	/** working: loop active. done: completion declared. stuck: escalated to operator. */
	phase: 'working' | 'done' | 'stuck';
	/** Recheck cycles consumed (finish points where the loop sent the model back to work). */
	iteration: number;
	/** Consecutive check runs with an identical result signature. */
	noProgressStreak: number;
	/** Signature of the last recorded check run, for no-progress detection. */
	lastSignature: string | null;
	/** Evidence recorded by mark_task_complete. */
	evidence: string | null;
	/** Reason recorded by report_blocked. */
	reason: string | null;
}

/** One recorded run_checks result, keyed 'lastCheck' in persistent state. */
export interface LastCheck {
	/** Hash over check names, exit codes, and output tails. Identical => no progress. */
	signature: string;
	passed: boolean;
	ranAt: string;
	results: CheckResult[];
}

export interface CheckResult {
	name: string;
	exitCode: number;
	output: string;
}

export interface CheckSpec {
	name: string;
	command: string;
}
