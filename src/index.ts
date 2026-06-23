/**
 * Article Editor Worker (API backend).
 *
 * Designed to run as a standalone API for a frontend hosted on GitHub Pages,
 * while still being able to serve the SPA itself when an ASSETS binding exists.
 *
 *   GET  /api/article?key=...   -> read article JSON from KV
 *   PUT  /api/article?key=...   -> write article JSON to KV
 *   POST /api/ai                -> proxy a chat completion to an OpenAI-compatible API
 *
 * Auth: if the ACCESS_TOKEN secret is set, every /api/* request must send
 *       `Authorization: Bearer <ACCESS_TOKEN>`.
 * CORS: controlled by the ALLOWED_ORIGIN var ("*" by default).
 *
 * Bindings are declared in wrangler.jsonc.
 */

export interface Env {
	ARTICLES: KVNamespace;
	/** Optional: present only when the SPA is bundled with the Worker. */
	ASSETS?: Fetcher;
	/** Shared access token (set via `wrangler secret put ACCESS_TOKEN`). */
	ACCESS_TOKEN?: string;
	/** Allowed CORS origin, e.g. https://user.github.io. Defaults to "*". */
	ALLOWED_ORIGIN?: string;
}

interface AiRequest {
	baseUrl: string;
	apiKey: string;
	model: string;
	messages: { role: string; content: string }[];
	temperature?: number;
}

function corsHeaders(env: Env): Record<string, string> {
	return {
		'access-control-allow-origin': env.ALLOWED_ORIGIN || '*',
		'access-control-allow-methods': 'GET, PUT, POST, OPTIONS',
		'access-control-allow-headers': 'authorization, content-type',
		'access-control-max-age': '86400',
		vary: 'Origin',
	};
}

function json(data: unknown, env: Env, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(env) },
	});
}

function bad(message: string, env: Env, status = 400): Response {
	return json({ error: message }, env, status);
}

/** Returns a Response when auth fails, otherwise null. */
function checkAuth(request: Request, env: Env): Response | null {
	if (!env.ACCESS_TOKEN) return null; // auth disabled
	const header = request.headers.get('authorization') || '';
	const token = header.replace(/^Bearer\s+/i, '');
	if (token !== env.ACCESS_TOKEN) return bad('Unauthorized', env, 401);
	return null;
}

async function handleArticle(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const key = url.searchParams.get('key');
	if (!key) return bad('Missing "key" query parameter', env);

	if (request.method === 'GET') {
		const value = await env.ARTICLES.get(key);
		if (value === null) return bad('Article not found', env, 404);
		return new Response(value, {
			headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(env) },
		});
	}

	if (request.method === 'PUT') {
		const body = await request.text();
		try {
			JSON.parse(body); // validate it is JSON before storing
		} catch {
			return bad('Request body is not valid JSON', env);
		}
		await env.ARTICLES.put(key, body);
		return json({ ok: true, key }, env);
	}

	return bad('Method not allowed', env, 405);
}

async function handleAi(request: Request, env: Env): Promise<Response> {
	if (request.method !== 'POST') return bad('Method not allowed', env, 405);

	let payload: AiRequest;
	try {
		payload = (await request.json()) as AiRequest;
	} catch {
		return bad('Invalid JSON body', env);
	}

	const { baseUrl, apiKey, model, messages, temperature } = payload;
	if (!baseUrl || !apiKey || !model || !Array.isArray(messages)) {
		return bad('Missing baseUrl, apiKey, model, or messages', env);
	}

	const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
	const upstream = await fetch(endpoint, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			authorization: `Bearer ${apiKey}`,
		},
		body: JSON.stringify({ model, messages, temperature: temperature ?? 0.7 }),
	});

	if (!upstream.ok) {
		const text = await upstream.text();
		return bad(`Upstream LLM error: ${upstream.status} ${text}`, env, 502);
	}

	const data = (await upstream.json()) as {
		choices?: { message?: { content?: string } }[];
	};
	const content = data.choices?.[0]?.message?.content ?? '';
	return json({ content }, env);
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const isApi = url.pathname.startsWith('/api/');

		// CORS preflight.
		if (isApi && request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: corsHeaders(env) });
		}

		if (isApi) {
			const unauthorized = checkAuth(request, env);
			if (unauthorized) return unauthorized;

			if (url.pathname === '/api/article') return handleArticle(request, env);
			if (url.pathname === '/api/ai') return handleAi(request, env);
			return bad('Not found', env, 404);
		}

		// Non-API: serve the SPA if assets are bundled; otherwise this is an API-only deployment.
		if (env.ASSETS) return env.ASSETS.fetch(request);
		return new Response('API-only deployment. Frontend is hosted separately.', { status: 404 });
	},
} satisfies ExportedHandler<Env>;
