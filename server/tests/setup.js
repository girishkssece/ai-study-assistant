const path = require('path');
const dns = require('dns');
const mongoose = require('mongoose');

dns.setServers(['8.8.8.8', '1.1.1.1']); // same DNS fix as server.js
require('dotenv').config({ path: path.join(__dirname, '..', '.env.test') });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.EMBED_DIM = '64';
process.env.REDIS_URL = '';

beforeAll(async () => {
    const uri = process.env.MONGO_TEST_URI;
    if (!uri) throw new Error('MONGO_TEST_URI is not set (create server/.env.test)');
    if (!/ai-study-test/.test(uri)) {
        throw new Error('Refusing to run: MONGO_TEST_URI must use the ai-study-test database');
    }
    // fail fast with a real error instead of a silent 30s timeout
    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        driverInfo: { name: 'mongoose', version: mongoose.version },
    });
});

afterEach(async () => {
    if (mongoose.connection.readyState !== 1) return;
    const collections = await mongoose.connection.db.collections();
    for (const c of collections) await c.deleteMany({});
});

afterAll(async () => {
    await mongoose.disconnect();
});