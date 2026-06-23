<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import {
  Save,
  FolderOpen,
  Undo2,
  Redo2,
  Settings as SettingsIcon,
  Code,
  Plus,
  FileText,
  Sparkles,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import ParagraphEditor from '@/components/ParagraphEditor.vue'
import AceContentEditor from '@/components/AceContentEditor.vue'
import SettingsDialog from '@/components/SettingsDialog.vue'
import JsonViewDialog from '@/components/JsonViewDialog.vue'
import type { Article, Paragraph } from '@/types/article'
import { newParagraph } from '@/types/article'
import {
  state,
  commit,
  undo,
  redo,
  canUndo,
  canRedo,
  load,
  save,
  setArticle,
  busy,
  status,
  isDirty,
  findParagraph,
} from '@/lib/store'

const selectedId = ref<string | null>(null)
const showSettings = ref(false)
const showJson = ref(false)

// Ace content editor state
const aceOpen = ref(false)
const aceTarget = ref<Paragraph | null>(null)

function selectParagraph(id: string) {
  selectedId.value = selectedId.value === id ? null : id
}

function addTopLevel() {
  commit()
  state.article.paragraphs.push(newParagraph())
}

function removeTopLevel(index: number) {
  commit()
  state.article.paragraphs.splice(index, 1)
}

function updateTopLevel(index: number, value: Paragraph) {
  state.article.paragraphs[index] = value
}

function openAce(p: Paragraph) {
  aceTarget.value = p
  aceOpen.value = true
}

function saveAceContent(content: string) {
  if (!aceTarget.value) return
  const found = findParagraph(aceTarget.value.id)
  if (!found) return
  commit()
  found.node.output = { format: found.node.output?.format ?? 'markdown', content }
}

function patchMeta(part: Partial<typeof state.article>) {
  commit()
  Object.assign(state.article, part)
}

function applyJson(article: Article) {
  commit()
  setArticle(article, { resetHistory: false })
  selectedId.value = null
}

const errorMsg = ref('')
function onError(msg: string) {
  errorMsg.value = msg
  setTimeout(() => (errorMsg.value = ''), 6000)
}

async function onSave() {
  try {
    await save()
  } catch (e: unknown) {
    onError((e as Error).message)
  }
}

async function onLoad() {
  try {
    await load()
    selectedId.value = null
  } catch (e: unknown) {
    onError((e as Error).message)
  }
}

function onKey(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey
  if (!mod) return
  const k = e.key.toLowerCase()
  if (k === 'j') {
    e.preventDefault()
    showJson.value = !showJson.value
  } else if (k === 's') {
    e.preventDefault()
    onSave()
  } else if (k === 'z' && !e.shiftKey) {
    e.preventDefault()
    undo()
  } else if ((k === 'z' && e.shiftKey) || k === 'y') {
    e.preventDefault()
    redo()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  // Best-effort initial load; ignore failures (e.g. no key set yet).
  load().catch(() => {})
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="min-h-screen bg-background flex flex-col font-sans">
    <!-- Navbar -->
    <header class="border-b bg-card px-6 py-3 flex items-center justify-between sticky top-0 z-20">
      <div class="flex items-center gap-2">
        <div class="bg-primary text-primary-foreground p-1.5 rounded-md">
          <FileText class="w-5 h-5" />
        </div>
        <h1 class="text-lg font-bold tracking-tight">Article Editor</h1>
        <span v-if="isDirty" class="text-xs text-amber-600">● unsaved</span>
      </div>

      <div class="flex items-center gap-1">
        <Button variant="ghost" size="icon" :disabled="!canUndo" title="Undo (Ctrl+Z)" @click="undo">
          <Undo2 class="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" :disabled="!canRedo" title="Redo (Ctrl+Shift+Z)" @click="redo">
          <Redo2 class="w-4 h-4" />
        </Button>
        <div class="w-px h-5 bg-border mx-1" />
        <Button variant="outline" size="sm" :disabled="busy" title="Load from KV" @click="onLoad">
          <FolderOpen class="w-4 h-4 mr-1" /> Load
        </Button>
        <Button variant="default" size="sm" :disabled="busy" title="Save to KV (Ctrl+S)" @click="onSave">
          <Save class="w-4 h-4 mr-1" /> Save
        </Button>
        <div class="w-px h-5 bg-border mx-1" />
        <Button variant="ghost" size="icon" title="Raw JSON (Ctrl+J)" @click="showJson = true">
          <Code class="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Settings" @click="showSettings = true">
          <SettingsIcon class="w-4 h-4" />
        </Button>
      </div>
    </header>

    <div
      v-if="status || errorMsg"
      class="px-6 py-1.5 text-xs border-b"
      :class="errorMsg ? 'bg-destructive/10 text-destructive' : 'bg-muted/40 text-muted-foreground'"
    >
      {{ errorMsg || status }}
    </div>

    <!-- Editor view (no side-by-side) -->
    <main class="flex-1 overflow-y-auto">
      <div class="max-w-4xl mx-auto p-6 space-y-6">
        <!-- Article metadata -->
        <section class="bg-card border rounded-lg p-5 space-y-3">
          <Input
            class="text-2xl font-bold border-0 px-0 focus-visible:ring-0 shadow-none"
            :model-value="state.article.title"
            placeholder="Article title"
            @update:model-value="(v) => patchMeta({ title: String(v) })"
          />
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label class="space-y-1">
              <span class="text-xs font-medium text-muted-foreground">Topic</span>
              <Input :model-value="state.article.topic" @update:model-value="(v) => patchMeta({ topic: String(v) })" />
            </label>
            <label class="space-y-1">
              <span class="text-xs font-medium text-muted-foreground">Audience</span>
              <Input :model-value="state.article.audience" @update:model-value="(v) => patchMeta({ audience: String(v) })" />
            </label>
            <label class="space-y-1">
              <span class="text-xs font-medium text-muted-foreground">Language</span>
              <Input :model-value="state.article.language" @update:model-value="(v) => patchMeta({ language: String(v) })" />
            </label>
          </div>
          <label class="block space-y-1">
            <span class="text-xs font-medium text-muted-foreground">Style</span>
            <Input :model-value="state.article.style" @update:model-value="(v) => patchMeta({ style: String(v) })" />
          </label>
        </section>

        <!-- Paragraph tree -->
        <section class="space-y-2">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Sections</h2>
            <Button variant="outline" size="sm" @click="addTopLevel">
              <Plus class="w-4 h-4 mr-1" /> Add Section
            </Button>
          </div>

          <div v-if="!state.article.paragraphs.length" class="text-center text-muted-foreground py-12 border border-dashed rounded-lg">
            <Sparkles class="w-6 h-6 mx-auto mb-2 opacity-50" />
            No sections yet. Add one, then use the
            <Sparkles class="inline w-4 h-4 text-primary" /> button to let AI generate sub-paragraphs.
          </div>

          <ParagraphEditor
            v-for="(p, i) in state.article.paragraphs"
            :key="p.id"
            :model-value="p"
            :depth="0"
            :selected-id="selectedId"
            @update:model-value="(v) => updateTopLevel(i, v)"
            @remove="removeTopLevel(i)"
            @select="selectParagraph"
            @edit-content="openAce"
            @error="onError"
          />
        </section>
      </div>
    </main>

    <AceContentEditor
      v-if="aceTarget"
      v-model:open="aceOpen"
      :title="aceTarget.heading || aceTarget.id"
      :format="aceTarget.output?.format ?? 'markdown'"
      :model-value="aceTarget.output?.content ?? ''"
      @save="saveAceContent"
    />
    <SettingsDialog v-model:open="showSettings" />
    <JsonViewDialog v-model:open="showJson" :article="state.article" @apply="applyJson" />
  </div>
</template>
