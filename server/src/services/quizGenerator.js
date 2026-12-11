const { generate } = require('./llm');
const { retrieve } = require('./rag');

const SYSTEM = `You create multiple-choice quizzes for students.
Use ONLY the provided study material. Do not use outside knowledge.
Return ONLY valid JSON in this exact format:
{"questions":[{"question":"...","options":["A","B","C","D"],"answer":0,"explanation":"..."}]}
Rules: exactly 4 options, "answer" is the index (0-3) of the correct option,
options must be distinct, one clearly correct answer, explanation is 1-2 sentences.`;

function validate(items) {
    if (!Array.isArray(items)) return [];
    return items.filter(
        (q) =>
            q &&
            typeof q.question === 'string' && q.question.trim() &&
            Array.isArray(q.options) && q.options.length === 4 &&
            new Set(q.options.map(String)).size === 4 &&
            Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3
    ).map((q) => ({
        question: q.question.trim(),
        options: q.options.map((o) => String(o).trim()),
        answer: q.answer,
        explanation: String(q.explanation || '').trim(),
    }));
}

async function generateQuiz({ userId, note, numQuestions = 5, difficulty = 'medium', topic }) {
    let material;
    if (topic) {
        const chunks = await retrieve(userId, topic, 6, [note._id]);
        material = chunks.map((c) => c.text).join('\n\n');
    }
    if (!material) material = note.content;
    material = material.slice(0, 12000); // keep prompt size reasonable

    const prompt = `Study material:\n"""\n${material}\n"""\n\nCreate ${numQuestions} ${difficulty} multiple-choice questions${topic ? ` focused on: ${topic}` : ''}.`;

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const raw = await generate(prompt, { system: SYSTEM, json: true, temperature: 0.5 });
            const cleaned = raw.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
            const questions = validate(JSON.parse(cleaned).questions);
            if (questions.length) return questions.slice(0, numQuestions);
        } catch (e) {
            console.error(`Quiz generation attempt ${attempt} failed:`, e.message);
        }
    }
    const err = new Error('AI could not generate a valid quiz, try again');
    err.status = 502;
    throw err;
}

module.exports = generateQuiz;