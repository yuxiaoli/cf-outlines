<script setup lang="ts">
import { computed } from 'vue'
import { VAceEditor } from 'vue3-ace-editor'
import 'ace-builds/src-noconflict/mode-json'
import 'ace-builds/src-noconflict/theme-chrome'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import type { Article } from '@/types/article'

const props = defineProps<{ open: boolean; article: Article }>()
const emit = defineEmits<{ (e: 'update:open', v: boolean): void }>()

const json = computed(() => JSON.stringify(props.article, null, 2))
const aceOptions = { useWorker: false, tabSize: 2, fontSize: 13, showPrintMargin: false, readOnly: true }
</script>

<template>
  <Dialog :open="open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="max-w-4xl">
      <DialogHeader>
        <DialogTitle>Raw JSON</DialogTitle>
        <DialogDescription>Read-only view. Press Ctrl/Cmd + J to toggle.</DialogDescription>
      </DialogHeader>
      <div class="h-[65vh] overflow-hidden rounded-md border border-input">
        <VAceEditor
          :value="json"
          lang="json"
          theme="chrome"
          class="h-full w-full font-mono"
          :readonly="true"
          :options="aceOptions"
          :print-margin="false"
        />
      </div>
    </DialogContent>
  </Dialog>
</template>
