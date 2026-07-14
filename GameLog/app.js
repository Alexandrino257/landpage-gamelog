/* ══════════════════════════════════════════════════
   GAMELOG — app.js
   Funcionalidades: CRUD, Validação, Filtros, Stats
══════════════════════════════════════════════════ */

'use strict';

// ── Data padrão (demonstração) ──────────────────────
const SAMPLE_GAMES = [
  { id: 1, nome: 'Elden Ring', genero: 'RPG', status: 'zerado', progresso: 100, horas: 87, plataforma: 'Steam', nota: 'Obra-prima absoluta. Zerado duas vezes!', dataCriacao: Date.now() - 864000000 * 5 },
  { id: 2, nome: 'Hollow Knight', genero: 'Plataforma', status: 'zerado', progresso: 100, horas: 45, plataforma: 'Steam', nota: 'Um dos melhores metroidvanias já feitos.', dataCriacao: Date.now() - 864000000 * 10 },
  { id: 3, nome: 'Cyberpunk 2077', genero: 'RPG', status: 'em progresso', progresso: 65, horas: 72, plataforma: 'Steam', nota: 'Incrível após os patches. Ainda explorando Night City.', dataCriacao: Date.now() - 864000000 * 2 },
  { id: 4, nome: 'Hades', genero: 'Ação', status: 'zerado', progresso: 100, horas: 62, plataforma: 'Steam', nota: 'Roguelike perfeito. Fiz o "heat 32" no Zagreus!', dataCriacao: Date.now() - 864000000 * 15 },
  { id: 5, nome: 'Baldur\'s Gate 3', genero: 'RPG', status: 'em progresso', progresso: 40, horas: 38, plataforma: 'Steam', nota: 'No Act 2 ainda, é muito rico em conteúdo.', dataCriacao: Date.now() - 864000000 * 1 },
  { id: 6, nome: 'Dark Souls III', genero: 'Ação', status: 'zerado', progresso: 100, horas: 95, plataforma: 'Steam', nota: 'Meu favorito da série Soulsborne.', dataCriacao: Date.now() - 864000000 * 30 },
  { id: 7, nome: 'Stardew Valley', genero: 'Simulação', status: 'em progresso', progresso: 55, horas: 120, plataforma: 'Steam', nota: 'Um vício saudável. Fazenda no ano 4.', dataCriacao: Date.now() - 864000000 * 7 },
  { id: 8, nome: 'The Witcher 3', genero: 'RPG', status: 'abandonado', progresso: 30, horas: 22, plataforma: 'Steam', nota: 'Preciso voltar algum dia.', dataCriacao: Date.now() - 864000000 * 60 },
  { id: 9, nome: 'Portal 2', genero: 'Puzzle', status: 'zerado', progresso: 100, horas: 12, plataforma: 'Steam', nota: '', dataCriacao: Date.now() - 864000000 * 20 },
  { id: 10, nome: 'Sekiro',genero: 'Ação', status: 'na lista', progresso: 0, horas: 0, plataforma: 'Steam', nota: 'Comprei na promoção da Steam.', dataCriacao: Date.now() },
];

// ── Estado global ───────────────────────────────────
let games = [];
let editingId = null;
let filterStatus = 'all';
let filterSort = 'nome';
let searchQuery = '';

// ── LocalStorage helpers ────────────────────────────
const STORAGE_KEY = 'gamelog_v1';

function loadGames() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      games = JSON.parse(raw);
    } else {
      games = SAMPLE_GAMES;
      saveGames();
    }
  } catch {
    games = SAMPLE_GAMES;
    saveGames();
  }
}

function saveGames() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

// ── ID Generator ────────────────────────────────────
function newId() {
  return games.length > 0 ? Math.max(...games.map(g => g.id)) + 1 : 1;
}

// ── Render Table ────────────────────────────────────
function getStatusClass(status) {
  const map = {
    'zerado': 'status-zerado',
    'em progresso': 'status-em-progresso',
    'abandonado': 'status-abandonado',
    'na lista': 'status-na-lista',
  };
  return map[status] || '';
}

function getStatusLabel(status) {
  const map = {
    'zerado': '🏆 Zerado',
    'em progresso': '🎮 Em Progresso',
    'abandonado': '⏸️ Abandonado',
    'na lista': '📋 Na Lista',
  };
  return map[status] || status;
}

function applyFiltersAndSort(list) {
  let result = [...list];

  // Filtro por status
  if (filterStatus !== 'all') {
    result = result.filter(g => g.status === filterStatus);
  }

  // Busca por nome
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    result = result.filter(g => g.nome.toLowerCase().includes(q) || g.genero.toLowerCase().includes(q));
  }

  // Ordenação
  switch (filterSort) {
    case 'nome':
      result.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      break;
    case 'progresso-desc':
      result.sort((a, b) => b.progresso - a.progresso);
      break;
    case 'progresso-asc':
      result.sort((a, b) => a.progresso - b.progresso);
      break;
    case 'recente':
      result.sort((a, b) => (b.dataCriacao || 0) - (a.dataCriacao || 0));
      break;
  }

  return result;
}

function renderTable() {
  const tbody = document.getElementById('table-body');
  const empty = document.getElementById('table-empty');
  const footer = document.getElementById('table-count');

  const filtered = applyFiltersAndSort(games);

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.classList.add('visible');
    footer.textContent = '0 jogos encontrados';
    return;
  }

  empty.classList.remove('visible');
  footer.textContent = `${filtered.length} jogo${filtered.length !== 1 ? 's' : ''} encontrado${filtered.length !== 1 ? 's' : ''}`;

  tbody.innerHTML = filtered.map((g, idx) => {
    const isFull = g.progresso >= 100;
    return `
      <tr id="row-${g.id}">
        <td class="cell-index">${idx + 1}</td>
        <td class="cell-name">${escapeHtml(g.nome)}</td>
        <td>${escapeHtml(g.genero)}</td>
        <td>
          <span class="status-badge ${getStatusClass(g.status)}">
            ${getStatusLabel(g.status)}
          </span>
        </td>
        <td class="progress-cell">
          <div class="progress-wrapper">
            <div class="progress-bar-bg" role="progressbar" aria-valuenow="${g.progresso}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso de ${escapeHtml(g.nome)}">
              <div class="progress-bar-fill ${isFull ? 'full' : ''}" style="width: ${g.progresso}%"></div>
            </div>
            <span class="progress-pct">${g.progresso}%</span>
          </div>
        </td>
        <td class="cell-hours">${g.horas > 0 ? g.horas + 'h' : '—'}</td>
        <td>${escapeHtml(g.plataforma || 'Steam')}</td>
        <td>
          <div class="cell-actions">
            <button class="btn btn-icon" onclick="openDetails(${g.id})" aria-label="Ver detalhes de ${escapeHtml(g.nome)}" title="Detalhes">
              👁️
            </button>
            <button class="btn btn-icon" onclick="startEdit(${g.id})" aria-label="Editar ${escapeHtml(g.nome)}" title="Editar">
              ✏️
            </button>
            <button class="btn btn-danger" onclick="deleteGame(${g.id})" aria-label="Remover ${escapeHtml(g.nome)}" title="Remover">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ── Escape HTML ─────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str || '')));
  return d.innerHTML;
}

// ── Stats ───────────────────────────────────────────
function updateStats() {
  const total = games.length;
  const zerados = games.filter(g => g.status === 'zerado').length;
  const media = total > 0
    ? Math.round(games.reduce((s, g) => s + g.progresso, 0) / total)
    : 0;

  animateCounter('stat-total-num', total, '');
  animateCounter('stat-zerados-num', zerados, '');
  animateCounter('stat-media-num', media, '%');
}

function animateCounter(id, target, suffix) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = parseInt(el.textContent) || 0;
  const duration = 600;
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);
    el.textContent = current + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Form ────────────────────────────────────────────
const VALIDATIONS = {
  nome: (v) => {
    if (!v.trim()) return 'O nome do jogo é obrigatório.';
    if (v.trim().length < 2) return 'Nome deve ter pelo menos 2 caracteres.';
    if (v.trim().length > 100) return 'Nome deve ter no máximo 100 caracteres.';
    return '';
  },
  genero: (v) => {
    if (!v) return 'Selecione um gênero.';
    return '';
  },
  status: (v) => {
    if (!v) return 'Selecione um status.';
    return '';
  },
  progresso: (v, status) => {
    const n = parseInt(v);
    if (isNaN(n) || n < 0 || n > 100) return 'Progresso deve ser entre 0 e 100%.';
    if (status === 'zerado' && n < 100) return 'Para "Zerado", o progresso deve ser 100%.';
    if (status === 'na lista' && n > 0) return 'Para "Na Lista", o progresso deve ser 0%.';
    return '';
  },
  horas: (v) => {
    if (v === '') return '';
    const n = parseFloat(v);
    if (isNaN(n) || n < 0) return 'Informe um número válido de horas.';
    if (n > 99999) return 'Valor muito alto para horas.';
    return '';
  },
};

function validateField(name, value, extraData = {}) {
  const fn = VALIDATIONS[name];
  if (!fn) return '';
  return fn(value, extraData.status || '');
}

function showFieldError(fieldId, errorId, msg) {
  const input = document.getElementById(fieldId);
  const errEl = document.getElementById(errorId);
  if (!input || !errEl) return;
  errEl.textContent = msg;
  if (msg) {
    input.classList.add('error');
    input.classList.remove('success');
  } else {
    input.classList.remove('error');
    if (input.value.trim()) input.classList.add('success');
  }
}

function getFormData() {
  return {
    nome: document.getElementById('input-nome').value,
    genero: document.getElementById('input-genero').value,
    status: document.getElementById('input-status').value,
    progresso: document.getElementById('input-progresso').value,
    horas: document.getElementById('input-horas').value,
    plataforma: document.getElementById('input-plataforma').value,
    nota: document.getElementById('input-nota').value,
  };
}

function validateAllFields(data) {
  const errors = {};
  errors.nome = validateField('nome', data.nome);
  errors.genero = validateField('genero', data.genero);
  errors.status = validateField('status', data.status);
  errors.progresso = validateField('progresso', data.progresso, { status: data.status });
  errors.horas = validateField('horas', data.horas);

  showFieldError('input-nome', 'erro-nome', errors.nome);
  showFieldError('input-genero', 'erro-genero', errors.genero);
  showFieldError('input-status', 'erro-status', errors.status);
  showFieldError('input-progresso', 'erro-progresso', errors.progresso);
  showFieldError('input-horas', 'erro-horas', errors.horas);

  return !Object.values(errors).some(e => e !== '');
}

function clearForm() {
  const form = document.getElementById('game-form');
  form.reset();
  document.getElementById('progresso-display').textContent = '0%';
  document.getElementById('nota-count').textContent = '0 / 300 caracteres';
  document.getElementById('btn-salvar-text').textContent = 'Salvar Jogo';
  editingId = null;

  // Limpar erros e classes de validação
  ['input-nome','input-genero','input-status','input-progresso','input-horas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('error', 'success');
    }
  });
  ['erro-nome','erro-genero','erro-status','erro-progresso','erro-horas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

function autoFillProgress() {
  const status = document.getElementById('input-status').value;
  const rangeEl = document.getElementById('input-progresso');
  if (status === 'zerado') {
    rangeEl.value = 100;
    document.getElementById('progresso-display').textContent = '100%';
  } else if (status === 'na lista') {
    rangeEl.value = 0;
    document.getElementById('progresso-display').textContent = '0%';
  }
}

// ── CRUD ─────────────────────────────────────────────
function addOrUpdateGame(data) {
  if (editingId !== null) {
    const idx = games.findIndex(g => g.id === editingId);
    if (idx !== -1) {
      games[idx] = {
        ...games[idx],
        nome: data.nome.trim(),
        genero: data.genero,
        status: data.status,
        progresso: parseInt(data.progresso),
        horas: data.horas.trim() ? parseFloat(data.horas) : 0,
        plataforma: data.plataforma,
        nota: data.nota.trim(),
      };
      showToast(`"${data.nome}" atualizado com sucesso!`, 'success');
    }
    editingId = null;
  } else {
    const newGame = {
      id: newId(),
      nome: data.nome.trim(),
      genero: data.genero,
      status: data.status,
      progresso: parseInt(data.progresso),
      horas: data.horas.trim() ? parseFloat(data.horas) : 0,
      plataforma: data.plataforma,
      nota: data.nota.trim(),
      dataCriacao: Date.now(),
    };
    games.unshift(newGame);
    showToast(`"${data.nome}" adicionado à biblioteca!`, 'success');
  }
  saveGames();
  renderTable();
  updateStats();
}

function deleteGame(id) {
  const game = games.find(g => g.id === id);
  if (!game) return;
  if (!confirm(`Remover "${game.nome}" da biblioteca?`)) return;
  games = games.filter(g => g.id !== id);
  saveGames();
  renderTable();
  updateStats();
  showToast(`"${game.nome}" removido.`, 'info');
}

function startEdit(id) {
  const game = games.find(g => g.id === id);
  if (!game) return;

  editingId = game.id;

  document.getElementById('input-nome').value = game.nome;
  document.getElementById('input-genero').value = game.genero;
  document.getElementById('input-status').value = game.status;
  document.getElementById('input-progresso').value = game.progresso;
  document.getElementById('progresso-display').textContent = game.progresso + '%';
  document.getElementById('input-horas').value = game.horas || '';
  document.getElementById('input-plataforma').value = game.plataforma || 'Steam';
  document.getElementById('input-nota').value = game.nota || '';
  document.getElementById('nota-count').textContent = `${(game.nota || '').length} / 300 caracteres`;
  document.getElementById('btn-salvar-text').textContent = 'Atualizar Jogo';

  // Limpar estados de erro anteriores
  ['input-nome','input-genero','input-status','input-progresso','input-horas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('error'); el.classList.add('success'); }
  });
  ['erro-nome','erro-genero','erro-status','erro-progresso','erro-horas'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });

  // Scroll suave até o form
  document.getElementById('form-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Modal de detalhes ───────────────────────────────
function openDetails(id) {
  const game = games.find(g => g.id === id);
  if (!game) return;

  document.getElementById('modal-title').textContent = game.nome;

  const created = game.dataCriacao ? new Date(game.dataCriacao).toLocaleDateString('pt-BR') : '—';
  const horasDisplay = game.horas > 0 ? `${game.horas}h` : '—';

  const noteHtml = game.nota
    ? `<div class="modal-note">💬 ${escapeHtml(game.nota)}</div>`
    : '';

  document.getElementById('modal-body').innerHTML = `
    <div class="modal-detail-row">
      <span class="modal-detail-label">Gênero</span>
      <span class="modal-detail-value">${escapeHtml(game.genero)}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Status</span>
      <span class="modal-detail-value">
        <span class="status-badge ${getStatusClass(game.status)}">${getStatusLabel(game.status)}</span>
      </span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Progresso</span>
      <span class="modal-detail-value">${game.progresso}%</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Horas Jogadas</span>
      <span class="modal-detail-value">${horasDisplay}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Plataforma</span>
      <span class="modal-detail-value">${escapeHtml(game.plataforma || 'Steam')}</span>
    </div>
    <div class="modal-detail-row">
      <span class="modal-detail-label">Registrado em</span>
      <span class="modal-detail-value">${created}</span>
    </div>
    ${noteHtml}
  `;

  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ── Toast ───────────────────────────────────────────
let toastTimeout;
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

// ── Navbar scroll ────────────────────────────────────
function updateNavHighlight() {
  const sections = ['hero','tabela','form-section','sobre'];
  const links = {
    'hero': document.getElementById('link-inicio'),
    'tabela': document.getElementById('link-biblioteca'),
    'form-section': document.getElementById('link-adicionar'),
    'sobre': document.getElementById('link-sobre'),
  };

  let current = 'hero';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 100) {
      current = id;
    }
  });

  Object.values(links).forEach(l => l && l.classList.remove('active'));
  if (links[current]) links[current].classList.add('active');
}

// ── Particles ────────────────────────────────────────
function createParticles() {
  const container = document.getElementById('hero-particles');
  if (!container) return;
  const count = window.innerWidth < 768 ? 15 : 30;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.bottom = (Math.random() * 20) + '%';
    p.style.animationDuration = (8 + Math.random() * 14) + 's';
    p.style.animationDelay = (Math.random() * 10) + 's';
    p.style.width = p.style.height = (1 + Math.random() * 2.5) + 'px';
    const opacity = 0.2 + Math.random() * 0.5;
    p.style.background = Math.random() > 0.5
      ? `rgba(102,192,244,${opacity})`
      : `rgba(0,212,255,${opacity})`;
    container.appendChild(p);
  }
}

// ── Reveal on scroll ─────────────────────────────────
function initReveal() {
  const els = document.querySelectorAll('.about-card, .form-card, .stat-card');
  els.forEach(el => el.classList.add('reveal'));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ── Hyperlink navigation (smooth) ───────────────────
function initNavLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const offset = document.querySelector('.navbar').offsetHeight;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });

        // Fechar menu mobile se aberto
        document.getElementById('nav-links').classList.remove('open');
        document.getElementById('hamburger').classList.remove('open');
      }
    });
  });
}

// ── Init ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadGames();
  renderTable();
  updateStats();
  createParticles();
  initReveal();
  initNavLinks();

  // ── Form submit ──
  document.getElementById('game-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = getFormData();
    if (!validateAllFields(data)) {
      showToast('Corrija os erros no formulário antes de continuar.', 'error');
      return;
    }
    addOrUpdateGame(data);
    clearForm();
  });

  // ── Real-time validation ──
  ['input-nome','input-genero','input-status'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const field = id.replace('input-', '');
      const err = validateField(field, el.value);
      showFieldError(id, `erro-${field}`, err);
    });
    el.addEventListener('change', () => {
      const field = id.replace('input-', '');
      // Auto-fill progresso
      if (id === 'input-status') autoFillProgress();
      const err = validateField(field, el.value);
      showFieldError(id, `erro-${field}`, err);
    });
  });

  // ── Range slider ──
  const rangeEl = document.getElementById('input-progresso');
  rangeEl.addEventListener('input', () => {
    document.getElementById('progresso-display').textContent = rangeEl.value + '%';
    rangeEl.setAttribute('aria-valuenow', rangeEl.value);
    // Validar em tempo real
    const status = document.getElementById('input-status').value;
    const err = validateField('progresso', rangeEl.value, { status });
    showFieldError('input-progresso', 'erro-progresso', err);
  });

  // ── Horas validation ──
  const horasEl = document.getElementById('input-horas');
  horasEl.addEventListener('input', () => {
    const err = validateField('horas', horasEl.value);
    showFieldError('input-horas', 'erro-horas', err);
  });

  // ── Nota char count ──
  const notaEl = document.getElementById('input-nota');
  notaEl.addEventListener('input', () => {
    const len = notaEl.value.length;
    document.getElementById('nota-count').textContent = `${len} / 300 caracteres`;
  });

  // ── Limpar form ──
  document.getElementById('btn-limpar').addEventListener('click', clearForm);

  // ── Busca ──
  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTable();
  });

  // ── Filtros ──
  document.getElementById('filter-status').addEventListener('change', (e) => {
    filterStatus = e.target.value;
    renderTable();
  });
  document.getElementById('filter-sort').addEventListener('change', (e) => {
    filterSort = e.target.value;
    renderTable();
  });

  // ── Modal close ──
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // ── Navbar scroll ──
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
    updateNavHighlight();
  }, { passive: true });

  // ── Hamburger menu ──
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
  });
});
