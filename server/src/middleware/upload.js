const multer = require('multer');

const upload = multer({
    storage: multer.memoryStorage(),          // no disk needed (good for Render)
    limits: { fileSize: 10 * 1024 * 1024 },   // 10 MB
    fileFilter: (req, file, cb) => {
        const ok = /\.(pdf|txt|md)$/i.test(file.originalname);
        if (!ok) {
            const err = new Error('Only PDF, TXT or MD files are allowed');
            err.status = 400;
            return cb(err);
        }
        cb(null, true);
    },
});

module.exports = upload;