const mongoose = require('mongoose');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const Attempt = require('../models/Attempt');
const generateQuiz = require('../services/quizGenerator');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// hide answers when sending quiz to take
const forTaking = (quiz) => ({
    _id: quiz._id, title: quiz.title, subject: quiz.subject, difficulty: quiz.difficulty,
    createdAt: quiz.createdAt,
    questions: quiz.questions.map((q) => ({ question: q.question, options: q.options })),
});

exports.createQuiz = async (req, res, next) => {
    try {
        const { noteId, numQuestions = 5, difficulty = 'medium', topic } = req.body;
        if (!isValidId(noteId)) return res.status(400).json({ message: 'Valid noteId required' });
        const n = Math.min(Math.max(parseInt(numQuestions, 10) || 5, 1), 15);
        if (!['easy', 'medium', 'hard'].includes(difficulty))
            return res.status(400).json({ message: 'difficulty must be easy, medium or hard' });

        const note = await Note.findOne({ _id: noteId, userId: req.user.id });
        if (!note) return res.status(404).json({ message: 'Note not found' });

        const questions = await generateQuiz({ userId: req.user.id, note, numQuestions: n, difficulty, topic });

        const quiz = await Quiz.create({
            userId: req.user.id, noteId, difficulty, questions,
            title: `${note.title}${topic ? ` – ${topic}` : ''} Quiz`,
            subject: note.subject,
        });
        res.status(201).json(forTaking(quiz));
    } catch (err) { next(err); }
};

exports.getQuizzes = async (req, res, next) => {
    try {
        const quizzes = await Quiz.find({ userId: req.user.id })
            .select('title subject difficulty createdAt questions')
            .sort({ createdAt: -1 }).lean();
        res.json(quizzes.map((q) => ({
            _id: q._id, title: q.title, subject: q.subject, difficulty: q.difficulty,
            createdAt: q.createdAt, numQuestions: q.questions.length,
        })));
    } catch (err) { next(err); }
};

exports.getQuiz = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user.id });
        if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
        res.json(forTaking(quiz));
    } catch (err) { next(err); }
};

exports.submitQuiz = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user.id });
        if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

        const { answers } = req.body;
        if (!Array.isArray(answers) || answers.length !== quiz.questions.length)
            return res.status(400).json({ message: `answers must be an array of ${quiz.questions.length} items` });

        const chosen = answers.map((a) => (Number.isInteger(a) && a >= 0 && a <= 3 ? a : -1));
        const results = quiz.questions.map((q, i) => ({
            question: q.question,
            options: q.options,
            chosen: chosen[i],
            correct: q.answer,
            isCorrect: chosen[i] === q.answer,
            explanation: q.explanation,
        }));
        const score = results.filter((r) => r.isCorrect).length;
        const total = quiz.questions.length;

        const attempt = await Attempt.create({
            userId: req.user.id, quizId: quiz._id, subject: quiz.subject,
            answers: chosen, score, total, percentage: Math.round((score / total) * 100),
        });

        res.status(201).json({ attemptId: attempt._id, score, total, percentage: attempt.percentage, results });
    } catch (err) { next(err); }
};

exports.deleteQuiz = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
        const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
        await Attempt.deleteMany({ quizId: quiz._id });
        res.json({ message: 'Quiz deleted' });
    } catch (err) { next(err); }
};