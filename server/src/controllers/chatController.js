const crypto = require('crypto');
const Note = require('../models/Note');
const { retrieve } = require('../services/rag');
const { generate } = require('../services/llm');
const { getCache, setCache } = require('../config/redis');

const SYSTEM = `You are a study assistant. Answer ONLY using the provided context from the student's notes.
If the answer is not in the context, say: "I couldn't find this in your notes."
Be clear and concise. Cite sources like [1], [2] matching the context numbers.`;

exports.ask = async (req, res, next) => {
    try {
        const { question, noteIds } = req.body;
        if (!question || question.trim().length < 3)
            return res.status(400).json({ message: 'Question is required' });

        // cache key changes whenever the user's notes change
        const latest = await Note.findOne({ userId: req.user.id }).sort({ updatedAt: -1 }).select('updatedAt');
        const count = await Note.countDocuments({ userId: req.user.id });
        const key = 'chat:' + crypto.createHash('sha256')
            .update(JSON.stringify([req.user.id, question.trim().toLowerCase(), noteIds || [], latest?.updatedAt, count]))
            .digest('hex');

        const cached = await getCache(key);
        if (cached) return res.json({ ...cached, cached: true });

        const chunks = await retrieve(req.user.id, question, 5, noteIds?.length ? noteIds : null);
        if (!chunks.length) {
            return res.json({ answer: "I couldn't find anything related in your notes. Upload notes first.", sources: [] });
        }

        const context = chunks.map((c, i) => `[${i + 1}] (Note: ${c.noteId?.title})\n${c.text}`).join('\n\n');
        const prompt = `Context:\n${context}\n\nQuestion: ${question}\n\nAnswer:`;

        const answer = await generate(prompt, { system: SYSTEM });

        const result = {
            answer,
            sources: chunks.map((c, i) => ({
                ref: i + 1,
                noteId: c.noteId?._id,
                title: c.noteId?.title,
                score: Number(c.score.toFixed(3)),
                snippet: c.text.slice(0, 150),
            })),
        };
        await setCache(key, result, 600); // 10 min
        res.json({ ...result, cached: false });
    } catch (err) { next(err); }
};