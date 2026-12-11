const mongoose = require('mongoose');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const Attempt = require('../models/Attempt');
const extractText = require('../services/extractText');
const rag = require('../services/rag');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

async function indexSafely(note) {
    try { return await rag.indexNote(note); }
    catch (e) { console.error('Indexing failed:', e.message); return 0; }
}

exports.createNote = async (req, res, next) => {
    try {
        const { title, subject, content } = req.body;
        if (!title || !content)
            return res.status(400).json({ message: 'Title and content are required' });

        const note = await Note.create({ userId: req.user.id, title, subject, content });
        const chunks = await indexSafely(note);
        res.status(201).json({ ...note.toObject(), chunksIndexed: chunks });
    } catch (err) { next(err); }
};

exports.uploadNote = async (req, res, next) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        const text = (await extractText(req.file)).trim();
        if (!text || text.length < 20)
            return res.status(400).json({ message: 'Could not extract text (scanned PDFs are not supported)' });

        const note = await Note.create({
            userId: req.user.id,
            title: req.body.title || req.file.originalname.replace(/\.[^.]+$/, ''),
            subject: req.body.subject || 'General',
            content: text,
            fileName: req.file.originalname,
            source: 'upload',
        });
        const chunks = await indexSafely(note);
        res.status(201).json({ ...note.toObject(), chunksIndexed: chunks });
    } catch (err) { next(err); }
};

exports.getNotes = async (req, res, next) => {
    try {
        const filter = { userId: req.user.id };
        if (req.query.subject) filter.subject = req.query.subject;
        if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };

        const notes = await Note.find(filter)
            .select('-content')          // list view: skip big text
            .sort({ updatedAt: -1 });
        res.json(notes);
    } catch (err) { next(err); }
};

exports.getNote = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const note = await Note.findOne({ _id: req.params.id, userId: req.user.id });
        if (!note) return res.status(404).json({ message: 'Note not found' });
        res.json(note);
    } catch (err) { next(err); }
};

exports.updateNote = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const { title, subject, content } = req.body;
        const note = await Note.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { $set: { ...(title && { title }), ...(subject && { subject }), ...(content && { content }) } },
            { returnDocument: 'after', runValidators: true }
        );
        if (!note) return res.status(404).json({ message: 'Note not found' });
        if (content) {
            try { await rag.reindexNote(note); }
            catch (e) { console.error('Re-index failed:', e.message); }
        }
        res.json(note);
    } catch (err) { next(err); }
};

exports.deleteNote = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        if (!note) return res.status(404).json({ message: 'Note not found' });
        await rag.removeNote(note);
        const quizIds = (await Quiz.find({ noteId: note._id }).select('_id')).map((q) => q._id);
        await Attempt.deleteMany({ quizId: { $in: quizIds } });
        await Quiz.deleteMany({ noteId: note._id });
        res.json({ message: 'Note deleted' });
    } catch (err) { next(err); }
};