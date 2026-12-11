const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: 'General', trim: true },
    content: { type: String, required: true },
    fileName: { type: String, default: null },
    source: { type: String, enum: ['typed', 'upload'], default: 'typed' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);