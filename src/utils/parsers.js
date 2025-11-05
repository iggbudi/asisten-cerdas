const safeParseJSON = (text) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const sliced = text.slice(start, end + 1);
      try {
        return JSON.parse(sliced);
      } catch (innerError) {
        return null;
      }
    }
    return null;
  }
};

const collectTextNodes = (node, bucket) => {
  if (!node) return;

  if (typeof node === 'string') {
    bucket.push(node);
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((child) => collectTextNodes(child, bucket));
    return;
  }

  if (typeof node === 'object') {
    if (typeof node.text === 'string') {
      bucket.push(node.text);
      return;
    }
    if (typeof node.value === 'string') {
      bucket.push(node.value);
      return;
    }
    if (typeof node.content === 'string') {
      bucket.push(node.content);
    }
    Object.values(node).forEach((child) => collectTextNodes(child, bucket));
  }
};

const extractTextFromResponse = (response) => {
  // Handle OpenAI chat.completions.create() response structure
  if (response?.choices?.[0]?.message?.content) {
    return response.choices[0].message.content;
  }

  // Fallback for legacy structure (if any)
  const aggregated = [];

  if (Array.isArray(response?.output_text) && response.output_text.length) {
    aggregated.push(...response.output_text);
  }

  if (Array.isArray(response?.output)) {
    response.output.forEach((item) => {
      if (!item) return;
      collectTextNodes(item.content, aggregated);
    });
  }

  if (!aggregated.length && response?.response) {
    collectTextNodes(response.response, aggregated);
  }

  return aggregated.map((str) => (typeof str === 'string' ? str : '')).filter(Boolean).join('\n');
};

export const parseModelResponse = (response, type) => {
  const text = extractTextFromResponse(response);

  if (type === 'chat') {
    return text?.trim() ? text : buildFallback('chat');
  }

  const parsed = safeParseJSON(text);

  if (!parsed) {
    return buildFallback(type);
  }

  switch (type) {
    case 'valueProps':
      if (Array.isArray(parsed)) return parsed;
      return parsed.valueProps ?? buildFallback(type);
    case 'segments':
      if (Array.isArray(parsed)) return parsed;
      return parsed.segments ?? buildFallback(type);
    case 'plan':
      return parsed.plan ?? parsed ?? buildFallback(type);
    case 'chat':
      return text || 'Maaf, aku belum bisa menjawab itu.';
    default:
      return parsed;
  }
};

const buildFallback = (type) => {
  switch (type) {
    case 'valueProps':
      return [{
        title: 'Optimalkan proposisi nilai',
        description: 'Periksa kembali detail produk dan coba ulang permintaan untuk mendapatkan rekomendasi yang lebih akurat.',
        sampleMessage: 'Kami menawarkan solusi relevan untuk kebutuhan Anda.',
        relevantSegments: []
      }];
    case 'segments':
      return [{
        name: 'Segmentasi belum tersedia',
        profile: 'Sistem membutuhkan nilai unik untuk menyarankan segmen.',
        needs: ['Lengkapi data produk'],
        channels: ['Sosial media'],
        priority: {
          label: 'eksplorasi',
          score: 3,
          rationale: 'Fallback default.'
        }
      }];
    case 'plan':
      return {
        positioning: 'Periksa kembali data yang dimasukkan agar rencana aksi dapat dibuat.',
        keyMessages: [],
        quickWins: [],
        campaignIdeas: [],
        validationTips: []
      };
    case 'chat':
      return 'Maaf, aku belum bisa menjawabnya. Coba ulangi pertanyaannya.';
    default:
      return {};
  }
};
