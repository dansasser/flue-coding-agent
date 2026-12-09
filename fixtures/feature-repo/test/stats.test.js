import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sum, average, clamp } from '../src/stats.js';

test('sum adds numbers', () => {
  assert.equal(sum([1, 2, 3]), 6);
});

test('average computes the mean', () => {
  assert.equal(average([2, 4, 6]), 4);
  assert.equal(average([1, 2]), 1.5);
});

test('clamp confines a value to a range', () => {
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(clamp(7, 0, 10), 7);
});
