import { createAgentRouter } from '@flue/runtime/routing';
import { Hono } from 'hono';
import { CodingAgent } from './agents/coding-agent.ts';

const app = new Hono();

// One POST per message; the conversation id is the last path segment:
//
//   curl -X POST http://localhost:5173/agents/coding/my-task-1 \
//     -H 'content-type: application/json' \
//     -d '{"kind":"user","body":"Fix the failing test in this repo."}'
app.route('/agents/coding', createAgentRouter(CodingAgent));

export default app;
