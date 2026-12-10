import { DatabaseSync } from 'node:sqlite';

// Extract the latest persistent-state values for a conversation from the
// durable record log. Usage: node scripts/read-state.mjs <conversation-path-suffix>
const suffix = process.argv[2] ?? 'agents/CodingAgent/m2-feature-1';
const db = new DatabaseSync('data/flue.db', { readOnly: true });

const rows = db
  .prepare(
    "SELECT seq, data FROM flue_conversation_stream_batches WHERE path = ? ORDER BY seq ASC",
  )
  .all(suffix);

const found = new Map(); // state name -> latest record
for (const row of rows) {
  let records;
  try {
    records = JSON.parse(row.data);
  } catch {
    continue;
  }
  for (const rec of records) {
    const text = JSON.stringify(rec);
    if (!text.includes('taskGraph') && !text.includes('"goal"') && !text.includes('lastCheck')
      && !text.includes('discoveredCheck') && !text.includes('conventionsBrief')) continue;
    // State writes appear as records with a name/value pair; scan generically.
    const scan = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (typeof obj.name === 'string' && 'value' in obj) {
        found.set(obj.name, { seq: row.seq, type: rec.type, value: obj.value });
      }
      for (const v of Object.values(obj)) {
        if (v && typeof v === 'object') scan(v);
      }
    };
    scan(rec);
  }
}

for (const [name, rec] of found) {
  const out = JSON.stringify(rec.value);
  console.log(`== ${name} (seq ${rec.seq}, type ${rec.type}) ==`);
  console.log(out.length > 3000 ? out.substring(0, 3000) + '...[truncated]' : out);
}
if (found.size === 0) console.log('no state records found for', suffix);
db.close();
