<template>
    <Modal v-model="visible" :title="t('glossaryModalTitle')" size="xl">
        <!-- Toolbar: filter + export -->
        <div class="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
            <div class="relative flex-1">
                <input
                    v-model="filterKeyword"
                    type="text"
                    class="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    :placeholder="t('glossaryFilterPlaceholder')"
                >
            </div>
            <button
                type="button"
                class="px-3 py-1.5 text-sm border border-info text-info rounded hover:bg-info hover:text-white transition-colors inline-flex items-center justify-center shrink-0"
                @click="handleExport"
            >
                <Heroicon name="ArrowDownTrayIcon" class="w-4 h-4 mr-1" />
                <span>{{ t('glossaryExportBtn') }}</span>
            </button>
        </div>

        <!-- Add new term -->
        <div class="flex flex-col sm:flex-row gap-2 mb-3">
            <input
                v-model="newSrc"
                type="text"
                class="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                :placeholder="t('glossaryTableSource')"
                @keyup.enter="handleAdd"
            >
            <input
                v-model="newDst"
                type="text"
                class="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                :placeholder="t('glossaryTableDestination')"
                @keyup.enter="handleAdd"
            >
            <button
                type="button"
                class="px-3 py-1.5 text-sm border border-primary text-primary rounded hover:bg-primary hover:text-white transition-colors inline-flex items-center justify-center shrink-0"
                @click="handleAdd"
            >
                <Heroicon name="PlusIcon" class="w-4 h-4 mr-1" />
                <span>{{ t('glossaryAddBtn') }}</span>
            </button>
        </div>

        <!-- Feedback message -->
        <div v-if="message" :class="['text-sm mb-2', messageIsError ? 'text-danger' : 'text-green-600 dark:text-green-400']">
            {{ message }}
        </div>

        <table class="w-full text-sm">
            <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700">
                    <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableSource') }}</th>
                    <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableDestination') }}</th>
                    <th class="px-4 py-2 text-right text-gray-700 dark:text-gray-300 w-32">{{ t('glossaryTableActions') }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="[src, dst] in filteredEntries" :key="src" class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td class="px-4 py-2 text-gray-700 dark:text-gray-300 align-top break-all">{{ src }}</td>
                    <td class="px-4 py-2 text-gray-700 dark:text-gray-300 align-top">
                        <template v-if="editingSrc === src">
                            <input
                                v-model="editingDst"
                                type="text"
                                class="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                                @keyup.enter="handleSaveEdit(src)"
                                @keyup.esc="cancelEdit"
                            >
                        </template>
                        <template v-else>
                            <span class="break-all">{{ dst }}</span>
                        </template>
                    </td>
                    <td class="px-4 py-2 text-right align-top whitespace-nowrap">
                        <template v-if="editingSrc === src">
                            <button type="button" class="text-primary hover:underline mr-2" @click="handleSaveEdit(src)">{{ t('glossarySaveBtn') }}</button>
                            <button type="button" class="text-gray-500 hover:underline" @click="cancelEdit">{{ t('glossaryCancelBtn') }}</button>
                        </template>
                        <template v-else>
                            <button type="button" class="text-info hover:underline mr-2" @click="startEdit(src, dst)">{{ t('glossaryEditBtn') }}</button>
                            <button type="button" class="text-danger hover:underline" @click="handleDelete(src)">{{ t('glossaryDeleteBtn') }}</button>
                        </template>
                    </td>
                </tr>
                <tr v-if="filteredEntries.length === 0">
                    <td colspan="3" class="px-4 py-4 text-center text-gray-500 dark:text-gray-400">
                        {{ hasAnyTerm ? t('glossaryNoMatch') : t('glossaryEmpty') }}
                    </td>
                </tr>
            </tbody>
        </table>
        <template #footer>
            <button type="button" class="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" @click="visible = false">
                {{ t('closeBtn') }}
            </button>
        </template>
    </Modal>
</template>

<script setup>
import { ref, inject, computed } from 'vue';
import Modal from '../ui/Modal.vue';
import Heroicon from '../ui/Heroicon.vue';

const props = defineProps(['t']);

const glossaryData = inject('glossaryData');
const upsertTerm = inject('upsertTerm');
const deleteTerm = inject('deleteTerm');
const exportGlossaryCsv = inject('exportGlossaryCsv');

const visible = ref(false);

const filterKeyword = ref('');
const newSrc = ref('');
const newDst = ref('');
const editingSrc = ref(null);
const editingDst = ref('');

const message = ref('');
const messageIsError = ref(false);
let messageTimer = null;

const showMessage = (text, isError = false) => {
    message.value = text;
    messageIsError.value = isError;
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { message.value = ''; }, 3000);
};

const hasAnyTerm = computed(() => Object.keys(glossaryData.value || {}).length > 0);

const filteredEntries = computed(() => {
    const kw = filterKeyword.value.trim().toLowerCase();
    const entries = Object.entries(glossaryData.value || {});
    if (!kw) return entries;
    return entries.filter(([src]) => src.toLowerCase().includes(kw));
});

const handleAdd = () => {
    const res = upsertTerm(newSrc.value, newDst.value);
    if (!res.ok) {
        showMessage(res.error === 'emptySrc' ? props.t('glossaryEmptySrcError') : props.t('glossaryEmptyDstError'), true);
        return;
    }
    showMessage(res.updated ? props.t('glossaryUpdatedMsg') : props.t('glossaryAddedMsg'));
    newSrc.value = '';
    newDst.value = '';
};

const startEdit = (src, dst) => {
    editingSrc.value = src;
    editingDst.value = dst;
};

const cancelEdit = () => {
    editingSrc.value = null;
    editingDst.value = '';
};

const handleSaveEdit = (src) => {
    const res = upsertTerm(src, editingDst.value);
    if (!res.ok) {
        showMessage(props.t('glossaryEmptyDstError'), true);
        return;
    }
    showMessage(props.t('glossaryUpdatedMsg'));
    cancelEdit();
};

const handleDelete = (src) => {
    deleteTerm(src);
    if (editingSrc.value === src) cancelEdit();
    showMessage(props.t('glossaryDeletedMsg'));
};

const handleExport = () => {
    const res = exportGlossaryCsv();
    if (!res.ok) {
        showMessage(props.t('glossaryEmpty'), true);
    }
};

// Expose for parent to control
defineExpose({
    show: () => { visible.value = true; },
    hide: () => { visible.value = false; }
});
</script>
