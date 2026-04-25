import { supabase, TABLE } from './supabase.js';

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
  btnSave: document.getElementById('btn-save'),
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

const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

const showPane = (name) => {
  dom.paneEmpty.classList.toggle('hidden', name !== 'empty');
  dom.paneDetail.classList.toggle('hidden', name !== 'detail');
  dom.paneForm.classList.toggle('hidden', name !== 'form');
};

const showError = (message, err) => {
  console.error(message, err);
  alert(`${message}\n${err?.message ?? ''}`);
};

const fetchAll = async () => {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

const insertCard = async (payload) => {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
};

const updateCard = async (id, payload) => {
  const { data, error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

const deleteRow = async (id) => {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw error;
};

const filteredCards = () => {
  const q = query.trim().toLowerCase();
  if (q === '') return cards;
  return cards.filter((c) =>
    [c.name, c.company, c.title].some((v) => (v || '').toLowerCase().includes(q))
  );
};

const renderCardItem = (c) => `
  <div class="card-item ${c.id === selectedId ? 'is-selected' : ''}"
       id="card-${c.id}" data-card-id="${c.id}">
    <div class="card-name">${escapeHtml(c.name)}</div>
    <div class="card-company">${escapeHtml(c.company)}</div>
    ${c.title ? `<div class="card-title-text">${escapeHtml(c.title)}</div>` : ''}
  </div>`;

const renderList = () => {
  const list = filteredCards();
  if (list.length === 0) {
    dom.cardList.innerHTML =
      '<p class="text-xs text-gray-400 text-center py-8">該当する名刺はありません</p>';
    return;
  }
  dom.cardList.innerHTML = list.map(renderCardItem).join('');
};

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
      登録日: ${new Date(card.created_at).toLocaleString('ja-JP')}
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

const buildPayload = () => ({
  name: dom.inputs.name.value.trim(),
  company: dom.inputs.company.value.trim(),
  title: dom.inputs.title.value.trim() || null,
  email: dom.inputs.email.value.trim() || null,
  phone: dom.inputs.phone.value.trim() || null,
  memo: dom.inputs.memo.value.trim() || null,
});

const saveForm = async (e) => {
  e.preventDefault();
  const payload = buildPayload();
  if (!payload.name || !payload.company) {
    dom.formError.classList.remove('hidden');
    return;
  }
  dom.btnSave.disabled = true;
  try {
    const saved = editingId
      ? await updateCard(editingId, payload)
      : await insertCard(payload);
    if (editingId) {
      const idx = cards.findIndex((c) => c.id === editingId);
      if (idx !== -1) cards[idx] = saved;
    } else {
      cards = [saved, ...cards];
    }
    selectedId = saved.id;
    editingId = null;
    selectCard(saved.id);
  } catch (err) {
    showError('保存に失敗しました', err);
  } finally {
    dom.btnSave.disabled = false;
  }
};

const cancelForm = () => {
  editingId = null;
  if (selectedId && cards.find((c) => c.id === selectedId)) {
    selectCard(selectedId);
    return;
  }
  showPane('empty');
};

const deleteCard = async () => {
  const card = cards.find((c) => c.id === selectedId);
  if (!card) return;
  if (!confirm(`「${card.name}」の名刺を削除しますか？`)) return;
  dom.btnDelete.disabled = true;
  try {
    await deleteRow(card.id);
    cards = cards.filter((c) => c.id !== card.id);
    selectedId = null;
    renderList();
    showPane('empty');
  } catch (err) {
    showError('削除に失敗しました', err);
  } finally {
    dom.btnDelete.disabled = false;
  }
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

const init = async () => {
  bindEvents();
  showPane('empty');
  dom.cardList.innerHTML =
    '<p class="text-xs text-gray-400 text-center py-8">読み込み中…</p>';
  try {
    cards = await fetchAll();
    renderList();
  } catch (err) {
    dom.cardList.innerHTML =
      '<p class="text-xs text-[#c15f3c] text-center py-8">読み込みに失敗しました</p>';
    showError('名刺の取得に失敗しました', err);
  }
};

document.addEventListener('DOMContentLoaded', init);
