const { GoogleGenAI } = require('@google/genai');

let ai = null;
function getAI() {
    if (!ai) {
        if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not set');
        ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return ai;
}

module.exports = getAI;