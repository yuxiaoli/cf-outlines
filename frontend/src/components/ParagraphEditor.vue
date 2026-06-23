<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ChevronRight,
  Plus,
  Trash2,
  Sparkles,
  FileText,
  GripVertical,
  Loader2,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Paragraph } from '@/types/article'
import { newParagraph } from '@/types/article'
import { commit, getArticle } from '@/lib/store'
import { generateChildren } from '@/lib/ai'

const props = defineProps<{
  modelValue: Paragraph
  depth: number
  selectedId: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: Paragraph): void
  (e: 'remove'): void
  (e: 'select', id: string): void
  (e: 'edit-content', p: Paragraph): void
  (e: 'error', msg: string): void
}>()

const expanded = ref(true)
const generating = ref(false)

const isSelected = computed(() => props.selectedId === props.modelValue.id)
const children = computed(() => props.modelValue.paragraphs ?? [])
const contentPreview = computed(() => {
  const c = props.modelValue.output?.content ?? ''
  return c ? c.slice(0, 80) + (c.length > 80 ? '…' : '') : ''
})

function patch(part: Partial<Paragraph>) {
  commit()
  emit('update:modelValue', { ...props.modelValue, ...part })
}

function patchOutput(part: Partial<NonNullable<Paragraph['output']>>) {
  const output = { format: 'markdown', ...props.modelValue.output, ...part }
  patch({ output })
}

function updateChild(index: number, value: Paragraph) {
  const arr = [...children.value]
  arr[index] = value
  // child mutation already committed inside child; just propagate
  emit('update:modelValue', { ...props.modelValue, paragraphs: arr })
}

function removeChild(index: number) {
  commit()
  const arr = [...children.value]
  arr.splice(index, 1)
  emit('update:modelValue', { ...props.modelValue, paragraphs: arr.length ? arr : undefined })
}

function addChild() {
  commit()
  const arr = [...children.value, newParagraph()]
  emit('update:modelValue', { ...props.modelValue, paragraphs: arr })
  expanded.value = true
}

async function aiGenerate() {
  generating.value = true
  try {
    const kids = await generateChildren(getArticle(), props.modelValue, { depth: 2, count: 3 })
    if (kids.length) {
      commit()
      const arr = [...children.value, ...kids]
      emit('update:modelValue', { ...props.modelValue, paragraphs: arr })
      expanded.value = true
    }
  } catch (e: unknown) {
    emit('error', (e as Error).message)
  } finally {
    generating.value = false
  }
}
</script>

<template>
  <div
    class="rounded-lg border bg-card transition-colors"
    :class="isSelected ? 'border-primary ring-1 ring-primary' : 'border-border'"
  >
    <!-- Header row -->
    <div
      class="flex items-center gap-2 px-3 py-2 cursor-pointer"
      @click="emit('select', modelValue.id)"
    >
      <button
        class="text-muted-foreground hover:text-foreground"
        @click.stop="expanded = !expanded"
      >
        <ChevronRight class="h-4 w-4 transition-transform" :class="expanded ? 'rotate-90' : ''" />
      </button>
      <GripVertical class="h-4 w-4 text-muted-foreground/50" />
      <span class="font-medium truncate flex-1">
        {{ modelValue.heading || '(untitled section)' }}
      </span>
      <Badge v-if="children.length" variant="secondary">{{ children.length }}</Badge>
      <Badge v-if="contentPreview" variant="outline" class="hidden md:inline-flex max-w-[200px] truncate">
        {{ contentPreview }}
      </Badge>

      <div class="flex items-center gap-1" @click.stop>
        <Button variant="ghost" size="icon" title="Edit content (Ace)" @click="emit('edit-content', modelValue)">
          <FileText class="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="AI: recursively generate sub-paragraphs"
          :disabled="generating"
          @click="aiGenerate"
        >
          <Loader2 v-if="generating" class="h-4 w-4 animate-spin" />
          <Sparkles v-else class="h-4 w-4 text-primary" />
        </Button>
        <Button variant="ghost" size="icon" title="Add child section" @click="addChild">
          <Plus class="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Remove section" @click="emit('remove')">
          <Trash2 class="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>

    <!-- Body: fields shown when selected -->
    <div v-if="isSelected" class="border-t px-4 py-3 space-y-3 bg-muted/20">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label class="space-y-1">
          <span class="text-xs font-medium text-muted-foreground">Heading</span>
          <Input :model-value="modelValue.heading" @update:model-value="(v) => patch({ heading: String(v) })" />
        </label>
        <label class="space-y-1">
          <span class="text-xs font-medium text-muted-foreground">Topic (主题)</span>
          <Input :model-value="modelValue.topic" @update:model-value="(v) => patch({ topic: String(v) })" />
        </label>
      </div>

      <label class="block space-y-1">
        <span class="text-xs font-medium text-muted-foreground">Description</span>
        <Textarea
          :model-value="modelValue.description"
          rows="2"
          @update:model-value="(v) => patch({ description: String(v) })"
        />
      </label>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label class="space-y-1">
          <span class="text-xs font-medium text-muted-foreground">Style (风格)</span>
          <Input :model-value="modelValue.style" @update:model-value="(v) => patch({ style: String(v) })" />
        </label>
        <label class="space-y-1">
          <span class="text-xs font-medium text-muted-foreground">Output format</span>
          <Select
            :model-value="modelValue.output?.format ?? 'markdown'"
            @update:model-value="(v) => patchOutput({ format: String(v) })"
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="markdown">markdown</SelectItem>
              <SelectItem value="text">text</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>

      <label class="block space-y-1">
        <span class="text-xs font-medium text-muted-foreground">Prompt</span>
        <Textarea
          :model-value="modelValue.prompt"
          rows="2"
          @update:model-value="(v) => patch({ prompt: String(v) })"
        />
      </label>

      <div class="flex items-center justify-between rounded-md border border-dashed p-2">
        <div class="text-xs text-muted-foreground">
          Content:
          <span v-if="contentPreview">{{ contentPreview }}</span>
          <span v-else class="italic">empty</span>
        </div>
        <Button variant="outline" size="sm" @click="emit('edit-content', modelValue)">
          <FileText class="h-4 w-4 mr-1" /> Edit in Ace
        </Button>
      </div>
    </div>

    <!-- Children -->
    <div v-if="expanded && children.length" class="pl-6 pr-2 pb-2 space-y-2">
      <ParagraphEditor
        v-for="(child, i) in children"
        :key="child.id"
        :model-value="child"
        :depth="depth + 1"
        :selected-id="selectedId"
        @update:model-value="(v) => updateChild(i, v)"
        @remove="removeChild(i)"
        @select="(id) => emit('select', id)"
        @edit-content="(p) => emit('edit-content', p)"
        @error="(m) => emit('error', m)"
      />
    </div>
  </div>
</template>
