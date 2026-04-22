<template>
  <div ref="containerRef" class="w-full h-full" />
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import loader from '@monaco-editor/loader'

// Load Monaco from CDN — lightweight, avoids bundling ~5 MB into the MFE
loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } })

const props = defineProps({
  readOnly:  { type: Boolean, default: true },
  theme:     { type: String,  default: 'vs-dark' },
})

const emit = defineEmits(['ready', 'cursorChange'])

const containerRef = ref(null)

// Editor and monaco instances are not reactive — putting them in refs would
// cause Vue to proxy the complex Monaco objects and trigger double-dispose bugs.
let editorInstance = null
let monacoInstance = null

onMounted(async () => {
  monacoInstance = await loader.init()

  editorInstance = monacoInstance.editor.create(containerRef.value, {
    theme:                props.theme,
    readOnly:             props.readOnly,
    domReadOnly:          props.readOnly,
    minimap:              { enabled: true },
    fontSize:             13,
    lineHeight:           20,
    fontFamily:           "'JetBrains Mono', 'Fira Code', Consolas, 'Courier New', monospace",
    wordWrap:             'off',
    scrollBeyondLastLine: false,
    renderLineHighlight:  'line',
    automaticLayout:      true,
    contextmenu:          false,
    overviewRulerLanes:   2,
    folding:              true,
    lineDecorationsWidth: 8,
    lineNumbersMinChars:  3,
  })

  editorInstance.onDidChangeCursorPosition(e => {
    emit('cursorChange', { line: e.position.lineNumber, col: e.position.column })
  })

  emit('ready', editorInstance, monacoInstance)
})

onBeforeUnmount(() => {
  // Dispose the editor — do NOT dispose individual models here because
  // CodeWorkspace owns them and may reuse them across mounts.
  editorInstance?.dispose()
  editorInstance = null
})
</script>
