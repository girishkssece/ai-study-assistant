const { IndexFlatIP } = require('faiss-node');
const Chunk = require('../models/Chunk');
const { DIM } = require('./embedding');

// userId -> { index: IndexFlatIP, ids: [chunkId, ...] }  (label i in FAISS = ids[i])
const stores = new Map();

function buildIndex(chunks) {
  const index = new IndexFlatIP(DIM);
  const ids = [];
  if (chunks.length) {
    index.add(chunks.flatMap((c) => c.embedding));
    chunks.forEach((c) => ids.push(c._id.toString()));
  }
  return { index, ids };
}

// Rebuild one user's index from MongoDB (used after delete/update)
async function rebuildUser(userId) {
  const chunks = await Chunk.find({ userId }).select('_id embedding').lean();
  stores.set(userId.toString(), buildIndex(chunks));
}

// Rebuild all users at server start
async function rebuildAll() {
  const userIds = await Chunk.distinct('userId');
  for (const uid of userIds) await rebuildUser(uid);
  console.log(`FAISS indexes rebuilt for ${userIds.length} user(s)`);
}

function addChunks(userId, chunks) {
  const key = userId.toString();
  if (!stores.has(key)) stores.set(key, buildIndex([]));
  const store = stores.get(key);
  store.index.add(chunks.flatMap((c) => c.embedding));
  chunks.forEach((c) => store.ids.push(c._id.toString()));
}

// Returns [{ chunkId, score }] best first. noteIds optionally restricts to some notes.
async function search(userId, queryVector, k = 5, noteIds = null) {
  const store = stores.get(userId.toString());
  if (!store || store.index.ntotal() === 0) return [];

  // over-fetch when filtering by notes, then filter
  const fetchK = Math.min(noteIds ? k * 5 : k, store.index.ntotal());
  const { labels, distances } = store.index.search(queryVector, fetchK);

  let results = labels
    .map((label, i) => ({ chunkId: store.ids[label], score: distances[i] }))
    .filter((r) => r.chunkId);

  if (noteIds) {
    const allowed = new Set(
      (await Chunk.find({ _id: { $in: results.map((r) => r.chunkId) }, noteId: { $in: noteIds } })
        .select('_id').lean()).map((c) => c._id.toString())
    );
    results = results.filter((r) => allowed.has(r.chunkId));
  }
  return results.slice(0, k);
}

module.exports = { rebuildAll, rebuildUser, addChunks, search };