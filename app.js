'use strict';

// Polyrhythm Lab — zero-dependency dual-track polyrhythm trainer.
const APP_ID = 'polyrhythm-lab';
const SCHEMA_VERSION = 1;
const STORE_LANG = APP_ID + '.language';
const STORE_STATE = APP_ID + '.state.v1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const VOICES = ['woodblock', 'clave', 'drum', 'chime', 'click'];
const BPM_REFS = ['A', 'B', 'cycle'];

const el = id => document.getElementById(id);

// Global error escape hatch so unexpected exceptions never trap the user on a dead screen.
function showFatalBanner() {
  const banner = el('fatalBanner');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showFatalBanner);
window.addEventListener('unhandledrejection', showFatalBanner);

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch { /* ignore */ }
}

function defaultAccents(count) {
  const arr = new Array(count).fill(2);
  if (count > 0) arr[0] = 3;
  return arr;
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeAccents(raw, count) {
  if (Array.isArray(raw)) {
    return Array.from({ length: count }, (_, i) => {
      const lv = Number(raw[i]);
      return Number.isInteger(lv) && lv >= 0 && lv <= 3 ? lv : (i === 0 ? 3 : 2);
    });
  }
  if (typeof raw === 'string' && raw.length >= 1) {
    return Array.from({ length: count }, (_, i) => {
      const ch = raw[i];
      if (ch === '0' || ch === '1' || ch === '2' || ch === '3') return Number(ch);
      return i === 0 ? 3 : 2;
    });
  }
  return defaultAccents(count);
}

function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    a: 3,
    b: 2,
    bpm: 96,
    bpmRef: 'A',
    accentsA: defaultAccents(3),
    accentsB: defaultAccents(2),
    muteA: false,
    muteB: false,
    soundA: 'woodblock',
    soundB: 'clave',
    volA: 85,
    volB: 85,
    showChords: true,
    visualFlash: true,
    rampStep: 0,
    rampCycles: 4,
    mutePattern: '0:0',
    presets: []
  };
}

function sanitizePreset(item) {
  if (!item || typeof item !== 'object') return null;
  const a = clampInt(item.a, 1, 16, 3);
  const b = clampInt(item.b, 1, 16, 2);
  const bpm = clampInt(item.bpm, 20, 300, 96);
  const name = typeof item.name === 'string' ? item.name.trim().slice(0, 40) : '';
  if (!name) return null;
  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 48) : ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    name,
    a,
    b,
    bpm,
    bpmRef: BPM_REFS.includes(item.bpmRef) ? item.bpmRef : 'A',
    accentsA: normalizeAccents(item.accentsA, a),
    accentsB: normalizeAccents(item.accentsB, b),
    soundA: VOICES.includes(item.soundA) ? item.soundA : 'woodblock',
    soundB: VOICES.includes(item.soundB) ? item.soundB : 'clave'
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const a = clampInt(raw.a, 1, 16, base.a);
  const b = clampInt(raw.b, 1, 16, base.b);
  const validPatterns = ['0:0', '1:1', '3:1', '2:2'];
  const presets = Array.isArray(raw.presets)
    ? raw.presets.map(sanitizePreset).filter(Boolean).slice(0, 50)
    : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    a,
    b,
    bpm: clampInt(raw.bpm, 20, 300, base.bpm),
    bpmRef: BPM_REFS.includes(raw.bpmRef) ? raw.bpmRef : base.bpmRef,
    accentsA: normalizeAccents(raw.accentsA, a),
    accentsB: normalizeAccents(raw.accentsB, b),
    muteA: Boolean(raw.muteA),
    muteB: Boolean(raw.muteB),
    soundA: VOICES.includes(raw.soundA) ? raw.soundA : base.soundA,
    soundB: VOICES.includes(raw.soundB) ? raw.soundB : base.soundB,
    volA: clampInt(raw.volA, 0, 100, base.volA),
    volB: clampInt(raw.volB, 0, 100, base.volB),
    showChords: typeof raw.showChords === 'boolean' ? raw.showChords : base.showChords,
    visualFlash: typeof raw.visualFlash === 'boolean' ? raw.visualFlash : base.visualFlash,
    rampStep: [0, 2, 4, 5].includes(Number(raw.rampStep)) ? Number(raw.rampStep) : 0,
    rampCycles: clampInt(raw.rampCycles, 1, 32, 4),
    mutePattern: validPatterns.includes(raw.mutePattern) ? raw.mutePattern : '0:0',
    presets
  };
}

function loadState() {
  let state = defaultState();
  const saved = safeStorageGet(STORE_STATE);
  if (saved) {
    try {
      state = sanitizeState(JSON.parse(saved));
    } catch {
      state = defaultState();
    }
  }
  // Apply optional shareable URL parameters cleanly without leaking anything private.
  try {
    const params = new URLSearchParams(location.search);
    if (params.has('a')) state.a = clampInt(params.get('a'), 1, 16, state.a);
    if (params.has('b')) state.b = clampInt(params.get('b'), 1, 16, state.b);
    if (params.has('bpm')) state.bpm = clampInt(params.get('bpm'), 20, 300, state.bpm);
    if (params.has('ref') && BPM_REFS.includes(params.get('ref'))) state.bpmRef = params.get('ref');
    if (params.has('a') || params.has('aa')) state.accentsA = normalizeAccents(params.get('aa'), state.a);
    if (params.has('b') || params.has('ba')) state.accentsB = normalizeAccents(params.get('ba'), state.b);
    if (params.has('sa') && VOICES.includes(params.get('sa'))) state.soundA = params.get('sa');
    if (params.has('sb') && VOICES.includes(params.get('sb'))) state.soundB = params.get('sb');
  } catch { /* ignore malformed URL */ }
  return state;
}

function persistState() {
  try {
    safeStorageSet(STORE_STATE, JSON.stringify(state));
  } catch { /* ignore */ }
}

// Language setup
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
const storedLang = safeStorageGet(STORE_LANG);
if (!choice && storedLang) choice = matchLanguage(storedLang);

const languageSelect = el('language');
const helpDialog = el('helpDialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');
let toastTimer = 0;
let pendingUndo = null;

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t(key, vars) {
  const dict = messages[currentLang()] || messages.en;
  let str = dict[key] ?? messages.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll('{' + k + '}', String(v));
    }
  }
  return str;
}

function showToast(message, options = {}) {
  const { durationMs = 1900, undoLabel, onUndo } = options;
  clearTimeout(toastTimer);
  pendingUndo = typeof onUndo === 'function' ? onUndo : null;
  toastText.textContent = String(message ?? '');
  if (pendingUndo) {
    toastUndo.textContent = undoLabel || t('undo');
    toastUndo.hidden = false;
    toast.classList.add('interactive');
  } else {
    toastUndo.hidden = true;
    toast.classList.remove('interactive');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, pendingUndo ? Math.max(durationMs, 3800) : durationMs);
}

function hideToast() {
  clearTimeout(toastTimer);
  pendingUndo = null;
  toast.classList.remove('show', 'interactive');
  toastUndo.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

toastUndo.onclick = () => {
  const fn = pendingUndo;
  hideToast();
  if (fn) fn();
};

// App state & runtime engine state
let state = loadState();
let isPlaying = false;
let schedulerTimer = 0;
let rafId = 0;
let cycleIndex = 1;
let cycleStartTime = 0;
let cycleDuration = 0;
let nextEventA = 0;
let nextEventB = 0;
let scheduledIndexA = 0;
let scheduledIndexB = 0;
let visualQueue = [];
let tapTimes = [];
let downbeatTimer = 0;
let nodeHitTimers = new Map();

const SCHEDULE_AHEAD = 0.12;
const LOOKAHEAD_MS = 25;
const OUTER_R = 136;
const INNER_R = 96;
const CX = 180;
const CY = 180;

function gcd(x, y) {
  let a = Math.abs(x), b = Math.abs(y);
  while (b !== 0) {
    const tmp = b;
    b = a % b;
    a = tmp;
  }
  return a || 1;
}

function computeCycleDuration(bpm, a, b, bpmRef) {
  if (bpmRef === 'B') return (60 / bpm) * b;
  if (bpmRef === 'cycle') return 60 / bpm;
  return (60 / bpm) * a;
}

function isCycleMuted(cycleNum) {
  if (!state.mutePattern || state.mutePattern === '0:0') return false;
  const parts = state.mutePattern.split(':');
  const playN = Number(parts[0]);
  const muteN = Number(parts[1]);
  if (!playN || !muteN) return false;
  const mod = (cycleNum - 1) % (playN + muteN);
  return mod >= playN;
}

function isCoincident(track, idx, a, b) {
  const g = gcd(a, b);
  if (track === 'A') return (idx * g) % a === 0;
  return (idx * g) % b === 0;
}

// Rendering: SVG Disc & Step Accent Strips
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function pointOnRing(index, total, radius) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return {
    x: CX + Math.cos(angle) * radius,
    y: CY + Math.sin(angle) * radius
  };
}

function drawStaticDisc() {
  const g = el('discStatic');
  g.textContent = '';

  // Outer & inner base tracks
  g.appendChild(svgEl('circle', {
    cx: CX, cy: CY, r: OUTER_R,
    fill: 'none', stroke: '#dfd9cb', 'stroke-width': 2
  }));
  g.appendChild(svgEl('circle', {
    cx: CX, cy: CY, r: INNER_R,
    fill: 'none', stroke: '#e6dfd4', 'stroke-width': 2
  }));
  // Subtle 12 o'clock downbeat axis marker
  g.appendChild(svgEl('line', {
    x1: CX, y1: CY - OUTER_R - 22, x2: CX, y2: CY - INNER_R + 18,
    stroke: '#a67a2266', 'stroke-width': 2, 'stroke-linecap': 'round',
    'stroke-dasharray': '3 4'
  }));
}

function buildPolygonPath(count, radius) {
  if (count < 2) return '';
  const pts = [];
  for (let i = 0; i < count; i++) {
    const p = pointOnRing(i, count, radius);
    pts.push(p.x.toFixed(2) + ',' + p.y.toFixed(2));
  }
  return pts.join(' ');
}

function renderDisc() {
  const chords = el('discChords');
  const nodesA = el('discNodesA');
  const nodesB = el('discNodesB');
  chords.textContent = '';
  nodesA.textContent = '';
  nodesB.textContent = '';

  if (state.showChords) {
    if (state.a === 2) {
      const p1 = pointOnRing(0, 2, OUTER_R);
      const p2 = pointOnRing(1, 2, OUTER_R);
      chords.appendChild(svgEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: '#2d5a4c38', 'stroke-width': 1.6
      }));
    } else if (state.a >= 3) {
      chords.appendChild(svgEl('polygon', {
        points: buildPolygonPath(state.a, OUTER_R),
        fill: '#2d5a4c0a', stroke: '#2d5a4c42', 'stroke-width': 1.5, 'stroke-linejoin': 'round'
      }));
    }

    if (state.b === 2) {
      const p1 = pointOnRing(0, 2, INNER_R);
      const p2 = pointOnRing(1, 2, INNER_R);
      chords.appendChild(svgEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: '#b8563645', 'stroke-width': 1.5
      }));
    } else if (state.b >= 3) {
      chords.appendChild(svgEl('polygon', {
        points: buildPolygonPath(state.b, INNER_R),
        fill: '#b856360a', stroke: '#b8563645', 'stroke-width': 1.4, 'stroke-linejoin': 'round'
      }));
    }
  }

  const renderTrackNodes = (container, track, count, accents, radius, color) => {
    for (let i = 0; i < count; i++) {
      const level = accents[i] ?? 2;
      const p = pointOnRing(i, count, radius);
      const nodeR = level === 3 ? 11.5 : level === 2 ? 8.5 : level === 1 ? 6 : 7;
      const group = svgEl('g', {
        class: 'disc-node',
        'data-track': track,
        'data-index': i,
        id: 'node-' + track + '-' + i,
        role: 'button',
        tabindex: '0',
        'aria-label': t('beatAria', { track, beat: i + 1, level: t('level' + level) })
      });

      // Large invisible hit target so touching on phones is effortless
      group.appendChild(svgEl('circle', {
        cx: p.x, cy: p.y, r: count > 10 ? 15 : 19, fill: 'transparent'
      }));

      // Coincident marker ring for beat 1 (or gcd alignments)
      if (isCoincident(track, i, state.a, state.b) && level > 0 && count > 1) {
        group.appendChild(svgEl('circle', {
          cx: p.x, cy: p.y, r: nodeR + 4,
          fill: 'none', stroke: '#a67a2280', 'stroke-width': 1.6
        }));
      }

      const circleAttrs = {
        cx: p.x, cy: p.y, r: nodeR,
        class: 'dot-core',
        fill: level === 0 ? '#f5f3ec' : level === 1 ? '#fffef9' : color,
        stroke: level === 0 ? '#9ea39d' : color,
        'stroke-width': level === 0 ? 1.8 : level === 1 ? 2.4 : level === 3 ? 2.2 : 0
      };
      if (level === 0) circleAttrs['stroke-dasharray'] = '3 2.5';
      if (level === 1) circleAttrs.opacity = '0.88';
      group.appendChild(svgEl('circle', circleAttrs));

      // Beat number for strong downbeat or concise visual clarity
      if (i === 0 && level >= 2) {
        group.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: 3.1, fill: '#fffef9' }));
      }

      group.addEventListener('click', () => cycleAccent(track, i));
      group.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          cycleAccent(track, i);
        }
      });
      container.appendChild(group);
    }
  };

  renderTrackNodes(nodesB, 'B', state.b, state.accentsB, INNER_R, '#b85636');
  renderTrackNodes(nodesA, 'A', state.a, state.accentsA, OUTER_R, '#2d5a4c');

  el('disc').setAttribute('aria-label', t('discAria', { a: state.a, b: state.b }));
}

function renderSteps() {
  const buildStrip = (container, track, accents) => {
    container.textContent = '';
    accents.forEach((level, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'beat-pill';
      btn.id = 'pill-' + track + '-' + idx;
      btn.dataset.level = String(level);
      btn.setAttribute('aria-label', t('beatAria', { track, beat: idx + 1, level: t('level' + level) }));
      const bar = document.createElement('span');
      bar.className = 'beat-bar';
      const num = document.createElement('span');
      num.textContent = String(idx + 1);
      btn.appendChild(bar);
      btn.appendChild(num);
      btn.addEventListener('click', () => cycleAccent(track, idx));
      container.appendChild(btn);
    });
  };
  buildStrip(el('stepsA'), 'A', state.accentsA);
  buildStrip(el('stepsB'), 'B', state.accentsB);
}

function renderReadouts() {
  el('ratioReadout').textContent = state.a + ' : ' + state.b;
  el('countA').textContent = String(state.a);
  el('countB').textContent = String(state.b);
  el('bpmValue').textContent = String(state.bpm);
  el('bpmSlider').value = String(state.bpm);
  el('cycleCount').textContent = String(cycleIndex);

  const sub = el('bpmSubInfo');
  const secPerCycle = computeCycleDuration(state.bpm, state.a, state.b, state.bpmRef);
  if (state.bpmRef === 'A') {
    const bBpm = (state.b * 60) / secPerCycle;
    sub.textContent = t('bpmSubFmt', { track: 'B', bpm: bBpm.toFixed(1) });
  } else if (state.bpmRef === 'B') {
    const aBpm = (state.a * 60) / secPerCycle;
    sub.textContent = t('bpmSubFmt', { track: 'A', bpm: aBpm.toFixed(1) });
  } else {
    sub.textContent = t('bpmCycleFmt', { bpm: state.bpm });
  }

  // Highlight matching quick preset chip
  const curKey = state.a + ':' + state.b;
  document.querySelectorAll('.preset-row [data-preset]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === curKey);
  });

  // Mute toggles
  const muteA = el('muteA');
  const muteB = el('muteB');
  muteA.setAttribute('aria-pressed', String(state.muteA));
  muteA.setAttribute('aria-label', state.muteA ? t('unmuteAriaA') : t('muteAriaA'));
  muteB.setAttribute('aria-pressed', String(state.muteB));
  muteB.setAttribute('aria-label', state.muteB ? t('unmuteAriaB') : t('muteAriaB'));

  // Mute bar badge
  el('muteCycleBadge').hidden = !(isPlaying && isCycleMuted(cycleIndex));

  // Trainer status line
  const parts = [];
  if (state.rampStep > 0) parts.push(t('trainerActiveFmt', { step: state.rampStep, cycles: state.rampCycles }));
  if (state.mutePattern !== '0:0') {
    const [p, m] = state.mutePattern.split(':');
    parts.push(t('trainerGapFmt', { play: p, mute: m }));
  }
  const ts = el('trainerStatus');
  if (parts.length) {
    ts.textContent = parts.join(' · ');
    ts.hidden = false;
  } else {
    ts.hidden = true;
  }

  // Sync dialog controls
  el('soundA').value = state.soundA;
  el('soundB').value = state.soundB;
  el('volA').value = String(state.volA);
  el('volB').value = String(state.volB);
  el('bpmRef').value = state.bpmRef;
  el('showChords').checked = state.showChords;
  el('visualFlash').checked = state.visualFlash;
  el('rampStep').value = String(state.rampStep);
  el('rampCycles').value = String(state.rampCycles);
  el('mutePattern').value = state.mutePattern;

  // Play button state
  el('playBtn').setAttribute('aria-pressed', String(isPlaying));
  el('playIcon').hidden = isPlaying;
  el('stopIcon').hidden = !isPlaying;
  el('playLabel').textContent = isPlaying ? t('stop') : t('play');
}

function renderPresetsList() {
  const list = el('presetList');
  list.textContent = '';
  if (!state.presets.length) {
    const empty = document.createElement('li');
    empty.className = 'preset-empty';
    empty.textContent = t('noSavedPresets');
    list.appendChild(empty);
    return;
  }
  for (const preset of state.presets) {
    const li = document.createElement('li');
    li.className = 'preset-item';
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'preset-load';
    const title = document.createElement('strong');
    title.textContent = preset.name;
    const meta = document.createElement('span');
    meta.dir = 'ltr';
    meta.textContent = `${preset.a}:${preset.b} · ${preset.bpm} BPM`;
    loadBtn.appendChild(title);
    loadBtn.appendChild(meta);
    loadBtn.addEventListener('click', () => {
      state.a = preset.a;
      state.b = preset.b;
      state.bpm = preset.bpm;
      state.bpmRef = preset.bpmRef;
      state.accentsA = preset.accentsA.slice();
      state.accentsB = preset.accentsB.slice();
      state.soundA = preset.soundA;
      state.soundB = preset.soundB;
      persistState();
      reanchorIfPlaying();
      renderAll();
      showToast(t('presetLoaded'));
      if (helpDialog.open) helpDialog.close();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'preset-del';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', t('deletePresetAria') + ' ' + preset.name);
    delBtn.addEventListener('click', () => {
      const idx = state.presets.findIndex(p => p.id === preset.id);
      if (idx === -1) return;
      const removed = state.presets.splice(idx, 1)[0];
      persistState();
      renderPresetsList();
      showToast(t('presetDeleted'), {
        onUndo: () => {
          state.presets.splice(Math.min(idx, state.presets.length), 0, removed);
          persistState();
          renderPresetsList();
        }
      });
    });

    li.appendChild(loadBtn);
    li.appendChild(delBtn);
    list.appendChild(li);
  }
}

function renderAll() {
  renderDisc();
  renderSteps();
  renderReadouts();
  renderPresetsList();
}

// Mutations
function cycleAccent(track, index) {
  const arr = track === 'A' ? state.accentsA : state.accentsB;
  if (index < 0 || index >= arr.length) return;
  // Strong (3) -> Normal (2) -> Soft (1) -> Mute (0) -> Strong (3)
  arr[index] = arr[index] === 0 ? 3 : arr[index] - 1;
  persistState();
  renderDisc();
  renderSteps();
  // Audible tactile preview while paused so user immediately hears the level change.
  if (!isPlaying && arr[index] > 0) {
    const ctx = PolyrhythmAudio.unlock();
    if (ctx) {
      const voice = track === 'A' ? state.soundA : state.soundB;
      const vol = (track === 'A' ? state.volA : state.volB) / 100;
      PolyrhythmAudio.trigger(track, voice, arr[index], vol, ctx.currentTime + 0.01, index === 0);
    }
  }
}

function setRatio(newA, newB) {
  const a = clampInt(newA, 1, 16, state.a);
  const b = clampInt(newB, 1, 16, state.b);
  if (a === state.a && b === state.b) return;
  state.a = a;
  state.b = b;
  state.accentsA = normalizeAccents(state.accentsA, a);
  state.accentsB = normalizeAccents(state.accentsB, b);
  persistState();
  reanchorIfPlaying();
  renderDisc();
  renderSteps();
  renderReadouts();
}

function setBpm(newBpm) {
  const bpm = clampInt(newBpm, 20, 300, state.bpm);
  if (bpm === state.bpm) return;
  state.bpm = bpm;
  persistState();
  reanchorIfPlaying();
  renderReadouts();
}

function reanchorIfPlaying() {
  if (!isPlaying) return;
  const now = PolyrhythmAudio.currentTime();
  const prevDur = Math.max(0.05, cycleDuration);
  const phase = Math.max(0, Math.min(0.9999, (now - cycleStartTime) / prevDur));
  cycleDuration = computeCycleDuration(state.bpm, state.a, state.b, state.bpmRef);
  cycleStartTime = now - phase * cycleDuration;
  scheduledIndexA = Math.min(state.a, Math.floor(phase * state.a) + 1);
  scheduledIndexB = Math.min(state.b, Math.floor(phase * state.b) + 1);
  nextEventA = cycleStartTime + (scheduledIndexA / state.a) * cycleDuration;
  nextEventB = cycleStartTime + (scheduledIndexB / state.b) * cycleDuration;
}

// Lookahead Web Audio Scheduler + rAF visual sync
function advanceCycle() {
  cycleStartTime += cycleDuration;
  cycleIndex += 1;
  if (state.rampStep > 0 && (cycleIndex - 1) % state.rampCycles === 0 && state.bpm < 300) {
    state.bpm = Math.min(300, state.bpm + state.rampStep);
    persistState();
    cycleDuration = computeCycleDuration(state.bpm, state.a, state.b, state.bpmRef);
    el('bpmValue').textContent = String(state.bpm);
    el('bpmSlider').value = String(state.bpm);
  } else {
    cycleDuration = computeCycleDuration(state.bpm, state.a, state.b, state.bpmRef);
  }
  scheduledIndexA = 0;
  scheduledIndexB = 0;
  nextEventA = cycleStartTime;
  nextEventB = cycleStartTime;
}

function scheduler() {
  if (!isPlaying) return;
  const now = PolyrhythmAudio.currentTime();
  const horizon = now + SCHEDULE_AHEAD;
  let guard = 0;

  while (guard < 64 && Math.min(nextEventA, nextEventB) <= horizon) {
    guard++;
    const mutedBar = isCycleMuted(cycleIndex);
    if (nextEventA <= nextEventB) {
      if (scheduledIndexA < state.a) {
        const level = state.accentsA[scheduledIndexA] ?? 2;
        if (!mutedBar && !state.muteA && level > 0) {
          PolyrhythmAudio.trigger(
            'A', state.soundA, level, state.volA / 100, nextEventA,
            isCoincident('A', scheduledIndexA, state.a, state.b)
          );
        }
        visualQueue.push({
          track: 'A', idx: scheduledIndexA, level, time: nextEventA,
          cycle: cycleIndex, mutedBar, isDownbeat: scheduledIndexA === 0
        });
        scheduledIndexA++;
        nextEventA = cycleStartTime + (scheduledIndexA / state.a) * cycleDuration;
      }
    } else {
      if (scheduledIndexB < state.b) {
        const level = state.accentsB[scheduledIndexB] ?? 2;
        if (!mutedBar && !state.muteB && level > 0) {
          PolyrhythmAudio.trigger(
            'B', state.soundB, level, state.volB / 100, nextEventB,
            isCoincident('B', scheduledIndexB, state.a, state.b)
          );
        }
        visualQueue.push({
          track: 'B', idx: scheduledIndexB, level, time: nextEventB,
          cycle: cycleIndex, mutedBar, isDownbeat: false
        });
        scheduledIndexB++;
        nextEventB = cycleStartTime + (scheduledIndexB / state.b) * cycleDuration;
      }
    }

    if (scheduledIndexA >= state.a && scheduledIndexB >= state.b) {
      advanceCycle();
    }
  }

  schedulerTimer = setTimeout(scheduler, LOOKAHEAD_MS);
}

function pulseVisualNode(track, idx, level, isDownbeat, mutedBar) {
  const pill = el('pill-' + track + '-' + idx);
  const node = el('node-' + track + '-' + idx);
  const key = track + '-' + idx;
  clearTimeout(nodeHitTimers.get(key));

  if (pill) pill.classList.add('is-now');
  if (node) {
    const core = node.querySelector('.dot-core');
    if (core) {
      const baseR = level === 3 ? 11.5 : level === 2 ? 8.5 : level === 1 ? 6 : 7;
      core.setAttribute('r', String(baseR + (level > 0 && !mutedBar ? 4.2 : 1.5)));
    }
  }

  if (isDownbeat && state.visualFlash && !mutedBar) {
    const wrap = document.querySelector('.disc-wrap');
    if (wrap) {
      wrap.classList.add('pulse-downbeat');
      clearTimeout(downbeatTimer);
      downbeatTimer = setTimeout(() => wrap.classList.remove('pulse-downbeat'), 130);
    }
  }

  nodeHitTimers.set(key, setTimeout(() => {
    if (pill) pill.classList.remove('is-now');
    if (node) {
      const core = node.querySelector('.dot-core');
      if (core) {
        const baseR = level === 3 ? 11.5 : level === 2 ? 8.5 : level === 1 ? 6 : 7;
        core.setAttribute('r', String(baseR));
      }
    }
  }, 115));
}

function visualLoop() {
  if (!isPlaying) return;
  const now = PolyrhythmAudio.currentTime();
  const phase = cycleDuration > 0 ? (((now - cycleStartTime) / cycleDuration) % 1 + 1) % 1 : 0;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sweep = el('discSweep');
  if (sweep && !reduced) {
    sweep.setAttribute('transform', 'rotate(' + (phase * 360).toFixed(2) + ' 180 180)');
  }

  while (visualQueue.length && visualQueue[0].time <= now + 0.015) {
    const ev = visualQueue.shift();
    el('cycleCount').textContent = String(ev.cycle);
    el('muteCycleBadge').hidden = !ev.mutedBar;
    pulseVisualNode(ev.track, ev.idx, ev.level, ev.isDownbeat, ev.mutedBar);
  }

  rafId = requestAnimationFrame(visualLoop);
}

function startPlayback() {
  const ctx = PolyrhythmAudio.unlock();
  if (!ctx) {
    showToast(t('audioUnavailable'));
    return;
  }
  isPlaying = true;
  cycleIndex = 1;
  cycleDuration = computeCycleDuration(state.bpm, state.a, state.b, state.bpmRef);
  cycleStartTime = ctx.currentTime + 0.05;
  scheduledIndexA = 0;
  scheduledIndexB = 0;
  nextEventA = cycleStartTime;
  nextEventB = cycleStartTime;
  visualQueue = [];
  renderReadouts();
  scheduler();
  if (document.visibilityState === 'visible') {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(visualLoop);
  }
}

function stopPlayback() {
  isPlaying = false;
  clearTimeout(schedulerTimer);
  cancelAnimationFrame(rafId);
  clearTimeout(downbeatTimer);
  for (const timer of nodeHitTimers.values()) clearTimeout(timer);
  nodeHitTimers.clear();
  visualQueue = [];
  document.querySelectorAll('.beat-pill.is-now').forEach(p => p.classList.remove('is-now'));
  document.querySelector('.disc-wrap')?.classList.remove('pulse-downbeat');
  el('discSweep')?.setAttribute('transform', 'rotate(0 180 180)');
  el('muteCycleBadge').hidden = true;
  PolyrhythmAudio.suspend();
  renderReadouts();
}

function togglePlayback() {
  if (isPlaying) stopPlayback();
  else startPlayback();
}

// Tap Tempo
function handleTap() {
  const now = performance.now();
  if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2500) {
    tapTimes = [];
  }
  tapTimes.push(now);
  if (tapTimes.length > 6) tapTimes.shift();
  if (tapTimes.length >= 2) {
    let sum = 0;
    for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
    const avgMs = sum / (tapTimes.length - 1);
    if (avgMs > 0) setBpm(Math.round(60000 / avgMs));
  }
}

// Share setup (R053: lives inside Help dialog top to protect clean main screen)
async function shareSetup() {
  const aa = state.accentsA.join('');
  const ba = state.accentsB.join('');
  const params = new URLSearchParams({
    a: String(state.a),
    b: String(state.b),
    bpm: String(state.bpm),
    ref: state.bpmRef,
    aa,
    ba,
    sa: state.soundA,
    sb: state.soundB
  });
  const shareUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/polyrhythm-lab/?' + params.toString()
    : location.origin + location.pathname + '?' + params.toString();
  const summary = `${t('appName')} — ${state.a}:${state.b} @ ${state.bpm} BPM (${state.bpmRef})\n${shareUrl}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: t('appName'), text: summary, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(summary);
      showToast(t('copiedSetup'));
      return;
    }
  } catch { /* fallback below */ }

  const ta = document.createElement('textarea');
  ta.value = summary;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  showToast(ok ? t('copiedSetup') : t('copyFailed'));
}

// Backup Export / Import (JSON)
function exportBackup() {
  const payload = {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = APP_ID + '-backup.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t('backupExported'));
}

function importBackupFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      const candidate = parsed && parsed.state ? parsed.state : parsed;
      if (!candidate || typeof candidate !== 'object') throw Error('Invalid');
      state = sanitizeState(candidate);
      persistState();
      reanchorIfPlaying();
      renderAll();
      showToast(t('backupImported', { count: state.presets.length }));
    } catch {
      showToast(t('backupInvalid'));
    }
  };
  reader.readAsText(file);
}

// Language translation
languageSelect.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  languageSelect.add(new Option(text.name, code));
}

function translate() {
  const code = currentLang();
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  languageSelect.options[0].textContent = t('auto');
  languageSelect.value = choice || 'auto';
  el('appTitle').textContent = t('appName');
  document.title = t('appName');
  el('version').textContent = RELEASE + ' · Beta';

  for (const node of document.querySelectorAll('[data-text]')) {
    node.textContent = t(node.dataset.text);
  }
  for (const node of document.querySelectorAll('[data-placeholder]')) {
    node.setAttribute('placeholder', t(node.dataset.placeholder));
  }

  el('language').setAttribute('aria-label', t('language'));
  el('help').setAttribute('aria-label', t('help'));
  el('close').setAttribute('aria-label', t('close'));
  el('presetsToggle').setAttribute('aria-label', t('presetsAria'));
  el('swapBtn').setAttribute('aria-label', t('swapAria'));
  el('decA').setAttribute('aria-label', t('decAriaA'));
  el('incA').setAttribute('aria-label', t('incAriaA'));
  el('decB').setAttribute('aria-label', t('decAriaB'));
  el('incB').setAttribute('aria-label', t('incAriaB'));
  el('bpmDec').setAttribute('aria-label', t('decBpmAria'));
  el('bpmInc').setAttribute('aria-label', t('incBpmAria'));
  el('bpmSlider').setAttribute('aria-label', t('bpmSliderAria'));

  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: APP_ID, v: RELEASE, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAll();
}

languageSelect.onchange = () => {
  choice = matchLanguage(languageSelect.value);
  if (choice) safeStorageSet(STORE_LANG, choice);
  else safeStorageRemove(STORE_LANG);
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

// Wire controls
el('help').onclick = () => helpDialog.showModal();
el('presetsToggle').onclick = () => {
  helpDialog.showModal();
  el('savedPresetsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
};
el('fatalReset').onclick = () => {
  stopPlayback();
  safeStorageRemove(STORE_STATE);
  safeStorageRemove(STORE_LANG);
  state = defaultState();
  choice = null;
  cycleIndex = 1;
  const banner = el('fatalBanner');
  if (banner) banner.hidden = true;
  translate();
  showToast(t('accentsReset'));
};

document.querySelectorAll('.preset-row [data-preset]').forEach(btn => {
  btn.addEventListener('click', () => {
    const [a, b] = btn.dataset.preset.split(':').map(Number);
    state.a = a;
    state.b = b;
    state.accentsA = defaultAccents(a);
    state.accentsB = defaultAccents(b);
    persistState();
    reanchorIfPlaying();
    renderAll();
  });
});

el('swapBtn').onclick = () => {
  const prevA = state.a;
  const prevAccA = state.accentsA;
  state.a = state.b;
  state.b = prevA;
  state.accentsA = state.accentsB;
  state.accentsB = prevAccA;
  persistState();
  reanchorIfPlaying();
  renderAll();
};

el('decA').onclick = () => setRatio(state.a - 1, state.b);
el('incA').onclick = () => setRatio(state.a + 1, state.b);
el('decB').onclick = () => setRatio(state.a, state.b - 1);
el('incB').onclick = () => setRatio(state.a, state.b + 1);

el('muteA').onclick = () => {
  state.muteA = !state.muteA;
  persistState();
  renderReadouts();
};
el('muteB').onclick = () => {
  state.muteB = !state.muteB;
  persistState();
  renderReadouts();
};

el('bpmDec').onclick = () => setBpm(state.bpm - 1);
el('bpmInc').onclick = () => setBpm(state.bpm + 1);
el('bpmSlider').oninput = ev => setBpm(ev.target.value);
el('tapBtn').onclick = handleTap;
el('playBtn').onclick = togglePlayback;

el('resetAccentsBtn').onclick = () => {
  const prevA = state.accentsA.slice();
  const prevB = state.accentsB.slice();
  state.accentsA = defaultAccents(state.a);
  state.accentsB = defaultAccents(state.b);
  persistState();
  renderDisc();
  renderSteps();
  showToast(t('accentsReset'), {
    onUndo: () => {
      state.accentsA = prevA;
      state.accentsB = prevB;
      persistState();
      renderDisc();
      renderSteps();
    }
  });
};

el('shareBtn').onclick = shareSetup;

el('savePresetBtn').onclick = () => {
  const input = el('presetNameInput');
  const rawName = input.value.trim() || `${state.a}:${state.b} @ ${state.bpm} BPM`;
  const preset = sanitizePreset({
    name: rawName,
    a: state.a,
    b: state.b,
    bpm: state.bpm,
    bpmRef: state.bpmRef,
    accentsA: state.accentsA.slice(),
    accentsB: state.accentsB.slice(),
    soundA: state.soundA,
    soundB: state.soundB
  });
  if (!preset) return;
  state.presets.unshift(preset);
  if (state.presets.length > 50) state.presets.length = 50;
  input.value = '';
  persistState();
  renderPresetsList();
  showToast(t('presetSaved'));
};

el('exportJsonBtn').onclick = exportBackup;
el('importJsonBtn').onclick = () => el('importJsonInput').click();
el('importJsonInput').onchange = ev => {
  const file = ev.target.files?.[0];
  importBackupFile(file);
  ev.target.value = '';
};

el('soundA').onchange = ev => {
  state.soundA = VOICES.includes(ev.target.value) ? ev.target.value : 'woodblock';
  persistState();
};
el('soundB').onchange = ev => {
  state.soundB = VOICES.includes(ev.target.value) ? ev.target.value : 'clave';
  persistState();
};
el('volA').oninput = ev => {
  state.volA = clampInt(ev.target.value, 0, 100, 85);
  persistState();
};
el('volB').oninput = ev => {
  state.volB = clampInt(ev.target.value, 0, 100, 85);
  persistState();
};
el('bpmRef').onchange = ev => {
  state.bpmRef = BPM_REFS.includes(ev.target.value) ? ev.target.value : 'A';
  persistState();
  reanchorIfPlaying();
  renderReadouts();
};
el('showChords').onchange = ev => {
  state.showChords = Boolean(ev.target.checked);
  persistState();
  renderDisc();
};
el('visualFlash').onchange = ev => {
  state.visualFlash = Boolean(ev.target.checked);
  persistState();
};
el('testSoundBtn').onclick = () => {
  PolyrhythmAudio.preview(state.soundA, state.volA / 100, state.soundB, state.volB / 100);
};
el('rampStep').onchange = ev => {
  state.rampStep = Number(ev.target.value) || 0;
  persistState();
  renderReadouts();
};
el('rampCycles').onchange = ev => {
  state.rampCycles = clampInt(ev.target.value, 1, 32, 4);
  ev.target.value = String(state.rampCycles);
  persistState();
  renderReadouts();
};
el('mutePattern').onchange = ev => {
  state.mutePattern = ev.target.value;
  persistState();
  renderReadouts();
};

// Keyboard shortcuts
document.addEventListener('keydown', ev => {
  const tag = (ev.target?.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
  if (typing) return;
  if (ev.key === '?' && !ev.ctrlKey && !ev.metaKey && !helpDialog.open) {
    ev.preventDefault();
    helpDialog.showModal();
    return;
  }
  if (helpDialog.open) return;
  if (ev.code === 'Space' && tag !== 'button') {
    ev.preventDefault();
    togglePlayback();
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    setBpm(state.bpm + (ev.shiftKey ? 5 : 1));
  } else if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    setBpm(state.bpm - (ev.shiftKey ? 5 : 1));
  }
});

// Lifecycle cleanup for iOS Safari / tab switches
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    cancelAnimationFrame(rafId);
  } else if (isPlaying) {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(visualLoop);
  }
});

window.addEventListener('pagehide', () => {
  stopPlayback();
  PolyrhythmAudio.close();
});

// Initial paint
drawStaticDisc();
translate();
