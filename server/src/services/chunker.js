// Splits text into ~chunkSize-char pieces with overlap, preferring paragraph/sentence boundaries.
function chunkText(text, chunkSize = 1000, overlap = 200) {
    const clean = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (clean.length <= chunkSize) return clean ? [clean] : [];

    const chunks = [];
    let start = 0;
    while (start < clean.length) {
        let end = Math.min(start + chunkSize, clean.length);
        if (end < clean.length) {
            const slice = clean.slice(start, end);
            const breakAt = Math.max(slice.lastIndexOf('\n\n'), slice.lastIndexOf('. '));
            if (breakAt > chunkSize * 0.5) end = start + breakAt + 1;
        }
        const piece = clean.slice(start, end).trim();
        if (piece) chunks.push(piece);
        if (end >= clean.length) break;
        start = end - overlap;
    }
    return chunks;
}

module.exports = chunkText;