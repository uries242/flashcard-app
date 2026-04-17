/* =============================================
   FLIPIT — FLASHCARDS
   app.js — Data, State, and UI Logic
   ============================================= */

/* ── STATE ──────────────────────────────────── */
let decks       = [];
let currentDeck = null;
let editingCard = null;
let editingDeck = false;

// Study state
let studyCards   = [];
let studyIndex   = 0;
let isFlipped    = false;
let sessionStats = { again: 0, good: 0, easy: 0 };

// Generate modal
let parsedCards = [];

/* ── LOCALSTORAGE ───────────────────────────── */
const STORAGE_KEY   = 'flipit_decks';
const LAST_DECK_KEY = 'flipit_last_deck';

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  decks = raw ? JSON.parse(raw) : [];
}

function saveLastDeck(deckId) {
  localStorage.setItem(LAST_DECK_KEY, deckId);
}

function getLastDeck() {
  return localStorage.getItem(LAST_DECK_KEY);
}

/* ── ID GENERATOR ───────────────────────────── */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/* ── UTILITY ────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ── VIEW SWITCHER ──────────────────────────── */
function showView(name) {
  document.querySelectorAll('.view').forEach(v => { v.hidden = true; });
  const target = document.getElementById('view-' + name);
  if (target) target.hidden = false;
  if (name === 'decks') {
    currentDeck = null;
    renderDecks();
  }
}

/* ── TOAST ──────────────────────────────────── */
let toastTimer = null;

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
}

/* ── MODALS ─────────────────────────────────── */
function openModal(id) {
  document.getElementById('modal-overlay').hidden = false;
  document.getElementById(id).hidden = false;
  const first = document.querySelector(`#${id} input, #${id} textarea`);
  if (first) setTimeout(() => first.focus(), 50);
}

function closeModal() {
  document.getElementById('modal-overlay').hidden = true;
  ['modal-deck', 'modal-card', 'modal-generate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  });
  editingCard = null;
  editingDeck = false;
  parsedCards = [];
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ══════════════════════════════════════════════
   DECKS
   ══════════════════════════════════════════════ */

function renderDecks() {
  const grid  = document.getElementById('decks-grid');
  const empty = document.getElementById('empty-decks');
  grid.innerHTML = '';

  if (decks.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  decks.forEach(deck => {
    const count = deck.cards.length;
    const card  = document.createElement('div');
    card.className = 'deck-card';
    card.setAttribute('role', 'listitem');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${deck.name}, ${count} cards`);

    card.innerHTML = `
      <div class="deck-card-name">${escHtml(deck.name)}</div>
      ${deck.desc ? `<div class="deck-card-desc">${escHtml(deck.desc)}</div>` : ''}
      <div class="deck-card-count">${count} ${count === 1 ? 'card' : 'cards'}</div>
      <div class="deck-card-actions">
        <button class="btn" onclick="openDeckView('${deck.id}')">Open</button>
        <button class="btn" onclick="startStudyFromDeck('${deck.id}')">Study</button>
        <button class="btn btn-del" onclick="deleteDeckById(event,'${deck.id}')">Delete</button>
      </div>
    `;

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDeckView(deck.id);
      }
    });

    grid.appendChild(card);
  });
}

function openDeckModal(isEdit = false) {
  editingDeck = isEdit;
  const title     = document.getElementById('modal-deck-title');
  const nameInput = document.getElementById('deck-name-input');
  const descInput = document.getElementById('deck-desc-input');

  if (isEdit && currentDeck) {
    title.textContent = 'Edit Deck';
    nameInput.value   = currentDeck.name;
    descInput.value   = currentDeck.desc || '';
  } else {
    title.textContent = 'New Deck';
    nameInput.value   = '';
    descInput.value   = '';
  }

  openModal('modal-deck');
}

function saveDeck() {
  const name = document.getElementById('deck-name-input').value.trim();
  const desc = document.getElementById('deck-desc-input').value.trim();

  if (!name) {
    showToast('Please enter a deck name.');
    document.getElementById('deck-name-input').focus();
    return;
  }

  if (editingDeck && currentDeck) {
    currentDeck.name = name;
    currentDeck.desc = desc;
    saveToStorage();
    closeModal();
    renderCardsView();
    showToast('Deck updated!');
  } else {
    const deck = { id: uid(), name, desc, cards: [], createdAt: Date.now() };
    decks.push(deck);
    saveToStorage();
    closeModal();
    renderDecks();
    showToast('Deck created!');
  }
}

function openDeckView(deckId) {
  currentDeck = decks.find(d => d.id === deckId);
  if (!currentDeck) return;
  saveLastDeck(deckId);
  showView('cards');
  renderCardsView();
}

function deleteDeck() {
  if (!currentDeck) return;
  if (!confirm(`Delete "${currentDeck.name}"? This cannot be undone.`)) return;
  decks = decks.filter(d => d.id !== currentDeck.id);
  saveToStorage();
  showView('decks');
  showToast('Deck deleted.');
}

function deleteDeckById(e, deckId) {
  e.stopPropagation();
  const deck = decks.find(d => d.id === deckId);
  if (!deck) return;
  if (!confirm(`Delete "${deck.name}"? This cannot be undone.`)) return;
  decks = decks.filter(d => d.id !== deckId);
  saveToStorage();
  renderDecks();
  showToast('Deck deleted.');
}

/* ══════════════════════════════════════════════
   CARDS
   ══════════════════════════════════════════════ */

function renderCardsView() {
  if (!currentDeck) return;
  document.getElementById('cards-deck-title').textContent = currentDeck.name;
  const count = currentDeck.cards.length;
  document.getElementById('cards-deck-count').textContent =
    `${count} ${count === 1 ? 'card' : 'cards'}`;
  document.getElementById('card-search').value = '';
  renderCardsList(currentDeck.cards);
}

function renderCardsList(cards) {
  const list  = document.getElementById('cards-list');
  const empty = document.getElementById('empty-cards');
  list.innerHTML = '';

  if (cards.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  cards.forEach(card => {
    const item = document.createElement('div');
    item.className = 'card-item';
    item.setAttribute('role', 'listitem');
    item.innerHTML = `
      <div class="card-item-text">
        <div class="card-item-front">${escHtml(card.front)}</div>
        <div class="card-item-back">${escHtml(card.back)}</div>
      </div>
      <div class="card-item-actions">
        <button class="btn btn-outline btn-sm" onclick="openCardModal('${card.id}')">Edit</button>
        <button class="btn btn-danger btn-sm"  onclick="deleteCard('${card.id}')">Delete</button>
      </div>
    `;
    list.appendChild(item);
  });
}

function filterCards(query) {
  if (!currentDeck) return;
  const q = query.toLowerCase().trim();
  if (!q) { renderCardsList(currentDeck.cards); return; }
  const filtered = currentDeck.cards.filter(c =>
    c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)
  );
  renderCardsList(filtered);
}

function openCardModal(cardId = null) {
  editingCard = cardId;
  const title = document.getElementById('modal-card-title');
  const front = document.getElementById('card-front-input');
  const back  = document.getElementById('card-back-input');

  if (cardId) {
    const card    = currentDeck.cards.find(c => c.id === cardId);
    title.textContent = 'Edit Card';
    front.value   = card.front;
    back.value    = card.back;
  } else {
    title.textContent = 'New Card';
    front.value   = '';
    back.value    = '';
  }

  openModal('modal-card');
}

function saveCard() {
  const front = document.getElementById('card-front-input').value.trim();
  const back  = document.getElementById('card-back-input').value.trim();

  if (!front || !back) {
    showToast('Both front and back are required.');
    return;
  }

  if (editingCard) {
    const card = currentDeck.cards.find(c => c.id === editingCard);
    card.front = front;
    card.back  = back;
    showToast('Card updated!');
  } else {
    currentDeck.cards.push({ id: uid(), front, back, createdAt: Date.now() });
    showToast('Card added!');
  }

  saveToStorage();
  closeModal();
  renderCardsView();
}

function deleteCard(cardId) {
  if (!confirm('Delete this card?')) return;
  currentDeck.cards = currentDeck.cards.filter(c => c.id !== cardId);
  saveToStorage();
  renderCardsView();
  showToast('Card deleted.');
}

/* ══════════════════════════════════════════════
   GENERATE CARDS (Paste-to-create)
   ══════════════════════════════════════════════ */

function openGenerateModal() {
  parsedCards = [];
  document.getElementById('generate-input').value = '';
  document.getElementById('generate-preview').hidden = true;
  document.getElementById('preview-list').innerHTML = '';
  openModal('modal-generate');
}

function parseGenerateInput() {
  const raw   = document.getElementById('generate-input').value;
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  parsedCards = [];

  // Format 1: "front :: back"
  lines.forEach(line => {
    if (line.includes('::')) {
      const [frontPart, ...rest] = line.split('::');
      const back = rest.join('::').trim();
      if (frontPart.trim() && back) {
        parsedCards.push({ id: uid(), front: frontPart.trim(), back });
      }
    }
  });

  // Format 2: "Q: ... / A: ..." multi-line
  if (parsedCards.length === 0) {
    let q = null;
    lines.forEach(line => {
      if (/^Q:/i.test(line)) {
        q = line.replace(/^Q:/i, '').trim();
      } else if (/^A:/i.test(line) && q) {
        const a = line.replace(/^A:/i, '').trim();
        if (a) parsedCards.push({ id: uid(), front: q, back: a });
        q = null;
      }
    });
  }

  renderGeneratePreview();
}

function renderGeneratePreview() {
  const preview = document.getElementById('generate-preview');
  const list    = document.getElementById('preview-list');
  list.innerHTML = '';

  if (parsedCards.length === 0) {
    preview.hidden = true;
    showToast('No cards found — check the format.');
    return;
  }

  preview.hidden = false;
  document.getElementById('generate-count').textContent =
    `${parsedCards.length} card${parsedCards.length !== 1 ? 's' : ''} found`;

  parsedCards.forEach((card, i) => {
    const item = document.createElement('div');
    item.className = 'preview-card';
    item.innerHTML = `
      <div class="preview-card-text">
        <div class="preview-card-front">${escHtml(card.front)}</div>
        <div class="preview-card-back">${escHtml(card.back)}</div>
      </div>
      <button class="preview-card-remove" onclick="removePreviewCard(${i})" aria-label="Remove card">✕</button>
    `;
    list.appendChild(item);
  });
}

function removePreviewCard(index) {
  parsedCards.splice(index, 1);
  renderGeneratePreview();
}

function saveGeneratedCards() {
  if (!currentDeck || parsedCards.length === 0) {
    showToast('No cards to add.');
    return;
  }
  parsedCards.forEach(card => {
    currentDeck.cards.push({ id: uid(), front: card.front, back: card.back, createdAt: Date.now() });
  });
  saveToStorage();
  closeModal();
  renderCardsView();
  showToast(`${parsedCards.length} card${parsedCards.length !== 1 ? 's' : ''} added!`);
  parsedCards = [];
}

/* ══════════════════════════════════════════════
   STUDY MODE
   ══════════════════════════════════════════════ */

function startStudy() {
  if (!currentDeck || currentDeck.cards.length === 0) {
    showToast('Add some cards first!');
    return;
  }

  studyCards   = [...currentDeck.cards];
  studyIndex   = 0;
  isFlipped    = false;
  sessionStats = { again: 0, good: 0, easy: 0 };

  showView('study');
  document.getElementById('study-summary').hidden     = true;
  document.getElementById('flashcard').hidden         = false;
  document.querySelector('.study-progress').hidden    = false;
  document.querySelector('.study-nav').hidden         = false;
  document.querySelector('.flip-hint').hidden         = false;

  renderStudyCard();
}

function startStudyFromDeck(deckId) {
  currentDeck = decks.find(d => d.id === deckId);
  if (currentDeck) startStudy();
}

function exitStudy() {
  if (currentDeck) {
    showView('cards');
    renderCardsView();
  } else {
    showView('decks');
  }
}

function renderStudyCard() {
  const card = studyCards[studyIndex];
  if (!card) return;

  isFlipped = false;
  const fc  = document.getElementById('flashcard');
  fc.classList.remove('flipped');

  document.getElementById('card-front-text').textContent = card.front;
  document.getElementById('card-back-text').textContent  = card.back;

  const total = studyCards.length;
  document.getElementById('study-counter').textContent = `Card ${studyIndex + 1} of ${total}`;

  const pct  = Math.round((studyIndex / total) * 100);
  const fill = document.getElementById('progress-fill');
  fill.style.width = pct + '%';
  fill.setAttribute('aria-valuenow', pct);

  document.getElementById('btn-prev').disabled   = studyIndex === 0;
  document.getElementById('sr-buttons').hidden   = true;
}

function flipCard() {
  isFlipped = !isFlipped;
  document.getElementById('flashcard').classList.toggle('flipped', isFlipped);
  document.getElementById('sr-buttons').hidden = !isFlipped;
}

function handleCardKey(e) {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    flipCard();
  }
}

function nextCard() {
  if (studyIndex < studyCards.length - 1) {
    studyIndex++;
    renderStudyCard();
  } else {
    showSummary();
  }
}

function prevCard() {
  if (studyIndex > 0) {
    studyIndex--;
    renderStudyCard();
  }
}

function shuffleCards() {
  for (let i = studyCards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [studyCards[i], studyCards[j]] = [studyCards[j], studyCards[i]];
  }
  studyIndex = 0;
  renderStudyCard();
  showToast('Cards shuffled!');
}

function rateCard(rating) {
  sessionStats[rating]++;
  nextCard();
}

function showSummary() {
  document.getElementById('flashcard').hidden      = true;
  document.querySelector('.study-progress').hidden = true;
  document.querySelector('.study-nav').hidden      = true;
  document.querySelector('.flip-hint').hidden      = true;
  document.getElementById('sr-buttons').hidden     = true;

  document.getElementById('stat-again').textContent = sessionStats.again;
  document.getElementById('stat-good').textContent  = sessionStats.good;
  document.getElementById('stat-easy').textContent  = sessionStats.easy;
  document.getElementById('study-summary').hidden   = false;

  const fill = document.getElementById('progress-fill');
  fill.style.width = '100%';
  fill.setAttribute('aria-valuenow', 100);
  document.getElementById('study-counter').textContent =
    `${studyCards.length} of ${studyCards.length} cards`;
}

function restartStudy() {
  startStudy();
}

/* ══════════════════════════════════════════════
   KEYBOARD SHORTCUTS (study view only)
   ══════════════════════════════════════════════ */
document.addEventListener('keydown', e => {
  if (document.getElementById('view-study').hidden) return;
  if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;

  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipCard(); }
  if (e.key === 'ArrowRight') nextCard();
  if (e.key === 'ArrowLeft')  prevCard();
  if (e.key === '1') rateCard('again');
  if (e.key === '2') rateCard('good');
  if (e.key === '3') rateCard('easy');
});

/* ══════════════════════════════════════════════
   INIT
   ══════════════════════════════════════════════ */
(function init() {
  loadFromStorage();
  const lastId = getLastDeck();
  if (lastId && decks.find(d => d.id === lastId)) {
    openDeckView(lastId);
  } else {
    showView('decks');
  }
})();
