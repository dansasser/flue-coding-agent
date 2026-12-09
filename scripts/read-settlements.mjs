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
    const t = rec.type ?? '';
    if (t.startsWith('submission') || t.includes('recover') || t.includes('settle')) {
      const out = JSON.stringify(rec);
      console.log(`[seq ${row.seq}] ${out.substring(0, 600)}\n`);
    }
  }
}
db.close();
