import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { buildValuePropsPrompt, buildSegmentsPrompt, buildPlanPrompt, buildChatPrompt } from './templates/prompts.js';
import { getOpenAIClient } from './services/openaiClient.js';
import { parseModelResponse } from './utils/parsers.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

const openai = getOpenAIClient();

app.post('/api/value-props', async (req, res) => {
  const { product } = req.body;

  if (!product?.name || !product?.description) {
    res.status(400).json({ error: 'Informasi produk minimal (nama dan deskripsi) wajib diisi.' });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: 'OpenAI API key belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' });
    return;
  }

  try {
    const prompt = buildValuePropsPrompt(product);
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }]
    });

    const parsed = parseModelResponse(response, 'valueProps');
    res.json({ data: parsed });
  } catch (error) {
    console.error('Error generating value props', error);
    res.status(500).json({ error: 'Gagal menghasilkan rekomendasi nilai unik.' });
  }
});

app.post('/api/segments', async (req, res) => {
  const { product, valueProps } = req.body;

  if (!Array.isArray(valueProps) || valueProps.length === 0) {
    res.status(400).json({ error: 'Pilih minimal satu nilai unik sebelum lanjut ke segmentasi.' });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: 'OpenAI API key belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' });
    return;
  }

  try {
    const prompt = buildSegmentsPrompt(product, valueProps);
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }]
    });

    const parsed = parseModelResponse(response, 'segments');
    res.json({ data: parsed });
  } catch (error) {
    console.error('Error generating segments', error);
    res.status(500).json({ error: 'Gagal menghasilkan rekomendasi segmen.' });
  }
});

app.post('/api/plan', async (req, res) => {
  const { product, valueProps, segments } = req.body;

  if (!Array.isArray(segments) || segments.length === 0) {
    res.status(400).json({ error: 'Pilih minimal satu segmen utama.' });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: 'OpenAI API key belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' });
    return;
  }

  try {
    const prompt = buildPlanPrompt(product, valueProps, segments);
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }]
    });

    const parsed = parseModelResponse(response, 'plan');
    res.json({ data: parsed });
  } catch (error) {
    console.error('Error generating plan', error);
    res.status(500).json({ error: 'Gagal menghasilkan rencana aksi.' });
  }
});

app.post('/api/chat', async (req, res) => {
  const { product, messages = [] } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Pesan percakapan tidak boleh kosong.' });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: 'OpenAI API key belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' });
    return;
  }

  try {
    const prompt = buildChatPrompt(product, messages);
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }]
    });

    if (process.env.LOG_OPENAI === 'true') {
      console.dir(response, { depth: 5 });
    }

    const parsed = parseModelResponse(response, 'chat');
    res.json({ data: parsed });
  } catch (error) {
    console.error('Error in chat handler', error);
    res.status(500).json({ error: 'Gagal memproses percakapan.' });
  }
});

app.listen(port, () => {
  console.log(`Asisten Entrepreneur Cerdas berjalan di http://localhost:${port}`);
});
