const selectors = {
  wizard: document.getElementById('wizard'),
  startBtn: document.getElementById('start-btn'),
  progressBar: document.getElementById('progress-bar'),
  progressLabel: document.getElementById('progress-label'),
  productForm: document.getElementById('product-form'),
  stepButtons: document.querySelectorAll('.back-btn'),
  toStep2: document.getElementById('to-step-2'),
  toStep3: document.getElementById('to-step-3'),
  toStep4: document.getElementById('to-step-4'),
  restart: document.getElementById('restart'),
  valuePropsContainer: document.getElementById('value-props-container'),
  segmentsContainer: document.getElementById('segments-container'),
  planSummary: document.getElementById('plan-summary'),
  toast: document.getElementById('toast'),
  chatToggle: document.getElementById('chat-toggle'),
  chatPanel: document.getElementById('chat-panel'),
  chatClose: document.getElementById('chat-close'),
  chatBody: document.getElementById('chat-body'),
  chatForm: document.getElementById('chat-form'),
  chatText: document.getElementById('chat-text')
};

const state = {
  currentStep: 1,
  product: null,
  valueProps: [],
  selectedValueProps: [],
  segments: [],
  selectedSegments: [],
  plan: null,
  chatHistory: [
    { role: 'assistant', content: 'Halo! Ajukan pertanyaan lanjutan kapan pun kamu butuh bantuan.' }
  ]
};

const showToast = (message) => {
  selectors.toast.textContent = message;
  selectors.toast.classList.remove('hidden');
  setTimeout(() => selectors.toast.classList.add('hidden'), 3500);
};

const escapeHTML = (text = '') =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const applyInlineFormatting = (line) =>
  line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const formatChatContent = (content = '') => {
  const escaped = escapeHTML(content);
  const lines = escaped.split('\n');
  let html = '';
  let inList = false;

  const closeList = () => {
    if (inList) {
      html += '</ul>';
      inList = false;
    }
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (line.startsWith('- ')) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${applyInlineFormatting(line.slice(2).trim())}</li>`;
    } else if (line.length === 0) {
      closeList();
      html += '<br />';
    } else {
      closeList();
      html += `<p>${applyInlineFormatting(line)}</p>`;
    }
  });

  closeList();
  return html || '';
};

const setProgress = (step) => {
  const percentage = (step / 4) * 100;
  selectors.progressBar.style.width = `${percentage}%`;
  selectors.progressLabel.textContent = `Langkah ${step} dari 4`;
};

const goToStep = (step) => {
  state.currentStep = step;
  document.querySelectorAll('.wizard-step').forEach((section) => {
    section.classList.toggle('hidden', Number(section.dataset.step) !== step);
  });
  setProgress(step);
  window.scrollTo({ top: selectors.wizard.offsetTop - 24, behavior: 'smooth' });
};

const setLoading = (button, isLoading, label) => {
  if (!button) return;
  button.disabled = isLoading;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label || 'Memproses...';
  } else if (button.dataset.originalText) {
    button.textContent = button.dataset.originalText;
    delete button.dataset.originalText;
  }
};

const buildCard = (content) => {
  const wrapper = document.createElement('article');
  wrapper.className = 'card';
  wrapper.innerHTML = content;
  return wrapper;
};

const resetState = () => {
  state.currentStep = 1;
  state.product = null;
  state.valueProps = [];
  state.selectedValueProps = [];
  state.segments = [];
  state.selectedSegments = [];
  state.plan = null;
  state.chatHistory = [
    { role: 'assistant', content: 'Halo! Ajukan pertanyaan lanjutan kapan pun kamu butuh bantuan.' }
  ];

  selectors.productForm.reset();
  selectors.valuePropsContainer.innerHTML = '';
  selectors.segmentsContainer.innerHTML = '';
  selectors.planSummary.innerHTML = '';
  selectors.chatBody.innerHTML = '';
  appendChatMessage('assistant', 'Halo! Ajukan pertanyaan lanjutan kapan pun kamu butuh bantuan.');
  goToStep(1);
};

const fetchJSON = async (url, payload) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Terjadi kesalahan pada server.');
  }

  return response.json();
};

const renderValueProps = () => {
  selectors.valuePropsContainer.innerHTML = '';
  state.valueProps.forEach((item, index) => {
    const card = buildCard(`
      <h3>${item.title}</h3>
      <p>${item.description}</p>
      <div>
        <strong>Contoh pesan</strong>
        <p>${item.sampleMessage}</p>
      </div>
      <div class="tag-list">
        ${item.relevantSegments.map((seg) => `<span class="tag">${seg}</span>`).join('')}
      </div>
      <div class="card-footer">
        <span class="priority-label ${state.selectedValueProps.some((sel) => sel.title === item.title) ? 'utama' : ''}">
          ${state.selectedValueProps.some((sel) => sel.title === item.title) ? 'Dipilih' : 'Belum dipilih'}
        </span>
        <button data-index="${index}">${state.selectedValueProps.some((sel) => sel.title === item.title) ? 'Batalkan' : 'Pilih'}</button>
      </div>
    `);

    if (state.selectedValueProps.some((sel) => sel.title === item.title)) {
      card.classList.add('selected');
    }

    card.querySelector('button').addEventListener('click', (event) => {
      event.stopPropagation();
      toggleValueProp(index);
    });

    card.addEventListener('click', () => toggleValueProp(index));

    selectors.valuePropsContainer.appendChild(card);
  });
};

const toggleValueProp = (index) => {
  const item = state.valueProps[index];
  const exists = state.selectedValueProps.find((sel) => sel.title === item.title);

  if (exists) {
    state.selectedValueProps = state.selectedValueProps.filter((sel) => sel.title !== item.title);
  } else {
    state.selectedValueProps.push(item);
  }

  renderValueProps();
};

const renderSegments = () => {
  selectors.segmentsContainer.innerHTML = '';
  state.segments.forEach((segment, index) => {
    const selected = state.selectedSegments.find((sel) => sel.name === segment.name);
    const card = buildCard(`
      <div>
        <h3>${segment.name}</h3>
        <p>${segment.profile}</p>
      </div>
      <div>
        <strong>Kebutuhan utama</strong>
        <ul class="plan-list">
          ${segment.needs.map((need) => `<li>${need}</li>`).join('')}
        </ul>
      </div>
      <div>
        <strong>Channel favorit</strong>
        <div class="tag-list">${segment.channels.map((ch) => `<span class="tag">${ch}</span>`).join('')}</div>
      </div>
      <div class="card-footer">
        <span class="priority-label ${selected?.focus === 'utama' ? 'utama' : ''}">
          ${selected ? (selected.focus === 'utama' ? 'Prioritas utama' : 'Eksplorasi') : 'Belum dipilih'}
        </span>
        <button data-index="${index}">${selected ? 'Ubah Fokus' : 'Pilih'}</button>
      </div>
    `);

    if (selected) {
      card.classList.add('selected');
    }

    card.addEventListener('click', () => toggleSegment(index));
    card.querySelector('button').addEventListener('click', (event) => {
      event.stopPropagation();
      cycleSegmentFocus(index);
    });

    selectors.segmentsContainer.appendChild(card);
  });
};

const toggleSegment = (index) => {
  const segment = state.segments[index];
  const exists = state.selectedSegments.find((sel) => sel.name === segment.name);

  if (exists) {
    state.selectedSegments = state.selectedSegments.filter((sel) => sel.name !== segment.name);
  } else {
    state.selectedSegments.push({ ...segment, focus: 'utama' });
  }

  renderSegments();
};

const cycleSegmentFocus = (index) => {
  const segment = state.segments[index];
  const selected = state.selectedSegments.find((sel) => sel.name === segment.name);
  if (!selected) {
    toggleSegment(index);
    return;
  }

  selected.focus = selected.focus === 'utama' ? 'eksplorasi' : 'utama';
  state.selectedSegments = state.selectedSegments.map((seg) => (seg.name === selected.name ? selected : seg));
  renderSegments();
};

const renderPlan = () => {
  const {
    positioning = 'Periksa kembali input produk untuk melihat positioning.',
    keyMessages = [],
    quickWins = [],
    campaignIdeas = [],
    validationTips = []
  } = state.plan;
  selectors.planSummary.innerHTML = `
    <article class="plan-card">
      <h3>Positioning</h3>
      <p>${positioning}</p>
    </article>
    <article class="plan-card">
      <h3>Pesan Utama</h3>
      ${
        keyMessages.length
          ? `<ul class="plan-list">${keyMessages.map((msg) => `<li>${msg}</li>`).join('')}</ul>`
          : '<p>Belum ada pesan utama yang direkomendasikan.</p>'
      }
    </article>
    <article class="plan-card">
      <h3>Quick Wins</h3>
      ${
        quickWins.length
          ? `<ul class="plan-list">${quickWins.map((win) => `<li>${win}</li>`).join('')}</ul>`
          : '<p>Tidak ada quick win saat ini.</p>'
      }
    </article>
    <article class="plan-card">
      <h3>Ide Kampanye</h3>
      ${
        campaignIdeas.length
          ? campaignIdeas
              .map(
                (idea) => `
        <div class="campaign-item">
          <strong>${idea.title}</strong>
          <p>${idea.concept}</p>
          <p><em>Channel: ${Array.isArray(idea.channel) ? idea.channel.join(', ') : idea.channel}</em></p>
          <p><em>Metrik: ${idea.successMetric}</em></p>
        </div>
      `
              )
              .join('')
          : '<p>Belum ada ide kampanye. Coba minta saran melalui chat.</p>'
      }
    </article>
    <article class="plan-card">
      <h3>Validasi Ringan</h3>
      ${
        validationTips.length
          ? `<ul class="plan-list">${validationTips.map((tip) => `<li>${tip}</li>`).join('')}</ul>`
          : '<p>Tidak ada tips validasi. Gunakan percakapan untuk meminta arah lebih lanjut.</p>'
      }
    </article>
  `;
};

const appendChatMessage = (role, content) => {
  const bubble = document.createElement('div');
  bubble.className = `chat-message ${role === 'user' ? 'user' : 'bot'}`;
  bubble.innerHTML = formatChatContent(content);
  selectors.chatBody.appendChild(bubble);
  selectors.chatBody.scrollTop = selectors.chatBody.scrollHeight;
};

// Event bindings

selectors.startBtn.addEventListener('click', () => {
  selectors.wizard.classList.remove('hidden');
  goToStep(1);
});

selectors.toStep2.addEventListener('click', async () => {
  const formData = new FormData(selectors.productForm);
  const product = Object.fromEntries(formData.entries());

  if (!product.name?.trim() || !product.description?.trim()) {
    showToast('Nama dan deskripsi produk wajib diisi.');
    return;
  }

  state.product = {
    name: product.name.trim(),
    description: product.description.trim(),
    pricePoint: product.pricePoint?.trim(),
    distribution: product.distribution?.trim(),
    targetHint: product.targetHint?.trim()
  };

  try {
    setLoading(selectors.toStep2, true, 'Menggali nilai unik...');
    const { data } = await fetchJSON('/api/value-props', { product: state.product });
    state.valueProps = data;
    state.selectedValueProps = [];
    renderValueProps();
    goToStep(2);
  } catch (error) {
    console.error(error);
    showToast(error.message);
  } finally {
    setLoading(selectors.toStep2, false);
  }
});

selectors.toStep3.addEventListener('click', async () => {
  if (state.selectedValueProps.length === 0) {
    showToast('Pilih minimal satu nilai unik.');
    return;
  }

  try {
    setLoading(selectors.toStep3, true, 'Menganalisis segmen...');
    const { data } = await fetchJSON('/api/segments', {
      product: state.product,
      valueProps: state.selectedValueProps
    });
    state.segments = data;
    state.selectedSegments = [];
    renderSegments();
    goToStep(3);
  } catch (error) {
    console.error(error);
    showToast(error.message);
  } finally {
    setLoading(selectors.toStep3, false);
  }
});

selectors.toStep4.addEventListener('click', async () => {
  if (state.selectedSegments.length === 0) {
    showToast('Pilih minimal satu segmen.');
    return;
  }

  const hasPrimary = state.selectedSegments.some((seg) => seg.focus === 'utama');
  if (!hasPrimary) {
    showToast('Tandai minimal satu segmen sebagai prioritas utama.');
    return;
  }

  try {
    setLoading(selectors.toStep4, true, 'Menyusun rencana...');
    const { data } = await fetchJSON('/api/plan', {
      product: state.product,
      valueProps: state.selectedValueProps,
      segments: state.selectedSegments
    });
    state.plan = data;
    renderPlan();
    goToStep(4);
  } catch (error) {
    console.error(error);
    showToast(error.message);
  } finally {
    setLoading(selectors.toStep4, false);
  }
});

selectors.restart.addEventListener('click', resetState);

selectors.stepButtons.forEach((btn) =>
  btn.addEventListener('click', (event) => {
    const target = Number(event.currentTarget.dataset.target);
    goToStep(target);
  })
);

selectors.chatToggle.addEventListener('click', () => {
  selectors.chatPanel.classList.toggle('hidden');
});

selectors.chatClose.addEventListener('click', () => {
  selectors.chatPanel.classList.add('hidden');
});

selectors.chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = selectors.chatText.value.trim();
  if (!message) return;

  appendChatMessage('user', message);
  state.chatHistory.push({ role: 'user', content: message });
  selectors.chatText.value = '';

  try {
    const { data } = await fetchJSON('/api/chat', {
      product: state.product,
      messages: state.chatHistory
    });
    appendChatMessage('assistant', data);
    state.chatHistory.push({ role: 'assistant', content: data });
  } catch (error) {
    console.error(error);
    appendChatMessage('assistant', 'Maaf, aku mengalami kendala. Coba lagi sebentar lagi.');
  }
});

// Prefill hero button if user scrolls
document.addEventListener('DOMContentLoaded', () => {
  setProgress(1);
});
