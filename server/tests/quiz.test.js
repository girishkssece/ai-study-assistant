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

const FAKE_QUIZ = JSON.stringify({
    questions: [
        { question: 'How many deadlock conditions?', options: ['2', '3', '4', '5'], answer: 2, explanation: 'There are four.' },
        { question: 'Paging splits memory into?', options: ['Segments', 'Pages', 'Files', 'Threads'], answer: 1, explanation: 'Pages and frames.' },
        { question: 'bad item', options: ['only', 'three', 'options'], answer: 0 }, // invalid -> filtered out
    ],
});

describe('Quizzes & scores', () => {
    let token, noteId;
    const auth = () => ({ Authorization: `Bearer ${token}` });

    beforeEach(async () => {
        ({ token } = await registerUser(app));
        noteId = (await request(app).post('/api/notes').set(auth()).send(OS_NOTE)).body._id;
        generate.mockReset();
        generate.mockResolvedValue(FAKE_QUIZ);
    });

    const createQuiz = () =>
        request(app).post('/api/quizzes/generate').set(auth()).send({ noteId, numQuestions: 5 });

    it('generates a quiz, drops invalid questions and hides answers', async () => {
        const res = await createQuiz();
        expect(res.status).toBe(201);
        expect(res.body.questions).toHaveLength(2);
        res.body.questions.forEach((q) => expect(q.answer).toBeUndefined());
    });

    it('retries and returns 502 when AI returns bad JSON', async () => {
        generate.mockResolvedValue('not json');
        const res = await createQuiz();
        expect(res.status).toBe(502);
        expect(generate).toHaveBeenCalledTimes(2);
    });

    it('returns 404 for a note the user does not own', async () => {
        const other = await registerUser(app);
        const res = await request(app).post('/api/quizzes/generate')
            .set('Authorization', `Bearer ${other.token}`).send({ noteId });
        expect(res.status).toBe(404);
    });

    it('scores a submission on the server', async () => {
        const quizId = (await createQuiz()).body._id;
        const res = await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth())
            .send({ answers: [2, 0] }); // first right, second wrong
        expect(res.status).toBe(201);
        expect(res.body.score).toBe(1);
        expect(res.body.percentage).toBe(50);
        expect(res.body.results[1].correct).toBe(1);
    });

    it('rejects wrong number of answers', async () => {
        const quizId = (await createQuiz()).body._id;
        const res = await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth()).send({ answers: [0] });
        expect(res.status).toBe(400);
    });

    it('computes stats across attempts', async () => {
        const quizId = (await createQuiz()).body._id;
        await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth()).send({ answers: [2, 1] }); // 100
        await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth()).send({ answers: [0, 0] }); // 0

        const res = await request(app).get('/api/scores/stats').set(auth());
        expect(res.body.attempts).toBe(2);
        expect(res.body.avgPercentage).toBe(50);
        expect(res.body.bestPercentage).toBe(100);
        expect(res.body.bySubject[0].subject).toBe('OS');

        const history = await request(app).get('/api/scores').set(auth());
        expect(history.body).toHaveLength(2);
    });
});