<template>
  <TransitionRoot as="template" :show="show">
    <Dialog as="div" class="relative z-50" @close="handleClose">
      <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in duration-200" leave-from="opacity-100" leave-to="opacity-0">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
          <TransitionChild as="template" enter="ease-out duration-300" enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95" enter-to="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-200" leave-from="opacity-100 translate-y-0 sm:scale-100" leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95">
            <DialogPanel class="relative transform overflow-hidden rounded-2xl bg-white dark:bg-slate-800 text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
              <div :class="[
                'px-6 py-5',
                type === 'danger' ? 'bg-red-50 dark:bg-red-900/20' :
                type === 'warning' ? 'bg-amber-50 dark:bg-amber-900/20' :
                'bg-slate-50 dark:bg-slate-700/50'
              ]">
                <div class="flex items-center gap-4">
                  <div :class="[
                    'flex h-12 w-12 items-center justify-center rounded-xl',
                    type === 'danger' ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400' :
                    type === 'warning' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400' :
                    'bg-slate-100 text-slate-600 dark:bg-slate-600 dark:text-slate-300'
                  ]">
                    <ExclamationTriangleIcon v-if="type === 'danger' || type === 'warning'" class="h-6 w-6" />
                    <InformationCircleIcon v-else class="h-6 w-6" />
                  </div>
                  <div>
                    <DialogTitle as="h3" class="text-lg font-semibold text-slate-900 dark:text-white">{{ title }}</DialogTitle>
                    <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{{ message }}</p>
                  </div>
                </div>
              </div>

              <div class="px-6 py-5 bg-white dark:bg-slate-800">
                <div class="mt-4 flex items-center justify-end gap-3">
                  <Button variant="secondary" @click="handleClose" :disabled="loading">
                    {{ cancelText }}
                  </Button>
                  <Button 
                    :variant="type === 'danger' ? 'danger' : 'primary'" 
                    @click="handleConfirm" 
                    :loading="loading"
                  >
                    {{ confirmText }}
                  </Button>
                </div>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup>
import { Dialog, DialogPanel, DialogTitle, TransitionChild, TransitionRoot } from '@headlessui/vue'
import { ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/vue/24/outline'
import Button from './Button.vue'

const props = defineProps({
  show: Boolean,
  title: {
    type: String,
    default: 'Confirm Action'
  },
  message: {
    type: String,
    default: 'Are you sure you want to proceed?'
  },
  confirmText: {
    type: String,
    default: 'Confirm'
  },
  cancelText: {
    type: String,
    default: 'Cancel'
  },
  type: {
    type: String, // 'danger', 'warning', 'info'
    default: 'danger'
  },
  loading: Boolean
})

const emit = defineEmits(['close', 'confirm'])

const handleClose = () => {
  if (!props.loading) {
    emit('close')
  }
}

const handleConfirm = () => {
  emit('confirm')
}
</script>
