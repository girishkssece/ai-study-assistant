const router = require('express').Router();
const protect = require('../middleware/auth');
const c = require('../controllers/scoreController');

router.use(protect);
router.get('/', c.getAttempts);
router.get('/stats', c.getStats);

module.exports = router;