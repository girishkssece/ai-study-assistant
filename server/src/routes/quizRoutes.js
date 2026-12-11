const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const protect = require('../middleware/auth');
const c = require('../controllers/quizController');

const genLimiter = rateLimit({
    windowMs: 60 * 1000, max: 5,
    keyGenerator: (req) => req.user.id,
    message: { message: 'Too many quiz generations, wait a minute' },
});

router.use(protect);
router.post('/generate', genLimiter, c.createQuiz);
router.get('/', c.getQuizzes);
router.get('/:id', c.getQuiz);
router.post('/:id/submit', c.submitQuiz);
router.delete('/:id', c.deleteQuiz);

module.exports = router;