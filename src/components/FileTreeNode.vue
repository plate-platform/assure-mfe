<template>
  <!-- Directory -->
  <div v-if="node.type === 'directory'">
    <div
      class="flex items-center gap-1.5 px-1 py-0.5 rounded cursor-pointer hover:bg-[#2a2d2e] transition-colors"
      @click="emit('toggleDir', node.path)"
    >
      <ChevronRightIcon
        class="h-3 w-3 text-[#858585] transition-transform flex-shrink-0"
        :class="isExpanded ? 'rotate-90' : ''"
      />
      <FolderIcon
        class="h-3.5 w-3.5 flex-shrink-0"
        :class="isExpanded ? 'text-[#dcb67a]' : 'text-[#c09040]'"
      />
      <span class="text-xs font-sans truncate text-[#cccccc]">{{ node.name }}</span>
    </div>

    <template v-if="isExpanded && node.children?.length">
      <div class="ml-3">
        <FileTreeNode
          v-for="child in node.children"
          :key="child.path"
          :node="child"
          :activeTabId="activeTabId"
          :expandedDirs="expandedDirs"
          @open="emit('open', $event)"
          @toggleDir="emit('toggleDir', $event)"
        />
      </div>
    </template>
  </div>

  <!-- File -->
  <div
    v-else
    class="flex items-center gap-1.5 px-1 py-0.5 rounded cursor-pointer hover:bg-[#2a2d2e] transition-colors"
    :class="isActive ? 'bg-[#37373d]' : ''"
    @click="emit('open', node)"
  >
    <span class="w-3 flex-shrink-0" />
    <component :is="fileIcon" class="h-3.5 w-3.5 flex-shrink-0" :class="fileIconClass" />
    <span class="text-xs font-sans truncate" :class="isActive ? 'text-white' : 'text-[#cccccc]'">{{ node.name }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  ChevronRightIcon, FolderIcon, DocumentTextIcon,
  CodeBracketIcon, Cog6ToothIcon,
} from '@heroicons/vue/24/outline'

// Self-reference for recursion must match the filename
// eslint-disable-next-line no-unused-vars
import FileTreeNode from '@/components/FileTreeNode.vue'

const props = defineProps({
  node:        { type: Object,  required: true },
  activeTabId: { type: String,  default: null },
  expandedDirs: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['open', 'toggleDir'])

const isExpanded = computed(() => !!props.expandedDirs[props.node.path])
const isActive   = computed(() => props.activeTabId === 'repo_' + props.node.path)

// Map language hint to icon + colour
const fileIcon = computed(() => {
  const lang = props.node.language || 'plaintext'
  if (['typescript', 'javascript'].includes(lang)) return CodeBracketIcon
  if (['json', 'yaml', 'toml', 'ini'].includes(lang))  return Cog6ToothIcon
  return DocumentTextIcon
})

const fileIconClass = computed(() => {
  const lang = props.node.language || 'plaintext'
  if (lang === 'typescript') return 'text-[#007acc]'
  if (lang === 'javascript') return 'text-[#e5c07b]'
  if (lang === 'json')       return 'text-[#e06c75]'
  if (lang === 'yaml')       return 'text-[#c678dd]'
  if (lang === 'go')         return 'text-[#79c0ff]'
  if (lang === 'python')     return 'text-[#4ec9b0]'
  if (['markdown', 'mdx'].includes(lang)) return 'text-[#cccccc]'
  return 'text-[#858585]'
})
</script>
