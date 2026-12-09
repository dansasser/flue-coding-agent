import { DatabaseSync } from 'node:sqlite';

const path = process.argv[2] ?? 'agents/CodingAgent/m2-continuation-2';
const db = new DatabaseSync('data/flue.db', { readOnly: true });
const rows = db
  .prepare('SELECT seq, data FROM flue_conversation_stream_batches WHERE path = ? ORDER BY seq ASC')
  .all(path);
for (const row of rows) {
  let records;
  try {
    records = JSON.parse(row.data);
  } catch {
    continue;
  }
  for (const rec of records) {
    if (rec.type !== 'tool_outcome') continue;
    const text = JSON.stringify(rec);
    if (
      text.includes('error') || text.includes('stale') ||
      text.includes('Refused') || text.includes('rejected')
    ) {
      console.log(`[seq ${row.seq}] ${text.substring(0, 1000)}\n`);
    }
  }
}
db.close();
