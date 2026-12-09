/**
 * Pure tests for the task-graph validation rules (acceptance A9 evidence +
 * update_plan correctness). No framework imports — run with:
 *   node --test scripts/test-plan-validation.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyGraphUpdate, transitiveDependents } from '../src/tools/plan-validation.ts';
import { EMPTY_GRAPH } from '../src/shared/types.ts';
import type { TaskGraph } from '../src/shared/types.ts';

function baseGraph(): TaskGraph {
	return {
		revision: 0,
		goal: 'implement average and clamp',
		nodes: [
			{ id: 'n1', title: 'Reproduce', status: 'running', dependsOn: [], attempts: 0, evidence: null, reopenReason: null },
			{ id: 'n2', title: 'Implement average', status: 'pending', dependsOn: ['n1'], attempts: 0, evidence: null, reopenReason: null },
			{ id: 'n3', title: 'Implement clamp', status: 'pending', dependsOn: ['n2'], attempts: 0, evidence: null, reopenReason: null },
		],
	};
}

function proposal(revision: number, nodes: unknown[], goal = 'implement average and clamp') {
	return { revision, goal, nodes };
}

test('first write bumps revision and derives ready nodes', () => {
	const current = EMPTY_GRAPH;
	const result = applyGraphUpdate(
		proposal(0, [
			{ id: 'n1', title: 'Reproduce', status: 'running', dependsOn: [] },
			{ id: 'n2', title: 'Implement', status: 'pending', dependsOn: ['n1'] },
		]),
		current,
	);
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.graph.revision, 1);
	assert.deepEqual(result.readyIds, []); // n1 is running, n2 depends on it
});

test('stale revision is rejected (compare-and-swap)', () => {
	const current = { ...baseGraph(), revision: 3 };
	const result = applyGraphUpdate(proposal(2, baseGraph().nodes), current);
	assert.equal(result.ok, false);
	if (result.ok) return;
	assert.match(result.errors[0], /stale revision/);
});

test('cycles are rejected', () => {
	const result = applyGraphUpdate(
		proposal(0, [
			{ id: 'a', title: 'A', status: 'pending', dependsOn: ['b'] },
			{ id: 'b', title: 'B', status: 'pending', dependsOn: ['a'] },
		]),
		EMPTY_GRAPH,
	);
	assert.equal(result.ok, false);
	if (result.ok) return;
	assert.match(result.errors.join(' '), /acyclic/);
});

test('verified requires evidence; new nodes cannot start verified', () => {
	const noEvidence = applyGraphUpdate(
		proposal(0, [{ id: 'a', title: 'A', status: 'verified', dependsOn: [] }]),
		EMPTY_GRAPH,
	);
	assert.equal(noEvidence.ok, false);

	const current = baseGraph();
	const illegal = applyGraphUpdate(
		proposal(0, current.nodes.map((n) =>
			n.id === 'n1' ? { ...n, status: 'verified' } : n)),
		current,
	);
	assert.equal(illegal.ok, false);
	if (illegal.ok) return;
	assert.match(illegal.errors.join(' '), /requires non-empty evidence/);
});

test('illegal transitions are rejected', () => {
	const current = baseGraph();
	// verified -> running is illegal
	const verifiedCurrent: TaskGraph = {
		...current,
		nodes: current.nodes.map((n) =>
			n.id === 'n1' ? { ...n, status: 'verified' as const, evidence: 'did it' } : n),
	};
	const bad = applyGraphUpdate(
		proposal(0, verifiedCurrent.nodes.map((n) =>
			n.id === 'n1' ? { ...n, status: 'running' } : n)),
		verifiedCurrent,
	);
	assert.equal(bad.ok, false);
	if (bad.ok) return;
	assert.match(bad.errors.join(' '), /illegal transition/);

	// pending -> verified skips running
	const skip = applyGraphUpdate(
		proposal(0, current.nodes.map((n) =>
			n.id === 'n2' ? { ...n, status: 'verified', evidence: 'x' } : n)),
		current,
	);
	assert.equal(skip.ok, false);
});

test('reopening a verified node requires a reason and resets dependents (A9)', () => {
	// n1 verified, n2 verified (depends on n1), n3 pending
	const current: TaskGraph = {
		revision: 5,
		goal: 'g',
		nodes: [
			{ id: 'n1', title: 'A', status: 'verified', dependsOn: [], attempts: 2, evidence: 'proof A', reopenReason: null },
			{ id: 'n2', title: 'B', status: 'verified', dependsOn: ['n1'], attempts: 1, evidence: 'proof B', reopenReason: null },
			{ id: 'n3', title: 'C', status: 'pending', dependsOn: ['n2'], attempts: 0, evidence: null, reopenReason: null },
		],
	};
	// Reopen without reason: rejected.
	const noReason = applyGraphUpdate(
		proposal(5, current.nodes.map((n) =>
			n.id === 'n1' ? { ...n, status: 'pending' } : n)),
		current,
	);
	assert.equal(noReason.ok, false);

	// Reopen with reason: n1 pending, n2 reset to pending (evidence cleared),
	// attempts preserved.
	const reopened = applyGraphUpdate(
		proposal(5, current.nodes.map((n) =>
			n.id === 'n1'
				? { ...n, status: 'pending', reopenReason: 'later step contradicts this' }
				: n)),
		current,
	);
	assert.equal(reopened.ok, true);
	if (!reopened.ok) return;
	const byId = Object.fromEntries(reopened.graph.nodes.map((n) => [n.id, n]));
	assert.equal(byId['n1'].status, 'pending');
	assert.equal(byId['n1'].evidence, null);
	assert.equal(byId['n1'].attempts, 2, 'attempts preserved');
	assert.equal(byId['n2'].status, 'pending');
	assert.equal(byId['n2'].evidence, null);
	assert.equal(byId['n3'].status, 'pending');
	assert.deepEqual(reopened.reopened, ['n1']);
	assert.deepEqual(reopened.resetDependents.sort(), ['n2', 'n3']);
});

test('removal is guarded by dependents; leaf removal allowed', () => {
	const current = baseGraph();
	// Removing n1: n2 and n3 still depend on it -> rejected, named clearly.
	const removed = applyGraphUpdate(
		proposal(0, current.nodes.filter((n) => n.id !== 'n1')),
		current,
	);
	assert.equal(removed.ok, false);
	if (removed.ok) return;
	assert.match(removed.errors.join(' '), /cannot be removed/);

	// Removing n3 (a leaf): allowed.
	const leaf = applyGraphUpdate(
		proposal(0, current.nodes.filter((n) => n.id !== 'n3')),
		current,
	);
	assert.equal(leaf.ok, true);
	if (!leaf.ok) return;
	assert.equal(leaf.graph.nodes.length, 2);
});

test('dependsOn cannot change while running or verified', () => {
	// Two independent running nodes: changing x's deps to y creates no cycle,
	// so the dependsOn-immutability rule is what rejects it.
	const current: TaskGraph = {
		revision: 2,
		goal: 'g',
		nodes: [
			{ id: 'x', title: 'X', status: 'running', dependsOn: [], attempts: 1, evidence: null, reopenReason: null },
			{ id: 'y', title: 'Y', status: 'running', dependsOn: [], attempts: 1, evidence: null, reopenReason: null },
		],
	};
	const changed = applyGraphUpdate(
		proposal(2, current.nodes.map((n) =>
			n.id === 'x' ? { ...n, dependsOn: ['y'] } : n)),
		current,
	);
	assert.equal(changed.ok, false);
	if (changed.ok) return;
	assert.match(changed.errors.join(' '), /dependsOn cannot change/);
});

test('unknown dependency ids are rejected', () => {
	const result = applyGraphUpdate(
		proposal(0, [{ id: 'a', title: 'A', status: 'pending', dependsOn: ['ghost'] }]),
		EMPTY_GRAPH,
	);
	assert.equal(result.ok, false);
	if (result.ok) return;
	assert.match(result.errors.join(' '), /unknown id/);
});

test('transitiveDependents walks the closure', () => {
	const current = baseGraph();
	assert.deepEqual([...transitiveDependents('n1', current.nodes)].sort(), ['n2', 'n3']);
	assert.deepEqual([...transitiveDependents('n3', current.nodes)], []);
});

test('ready derivation: pending nodes with all deps verified', () => {
	const current: TaskGraph = {
		revision: 1,
		goal: 'g',
		nodes: [
			{ id: 'a', title: 'A', status: 'verified', dependsOn: [], attempts: 1, evidence: 'x', reopenReason: null },
			{ id: 'b', title: 'B', status: 'pending', dependsOn: ['a'], attempts: 0, evidence: null, reopenReason: null },
			{ id: 'c', title: 'C', status: 'pending', dependsOn: ['a', 'b'], attempts: 0, evidence: null, reopenReason: null },
		],
	};
	const result = applyGraphUpdate(proposal(1, current.nodes), current);
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.deepEqual(result.readyIds, ['b'], 'only b is ready; c still waits on b');
});
