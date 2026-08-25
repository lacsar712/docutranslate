import { ref, computed } from 'vue';
import Papa from 'papaparse';
import jschardet from 'jschardet';

// 编码映射：jschardet 返回的编码名 -> TextDecoder 支持的编码名
const encodingMap = {
    'ascii': 'utf-8',
    'utf-8': 'utf-8',
    'utf-16': 'utf-16',
    'utf-16le': 'utf-16le',
    'utf-16be': 'utf-16be',
    'big5': 'big5',
    'gb2312': 'gbk',
    'gbk': 'gbk',
    'gb18030': 'gb18030',
    'euc-kr': 'euc-kr',
    'euc-jp': 'euc-jp',
    'iso-8859-1': 'iso-8859-1',
    'iso-8859-2': 'iso-8859-2',
    'shift_jis': 'shift_jis',
    'windows-1250': 'windows-1250',
    'windows-1251': 'windows-1251',
    'windows-1252': 'windows-1252',
};

// 将 Uint8Array 转换为二进制字符串（jschardet 需要字符串输入）
function uint8ArrayToBinaryString(uint8Array) {
    const chunks = [];
    const chunkSize = 8192; // 分块处理避免调用栈溢出
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
        const chunk = uint8Array.subarray(i, i + chunkSize);
        chunks.push(String.fromCharCode.apply(null, Array.from(chunk)));
    }
    return chunks.join('');
}

// 将文件读取为 ArrayBuffer 并检测编码
async function detectEncoding(file) {
    const buffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(buffer);

    // 如果文件为空，直接返回 utf-8
    if (uint8Array.length === 0) {
        return { buffer, encoding: 'utf-8', confidence: 1 };
    }

    try {
        // jschardet 需要 Buffer 或 string，在浏览器中将 Uint8Array 转换为二进制字符串
        const binaryString = uint8ArrayToBinaryString(uint8Array);
        const result = jschardet.detect(binaryString);

        // 检查返回结果是否有效
        if (!result || typeof result.encoding !== 'string') {
            return { buffer, encoding: 'utf-8', confidence: 0 };
        }

        const detectedEncoding = result.encoding.toLowerCase();
        const confidence = result.confidence || 0;

        // 如果置信度太低，默认使用 utf-8
        if (confidence < 0.5) {
            return { buffer, encoding: 'utf-8', confidence };
        }

        // 映射到 TextDecoder 支持的编码名
        const normalizedEncoding = encodingMap[detectedEncoding] || detectedEncoding;

        return { buffer, encoding: normalizedEncoding, confidence };
    } catch (e) {
        console.warn('Encoding detection failed, falling back to utf-8:', e);
        return { buffer, encoding: 'utf-8', confidence: 0 };
    }
}

// 使用指定编码解码 ArrayBuffer（TextDecoder 会自动处理 BOM）
function decodeBuffer(buffer, encoding) {
    try {
        const decoder = new TextDecoder(encoding, { fatal: true });
        return decoder.decode(buffer);
    } catch (e) {
        console.warn(`Failed to decode with ${encoding}, falling back to utf-8:`, e);
        const decoder = new TextDecoder('utf-8', { fatal: false });
        return decoder.decode(buffer);
    }
}

const GLOSSARY_EXPORT_FILENAME = 'glossary.csv';

export function useGlossary() {
    const glossaryData = ref({});
    const glossaryModalRef = ref(null);
    const glossaryKeyword = ref('');

    const glossaryCount = computed(() => Object.keys(glossaryData.value).length);

    // 条目列表（按源术语排序，保证展示稳定）
    const glossaryEntries = computed(() =>
        Object.entries(glossaryData.value)
            .map(([src, dst]) => ({ src, dst }))
            .sort((a, b) => a.src.toLowerCase().localeCompare(b.src.toLowerCase()))
    );

    // 按源术语关键词过滤（不区分大小写）
    const filteredGlossaryEntries = computed(() => {
        const keyword = glossaryKeyword.value.trim().toLowerCase();
        if (!keyword) return glossaryEntries.value;
        return glossaryEntries.value.filter(entry => entry.src.toLowerCase().includes(keyword));
    });

    // 写入单条条目：源术语/译文 trim；译文为空拒绝写入；按 trim 后小写判重，重复时以新译文覆盖旧译文
    // oldSrc 为编辑前的源术语（新增时传 null），用于改名场景移除旧键
    const writeGlossaryEntry = (rawSrc, rawDst, oldSrc = null) => {
        const src = rawSrc == null ? '' : String(rawSrc).trim();
        const dst = rawDst == null ? '' : String(rawDst).trim();

        if (!src) return { ok: false, error: 'glossarySrcRequired' };
        if (!dst) return { ok: false, error: 'glossaryDstRequired' };

        const lower = src.toLowerCase();
        let overwritten = false;
        const next = {};
        for (const [key, value] of Object.entries(glossaryData.value)) {
            if (oldSrc !== null && key === oldSrc) continue;
            if (key.toLowerCase() === lower) {
                overwritten = true;
                continue;
            }
            next[key] = value;
        }
        next[src] = dst;
        glossaryData.value = next;
        return { ok: true, overwritten };
    };

    const upsertGlossaryEntry = (src, dst) => writeGlossaryEntry(src, dst, null);

    const updateGlossaryEntry = (oldSrc, src, dst) => writeGlossaryEntry(src, dst, oldSrc);

    const deleteGlossaryEntry = (src) => {
        if (!Object.prototype.hasOwnProperty.call(glossaryData.value, src)) {
            return { ok: false };
        }
        const next = { ...glossaryData.value };
        delete next[src];
        glossaryData.value = next;
        return { ok: true };
    };

    // 导出当前术语表为 CSV：表头固定 src,dst，UTF-8 带 BOM（便于 Excel 打开）
    const exportGlossaryCsv = () => {
        const rows = glossaryEntries.value.map(({ src, dst }) => ({ src, dst }));
        const csv = Papa.unparse(rows, { columns: ['src', 'dst'] });
        const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = GLOSSARY_EXPORT_FILENAME;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleGlossaryFiles = async (e) => {
        const files = e.target.files;
        if (!files.length) return;

        for (const file of Array.from(files)) {
            try {
                // 检测编码
                const { buffer, encoding, confidence } = await detectEncoding(file);
                console.log(`Detected encoding for ${file.name}: ${encoding} (confidence: ${confidence.toFixed(2)})`);

                // 解码文件内容（TextDecoder 自动处理 BOM）
                const text = decodeBuffer(buffer, encoding);

                if (!text || !text.trim()) {
                    console.warn(`File ${file.name} is empty or contains no text`);
                    continue;
                }

                // 解析 CSV
                const res = Papa.parse(text, {
                    header: true,
                    skipEmptyLines: true,
                });

                if (res.data) {
                    res.data.forEach(r => {
                        if (r && r.src != null && r.dst != null) {
                            // 复用统一写入逻辑：trim、空值校验、小写判重覆盖
                            upsertGlossaryEntry(r.src, r.dst);
                        }
                    });
                }
            } catch (err) {
                console.error(`Failed to parse glossary file ${file.name}:`, err);
            }
        }
    };

    const clearGlossary = () => {
        glossaryData.value = {};
        glossaryKeyword.value = '';
    };

    const openGlossaryModal = () => {
        if (glossaryModalRef.value) {
            glossaryModalRef.value.show();
        }
    };

    const downloadGlossaryTemplate = () => {
        window.open('/service/glossary/template', '_blank');
    };

    return {
        glossaryData,
        glossaryCount,
        glossaryModalRef,
        glossaryKeyword,
        glossaryEntries,
        filteredGlossaryEntries,
        upsertGlossaryEntry,
        updateGlossaryEntry,
        deleteGlossaryEntry,
        exportGlossaryCsv,
        handleGlossaryFiles,
        clearGlossary,
        openGlossaryModal,
        downloadGlossaryTemplate
    };
}
