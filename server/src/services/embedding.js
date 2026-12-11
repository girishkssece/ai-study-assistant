const getAI = require('./gemini');

const DIM = Number(process.env.EMBED_DIM || 768);

// L2-normalise so inner product = cosine similarity
function normalize(v) {
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

async function embedTexts(texts, taskType = 'RETRIEVAL_DOCUMENT') {
  const out = [];
  const BATCH = 50;
  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH);
    const res = await getAI().models.embedContent({
      model: process.env.EMBED_MODEL || 'gemini-embedding-001',
      contents: batch,
      config: { taskType, outputDimensionality: DIM },
    });
    res.embeddings.forEach((e) => out.push(normalize(e.values)));
  }
  return out;
}

async function embedQuery(text) {
  const [v] = await embedTexts([text], 'RETRIEVAL_QUERY');
  return v;
}

module.exports = { embedTexts, embedQuery, DIM };