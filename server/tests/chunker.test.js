const chunkText = require('../src/services/chunker');

describe('chunkText', () => {
    it('returns empty array for empty text', () => {
        expect(chunkText('   ')).toEqual([]);
    });

    it('returns single chunk for short text', () => {
        expect(chunkText('short note')).toEqual(['short note']);
    });

    it('splits long text with no chunk over the size limit', () => {
        const long = 'This is a sentence about operating systems. '.repeat(100);
        const chunks = chunkText(long, 500, 100);
        expect(chunks.length).toBeGreaterThan(1);
        chunks.forEach((c) => expect(c.length).toBeLessThanOrEqual(500));
    });
});