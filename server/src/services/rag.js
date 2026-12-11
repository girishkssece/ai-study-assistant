const Chunk = require('../models/Chunk');
const chunkText = require('./chunker');
const { embedTexts, embedQuery } = require('./embedding');
const vectorStore = require('./vectorStore');

async function indexNote(note) {
  const pieces = chunkText(note.content);
  if (!pieces.length) return 0;

  const vectors = await embedTexts(pieces);
  const docs = await Chunk.insertMany(
    pieces.map((text, i) => ({
      userId: note.userId, noteId: note._id, order: i, text, embedding: vectors[i],
    }))
  );
  vectorStore.addChunks(note.userId, docs);
  return docs.length;
}

async function removeNote(note) {
  await Chunk.deleteMany({ noteId: note._id });
  await vectorStore.rebuildUser(note.userId);
}

async function reindexNote(note) {
  await Chunk.deleteMany({ noteId: note._id });
  await vectorStore.rebuildUser(note.userId);
  return indexNote(note);
}

// Returns top-k chunk docs with scores
async function retrieve(userId, question, k = 5, noteIds = null) {
  const qVec = await embedQuery(question);
  const hits = await vectorStore.search(userId, qVec, k, noteIds);
  if (!hits.length) return [];

  const chunks = await Chunk.find({ _id: { $in: hits.map((h) => h.chunkId) } })
    .populate('noteId', 'title')
    .select('-embedding')
    .lean();
  const byId = new Map(chunks.map((c) => [c._id.toString(), c]));
  return hits
    .map((h) => ({ ...byId.get(h.chunkId), score: h.score }))
    .filter((c) => c.text);
}

module.exports = { indexNote, removeNote, reindexNote, retrieve };