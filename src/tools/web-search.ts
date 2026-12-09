import { defineTool } from '@flue/runtime';
import * as v from 'valibot';

const RESULT_CAP = 3_000;

function bound(text: string): string {
	if (text.length <= RESULT_CAP) return text;
	return `${text.slice(0, RESULT_CAP)}\n... [truncated]`;
}

function buildPrompt(query: string): string {
	return [
		'Use your web search tool to find current public information for this query.',
		'Return up to 3 results, one per line, each in exactly this format:',
		'TITLE — URL — SNIPPET',
		'Include only URLs your search tool actually returned. Never invent, guess, or reconstruct URLs.',
		'If the search tool returns nothing usable, say so plainly.',
		'',
		`Query: ${query}`,
	].join('\n');
}

export interface WebSearchOptions {
	/** Increment (or observe exhaustion of) the per-session search budget. */
	setSearches(value: number | ((previous: number) => number)): void;
	maxSearches: number;
	coordinatorUrl: string | undefined;
	coordinatorModel: string;
}

/**
 * Public-fact lookup through the owner's DuckDuckGo web-search tool, exposed
 * via the Gorombo Local Agent coordinator. The coordinator's bounds apply:
 * results come only from what its search tool returned (citation-checked);
 * this wrapper adds a per-session budget and keeps private content out of
 * queries (see the tool description and the agent's working agreement).
 *
 * The coordinator's LAN address is environment config (GOROMBO_LOCAL_AGENT_URL)
 * and never part of this repository.
 */
export function createWebSearchTool(options: WebSearchOptions) {
	return defineTool({
		name: 'web_search',
		description:
			"Search the public web for current facts (library versions, documentation, announcements). Returns up to 3 results with title, URL, and snippet. Use ONLY for public information — never put private file contents, credentials, or anything secret from the workspace into the query. Cite only the URLs the search actually returned. Limited to a few searches per session.",
		input: v.object({
			query: v.pipe(
				v.string(),
				v.minLength(3, 'Query must be at least 3 characters.'),
				v.maxLength(300, 'Query must be at most 300 characters.'),
			),
		}),
		timeoutMs: 120_000,
		async run({ data, signal }) {
			const { coordinatorUrl, coordinatorModel } = options;
			if (!coordinatorUrl) {
				throw new Error(
					'web_search is not configured: set GOROMBO_LOCAL_AGENT_URL in the environment.',
				);
			}
			let allowed = false;
			options.setSearches((previous) => {
				if (previous < options.maxSearches) {
					allowed = true;
					return previous + 1;
				}
				return previous;
			});
			if (!allowed) {
				throw new Error(
					`web_search budget exhausted (${options.maxSearches} searches per session). Use the results you already have or report_blocked if more research is essential.`,
				);
			}
			const url = `${coordinatorUrl.replace(/\/+$/, '')}/v1/chat/completions`;
			let response: Response;
			try {
				response = await fetch(url, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({
						model: coordinatorModel,
						stream: false,
						messages: [{ role: 'user', content: buildPrompt(data.query) }],
					}),
					signal,
				});
			} catch (error) {
				if ((error as Error)?.name === 'AbortError') throw error;
				throw new Error(
					`Could not reach the web search backend (${url}): ${(error as Error).message}`,
				);
			}
			if (!response.ok) {
				throw new Error(`Web search backend returned HTTP ${response.status}.`);
			}
			const json = (await response.json()) as {
				choices?: Array<{ message?: { content?: string } }>;
			};
			const text = json.choices?.[0]?.message?.content;
			if (!text || text.trim().length === 0) {
				throw new Error('Web search backend returned no content.');
			}
			return {
				output: {
					query: data.query,
					results: bound(text.trim()),
					reminder:
						'Cite only URLs present in the results above. Do not add or guess URLs.',
				},
			};
		},
	});
}
