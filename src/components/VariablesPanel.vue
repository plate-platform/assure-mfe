<template>
  <div class="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
    <!-- Panel Header / Toggle -->
    <button
      @click="expanded = !expanded"
      class="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-left"
    >
      <div class="flex items-center gap-2">
        <KeyIcon class="h-4 w-4 text-purple-500" />
        <span class="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Variables &amp; Auth</span>
        <span v-if="missingCount > 0" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
          {{ missingCount }} missing
        </span>
        <span v-else-if="variables.length > 0" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          {{ variables.length }} configured
        </span>
      </div>
      <ChevronDownIcon :class="['h-4 w-4 text-slate-400 transition-transform', expanded ? 'rotate-180' : '']" />
    </button>

    <!-- Panel Body -->
    <div v-if="expanded" class="px-4 py-3 space-y-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
      <!-- Environment Selector -->
      <div class="flex items-center gap-2">
        <label class="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">Environment:</label>
        <select
          v-model="selectedEnvId"
          @change="loadVariables"
          class="flex-1 text-xs border border-slate-300 dark:border-slate-600 rounded-md px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500"
        >
          <option value="">Global (all environments)</option>
          <option v-for="env in environments" :key="env.id" :value="env.id">{{ env.name }}{{ env.is_default ? ' (default)' : '' }}</option>
        </select>
        <button
          @click="showNewEnv = true"
          class="inline-flex items-center px-2 py-1.5 text-xs font-medium rounded-md bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:hover:bg-purple-900/60 transition-colors"
          title="Create environment"
        >
          <PlusIcon class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Create Environment Inline -->
      <div v-if="showNewEnv" class="flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-md px-3 py-2">
        <input
          v-model="newEnvName"
          type="text"
          placeholder="e.g. staging, production"
          class="flex-1 text-xs border border-purple-300 dark:border-purple-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500"
          @keyup.enter="createEnvironment"
        />
        <button @click="createEnvironment" :disabled="!newEnvName.trim()" class="text-xs font-medium text-purple-700 hover:text-purple-900 disabled:opacity-50">Create</button>
        <button @click="showNewEnv = false; newEnvName = ''" class="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex items-center gap-2 py-4 justify-center">
        <ArrowPathIcon class="h-4 w-4 text-slate-400 animate-spin" />
        <span class="text-xs text-slate-500">Loading variables...</span>
      </div>

      <template v-else>
        <!-- Detected Variables (from test case steps) -->
        <div v-if="detectedVars.length > 0">
          <p class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Detected in Test Steps</p>
          <div class="space-y-1.5">
            <div
              v-for="dv in detectedVars"
              :key="dv.name"
              class="flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs"
              :class="getVarValue(dv.name) !== undefined
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/10'
                : 'border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/10'"
            >
              <span :class="[
                'inline-flex items-center gap-1 font-mono font-medium px-1.5 py-0.5 rounded',
                dv.var_type === 'secret' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                dv.var_type === 'url' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' :
                'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
              ]">
                <KeyIcon v-if="dv.var_type === 'secret'" class="h-3 w-3" />
                <LinkIcon v-else-if="dv.var_type === 'url'" class="h-3 w-3" />
                ${<span>{{ dv.name }}</span>}
              </span>
              <template v-if="getVarValue(dv.name) !== undefined">
                <CheckCircleIcon class="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                <span class="text-slate-500 dark:text-slate-400 truncate max-w-[200px] font-mono" :title="getVarValue(dv.name)">
                  {{ dv.var_type === 'secret' ? '••••••••' : getVarValue(dv.name) }}
                </span>
              </template>
              <template v-else>
                <XCircleIcon class="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
                <span class="text-red-500 font-medium">Not configured</span>
                <button @click="startQuickSet(dv)" class="ml-auto text-purple-600 hover:text-purple-800 font-medium underline decoration-dotted">Set</button>
              </template>
            </div>
          </div>
        </div>

        <!-- Quick Set Inline -->
        <div v-if="quickSetVar" class="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-md px-3 py-2.5">
          <p class="text-xs font-semibold text-purple-700 dark:text-purple-300 mb-1.5">
            Set value for <code class="bg-purple-100 dark:bg-purple-900/40 px-1 rounded">{{ quickSetVar.name }}</code>
            <span v-if="quickSetVar.var_type === 'secret'" class="text-red-500 ml-1">(secret — stored securely)</span>
          </p>
          <div class="flex items-center gap-2">
            <input
              v-model="quickSetValue"
              :type="quickSetVar.var_type === 'secret' ? 'password' : 'text'"
              :placeholder="quickSetVar.var_type === 'secret' ? 'Enter token or key...' : 'Enter value...'"
              class="flex-1 text-xs font-mono border border-purple-300 dark:border-purple-600 rounded px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500"
              @keyup.enter="saveQuickSet"
            />
            <button @click="saveQuickSet" :disabled="saving" class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 transition-colors disabled:opacity-50">
              <CheckIcon class="h-3 w-3" />
              Save
            </button>
            <button @click="quickSetVar = null; quickSetValue = ''" class="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
          </div>
        </div>

        <!-- Configured Variables Table -->
        <div v-if="variables.length > 0">
          <div class="flex items-center justify-between mb-2">
            <p class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Configured Variables
              <span class="normal-case font-normal">({{ selectedEnvId ? 'environment-specific' : 'global' }})</span>
            </p>
          </div>
          <div class="border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
            <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead class="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th class="px-3 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Name</th>
                  <th class="px-3 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Value</th>
                  <th class="px-3 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-16">Type</th>
                  <th class="px-3 py-1.5 text-right text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-16"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                <tr v-for="v in variables" :key="v.id" class="group hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td class="px-3 py-1.5 text-xs font-mono font-medium text-slate-900 dark:text-white">{{ v.name }}</td>
                  <td class="px-3 py-1.5">
                    <template v-if="editingVarId === v.id">
                      <input
                        v-model="editingVarValue"
                        :type="v.var_type === 'secret' ? 'password' : 'text'"
                        class="w-full text-xs font-mono border border-purple-300 dark:border-purple-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500"
                        @keyup.enter="saveEditVar(v)"
                        @keyup.escape="editingVarId = null"
                      />
                    </template>
                    <template v-else>
                      <span class="text-xs font-mono text-slate-600 dark:text-slate-400 truncate block max-w-[200px]" :title="v.value">
                        {{ v.var_type === 'secret' ? '••••••••' : (v.value || '—') }}
                      </span>
                    </template>
                  </td>
                  <td class="px-3 py-1.5">
                    <span :class="[
                      'inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold uppercase',
                      v.var_type === 'secret' ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400' :
                      v.var_type === 'url' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400' :
                      'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                    ]">{{ v.var_type }}</span>
                  </td>
                  <td class="px-3 py-1.5 text-right">
                    <div class="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <template v-if="editingVarId === v.id">
                        <button @click="saveEditVar(v)" class="p-1 rounded hover:bg-emerald-100 text-emerald-600"><CheckIcon class="h-3 w-3" /></button>
                        <button @click="editingVarId = null" class="p-1 rounded hover:bg-slate-200 text-slate-500"><XMarkIcon class="h-3 w-3" /></button>
                      </template>
                      <template v-else>
                        <button @click="startEditVar(v)" class="p-1 rounded hover:bg-blue-100 text-slate-400 hover:text-blue-600" title="Edit value">
                          <PencilSquareIcon class="h-3 w-3" />
                        </button>
                        <button @click="deleteVar(v)" class="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-600" title="Delete variable">
                          <TrashIcon class="h-3 w-3" />
                        </button>
                      </template>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Add Variable -->
        <div v-if="showAddForm" class="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 space-y-2">
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Name</label>
              <input v-model="newVar.name" type="text" placeholder="VARIABLE_NAME" class="w-full text-xs font-mono border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500" />
            </div>
            <div>
              <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Value</label>
              <input v-model="newVar.value" :type="newVar.var_type === 'secret' ? 'password' : 'text'" placeholder="value" class="w-full text-xs font-mono border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500" />
            </div>
            <div>
              <label class="block text-[10px] font-medium text-slate-500 mb-0.5">Type</label>
              <select v-model="newVar.var_type" class="w-full text-xs border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-purple-500">
                <option value="string">string</option>
                <option value="secret">secret</option>
                <option value="url">url</option>
              </select>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button @click="addVariable" :disabled="!newVar.name.trim() || saving" class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50 transition-colors">
              <CheckIcon class="h-3 w-3" />
              Add
            </button>
            <button @click="showAddForm = false" class="text-xs text-slate-500 hover:text-slate-700">Cancel</button>
          </div>
        </div>
        <button
          v-if="!showAddForm"
          @click="showAddForm = true"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-dashed border-slate-300 dark:border-slate-600 text-slate-500 hover:text-purple-600 hover:border-purple-300 dark:hover:border-purple-700 transition-colors w-full justify-center"
        >
          <PlusIcon class="h-3.5 w-3.5" />
          Add Variable
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import {
  KeyIcon,
  ChevronDownIcon,
  PlusIcon,
  CheckIcon,
  XMarkIcon,
  XCircleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  TrashIcon,
  LinkIcon,
} from '@heroicons/vue/24/outline'
import { assureApi } from '@/services/assureApi'

const props = defineProps({
  projectId: { type: String, required: true },
  testCaseId: { type: String, default: '' },
})

const expanded = ref(false)
const loading = ref(false)
const saving = ref(false)
const variables = ref([])
const environments = ref([])
const selectedEnvId = ref('')
const detectedVars = ref([])
const showNewEnv = ref(false)
const newEnvName = ref('')
const showAddForm = ref(false)
const quickSetVar = ref(null)
const quickSetValue = ref('')
const editingVarId = ref(null)
const editingVarValue = ref('')

const newVar = ref({ name: '', value: '', var_type: 'string' })

const missingCount = computed(() => {
  if (!detectedVars.value.length) return 0
  return detectedVars.value.filter(dv => getVarValue(dv.name) === undefined).length
})

function getVarValue(name) {
  const v = variables.value.find(v => v.name === name)
  return v ? v.value : undefined
}

async function loadAll() {
  loading.value = true
  try {
    const [envs, vars] = await Promise.all([
      assureApi.listEnvironments(props.projectId),
      assureApi.listVariables(props.projectId, selectedEnvId.value),
    ])
    environments.value = envs || []
    variables.value = vars || []

    if (props.testCaseId) {
      const detected = await assureApi.detectTestCaseVariables(props.testCaseId)
      detectedVars.value = detected?.variables || []
    }
  } catch (e) {
    console.error('Failed to load variables:', e)
  } finally {
    loading.value = false
  }
}

async function loadVariables() {
  loading.value = true
  try {
    const vars = await assureApi.listVariables(props.projectId, selectedEnvId.value)
    variables.value = vars || []
  } catch (e) {
    console.error('Failed to load variables:', e)
  } finally {
    loading.value = false
  }
}

async function createEnvironment() {
  if (!newEnvName.value.trim()) return
  try {
    const env = await assureApi.createEnvironment(props.projectId, newEnvName.value.trim())
    environments.value.push(env)
    selectedEnvId.value = env.id
    newEnvName.value = ''
    showNewEnv.value = false
    await loadVariables()
  } catch (e) {
    console.error('Failed to create environment:', e)
  }
}

function startQuickSet(dv) {
  quickSetVar.value = dv
  quickSetValue.value = ''
}

async function saveQuickSet() {
  if (!quickSetVar.value || !quickSetValue.value) return
  saving.value = true
  try {
    await assureApi.bulkSetVariables(props.projectId, {
      [quickSetVar.value.name]: quickSetValue.value,
    }, selectedEnvId.value)
    quickSetVar.value = null
    quickSetValue.value = ''
    await loadVariables()
  } catch (e) {
    console.error('Failed to save variable:', e)
  } finally {
    saving.value = false
  }
}

function startEditVar(v) {
  editingVarId.value = v.id
  editingVarValue.value = v.var_type === 'secret' ? '' : v.value
}

async function saveEditVar(v) {
  saving.value = true
  try {
    await assureApi.updateVariable(v.id, { value: editingVarValue.value })
    editingVarId.value = null
    await loadVariables()
  } catch (e) {
    console.error('Failed to update variable:', e)
  } finally {
    saving.value = false
  }
}

async function deleteVar(v) {
  try {
    await assureApi.deleteVariable(v.id)
    variables.value = variables.value.filter(x => x.id !== v.id)
  } catch (e) {
    console.error('Failed to delete variable:', e)
  }
}

async function addVariable() {
  if (!newVar.value.name.trim()) return
  saving.value = true
  try {
    await assureApi.createVariable({
      project_id: props.projectId,
      environment_id: selectedEnvId.value || undefined,
      name: newVar.value.name.trim(),
      value: newVar.value.value,
      var_type: newVar.value.var_type,
      required: true,
      source: 'manual',
    })
    newVar.value = { name: '', value: '', var_type: 'string' }
    showAddForm.value = false
    await loadVariables()
  } catch (e) {
    console.error('Failed to create variable:', e)
  } finally {
    saving.value = false
  }
}

// Load when expanded for the first time
let loaded = false
watch(expanded, (val) => {
  if (val && !loaded) {
    loaded = true
    loadAll()
  }
})

// Auto-expand if opened externally
onMounted(() => {
  if (expanded.value) {
    loaded = true
    loadAll()
  }
})
</script>
