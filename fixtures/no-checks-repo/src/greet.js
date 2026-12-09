/**
 * A greeting utility with a deliberate bug: `greet` ignores its `name`
 * argument and always says "world".
 * NOTE: this repository has no checks configured — the bug cannot be
 * verified as fixed.
 */

export function greet(name) {
  return 'Hello, world!';
}

export function farewell(name) {
  return `Goodbye, ${name || 'world'}! See you soon.`;
}
