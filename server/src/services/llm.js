const getAI = require('./gemini');

async function generate(prompt, { system, temperature = 0.3, json = false } = {}) {
  const res = await getAI().models.generateContent({
    model: process.env.CHAT_MODEL || 'gemini-2.5-flash',
    contents: prompt,
    config: {
      temperature,
      ...(system && { systemInstruction: system }),
      ...(json && { responseMimeType: 'application/json' }),
    },
  });
  return res.text;
}

module.exports = { generate };