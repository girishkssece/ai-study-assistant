jest.mock('../src/services/embedding', () => {
    const { fakeEmbed } = require('./helpers');
    return {
        DIM: 64,
        embedTexts: jest.fn(async (texts) => texts.map(fakeEmbed)),
        embedQuery: jest.fn(async (t) => fakeEmbed(t)),
    };
});

const request = require('supertest');
const app = require('../src/app');
const Chunk = require('../src/models/Chunk');
const { registerUser, OS_NOTE } = require('./helpers');

describe('Notes', () => {
    let token;
    beforeEach(async () => { ({ token } = await registerUser(app)); });
    const auth = () => ({ Authorization: `Bearer ${token}` });

    it('requires auth', async () => {
        expect((await request(app).get('/api/notes')).status).toBe(401);
    });

    it('creates a note and indexes chunks', async () => {
        const res = await request(app).post('/api/notes').set(auth()).send(OS_NOTE);
        expect(res.status).toBe(201);
        expect(res.body.chunksIndexed).toBeGreaterThan(0);
        expect(await Chunk.countDocuments({ noteId: res.body._id })).toBe(res.body.chunksIndexed);
    });

    it('validates required fields', async () => {
        const res = await request(app).post('/api/notes').set(auth()).send({ title: 'x' });
        expect(res.status).toBe(400);
    });

    it('uploads a txt file', async () => {
        const res = await request(app).post('/api/notes/upload').set(auth())
            .field('subject', 'OS')
            .attach('file', Buffer.from(OS_NOTE.content), 'os-notes.txt');
        expect(res.status).toBe(201);
        expect(res.body.source).toBe('upload');
        expect(res.body.title).toBe('os-notes');
    });

    it('rejects unsupported file types', async () => {
        const res = await request(app).post('/api/notes/upload').set(auth())
            .attach('file', Buffer.from('fake image'), 'photo.jpg');
        expect(res.status).toBe(400);
    });

    it('lists, reads, updates and deletes a note', async () => {
        const { body: note } = await request(app).post('/api/notes').set(auth()).send(OS_NOTE);

        const list = await request(app).get('/api/notes').set(auth());
        expect(list.body).toHaveLength(1);
        expect(list.body[0].content).toBeUndefined(); // list hides content

        const one = await request(app).get(`/api/notes/${note._id}`).set(auth());
        expect(one.body.content).toContain('deadlock');

        const upd = await request(app).put(`/api/notes/${note._id}`).set(auth()).send({ title: 'OS v2' });
        expect(upd.body.title).toBe('OS v2');

        const del = await request(app).delete(`/api/notes/${note._id}`).set(auth());
        expect(del.status).toBe(200);
        expect(await Chunk.countDocuments({ noteId: note._id })).toBe(0);
    });

    it("does not let a user access another user's note", async () => {
        const { body: note } = await request(app).post('/api/notes').set(auth()).send(OS_NOTE);
        const other = await registerUser(app);
        const res = await request(app).get(`/api/notes/${note._id}`)
            .set('Authorization', `Bearer ${other.token}`);
        expect(res.status).toBe(404);
    });

    it('returns 400 for an invalid id', async () => {
        const res = await request(app).get('/api/notes/not-an-id').set(auth());
        expect(res.status).toBe(400);
    });
});