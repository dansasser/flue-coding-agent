/**
 * Feature repository fixture.
 *
 * Two functions are missing for the test suite to pass:
 *   - `average(nums)` exists but is not implemented (throws).
 *   - `clamp(value, min, max)` does not exist at all.
 *
 * Used to exercise the coding agent's task graph: a multi-step task
 * ("implement average and clamp so all tests pass") should produce a plan
 * with dependent nodes, worked in order, each verified with evidence.
 */

export function sum(nums) {
  let total = 0;
  for (const n of nums) total += n;
  return total;
}

export function average(nums) {
  throw new Error('average is not implemented');
}

// clamp is intentionally missing — tests import it and fail until it exists.
