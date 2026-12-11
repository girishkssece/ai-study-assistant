jest.mock('../src/services/embedding', () => {
    const { fakeEmbed } = require('./helpers');
    return {
        DIM: 64,
        embedTexts: jest.fn(async (texts) => texts.map(fakeEmbed)),
        embedQuery: jest.fn(async (t) => fakeEmbed(t)),
    };
});
jest.mock('../src/services/llm', () => ({ generate: jest.fn() }));

const request = require('supertest');
const app = require('../src/app');
const { generate } = require('../src/services/llm');
const { registerUser, OS_NOTE } = require('./helpers');

describe('RAG search & Ask AI', () => {
    let token;
    beforeEach(async () => {
        ({ token } = await registerUser(app));
        generate.mockReset();
    });
    const auth = () => ({ Authorization: `Bearer ${token}` });

    it('FAISS search returns the most relevant note first', async () => {
        await request(app).post('/api/notes').set(auth()).send(OS_NOTE);
        await request(app).post('/api/notes').set(auth()).send({
            title: 'Biology', subject: 'Bio',
            content: 'Photosynthesis converts sunlight water and carbon dioxide into glucose in plants.',
        });

        const res = await request(app).post('/api/rag/search').set(auth())
            .send({ query: 'deadlock conditions processes' });
        expect(res.status).toBe(200);
        expect(res.body[0].note).toBe('Operating Systems');
    });

    it('answers using retrieved context and returns sources', async () => {
        await request(app).post('/api/notes').set(auth()).send(OS_NOTE);
        generate.mockResolvedValue('The four conditions are mutual exclusion, hold and wait, no preemption and circular wait [1].');

        const res = await request(app).post('/api/chat/ask').set(auth())
            .send({ question: 'What are the deadlock conditions?' });

        expect(res.status).toBe(200);
        expect(res.body.answer).toContain('mutual exclusion');
        expect(res.body.sources[0].title).toBe('Operating Systems');

        // prompt sent to the LLM must contain the retrieved note text (grounding)
        const prompt = generate.mock.calls[0][0];
        expect(prompt).toContain('circular wait');
    });

    it('does not call the LLM when user has no notes', async () => {
        const res = await request(app).post('/api/chat/ask').set(auth())
            .send({ question: 'What is paging?' });
        expect(res.status).toBe(200);
        expect(res.body.sources).toEqual([]);
        expect(generate).not.toHaveBeenCalled();
    });

    it("never returns another user's notes", async () => {
        await request(app).post('/api/notes').set(auth()).send(OS_NOTE);
        const other = await registerUser(app);
        const res = await request(app).post('/api/rag/search')
            .set('Authorization', `Bearer ${other.token}`)
            .send({ query: 'deadlock' });
        expect(res.body).toEqual([]);
    });

    it('validates question', async () => {
        const res = await request(app).post('/api/chat/ask').set(auth()).send({ question: '' });
        expect(res.status).toBe(400);
    });
});