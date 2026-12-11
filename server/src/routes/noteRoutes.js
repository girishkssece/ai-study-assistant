const router = require('express').Router();
const protect = require('../middleware/auth');
const upload = require('../middleware/upload');
const c = require('../controllers/noteController');

router.use(protect);  // all note routes need login

router.post('/', c.createNote);
router.post('/upload', upload.single('file'), c.uploadNote);
router.get('/', c.getNotes);
router.get('/:id', c.getNote);
router.put('/:id', c.updateNote);
router.delete('/:id', c.deleteNote);

module.exports = router;