// Run the coding agent with file-supplied --data and message, avoiding
// PowerShell 5.1's native-argument quoting (it strips inner double quotes).
// Usage: node scripts/flue-run-file.mjs <conversation-id> <data-json-file> <message-file>
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [id, dataFile, msgFile] = process.argv.slice(2);
if (!id || !dataFile || !msgFile) {
  console.error('usage: flue-run-file.mjs <conversation-id> <data-json-file> <message-file>');
  process.exit(2);
}
const data = readFileSync(dataFile, 'utf8');
const message = readFileSync(msgFile, 'utf8');
JSON.parse(data); // fail fast on malformed JSON

const result = spawnSync(
  process.execPath,
  [
    'node_modules/@flue/cli/bin/flue.mjs',
    'run',
    'src/agents/coding-agent.ts',
    '--id', id,
    '--data', data,
    '-m', message,
  ],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 1);
