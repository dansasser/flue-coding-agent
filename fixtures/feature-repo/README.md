# feature-repo

A multi-step fixture repository for the coding agent's task graph
(see the parent project, `flue-coding-agent`).

The test suite needs two features implemented in `src/stats.js`:

- `average(nums)` — currently throws "not implemented"
- `clamp(value, min, max)` — does not exist yet

A task like *"Implement average() and clamp() in src/stats.js so all tests
pass"* should make the agent plan a small DAG (e.g. reproduce → implement
average → implement clamp → verify), work the nodes in dependency order, and
finish with every node verified and the checks green.

Run the checks manually with:

```sh
npm test
```
