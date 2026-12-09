# practice-repo

A tiny fixture repository used to exercise the coding agent's goal loop
(see the parent project, `flue-coding-agent`).

It contains a deliberately failing test suite: `src/math.js`'s `add` function
has a bug that `test/math.test.js` catches. Point the agent here with a task
like "the tests are failing; the tests are correct — fix the implementation"
and watch the loop work, recheck, and terminate.

Run the checks manually with:

```sh
npm test
```
