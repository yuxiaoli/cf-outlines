<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { settings } from '@/lib/settings'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'update:open', v: boolean): void }>()
</script>

<template>
  <Dialog :open="open" @update:open="(v) => emit('update:open', v)">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription>
          All values are stored only in this browser (localStorage). The frontend talks to the Worker API over CORS.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        <div class="space-y-1">
          <span class="text-sm font-medium">Worker API Base URL</span>
          <Input v-model="settings.apiBase" placeholder="https://cf-outlines.<account>.workers.dev" />
          <p class="text-xs text-muted-foreground">
            Leave empty if the app is served by the Worker itself (same-origin).
          </p>
        </div>
        <div class="space-y-1">
          <span class="text-sm font-medium">API Access Token</span>
          <Input v-model="settings.accessToken" type="password" placeholder="shared token set on the Worker" />
          <p class="text-xs text-muted-foreground">
            Must match the Worker's ACCESS_TOKEN secret. Sent as a Bearer token.
          </p>
        </div>

        <div class="border-t pt-4 space-y-1">
          <span class="text-sm font-medium">LLM Base URL</span>
          <Input v-model="settings.llmBaseUrl" placeholder="https://api.openai.com/v1" />
        </div>
        <div class="space-y-1">
          <span class="text-sm font-medium">LLM API Key</span>
          <Input v-model="settings.llmApiKey" type="password" placeholder="sk-..." />
        </div>
        <div class="space-y-1">
          <span class="text-sm font-medium">Model</span>
          <Input v-model="settings.llmModel" placeholder="gpt-4o-mini" />
        </div>

        <div class="border-t pt-4 space-y-4">
          <div class="space-y-1">
            <span class="text-sm font-medium">KV Namespace (binding)</span>
            <Input v-model="settings.kvNamespace" placeholder="ARTICLES" />
            <p class="text-xs text-muted-foreground">
              Informational. The actual binding is configured in wrangler.jsonc and accessed server-side.
            </p>
          </div>
          <div class="space-y-1">
            <span class="text-sm font-medium">Article KV Key</span>
            <Input v-model="settings.kvKey" placeholder="article:default" />
            <p class="text-xs text-muted-foreground">The key used to load/save the article in KV.</p>
          </div>
        </div>
      </div>

      <div class="flex justify-end">
        <Button @click="emit('update:open', false)">Done</Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
