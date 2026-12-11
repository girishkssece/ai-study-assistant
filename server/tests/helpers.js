const request = require('supertest');

let counter = 0;

async function registerUser(app, overrides = {}) {
    counter += 1;
    const body = {
        name: 'Test User',
        email: `user${counter}_${Date.now()}@test.com`,
        password: 'secret123',
        ...overrides,
    };
    const res = await request(app).post('/api/auth/register').send(body);
    return { token: res.body.token, user: res.body.user, body };
}

// Deterministic fake embedding: bag-of-words hashed into DIM slots, normalised.
// Texts sharing words get similar vectors, so FAISS search behaves meaningfully.
function fakeEmbed(text) {
    const dim = Number(process.env.EMBED_DIM || 64);
    const v = new Array(dim).fill(0);
    text.toLowerCase().match(/[a-z]+/g)?.forEach((w) => {
        let h = 0;
        for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) % dim;
        v[h] += 1;
    });
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
    return v.map((x) => x / norm);
}

const OS_NOTE = {
    title: 'Operating Systems',
    subject: 'OS',
    content:
        'A deadlock happens when processes wait forever for resources held by each other. ' +
        'The four deadlock conditions are mutual exclusion, hold and wait, no preemption and circular wait.\n\n' +
        'Paging is a memory management technique that splits memory into fixed size pages and frames.',
};

module.exports = { registerUser, fakeEmbed, OS_NOTE };