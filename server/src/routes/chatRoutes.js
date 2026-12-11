const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const protect = require('../middleware/auth');
const { ask } = require('../controllers/chatController');

const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    keyGenerator: (req) => req.user.id,
    message: { message: 'Too many AI requests, wait a minute' },
});

router.post('/ask', protect, aiLimiter, ask);

module.exports = router;