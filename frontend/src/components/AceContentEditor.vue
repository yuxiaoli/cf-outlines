<script setup lang="ts">
import { ref, watch } from 'vue'
import { VAceEditor } from 'vue3-ace-editor'
import 'ace-builds/src-noconflict/mode-markdown'
import 'ace-builds/src-noconflict/mode-text'
import 'ace-builds/src-noconflict/theme-chrome'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

const props = defineProps<{
  open: boolean
  title: string
  format: string
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:open', v: boolean): void
  (e: 'save', v: string): void
}>()

const draft = ref(props.modelValue)

watch(
  () => props.open,
  (open) => {
    if (open) draft.value = props.modelValue ?? ''
  },
)

const aceOptions = {
  useWorker: false,
  tabSize: 2,
  fontSize: 14,
  wrap: true,
  showPrintMargin: false,
}

function lang() {
  return props.format === 'markdown' ? 'markdown' : 'text'
}

function save() {
  emit('save', draft.value)
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="max-w-4xl">
      <DialogHeader>
        <DialogTitle>Edit content — {{ title }}</DialogTitle>
        <DialogDescription>Editing the paragraph's long-form output ({{ format }}).</DialogDescription>
      </DialogHeader>

      <div class="h-[60vh] overflow-hidden rounded-md border border-input">
        <VAceEditor
          v-model:value="draft"
          :lang="lang()"
          theme="chrome"
          class="h-full w-full font-mono"
          :options="aceOptions"
          :print-margin="false"
          placeholder="Write the section content here..."
        />
      </div>

      <div class="flex justify-end gap-2">
        <Button variant="outline" @click="emit('update:open', false)">Cancel</Button>
        <Button @click="save">Save content</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
