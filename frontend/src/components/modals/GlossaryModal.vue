<template>
    <Modal v-model="visible" :title="t('glossaryModalTitle')" size="xl">
        <!-- Toolbar: filter / add / export -->
        <div class="flex flex-wrap items-center gap-2 mb-3">
            <div class="relative flex-1 min-w-[200px]">
                <Heroicon name="MagnifyingGlassIcon" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    class="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    :placeholder="t('glossaryFilterPlaceholder')"
                    v-model="keyword"
                >
            </div>
            <button
                type="button"
                class="px-3 py-1.5 text-sm border border-primary text-primary rounded hover:bg-primary hover:text-white transition-colors inline-flex items-center"
                @click="startAdd"
            >
                <Heroicon name="PlusIcon" class="w-4 h-4 mr-1" />
                {{ t('glossaryAddBtn') }}
            </button>
            <button
                type="button"
                class="px-3 py-1.5 text-sm border border-info text-info rounded hover:bg-info hover:text-white transition-colors inline-flex items-center"
                @click="exportCsv"
            >
                <Heroicon name="ArrowDownTrayIcon" class="w-4 h-4 mr-1" />
                {{ t('glossaryExportBtn') }}
            </button>
        </div>

        <!-- Add / Edit form -->
        <div v-if="formVisible" class="border border-gray-200 dark:border-gray-600 rounded p-3 mb-3 bg-gray-50 dark:bg-gray-700/40">
            <div class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {{ editingSrc === null ? t('glossaryAddTitle') : t('glossaryEditTitle') }}
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <input
                    type="text"
                    class="flex-1 min-w-[160px] px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    :placeholder="t('glossarySourcePlaceholder')"
                    v-model="formSrc"
                    @keyup.enter="saveForm"
                >
                <input
                    type="text"
                    class="flex-1 min-w-[160px] px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    :placeholder="t('glossaryDstPlaceholder')"
                    v-model="formDst"
                    @keyup.enter="saveForm"
                >
                <button
                    type="button"
                    class="px-3 py-1.5 text-sm bg-primary text-white rounded hover:bg-primary-hover transition-colors inline-flex items-center"
                    @click="saveForm"
                >
                    <Heroicon name="CheckIcon" class="w-4 h-4 mr-1" />
                    {{ t('glossarySaveBtn') }}
                </button>
                <button
                    type="button"
                    class="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors inline-flex items-center"
                    @click="cancelForm"
                >
                    <Heroicon name="XMarkIcon" class="w-4 h-4 mr-1" />
                    {{ t('glossaryCancelBtn') }}
                </button>
            </div>
            <div v-if="formError" class="text-sm text-danger mt-2 inline-flex items-center">
                <Heroicon name="ExclamationCircleIcon" class="w-4 h-4 mr-1" />
                {{ t(formError) }}
            </div>
        </div>

        <!-- Feedback message -->
        <div
            v-if="message"
            class="text-sm mb-2 px-3 py-2 rounded border inline-flex items-center"
            :class="messageType === 'warning'
                ? 'bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/30 dark:border-yellow-800 dark:text-yellow-300'
                : 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300'"
        >
            <Heroicon :name="messageType === 'warning' ? 'ExclamationCircleIcon' : 'CheckCircleIcon'" class="w-4 h-4 mr-1" />
            {{ message }}
        </div>

        <!-- Glossary table -->
        <div class="border border-gray-200 dark:border-gray-700 rounded overflow-hidden">
            <table class="w-full text-sm">
                <thead>
                    <tr class="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/40">
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableSource') }}</th>
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableDestination') }}</th>
                        <th class="px-4 py-2 text-right text-gray-700 dark:text-gray-300 w-36">{{ t('glossaryActions') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="entry in filteredEntries"
                        :key="entry.src"
                        class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                        <td class="px-4 py-2 text-gray-700 dark:text-gray-300 break-all">{{ entry.src }}</td>
                        <td class="px-4 py-2 text-gray-700 dark:text-gray-300 break-all">{{ entry.dst }}</td>
                        <td class="px-4 py-2 text-right whitespace-nowrap">
                            <button
                                type="button"
                                class="px-2 py-1 text-xs text-primary hover:underline inline-flex items-center"
                                @click="startEdit(entry.src)"
                            >
                                <Heroicon name="PencilSquareIcon" class="w-4 h-4 mr-1" />
                                {{ t('glossaryEditBtn') }}
                            </button>
                            <button
                                type="button"
                                class="px-2 py-1 text-xs text-danger hover:underline inline-flex items-center ml-2"
                                @click="removeEntry(entry.src)"
                            >
                                <Heroicon name="TrashIcon" class="w-4 h-4 mr-1" />
                                {{ t('glossaryDeleteBtn') }}
                            </button>
                        </td>
                    </tr>
                    <tr v-if="filteredEntries.length === 0">
                        <td colspan="3" class="px-4 py-4 text-center text-gray-500 dark:text-gray-400">
                            {{ glossaryCount === 0 ? t('glossaryEmpty') : t('glossaryNoMatch') }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <template #footer>
            <span class="text-sm text-gray-500 dark:text-gray-400 mr-3">{{ t('glossaryCountLabel', { n: glossaryCount }) }}</span>
            <button type="button" class="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" @click="visible = false">
                {{ t('closeBtn') }}
            </button>
        </template>
    </Modal>
</template>

<script setup>
import { ref, inject, watch } from 'vue';
import Modal from '../ui/Modal.vue';
import Heroicon from '../ui/Heroicon.vue';

const props = defineProps(['t']);

// Injected state & operations from useGlossary (via App.vue provide)
const glossaryData = inject('glossaryData');
const glossaryCount = inject('glossaryCount');
const keyword = inject('glossaryKeyword');
const filteredEntries = inject('filteredGlossaryEntries');
const upsertGlossaryEntry = inject('upsertGlossaryEntry');
const updateGlossaryEntry = inject('updateGlossaryEntry');
const deleteGlossaryEntry = inject('deleteGlossaryEntry');
const exportGlossaryCsv = inject('exportGlossaryCsv');

const visible = ref(false);

// Add / edit form state (pure UI state)
const formVisible = ref(false);
const editingSrc = ref(null);
const formSrc = ref('');
const formDst = ref('');
const formError = ref('');

// Transient feedback message
const message = ref('');
const messageType = ref('success');
let messageTimer = null;

const showMessage = (text, type = 'success') => {
    message.value = text;
    messageType.value = type;
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { message.value = ''; }, 3000);
};

const resetForm = () => {
    formVisible.value = false;
    editingSrc.value = null;
    formSrc.value = '';
    formDst.value = '';
    formError.value = '';
};

const startAdd = () => {
    editingSrc.value = null;
    formSrc.value = '';
    formDst.value = '';
    formError.value = '';
    formVisible.value = true;
};

const startEdit = (src) => {
    const dst = glossaryData.value[src];
    if (dst == null) return;
    editingSrc.value = src;
    formSrc.value = src;
    formDst.value = dst;
    formError.value = '';
    formVisible.value = true;
};

const cancelForm = () => resetForm();

const saveForm = () => {
    const result = editingSrc.value === null
        ? upsertGlossaryEntry(formSrc.value, formDst.value)
        : updateGlossaryEntry(editingSrc.value, formSrc.value, formDst.value);

    if (!result.ok) {
        formError.value = result.error;
        return;
    }

    const wasEditing = editingSrc.value !== null;
    resetForm();
    if (result.overwritten) {
        showMessage(props.t('glossaryEntryOverwritten'), 'warning');
    } else {
        showMessage(props.t(wasEditing ? 'glossaryEntryUpdated' : 'glossaryEntryAdded'));
    }
};

const removeEntry = (src) => {
    if (!window.confirm(props.t('glossaryConfirmDelete'))) return;
    const result = deleteGlossaryEntry(src);
    if (!result.ok) return;
    if (editingSrc.value === src) resetForm();
    showMessage(props.t('glossaryEntryDeleted'));
};

const exportCsv = () => {
    exportGlossaryCsv();
    showMessage(props.t('glossaryExportSuccess'));
};

// Reset transient UI state whenever the modal is closed
watch(visible, (val) => {
    if (!val) resetForm();
});

// Expose for parent to control
defineExpose({
    show: () => { visible.value = true; },
    hide: () => { visible.value = false; }
});
</script>
