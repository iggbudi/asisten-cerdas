import OpenAI from 'openai';

let client;

export const getOpenAIClient = () => {
  if (client) return client;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn('Peringatan: OPENAI_API_KEY belum diatur. Endpoint LLM akan gagal hingga key tersedia.');
  }

  client = new OpenAI({ apiKey });
  return client;
};
