<template>
    <Modal v-model="visible" :title="t('glossaryModalTitle')" size="xl">
        <!-- 工具栏：关键词过滤 + 导出 -->
        <div class="flex flex-wrap items-center gap-2 mb-3">
            <input
                v-model="filterKeyword"
                type="text"
                :placeholder="t('glossaryFilterPlaceholder')"
                class="flex-1 min-w-[200px] px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <button
                type="button"
                class="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                :disabled="glossaryCount === 0"
                @click="exportGlossaryCSV()"
            >
                {{ t('glossaryExportBtn') }}
            </button>
        </div>

        <!-- 新增条目 -->
        <div class="flex flex-wrap items-center gap-2 mb-2">
            <input
                v-model="newSrc"
                type="text"
                :placeholder="t('glossarySrcPlaceholder')"
                class="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                @keyup.enter="onAdd"
            />
            <input
                v-model="newDst"
                type="text"
                :placeholder="t('glossaryDstPlaceholder')"
                class="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                @keyup.enter="onAdd"
            />
            <button
                type="button"
                class="px-4 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                @click="onAdd"
            >
                {{ t('glossaryAddBtn') }}
            </button>
        </div>
        <p v-if="errorKey" class="text-sm text-red-500 dark:text-red-400 mb-2">{{ t(errorKey) }}</p>

        <!-- 条目列表 -->
        <div class="max-h-96 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded">
            <table class="w-full text-sm">
                <thead class="sticky top-0 bg-gray-50 dark:bg-gray-800">
                    <tr class="border-b border-gray-200 dark:border-gray-700">
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableSource') }}</th>
                        <th class="px-4 py-2 text-left text-gray-700 dark:text-gray-300">{{ t('glossaryTableDestination') }}</th>
                        <th class="px-4 py-2 text-right text-gray-700 dark:text-gray-300 w-32">{{ t('glossaryActions') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="[src, dst] in filteredEntries" :key="src" class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <td class="px-4 py-2 text-gray-700 dark:text-gray-300">{{ src }}</td>
                        <td class="px-4 py-2 text-gray-700 dark:text-gray-300">
                            <input
                                v-if="editingSrc === src"
                                v-model="editingDst"
                                type="text"
                                class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                @keyup.enter="onSaveEdit(src)"
                                @keyup.esc="cancelEdit"
                            />
                            <template v-else>{{ dst }}</template>
                        </td>
                        <td class="px-4 py-2 text-right whitespace-nowrap">
                            <template v-if="editingSrc === src">
                                <button type="button" class="text-green-600 hover:text-green-700 dark:text-green-400 mr-3" @click="onSaveEdit(src)">{{ t('saveBtn') }}</button>
                                <button type="button" class="text-gray-500 hover:text-gray-700 dark:text-gray-400" @click="cancelEdit">{{ t('cancelBtn') }}</button>
                            </template>
                            <template v-else>
                                <button type="button" class="text-blue-600 hover:text-blue-700 dark:text-blue-400 mr-3" @click="startEdit(src, dst)">{{ t('glossaryEditBtn') }}</button>
                                <button type="button" class="text-red-600 hover:text-red-700 dark:text-red-400" @click="onDelete(src)">{{ t('glossaryDeleteBtn') }}</button>
                            </template>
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
            <button type="button" class="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" @click="visible = false">
                {{ t('closeBtn') }}
            </button>
        </template>
    </Modal>
</template>

<script setup>
import { ref, computed, inject } from 'vue';
import Modal from '../ui/Modal.vue';

const props = defineProps(['t']);

const glossaryData = inject('glossaryData');
const glossaryCount = inject('glossaryCount');
const upsertGlossaryEntry = inject('upsertGlossaryEntry');
const removeGlossaryEntry = inject('removeGlossaryEntry');
const exportGlossaryCSV = inject('exportGlossaryCSV');

const visible = ref(false);
const filterKeyword = ref('');
const newSrc = ref('');
const newDst = ref('');
const editingSrc = ref(null);
const editingDst = ref('');
const errorKey = ref('');

// 按源术语关键词过滤（忽略大小写）
const filteredEntries = computed(() => {
    const keyword = filterKeyword.value.trim().toLowerCase();
    const entries = Object.entries(glossaryData.value || {});
    if (!keyword) return entries;
    return entries.filter(([src]) => src.toLowerCase().includes(keyword));
});

const onAdd = () => {
    const result = upsertGlossaryEntry(newSrc.value, newDst.value);
    if (!result.ok) {
        errorKey.value = result.reason === 'emptySrc' ? 'glossaryErrorEmptySrc' : 'glossaryErrorEmptyDst';
        return;
    }
    errorKey.value = '';
    newSrc.value = '';
    newDst.value = '';
};

const startEdit = (src, dst) => {
    editingSrc.value = src;
    editingDst.value = dst;
    errorKey.value = '';
};

const cancelEdit = () => {
    editingSrc.value = null;
    editingDst.value = '';
    errorKey.value = '';
};

const onSaveEdit = (src) => {
    const result = upsertGlossaryEntry(src, editingDst.value);
    if (!result.ok) {
        errorKey.value = result.reason === 'emptySrc' ? 'glossaryErrorEmptySrc' : 'glossaryErrorEmptyDst';
        return;
    }
    cancelEdit();
};

const onDelete = (src) => {
    if (editingSrc.value === src) cancelEdit();
    removeGlossaryEntry(src);
};

// Expose for parent to control
defineExpose({
    show: () => { visible.value = true; },
    hide: () => { visible.value = false; }
});
</script>
