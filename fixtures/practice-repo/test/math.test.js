import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, multiply, subtract } from '../src/math.js';

test('add sums two positive numbers', () => {
  assert.equal(add(2, 3), 5);
});

test('add handles zero', () => {
  assert.equal(add(0, 7), 7);
});

test('multiply works', () => {
  assert.equal(multiply(3, 4), 12);
});

test('subtract works', () => {
  assert.equal(subtract(10, 4), 6);
});
