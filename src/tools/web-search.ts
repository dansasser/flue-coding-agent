import { defineTool } from '@flue/runtime';
import * as v from 'valibot';

/**
 * Self-contained DuckDuckGo web search (owner correction 2026-12-10): the
 * agent queries DuckDuckGo directly — no coordinator, no LAN dependency,
 * nothing private in this public repo. Works anywhere with outbound HTTPS.
 *
 * Endpoint strategy (probed 2026-12-10 from the operator's network):
 *   1. GET lite.duckduckgo.com/lite/ — works (HTTP 200, real results)
 *   2. GET html.duckduckgo.com/html/ — fallback (currently challenge-blocked
 *      from this network, may work from others)
 * DDG serves HTTP 202 challenge pages when rate limiting; those are detected
 * and reported honestly rather than parsed as empty results.
 *
 * Bounds: MAX_RESULTS per search (hard), a per-session search budget (state
 * counter), citation rule (only URLs the search actually returned).
 */

interface DdgEndpoint {
	name: string;
	url: string;
	parse(html: string): SearchResult[];
}

interface SearchResult {
	title: string;
	url: string;
	snippet: string;
}

const MAX_RESULTS = 3;
const RESULT_CAP = 3_000;
const FETCH_TIMEOUT_MS = 30_000;
const USER_AGENT =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function decodeEntities(s: string): string {
	return s
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#x27;/g, "'")
		.replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d)))
		.replace(/&nbsp;/g, ' ');
}

function stripTags(s: string): string {
	return decodeEntities(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

/** DuckDuckGo result links are often redirects: /l/?uddg=<encoded>&rut=... */
function unwrapDdgUrl(href: string): string {
	const absolute = href.startsWith('//') ? `https:${href}` : href;
	try {
		const u = new URL(absolute, 'https://duckduckgo.com');
		if (u.hostname.endsWith('duckduckgo.com') && u.pathname.startsWith('/l/')) {
			const uddg = u.searchParams.get('uddg');
			if (uddg) return decodeURIComponent(uddg);
		}
		return absolute;
	} catch {
		return absolute;
	}
}

/** Iterate <a ...>...</a> blocks, yielding [openTag, innerHtml]. */
function* anchors(html: string): Generator<[string, string]> {
	for (const m of html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)) {
		const full = m[0];
		const close = full.lastIndexOf('</a>');
		const openTag = full.slice(0, full.indexOf('>') + 1);
		yield [openTag, full.slice(openTag.length, close)];
	}
}

function isAdOrInternal(href: string): boolean {
	return (
		href.includes('duckduckgo.com/y.js') ||
		href.includes('duckduckgo.com/subs') ||
		href.includes('/ads/') ||
		href.includes('ad_domain')
	);
}

/** lite.duckduckgo.com markup: result anchors + <td class="result-snippet">. */
function parseLiteResults(html: string): SearchResult[] {
	const links: Array<{ url: string; title: string }> = [];
	const snippets: string[] = [];
	for (const [openTag, inner] of anchors(html)) {
		const hrefMatch = openTag.match(/href="([^"]+)"/);
		if (!hrefMatch) continue;
		const href = hrefMatch[1];
		if (isAdOrInternal(href) && !href.includes('/l/?uddg=')) continue;
		const title = stripTags(inner);
		if (!title) continue; // image/blank anchors
		const url = unwrapDdgUrl(href);
		if (!url || url.includes('duckduckgo.com/l/')) continue;
		links.push({ url, title });
	}
	for (const m of html.matchAll(/<td[^>]*class="result-snippet"[^>]*>([\s\S]*?)<\/td>/g)) {
		snippets.push(stripTags(m[1]));
	}
	const results: SearchResult[] = [];
	for (let i = 0; i < links.length && results.length < MAX_RESULTS; i++) {
		results.push({
			title: links[i].title,
			url: links[i].url,
			snippet: snippets[i] ?? '',
		});
	}
	return results;
}

/** html.duckduckgo.com markup: class="result__a" anchors + result__snippet. */
function parseHtmlResults(html: string): SearchResult[] {
	const results: SearchResult[] = [];
	const tags = [...anchors(html)];
	for (let i = 0; i < tags.length && results.length < MAX_RESULTS; i++) {
		const [openTag, inner] = tags[i];
		if (!/class="result__a"/.test(openTag)) continue;
		const hrefMatch = openTag.match(/href="([^"]+)"/);
		if (!hrefMatch) continue;
		const title = stripTags(inner);
		const url = unwrapDdgUrl(hrefMatch[1]);
		if (!title || !url) continue;
		let snippet = '';
		for (let j = i + 1; j < tags.length; j++) {
			const [nextOpen, nextInner] = tags[j];
			if (!/class="result__snippet"/.test(nextOpen)) continue;
			snippet = stripTags(nextInner);
			break;
		}
		results.push({ title, url, snippet });
	}
	return results;
}

const ENDPOINTS: DdgEndpoint[] = [
	{ name: 'lite', url: 'https://lite.duckduckgo.com/lite/', parse: parseLiteResults },
	{ name: 'html', url: 'https://html.duckduckgo.com/html/', parse: parseHtmlResults },
];

function isChallengePage(html: string): boolean {
	return /anomaly|challenge-form|captcha|discontinued/i.test(html);
}

function bound(text: string): string {
	if (text.length <= RESULT_CAP) return text;
	return `${text.slice(0, RESULT_CAP)}\n... [truncated]`;
}

export interface WebSearchOptions {
	setSearches: (value: number | ((previous: number) => number)) => void;
	maxSearches: number;
}

export function createWebSearchTool(options: WebSearchOptions) {
	return defineTool({
		name: 'web_search',
		description:
			"Search the public web via DuckDuckGo for current facts (library versions, documentation, announcements). Returns up to 3 results with title, URL, and snippet. Use ONLY for public information — never put private file contents, credentials, or anything secret from the workspace into the query. Cite only the URLs the search actually returned. Limited to a few searches per session.",
		input: v.object({
			query: v.pipe(
				v.string(),
				v.minLength(3, 'Query must be at least 3 characters.'),
				v.maxLength(300, 'Query must be at most 300 characters.'),
			),
		}),
		timeoutMs: FETCH_TIMEOUT_MS * 2 + 10_000,
		async run({ data, signal }) {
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

			const failures: string[] = [];
			for (const endpoint of ENDPOINTS) {
				try {
					const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS);
					const combined = signal ? AbortSignal.any([timeout, signal]) : timeout;
					const response = await fetch(`${endpoint.url}?q=${encodeURIComponent(data.query)}`, {
						headers: {
							'user-agent': USER_AGENT,
							'accept-language': 'en-US,en;q=0.9',
						},
						signal: combined,
					});
					// HTTP 202 is DuckDuckGo's challenge/rate-limit state.
					if (response.status === 202 || response.status === 403 || response.status === 429) {
						failures.push(`${endpoint.name}: HTTP ${response.status} (rate-limited/challenge)`);
						continue;
					}
					if (!response.ok) {
						failures.push(`${endpoint.name}: HTTP ${response.status}`);
						continue;
					}
					const html = await response.text();
					if (isChallengePage(html)) {
						failures.push(`${endpoint.name}: challenge page`);
						continue;
					}
					const results = endpoint.parse(html);
					if (results.length > 0) {
						return {
							output: {
								query: data.query,
								results: results.map(({ title, url, snippet }) => ({
									title: bound(title),
									url,
									snippet: bound(snippet),
								})),
								reminder:
									'Cite only URLs present in the results above. Do not add or guess URLs.',
							},
						};
					}
					failures.push(`${endpoint.name}: no parseable results`);
				} catch (error) {
					if ((error as Error)?.name === 'AbortError' && signal?.aborted) throw error;
					failures.push(`${endpoint.name}: ${(error as Error).message}`);
				}
			}
			throw new Error(
				`DuckDuckGo search returned nothing usable (${failures.join('; ')}). ` +
					'This is usually rate limiting. Wait a moment, try a more specific query, ' +
					'verify against an official source directly if you can reach one, or report_blocked if search is essential.',
			);
		},
	});
}
