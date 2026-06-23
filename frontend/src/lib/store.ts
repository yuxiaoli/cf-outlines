import { computed, reactive, ref } from 'vue'
import type { Article, Paragraph } from '@/types/article'
import { emptyArticle } from '@/types/article'
import { loadArticle, saveArticle } from './api'
import { settings } from './settings'

const MAX_HISTORY = 100

const state = reactive<{ article: Article }>({ article: emptyArticle() })

// Undo/redo stacks hold serialized snapshots.
const undoStack = ref<string[]>([])
const redoStack = ref<string[]>([])

export const isDirty = ref(false)
export const status = ref('')
export const busy = ref(false)

function snapshot(): string {
  return JSON.stringify(state.article)
}

/** Record current state into the undo stack before a mutation. */
export function commit() {
  undoStack.value.push(snapshot())
  if (undoStack.value.length > MAX_HISTORY) undoStack.value.shift()
  redoStack.value = []
  isDirty.value = true
}

export const canUndo = computed(() => undoStack.value.length > 0)
export const canRedo = computed(() => redoStack.value.length > 0)

export function undo() {
  if (!canUndo.value) return
  redoStack.value.push(snapshot())
  const prev = undoStack.value.pop()!
  state.article = JSON.parse(prev)
  isDirty.value = true
}

export function redo() {
  if (!canRedo.value) return
  undoStack.value.push(snapshot())
  const next = redoStack.value.pop()!
  state.article = JSON.parse(next)
  isDirty.value = true
}

export function getArticle(): Article {
  return state.article
}

export function setArticle(article: Article, { resetHistory = true } = {}) {
  state.article = article
  if (resetHistory) {
    undoStack.value = []
    redoStack.value = []
  }
}

/** Find a paragraph and its parent array by id (depth-first). */
export function findParagraph(
  id: string,
  list: Paragraph[] = state.article.paragraphs,
): { node: Paragraph; parent: Paragraph[] } | null {
  for (const node of list) {
    if (node.id === id) return { node, parent: list }
    if (node.paragraphs) {
      const found = findParagraph(id, node.paragraphs)
      if (found) return found
    }
  }
  return null
}

export async function load() {
  busy.value = true
  status.value = 'Loading...'
  try {
    const article = await loadArticle(settings.kvKey)
    if (article) {
      setArticle(article)
      isDirty.value = false
      status.value = `Loaded "${settings.kvKey}"`
    } else {
      status.value = `No article found at "${settings.kvKey}"`
    }
  } catch (e: unknown) {
    status.value = `Load failed: ${(e as Error).message}`
    throw e
  } finally {
    busy.value = false
  }
}

export async function save() {
  busy.value = true
  status.value = 'Saving...'
  try {
    await saveArticle(settings.kvKey, state.article)
    isDirty.value = false
    status.value = `Saved "${settings.kvKey}"`
  } catch (e: unknown) {
    status.value = `Save failed: ${(e as Error).message}`
    throw e
  } finally {
    busy.value = false
  }
}

export { state }
