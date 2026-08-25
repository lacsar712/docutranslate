<template>
    <Modal v-model="visible" :title="t('glossaryModalTitle')" size="xl">
        <div class="mb-3 flex flex-wrap items-center gap-2">
            <div class="relative flex-1 min-w-[200px]">
                <Heroicon name="MagnifyingGlassIcon" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    class="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    :placeholder="t('glossaryFilterPlaceholder')"
                    v-model="filterKeyword"
                >
            </div>
            <button
                type="button"
                class="px-3 py-1.5 text-sm border border-success text-success rounded hover:bg-success hover:text-white transition-colors inline-flex items-center"
                @click="exportGlossaryCsv"
                :disabled="glossaryCount === 0"
                :class="{ 'opacity-50 cursor-not-allowed': glossaryCount === 0 }"
            >
                <Heroicon name="ArrowDownTrayIcon" class="w-4 h-4 mr-1" />
                {{ t('glossaryExportBtn') }}
            </button>
        </div>

        <div v-if="errorMessage" class="mb-3 px-3 py-2 text-sm rounded bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
            {{ errorMessage }}
        </div>

        <div class="mb-3 p-3 border border-gray-200 dark:border-gray-700 rounded bg-gray-50 dark:bg-gray-700/30">
            <div class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{{ t('glossaryAddTitle') }}</div>
            <div class="flex flex-wrap gap-2 items-end">
                <div class="flex-1 min-w-[140px]">
                    <label class="block text-xs text-gray-500 dark:text-gray-400 mb-1">{{ t('glossaryTableSource') }}</label>
                    <input
                        type="text"
                        class="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                        v-model="newSrc"
                        :placeholder="t('glossarySrcPlaceholder')"
                        @keydown.enter="handleAdd"
                    >
                </div>
                <div class="flex-1 min-w-[140px]">
                    <label class="block text-xs text-gray-500 dark:text-gray-400 mb-1">{{ t('glossaryTableDestination') }}</label>
                    <input
                        type="text"
                        class="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                        v-model="newDst"
                        :placeholder="t('glossaryDstPlaceholder')"
                        @keydown.enter="handleAdd"
                    >
                </div>
                <button
                    type="button"
                    class="px-3 py-1.5 text-sm bg-primary text-white rounded hover:opacity-90 transition-opacity inline-flex items-center"
                    @click="handleAdd"
                >
                    <Heroicon name="PlusIcon" class="w-4 h-4 mr-1" />
                    {{ t('glossaryAddBtn') }}
                </button>
            </div>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-sm">
                <thead>
                    <tr class="border-b border-gray-200 dark:border-gray-700">
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300 w-[40%]">{{ t('glossaryTableSource') }}</th>
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300 w-[40%]">{{ t('glossaryTableDestination') }}</th>
                        <th class="px-4 py-2 text-right text-gray-700 dark:text-gray-300 w-[20%]">{{ t('glossaryActions') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <template v-for="entry in filteredEntries" :key="entry.src">
                        <tr v-if="editingSrc !== entry.src" class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td class="px-4 py-2 text-gray-700 dark:text-gray-300 break-all">{{ entry.src }}</td>
                            <td class="px-4 py-2 text-gray-700 dark:text-gray-300 break-all">{{ entry.dst }}</td>
                            <td class="px-4 py-2 text-right whitespace-nowrap">
                                <button
                                    type="button"
                                    class="p-1 text-info hover:bg-info/10 rounded transition-colors inline-flex items-center"
                                    :title="t('glossaryEditBtn')"
                                    @click="startEdit(entry)"
                                >
                                    <Heroicon name="PencilIcon" class="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    class="p-1 text-danger hover:bg-danger/10 rounded transition-colors inline-flex items-center ml-1"
                                    :title="t('glossaryDeleteBtn')"
                                    @click="handleDelete(entry.src)"
                                >
                                    <Heroicon name="TrashIcon" class="w-4 h-4" />
                                </button>
                            </td>
                        </tr>
                        <tr v-else class="border-b border-gray-100 dark:border-gray-800 bg-primary/5">
                            <td class="px-4 py-2">
                                <input
                                    type="text"
                                    class="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                                    v-model="editSrc"
                                    @keydown.enter="handleSaveEdit"
                                    @keydown.esc="cancelEdit"
                                >
                            </td>
                            <td class="px-4 py-2">
                                <input
                                    type="text"
                                    class="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                                    v-model="editDst"
                                    @keydown.enter="handleSaveEdit"
                                    @keydown.esc="cancelEdit"
                                >
                            </td>
                            <td class="px-4 py-2 text-right whitespace-nowrap">
                                <button
                                    type="button"
                                    class="p-1 text-success hover:bg-success/10 rounded transition-colors inline-flex items-center"
                                    :title="t('glossarySaveBtn')"
                                    @click="handleSaveEdit"
                                >
                                    <Heroicon name="CheckIcon" class="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    class="p-1 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors inline-flex items-center ml-1"
                                    :title="t('cancelBtn')"
                                    @click="cancelEdit"
                                >
                                    <Heroicon name="XMarkIcon" class="w-4 h-4" />
                                </button>
                            </td>
                        </tr>
                    </template>
                    <tr v-if="filteredEntries.length === 0">
                        <td colspan="3" class="px-4 py-4 text-center text-gray-500 dark:text-gray-400">
                            {{ glossaryCount === 0 ? t('glossaryEmpty') : t('glossaryNoMatch') }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div v-if="glossaryCount > 0" class="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {{ t('glossaryCount', { n: glossaryCount, shown: filteredEntries.length }) }}
        </div>

        <template #footer>
            <button type="button" class="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" @click="visible = false">
                {{ t('closeBtn') }}
            </button>
        </template>
    </Modal>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue';
import Modal from '../ui/Modal.vue';
import Heroicon from '../ui/Heroicon.vue';

const props = defineProps(['t']);

const glossaryCount = inject('glossaryCount');
const filteredEntries = inject('filteredEntries');
const filterKeyword = inject('filterKeyword');
const lastError = inject('lastError');
const clearGlossaryError = inject('clearGlossaryError');
const addGlossaryEntry = inject('addGlossaryEntry');
const updateGlossaryEntry = inject('updateGlossaryEntry');
const deleteGlossaryEntry = inject('deleteGlossaryEntry');
const exportGlossaryCsv = inject('exportGlossaryCsv');

const visible = ref(false);

const newSrc = ref('');
const newDst = ref('');

const editingSrc = ref(null);
const editSrc = ref('');
const editDst = ref('');

const errorMessage = computed(() => {
    if (!lastError || !lastError.value) return '';
    if (lastError.value === 'emptySrc') return props.t('glossaryErrEmptySrc');
    if (lastError.value === 'emptyDst') return props.t('glossaryErrEmptyDst');
    return lastError.value;
});

watch(visible, (val) => {
    if (val) {
        clearGlossaryError();
    } else {
        cancelEdit();
        newSrc.value = '';
        newDst.value = '';
    }
});

const handleAdd = () => {
    const ok = addGlossaryEntry(newSrc.value, newDst.value);
    if (ok) {
        newSrc.value = '';
        newDst.value = '';
    }
};

const startEdit = (entry) => {
    editingSrc.value = entry.src;
    editSrc.value = entry.src;
    editDst.value = entry.dst;
    clearGlossaryError();
};

const cancelEdit = () => {
    editingSrc.value = null;
    editSrc.value = '';
    editDst.value = '';
};

const handleSaveEdit = () => {
    if (editingSrc.value == null) return;
    const ok = updateGlossaryEntry(editingSrc.value, editSrc.value, editDst.value);
    if (ok) {
        cancelEdit();
    }
};

const handleDelete = (src) => {
    deleteGlossaryEntry(src);
    if (editingSrc.value === src) {
        cancelEdit();
    }
};

defineExpose({
    show: () => { visible.value = true; },
    hide: () => { visible.value = false; }
});
</script>
