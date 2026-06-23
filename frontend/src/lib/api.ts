import type { Article } from '@/types/article'
import { settings } from './settings'

/** Build an absolute API URL from the configured apiBase (falls back to same-origin). */
function apiUrl(path: string): string {
  const base = settings.apiBase.replace(/\/$/, '')
  return base ? `${base}${path}` : path
}

/** Common headers including the shared access token, if configured. */
function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra }
  if (settings.accessToken) headers.authorization = `Bearer ${settings.accessToken}`
  return headers
}

/** Load an article from Worker KV by key. Returns null if not found. */
export async function loadArticle(key: string): Promise<Article | null> {
  const res = await fetch(apiUrl(`/api/article?key=${encodeURIComponent(key)}`), {
    headers: authHeaders(),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Failed to load article: ${res.status} ${await res.text()}`)
  return (await res.json()) as Article
}

/** Save an article to Worker KV under the given key. */
export async function saveArticle(key: string, article: Article): Promise<void> {
  const res = await fetch(apiUrl(`/api/article?key=${encodeURIComponent(key)}`), {
    method: 'PUT',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify(article),
  })
  if (!res.ok) throw new Error(`Failed to save article: ${res.status} ${await res.text()}`)
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/**
 * Call the LLM via the Worker proxy (/api/ai), forwarding the user's
 * base URL / key / model from local settings. The proxy avoids CORS issues
 * and keeps a single network surface.
 */
export async function chat(messages: ChatMessage[], opts?: { temperature?: number }): Promise<string> {
  if (!settings.llmApiKey) throw new Error('LLM API key is not configured. Open Settings first.')
  const res = await fetch(apiUrl('/api/ai'), {
    method: 'POST',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({
      baseUrl: settings.llmBaseUrl,
      apiKey: settings.llmApiKey,
      model: settings.llmModel,
      messages,
      temperature: opts?.temperature ?? 0.7,
    }),
  })
  if (!res.ok) throw new Error(`LLM request failed: ${res.status} ${await res.text()}`)
  const data = (await res.json()) as { content: string }
  return data.content
}
