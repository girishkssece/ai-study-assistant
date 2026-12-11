const router = require('express').Router();
const protect = require('../middleware/auth');
const { retrieve } = require('../services/rag');

router.post('/search', protect, async (req, res, next) => {
    try {
        const { query, k } = req.body;
        if (!query) return res.status(400).json({ message: 'query required' });
        const results = await retrieve(req.user.id, query, k || 5);
        res.json(results.map((r) => ({
            note: r.noteId?.title, score: r.score.toFixed(3), text: r.text.slice(0, 200),
        })));
    } catch (err) { next(err); }
});

module.exports = router;