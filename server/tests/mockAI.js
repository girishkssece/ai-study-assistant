// Call at the top of any test file that touches AI features
function mockAI() {
    jest.mock('../src/services/embedding', () => {
        const { fakeEmbed } = require('./helpers');
        return {
            DIM: Number(process.env.EMBED_DIM || 64),
            embedTexts: jest.fn(async (texts) => texts.map(fakeEmbed)),
            embedQuery: jest.fn(async (t) => fakeEmbed(t)),
        };
    });
    jest.mock('../src/services/llm', () => ({ generate: jest.fn() }));
}

module.exports = mockAI;