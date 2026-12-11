const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');

exports.getAttempts = async (req, res, next) => {
    try {
        const attempts = await Attempt.find({ userId: req.user.id })
            .populate('quizId', 'title')
            .select('-answers')
            .sort({ createdAt: -1 })
            .limit(50).lean();
        res.json(attempts.map((a) => ({
            _id: a._id, quizTitle: a.quizId?.title || '(deleted quiz)', subject: a.subject,
            score: a.score, total: a.total, percentage: a.percentage, takenAt: a.createdAt,
        })));
    } catch (err) { next(err); }
};

exports.getStats = async (req, res, next) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user.id);

        const [overall] = await Attempt.aggregate([
            { $match: { userId } },
            {
                $group: {
                    _id: null,
                    attempts: { $sum: 1 },
                    avgPercentage: { $avg: '$percentage' },
                    bestPercentage: { $max: '$percentage' },
                }
            },
        ]);

        const bySubject = await Attempt.aggregate([
            { $match: { userId } },
            {
                $group: {
                    _id: '$subject',
                    attempts: { $sum: 1 },
                    avgPercentage: { $avg: '$percentage' },
                }
            },
            { $sort: { avgPercentage: 1 } }, // weakest subject first
        ]);

        const recent = await Attempt.find({ userId })
            .sort({ createdAt: -1 }).limit(10)
            .select('percentage createdAt').lean();

        res.json({
            attempts: overall?.attempts || 0,
            avgPercentage: Math.round(overall?.avgPercentage || 0),
            bestPercentage: overall?.bestPercentage || 0,
            bySubject: bySubject.map((s) => ({
                subject: s._id, attempts: s.attempts, avgPercentage: Math.round(s.avgPercentage),
            })),
            weakestSubject: bySubject[0]?._id || null,
            recentTrend: recent.reverse().map((r) => ({ percentage: r.percentage, date: r.createdAt })),
        });
    } catch (err) { next(err); }
};