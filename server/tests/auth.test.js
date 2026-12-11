const request = require('supertest');
const app = require('../src/app');
const { registerUser } = require('./helpers');

describe('Auth', () => {
    it('registers a user and returns a token', async () => {
        const { token, user } = await registerUser(app);
        expect(token).toBeDefined();
        expect(user.email).toMatch(/@test.com/);
    });

    it('rejects duplicate email', async () => {
        const { body } = await registerUser(app);
        const res = await request(app).post('/api/auth/register').send(body);
        expect(res.status).toBe(409);
    });

    it('rejects short password', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ name: 'A', email: 'a@test.com', password: '123' });
        expect(res.status).toBe(400);
    });

    it('logs in with correct credentials', async () => {
        const { body } = await registerUser(app);
        const res = await request(app).post('/api/auth/login')
            .send({ email: body.email, password: body.password });
        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
    });

    it('rejects wrong password', async () => {
        const { body } = await registerUser(app);
        const res = await request(app).post('/api/auth/login')
            .send({ email: body.email, password: 'wrongpass' });
        expect(res.status).toBe(401);
    });

    it('GET /me needs a valid token', async () => {
        expect((await request(app).get('/api/auth/me')).status).toBe(401);
        expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer bad')).status).toBe(401);

        const { token } = await registerUser(app);
        const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(res.body.user.email).toBeDefined();
    });
});