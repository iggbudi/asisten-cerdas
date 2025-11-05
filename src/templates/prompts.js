const baseInstructions = `Anda adalah asisten riset pasar untuk pelaku usaha Indonesia. Gaya bahasa ringkas, profesional, dan ramah. Gunakan bullet seperlunya. Jangan mengarang data spesifik seperti angka pangsa pasar.`;

export const buildValuePropsPrompt = (product) => {
  const {
    name,
    description,
    pricePoint,
    distribution,
    targetHint
  } = product;

  return `${baseInstructions}

Tugas: bangun 3 sampai 5 opsi nilai unik produk berdasarkan informasi berikut. Jawab HANYA dalam format JSON valid tanpa teks tambahan.

Produk: ${name}
Deskripsi: ${description}
Harga / positioning: ${pricePoint || '-'}
Cara penjualan: ${distribution || '-'}
Target pelanggan yang dibayangkan: ${targetHint || '-'}

Format output JSON:
{
  "valueProps": [
    {
      "title": "judul ringkas",
      "description": "penjelasan 2 kalimat",
      "sampleMessage": "contoh pesan pemasaran",
      "relevantSegments": ["segmen potensial 1", "segmen potensial 2"]
    }
  ]
}`;
};

export const buildSegmentsPrompt = (product, valueProps) => {
  const valuePropSummary = valueProps.map((item, idx) => `${idx + 1}. ${item.title}: ${item.description}`).join('\n');

  return `${baseInstructions}

Tugas: sarankan 4 segmen pasar dengan skor prioritas untuk produk berikut. Jawab HANYA dalam format JSON valid tanpa teks tambahan.

Produk: ${product.name}
Nilai unik yang disepakati:
${valuePropSummary}

Format output JSON:
{
  "segments": [
    {
      "name": "nama segmen",
      "profile": "karakteristik utama",
      "needs": ["need 1", "need 2"],
      "channels": ["channel 1", "channel 2"],
      "priority": {
        "label": "utama|eksplorasi",
        "score": 1-5,
        "rationale": "alasan singkat"
      }
    }
  ]
}`;
};

export const buildPlanPrompt = (product, valueProps, segments) => {
  const valuePropSummary = valueProps.map((item, idx) => `${idx + 1}. ${item.title}: ${item.description}`).join('\n');
  const segmentSummary = segments.map((seg, idx) => `${idx + 1}. ${seg.name} (${seg.priority?.label || 'utama'}): ${seg.profile}`).join('\n');

  return `${baseInstructions}

Tugas: buat ringkasan rencana aksi pemasaran berdasarkan data berikut. Jawab HANYA dalam format JSON valid tanpa teks tambahan.

Produk: ${product.name}
Nilai unik utama:
${valuePropSummary}

Segmen fokus:
${segmentSummary}

Format output JSON:
{
  "plan": {
    "positioning": "ringkasan posisi merek",
    "keyMessages": ["pesan 1", "pesan 2"],
    "quickWins": ["aksi cepat 1", "aksi cepat 2"],
    "campaignIdeas": [
      {
        "title": "nama kampanye",
        "channel": ["channel 1", "channel 2"],
        "concept": "ide utama",
        "successMetric": "metrik sederhana"
      }
    ],
    "validationTips": ["ide validasi ringan 1", "ide validasi 2"]
  }
}`;
};

export const buildChatPrompt = (product, messages) => {
  const thread = messages.map((msg) => `${msg.role === 'user' ? 'Pengguna' : 'Asisten'}: ${msg.content}`).join('\n');

  return `${baseInstructions}

Produk utama pengguna: ${product?.name || '-'}.

Riwayat percakapan:
${thread}

Balas sebagai asisten riset pasar. Sampaikan jawaban dalam Bahasa Indonesia dengan format yang mudah dibaca: gunakan judul/subjudul singkat dengan bold (misal **Headline**), bullet list atau paragraf terstruktur. Jangan mengembalikan JSON.`;
};
