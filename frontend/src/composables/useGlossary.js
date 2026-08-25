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

export function useGlossary() {
    const glossaryData = ref({});
    const glossaryModalRef = ref(null);
    const filterKeyword = ref('');
    const lastError = ref('');

    const glossaryCount = computed(() => Object.keys(glossaryData.value).length);

    const glossaryEntries = computed(() => {
        return Object.entries(glossaryData.value).map(([src, dst]) => ({ src, dst }));
    });

    const filteredEntries = computed(() => {
        const kw = filterKeyword.value.trim().toLowerCase();
        if (!kw) return glossaryEntries.value;
        return glossaryEntries.value.filter(e => e.src.toLowerCase().includes(kw));
    });

    const _findKeyByLower = (lowerSrc) => {
        return Object.keys(glossaryData.value).find(k => k.toLowerCase() === lowerSrc) || null;
    };

    const setGlossaryEntry = (rawSrc, rawDst) => {
        const src = rawSrc.trim();
        const dst = rawDst.trim();
        if (!src) {
            lastError.value = 'emptySrc';
            return false;
        }
        if (!dst) {
            lastError.value = 'emptyDst';
            return false;
        }
        const lowerSrc = src.toLowerCase();
        const existingKey = _findKeyByLower(lowerSrc);
        if (existingKey && existingKey !== src) {
            delete glossaryData.value[existingKey];
        }
        glossaryData.value[src] = dst;
        lastError.value = '';
        return true;
    };

    const addGlossaryEntry = (src, dst) => {
        return setGlossaryEntry(src, dst);
    };

    const updateGlossaryEntry = (oldSrc, newSrc, dst) => {
        const trimmedNewSrc = newSrc.trim();
        const trimmedDst = dst.trim();
        if (!trimmedNewSrc) {
            lastError.value = 'emptySrc';
            return false;
        }
        if (!trimmedDst) {
            lastError.value = 'emptyDst';
            return false;
        }
        if (oldSrc !== trimmedNewSrc) {
            delete glossaryData.value[oldSrc];
        }
        const lowerNew = trimmedNewSrc.toLowerCase();
        const conflictKey = Object.keys(glossaryData.value).find(k => k.toLowerCase() === lowerNew);
        if (conflictKey && conflictKey !== trimmedNewSrc) {
            delete glossaryData.value[conflictKey];
        }
        glossaryData.value[trimmedNewSrc] = trimmedDst;
        lastError.value = '';
        return true;
    };

    const deleteGlossaryEntry = (src) => {
        delete glossaryData.value[src];
    };

    const clearGlossaryError = () => {
        lastError.value = '';
    };

    const exportGlossaryCsv = () => {
        const rows = [['src', 'dst']];
        Object.entries(glossaryData.value).forEach(([src, dst]) => {
            rows.push([src, dst]);
        });
        const csv = Papa.unparse(rows);
        const bom = '\uFEFF';
        const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'glossary.csv';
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
                const { buffer, encoding, confidence } = await detectEncoding(file);
                console.log(`Detected encoding for ${file.name}: ${encoding} (confidence: ${confidence.toFixed(2)})`);

                const text = decodeBuffer(buffer, encoding);

                if (!text || !text.trim()) {
                    console.warn(`File ${file.name} is empty or contains no text`);
                    continue;
                }

                const res = Papa.parse(text, {
                    header: true,
                    skipEmptyLines: true,
                });

                if (res.data) {
                    res.data.forEach(r => {
                        if (r.src && r.dst) {
                            setGlossaryEntry(r.src, r.dst);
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
        glossaryEntries,
        filteredEntries,
        filterKeyword,
        lastError,
        glossaryModalRef,
        addGlossaryEntry,
        updateGlossaryEntry,
        deleteGlossaryEntry,
        exportGlossaryCsv,
        clearGlossaryError,
        handleGlossaryFiles,
        clearGlossary,
        openGlossaryModal,
        downloadGlossaryTemplate
    };
}
