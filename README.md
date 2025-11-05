# Asisten Entrepreneur Cerdas

Aplikasi wizard interaktif yang membantu pelaku usaha menemukan proposisi nilai, segmentasi pasar, dan rencana pemasaran awal berbasis OpenAI.

## Fitur Utama
- **Onboarding 4 langkah**: Produk → Nilai Unik → Segmen → Rencana.
- **Generator nilai unik**: 3–5 opsi proposisi nilai siap pilih.
- **Rekomendasi segmen**: Profil segmen, kebutuhan, channel, dan status prioritas.
- **Rencana aksi**: Positioning, pesan utama, quick wins, ide kampanye, serta tips validasi.
- **Asisten percakapan**: Widget chat untuk tanya jawab lanjutan.

## Persiapan
1. Pastikan Node.js (>= 18) telah terpasang.
2. Duplikasi file lingkungan:
   ```bash
   cp .env.example .env
   ```
3. Isi `OPENAI_API_KEY` (dan opsional `OPENAI_MODEL`) di `.env`.

## Menjalankan Aplikasi
```bash
npm install
npm run dev
```

Aplikasi akan tampil di `http://localhost:3000`.

## Struktur Direktori
- `public/` — aset frontend (HTML, CSS, JS).
- `src/server.js` — server Express dan routing API.
- `src/templates/prompts.js` — kumpulan template prompt LLM.
- `src/services/openaiClient.js` — inisialisasi klien OpenAI.
- `src/utils/parsers.js` — utilitas parsing hasil LLM.

## Catatan
- Jika `OPENAI_API_KEY` tidak diisi, endpoint LLM akan menolak permintaan.
- Endpoint menargetkan model default `gpt-4.1-mini`; ubah lewat variabel `OPENAI_MODEL` bila diperlukan.
- Fitur ekspor (PDF/email) sengaja tidak disertakan sesuai kesepakatan diskusi.
