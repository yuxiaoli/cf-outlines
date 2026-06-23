import { reactive, watch } from 'vue'

export interface AppSettings {
  /**
   * Base URL of the backend Worker API, e.g. https://cf-outlines.<account>.workers.dev
   * Leave empty to use same-origin (when the SPA is served by the Worker itself).
   */
  apiBase: string
  /** Shared access token sent as Authorization: Bearer <token> to the Worker API. */
  accessToken: string
  /** LLM Base URL, e.g. https://api.openai.com/v1 */
  llmBaseUrl: string
  /** LLM API key (stored only in browser localStorage) */
  llmApiKey: string
  /** Model name, e.g. gpt-4o-mini */
  llmModel: string
  /** KV key under which the article is stored in the Worker KV namespace */
  kvKey: string
  /** Informational: the KV namespace name/binding shown to the user */
  kvNamespace: string
}

const STORAGE_KEY = 'cf-outlines.settings'

function load(): AppSettings {
  const defaults: AppSettings = {
    apiBase: '',
    accessToken: '',
    llmBaseUrl: 'https://api.openai.com/v1',
    llmApiKey: '',
    llmModel: 'gpt-4o-mini',
    kvKey: 'article:default',
    kvNamespace: 'ARTICLES',
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...defaults, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return defaults
}

export const settings = reactive<AppSettings>(load())

watch(
  settings,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      /* ignore */
    }
  },
  { deep: true },
)
