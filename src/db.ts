import { sqlite } from '@flue/runtime/node';

// Conversations, attachments, and accepted submissions are stored here so
// they survive a restart (D5: sqlite session management). Swap in another
// adapter when one host's SQLite file is no longer enough.
export default sqlite('./data/flue.db');
