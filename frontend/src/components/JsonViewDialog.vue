<script setup lang="ts">
import { ref, watch } from 'vue'
import { VAceEditor } from 'vue3-ace-editor'
import 'ace-builds/src-noconflict/mode-json'
import 'ace-builds/src-noconflict/theme-chrome'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import type { Article } from '@/types/article'

const props = defineProps<{ open: boolean; article: Article }>()
const emit = defineEmits<{
  (e: 'update:open', v: boolean): void
  (e: 'apply', article: Article): void
}>()

const allowEditing = ref(false)
const draft = ref('')
const parseError = ref('')

function reset() {
  draft.value = JSON.stringify(props.article, null, 2)
  parseError.value = ''
}

// Refresh the draft whenever the dialog opens or the source article changes
// while not editing (so external updates stay visible).
watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
)
watch(
  () => props.article,
  () => {
    if (props.open && !allowEditing.value) reset()
  },
  { deep: true },
)

const aceOptions = { useWorker: false, tabSize: 2, fontSize: 13, showPrintMargin: false }

function apply() {
  let parsed: Article
  try {
    parsed = JSON.parse(draft.value)
  } catch (e: unknown) {
    parseError.value = (e as Error).message
    return
  }
  parseError.value = ''
  emit('apply', parsed)
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="max-w-4xl">
      <DialogHeader>
        <DialogTitle>Raw JSON</DialogTitle>
        <DialogDescription>Press Ctrl/Cmd + J to toggle this view.</DialogDescription>
      </DialogHeader>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Switch
            id="json-allow-editing"
            :model-value="allowEditing"
            @update:model-value="(v) => { allowEditing = v === true; if (!allowEditing) reset() }"
          />
          <Label html-for="json-allow-editing" class="cursor-pointer">Allow editing</Label>
        </div>
        <span v-if="allowEditing" class="text-xs text-muted-foreground">
          Editing the raw JSON replaces the entire article (undoable).
        </span>
      </div>

      <div
        class="h-[60vh] overflow-hidden rounded-md border"
        :class="parseError ? 'border-destructive' : 'border-input'"
      >
        <VAceEditor
          v-model:value="draft"
          lang="json"
          theme="chrome"
          class="h-full w-full font-mono"
          :readonly="!allowEditing"
          :options="aceOptions"
          :print-margin="false"
        />
      </div>

      <div v-if="parseError" class="text-sm text-destructive bg-destructive/10 p-2 rounded border border-destructive/20">
        Invalid JSON: {{ parseError }}
      </div>

      <div v-if="allowEditing" class="flex justify-end gap-2">
        <Button variant="outline" @click="reset">Revert</Button>
        <Button @click="apply">Apply changes</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
