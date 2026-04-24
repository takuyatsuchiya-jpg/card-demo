(() => {
  'use strict';

  const STORAGE_KEY = 'meishi-cards';

  let cards = [];
  let selectedId = null;
  let editingId = null;
  let query = '';

  const dom = {
    cardList: document.getElementById('card-list'),
    search: document.getElementById('input-search'),
    btnNew: document.getElementById('btn-new'),
    btnEdit: document.getElementById('btn-edit'),
    btnDelete: document.getElementById('btn-delete'),
    btnCancel: document.getElementById('btn-cancel'),
    form: document.getElementById('form'),
    formTitle: document.getElementById('form-title'),
    formError: document.getElementById('form-error'),
    paneEmpty: document.getElementById('pane-empty'),
    paneDetail: document.getElementById('pane-detail'),
    paneForm: document.getElementById('pane-form'),
    detailBody: document.getElementById('detail-body'),
    inputs: {
      name: document.getElementById('input-name'),
      company: document.getElementById('input-company'),
      title: document.getElementById('input-title'),
      email: document.getElementById('input-email'),
      phone: document.getElementById('input-phone'),
      memo: document.getElementById('input-memo'),
    },
  };

  const seedData = () => {
    const now = Date.now();
    const iso = (offset) => new Date(now + offset).toISOString();
    return [
      {
        id: String(now - 2000),
        name: '山田 太郎',
        company: '株式会社サンプル商事',
        title: '営業部 部長',
        email: 'yamada@sample-shoji.example.co.jp',
        phone: '03-1234-5678',
        memo: '展示会で名刺交換。新規案件の見積もり依頼あり。',
        createdAt: iso(-2000),
      },
      {
        id: String(now - 1000),
        name: '佐藤 花子',
        company: 'テストデザイン合同会社',
        title: 'アートディレクター',
        email: 'sato@test-design.example.com',
        phone: '090-1111-2222',
        memo: '共通の知人から紹介。ブランディング案件で相談したい。',
        createdAt: iso(-1000),
      },
      {
        id: String(now),
        name: '鈴木 一郎',
        company: '架空テクノロジー株式会社',
        title: 'エンジニア',
        email: 'suzuki@kakuu-tech.example.jp',
        phone: '080-3333-4444',
        memo: 'API連携の相談相手。勉強会で知り合った。',
        createdAt: iso(0),
      },
    ];
  };

  const load = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      cards = seedData();
      persist();
      return;
    }
    cards = JSON.parse(raw);
  };

  const persist = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  };

  const showPane = (name) => {
    dom.paneEmpty.classList.toggle('hidden', name !== 'empty');
    dom.paneDetail.classList.toggle('hidden', name !== 'detail');
    dom.paneForm.classList.toggle('hidden', name !== 'form');
  };

  const escapeHtml = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));

  const filteredCards = () => {
    const sorted = [...cards].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const q = query.trim().toLowerCase();
    if (q === '') return sorted;
    return sorted.filter((c) =>
      [c.name, c.company, c.title].some((v) => (v || '').toLowerCase().includes(q))
    );
  };

  const renderList = () => {
    const list = filteredCards();
    if (list.length === 0) {
      dom.cardList.innerHTML =
        '<p class="text-xs text-gray-400 text-center py-8">該当する名刺はありません</p>';
      return;
    }
    dom.cardList.innerHTML = list.map(renderCardItem).join('');
  };

  const renderCardItem = (c) => `
    <div class="card-item ${c.id === selectedId ? 'is-selected' : ''}"
         id="card-${c.id}" data-card-id="${c.id}">
      <div class="card-name">${escapeHtml(c.name)}</div>
      <div class="card-company">${escapeHtml(c.company)}</div>
      ${c.title ? `<div class="card-title-text">${escapeHtml(c.title)}</div>` : ''}
    </div>`;

  const renderDetail = (card) => {
    const row = (label, value) => value
      ? `<div>
           <div class="text-xs text-gray-400 mb-1">${label}</div>
           <div class="text-sm whitespace-pre-wrap">${escapeHtml(value)}</div>
         </div>`
      : '';
    dom.detailBody.innerHTML = `
      <div>
        <div class="text-2xl font-semibold mb-1">${escapeHtml(card.name)}</div>
        <div class="text-sm text-gray-600">${escapeHtml(card.company)}</div>
        ${card.title ? `<div class="text-sm text-gray-500">${escapeHtml(card.title)}</div>` : ''}
      </div>
      <hr class="border-gray-200" />
      ${row('メール', card.email)}
      ${row('電話', card.phone)}
      ${row('メモ', card.memo)}
      <div class="pt-4 text-xs text-gray-400">
        登録日: ${new Date(card.createdAt).toLocaleString('ja-JP')}
      </div>`;
  };

  const selectCard = (id) => {
    const card = cards.find((c) => c.id === id);
    if (!card) return;
    selectedId = id;
    renderList();
    renderDetail(card);
    showPane('detail');
  };

  const startNew = () => {
    editingId = null;
    dom.formTitle.textContent = '新規登録';
    dom.form.reset();
    dom.formError.classList.add('hidden');
    showPane('form');
    dom.inputs.name.focus();
  };

  const startEdit = () => {
    const card = cards.find((c) => c.id === selectedId);
    if (!card) return;
    editingId = card.id;
    dom.formTitle.textContent = '編集';
    dom.inputs.name.value = card.name;
    dom.inputs.company.value = card.company;
    dom.inputs.title.value = card.title || '';
    dom.inputs.email.value = card.email || '';
    dom.inputs.phone.value = card.phone || '';
    dom.inputs.memo.value = card.memo || '';
    dom.formError.classList.add('hidden');
    showPane('form');
    dom.inputs.name.focus();
  };

  const saveForm = (e) => {
    e.preventDefault();
    const name = dom.inputs.name.value.trim();
    const company = dom.inputs.company.value.trim();
    if (!name || !company) {
      dom.formError.classList.remove('hidden');
      return;
    }
    const data = {
      name,
      company,
      title: dom.inputs.title.value.trim(),
      email: dom.inputs.email.value.trim(),
      phone: dom.inputs.phone.value.trim(),
      memo: dom.inputs.memo.value,
    };
    if (editingId) {
      const idx = cards.findIndex((c) => c.id === editingId);
      if (idx !== -1) cards[idx] = { ...cards[idx], ...data };
      selectedId = editingId;
    } else {
      const id = String(Date.now());
      cards.push({ ...data, id, createdAt: new Date().toISOString() });
      selectedId = id;
    }
    editingId = null;
    persist();
    selectCard(selectedId);
  };

  const cancelForm = () => {
    editingId = null;
    if (selectedId && cards.find((c) => c.id === selectedId)) {
      selectCard(selectedId);
      return;
    }
    showPane('empty');
  };

  const deleteCard = () => {
    const card = cards.find((c) => c.id === selectedId);
    if (!card) return;
    if (!confirm(`「${card.name}」の名刺を削除しますか？`)) return;
    cards = cards.filter((c) => c.id !== selectedId);
    selectedId = null;
    persist();
    renderList();
    showPane('empty');
  };

  const bindEvents = () => {
    dom.btnNew.addEventListener('click', startNew);
    dom.btnEdit.addEventListener('click', startEdit);
    dom.btnDelete.addEventListener('click', deleteCard);
    dom.btnCancel.addEventListener('click', cancelForm);
    dom.form.addEventListener('submit', saveForm);
    dom.search.addEventListener('input', (e) => {
      query = e.target.value;
      renderList();
    });
    dom.cardList.addEventListener('click', (e) => {
      const item = e.target.closest('[data-card-id]');
      if (!item) return;
      selectCard(item.dataset.cardId);
    });
  };

  const init = () => {
    load();
    bindEvents();
    renderList();
    showPane('empty');
  };

  document.addEventListener('DOMContentLoaded', init);
})();
