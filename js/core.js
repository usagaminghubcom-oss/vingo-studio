'use strict';

/* ============================================================
   VINGO — Ultimate Creator Studio (phone browser edition)
   All editing happens locally on the phone. Nothing is uploaded.
   ============================================================ */

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function sleep(ms) { return new Promise((res) => setTimeout(res, ms)); }

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 1900);
}

function hexToRgb(hex) {
  let h = String(hex || '#00ff00').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function loadSettings() {
  const def = { quality: '720', fps: 30, photoFormat: 'png' };
  try {
    const raw = localStorage.getItem('vingo-settings');
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') Object.assign(def, s);
    }
  } catch (e) {}
  if (!def.quality) def.quality = '720';
  if (!def.fps) def.fps = 30;
  if (!def.photoFormat) def.photoFormat = 'png';
  return def;
}

/* ============================================================
   CONSTANTS
   ============================================================ */

const FILTERS = {
  'Original': { f: '' },
  'Cinema': { f: 'contrast(1.15) saturate(1.1) brightness(1.02)', overlay: ['#ffb45a', 0.08, 'soft-light'] },
  'Vintage': { f: 'sepia(0.45) contrast(0.95) brightness(1.05)' },
  'Retro': { f: 'sepia(0.3) hue-rotate(-10deg) contrast(1.1)' },
  'Warm': { f: 'saturate(1.2) sepia(0.18)' },
  'Cool': { f: 'saturate(1.05)', overlay: ['#3d7bff', 0.18, 'soft-light'] },
  'B&W': { f: 'grayscale(1) contrast(1.12)' },
  'Sepia': { f: 'sepia(0.85)' },
  'Dream': { f: 'brightness(1.08) saturate(1.15)', overlay: ['#ff9ad5', 0.14, 'soft-light'] },
  'Nature': { f: 'saturate(1.35) contrast(1.06)' },
  'Glow': { f: 'brightness(1.12) saturate(1.1)', overlay: ['#ffffff', 0.12, 'soft-light'] }
};

const EFFECTS = [
  ['none', 'None'],
  ['vignette', 'Vignette'],
  ['scanlines', 'Scanlines'],
  ['lightleak', 'Light Leak'],
  ['matte', 'Matte'],
  ['mirror', 'Mirror']
];

const TEMPLATES = [
  { name: 'Cinematic', filter: 'Cinema', effect: 'vignette', adjust: { brightness: 100, contrast: 112, saturation: 105, warmth: 8 }, fadeIn: true, fadeOut: true, zoomStart: 1, zoomEnd: 1.08 },
  { name: 'TikTok Bold', filter: 'Warm', effect: 'none', adjust: { brightness: 106, contrast: 112, saturation: 125, warmth: 12 }, fadeIn: false, fadeOut: false, zoomStart: 1, zoomEnd: 1 },
  { name: 'Retro VHS', filter: 'Retro', effect: 'scanlines', adjust: { brightness: 100, contrast: 100, saturation: 95, warmth: 10 }, fadeIn: false, fadeOut: false, zoomStart: 1, zoomEnd: 1 },
  { name: 'Dreamy', filter: 'Dream', effect: 'lightleak', adjust: { brightness: 106, contrast: 98, saturation: 112, warmth: 0 }, fadeIn: true, fadeOut: false, zoomStart: 1, zoomEnd: 1 },
  { name: 'B&W Film', filter: 'B&W', effect: 'vignette', adjust: { brightness: 102, contrast: 110, saturation: 100, warmth: 0 }, fadeIn: true, fadeOut: true, zoomStart: 1.05, zoomEnd: 1 },
  { name: 'Clean Vlog', filter: 'Nature', effect: 'none', adjust: { brightness: 104, contrast: 104, saturation: 115, warmth: 4 }, fadeIn: false, fadeOut: false, zoomStart: 1, zoomEnd: 1 }
];

const EMOJIS = ['😂', '🔥', '❤️', '✨', '😎', '🎉', '💯', '👍', '😍', '🤩', '😭', '🙏', '💪', '👑', '🌟', '🎬', '🎵', '🎯', '⭐', '😱', '🤣', '🥳', '💥', '🚀'];

const TEXT_COLORS = ['#ffffff', '#000000', '#ffe14d', '#ff4d6d', '#ff8ad8', '#9865ff', '#59e0ff', '#6bff8e'];

const BG_COLORS = ['#000000', '#ffffff', '#9865ff', '#ff4d6d', '#59e0ff', '#ffd24d', '#6bff8e', '#2c2c44'];

const VIDEO_TOOLS = ['EDIT', 'AUDIO', 'TEXT', 'FILTERS', 'EFFECTS', 'SPEED', 'CROP', 'SPLIT', 'TRIM', 'REVERSE', 'STICKERS', 'TRANSITIONS', 'KEYFRAME', 'CHROMA KEY', 'ADJUST', 'EXPORT'];

const PHOTO_TOOLS = ['EDIT', 'CROP', 'BACKGROUND', 'COLLAGE', 'FILTERS', 'ADJUST', 'EFFECTS', 'TEXT', 'STICKERS', 'EXPORT'];

const FEATURES = [
  ['Video Editor', 'video', 'EDIT'],
  ['Photo Editor', 'photo', 'EDIT'],
  ['Music Studio', 'video', 'AUDIO'],
  ['Filters', 'video', 'FILTERS'],
  ['Effects', 'video', 'EFFECTS'],
  ['Transitions', 'video', 'TRANSITIONS'],
  ['Text Editor', 'video', 'TEXT'],
  ['Stickers', 'video', 'STICKERS'],
  ['Slow Motion', 'video', 'SPEED'],
  ['Speed Control', 'video', 'SPEED'],
  ['Chroma Key', 'video', 'CHROMA KEY'],
  ['Keyframes', 'video', 'KEYFRAME'],
  ['Audio Mixer', 'video', 'AUDIO'],
  ['Templates', 'video', 'TEMPLATES'],
  ['Collage', 'photo', 'COLLAGE'],
  ['Background', 'photo', 'BACKGROUND'],
  ['Color Grading', 'video', 'ADJUST'],
  ['Export Studio', 'video', 'EXPORT']
];

/* ============================================================
   STATE
   ============================================================ */

const state = {
  mode: null,
  tool: 'EDIT',
  settings: loadSettings(),

  video: null,
  videoURL: null,
  videoName: '',
  image: null,
  imageURL: null,
  imageName: '',
  image2: null,
  image2URL: null,
  photoBase: null,
  srcW: 0,
  srcH: 0,
  duration: 0,

  trimStart: 0,
  trimEnd: 0,
  speed: 1,
  filterId: 'Original',
  adjust: { brightness: 100, contrast: 100, saturation: 100, warmth: 0 },
  effect: 'none',
  fadeIn: false,
  fadeOut: false,
  fadeDur: 0.5,
  zoomStart: 1,
  zoomEnd: 1,
  chroma: { on: false, color: '#00ff00', tolerance: 45 },
  reverse: false,
  cropRatio: 'original',

  texts: [],
  stickers: [],
  activeOverlay: null,
  draftText: '',

  videoVolume: 1,
  musicVolume: 0.8,
  music: null,

  photo: { rotate: 0, flipH: false, flipV: false, bg: '#000000', fit: 'fill', collage: 'none' },

  playing: false,
  exporting: false,
  exportCancel: false
};

let pendingMode = 'video';
let pendingTool = 'EDIT';
let rafId = null;
let reverseTimer = null;
let resultURL = null;

/* ============================================================
   NAVIGATION
   ============================================================ */

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  const el = $(id);
  if (el) el.classList.add('active');
}

function goHome() {
  stopPlayback(true);
  state.exporting = false;
  showScreen('screen-home');
}

function requestFeature(mode, tool) {
  pendingMode = mode;
  pendingTool = tool || 'EDIT';
  if (mode === 'video') $('video-input').click();
  else $('photo-input').click();
}

/* ============================================================
   HOME + SETTINGS
   ============================================================ */

function buildHome() {
  const grid = $('features-grid');
  grid.innerHTML = '';
  FEATURES.forEach(([name, mode, tool]) => {
    const b = document.createElement('button');
    b.className = 'feature';
    b.textContent = name;
    b.addEventListener('click', () => requestFeature(mode, tool));
    grid.appendChild(b);
  });
}

function openSettings() {
  const q = $('set-quality');
  q.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.v === state.settings.quality));
  $('set-fps').querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', parseInt(c.dataset.v, 10) === state.settings.fps));
  $('set-photoformat').querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.v === state.settings.photoFormat));
  showScreen('screen-settings');
}

function bindSettings() {
  const pick = (wrapId, key, parse) => {
    $(wrapId).querySelectorAll('.chip').forEach((c) => {
      c.addEventListener('click', () => {
        const v = parse ? parse(c.dataset.v) : c.dataset.v;
        state.settings[key] = v;
        $(wrapId).querySelectorAll('.chip').forEach((x) => x.classList.toggle('active', x === c));
      });
    });
  };
  pick('set-quality', 'quality');
  pick('set-fps', 'fps', (v) => parseInt(v, 10));
  pick('set-photoformat', 'photoFormat');
  $('set-save').addEventListener('click', () => {
    try { localStorage.setItem('vingo-settings', JSON.stringify(state.settings)); } catch (e) {}
    toast('Settings saved');
    showScreen('screen-home');
  });
}

/* ============================================================
   VIDEO LOADING
   ============================================================ */

function waitEvent(el, name, ms) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      el.removeEventListener(name, finish);
      resolve();
    };
    el.addEventListener(name, finish);
    timer = setTimeout(finish, ms || 5000);
  });
}

function resolveDuration(v) {
  return new Promise((resolve) => {
    if (isFinite(v.duration) && v.duration > 0) { resolve(v.duration); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      v.removeEventListener('durationchange', onDur);
      try { v.currentTime = 0; } catch (e) {}
      resolve(isFinite(v.duration) && v.duration > 0 ? v.duration : 0);
    };
    const onDur = () => {
      if (isFinite(v.duration) && v.duration > 0) finish();
    };
    v.addEventListener('durationchange', onDur);
    try { v.currentTime = 1e7; } catch (e) {}
    setTimeout(finish, 1800);
  });
}

function cleanupVideo() {
  stopPlayback(false);
  if (reverseTimer) { clearInterval(reverseTimer); reverseTimer = null; }
  if (state.video) {
    try { state.video.pause(); state.video.remove(); } catch (e) {}
  }
  if (state.videoURL) {
    try { URL.revokeObjectURL(state.videoURL); } catch (e) {}
  }
  if (state.music && state.music.el) {
    try { state.music.el.pause(); } catch (e) {}
  }
  if (state.music && state.music.url) {
    try { URL.revokeObjectURL(state.music.url); } catch (e) {}
  }
  state.video = null;
  state.videoURL = null;
  state.music = null;
}

function resetVideoEdits() {
  state.trimStart = 0;
  state.trimEnd = state.duration || 0;
  state.speed = 1;
  state.filterId = 'Original';
  state.adjust = { brightness: 100, contrast: 100, saturation: 100, warmth: 0 };
  state.effect = 'none';
  state.fadeIn = false;
  state.fadeOut = false;
  state.fadeDur = 0.5;
  state.zoomStart = 1;
  state.zoomEnd = 1;
  state.chroma = { on: false, color: '#00ff00', tolerance: 45 };
  state.reverse = false;
  state.cropRatio = 'original';
  state.texts = [];
  state.stickers = [];
  state.activeOverlay = null;
  state.draftText = '';
  state.videoVolume = 1;
  state.musicVolume = 0.8;
  state.playing = false;
}

async function loadVideoFile(file) {
  try {
    cleanupVideo();
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.className = 'hidden-media';
    v.src = url;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    document.body.appendChild(v);

    const loaded = await new Promise((resolve, reject) => {
      let settled = false;
      const ok = () => { if (!settled) { settled = true; resolve(); } };
      const bad = () => { if (!settled) { settled = true; reject(new Error('Could not open this video')); } };
      v.onloadedmetadata = ok;
      v.onerror = bad;
      setTimeout(() => { if (!settled) { settled = true; reject(new Error('Video is taking too long to load')); } }, 20000);
    });
    void loaded;

    if (!v.videoWidth || !v.videoHeight) throw new Error('This video has no picture');
    const dur = await resolveDuration(v);

    state.video = v;
    state.videoURL = url;
    state.videoName = file.name || 'video';
    state.srcW = v.videoWidth;
    state.srcH = v.videoHeight;
    state.duration = dur > 0 ? dur : 0;
    resetVideoEdits();
    if (!state.duration) state.duration = 30;
    state.trimStart = 0;
    state.trimEnd = state.duration;
    try { v.currentTime = 0; } catch (e) {}

    openVideoEditor(pendingTool || 'EDIT');
  } catch (err) {
    toast(err && err.message ? err.message : 'Could not open this video');
  }
}

/* ============================================================
   PHOTO LOADING
   ============================================================ */

function cleanupPhoto() {
  if (state.imageURL) { try { URL.revokeObjectURL(state.imageURL); } catch (e) {} }
  if (state.image2URL) { try { URL.revokeObjectURL(state.image2URL); } catch (e) {} }
  state.image = null;
  state.imageURL = null;
  state.image2 = null;
  state.image2URL = null;
  state.photoBase = null;
}

function resetPhotoEdits() {
  state.filterId = 'Original';
  state.adjust = { brightness: 100, contrast: 100, saturation: 100, warmth: 0 };
  state.effect = 'none';
  state.zoomStart = 1;
  state.zoomEnd = 1;
  state.cropRatio = 'original';
  state.texts = [];
  state.stickers = [];
  state.activeOverlay = null;
  state.draftText = '';
  state.photo = { rotate: 0, flipH: false, flipV: false, bg: '#000000', fit: 'fill', collage: 'none' };
}

async function loadPhotoFile(file) {
  try {
    cleanupPhoto();
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await new Promise((resolve, reject) => {
      let settled = false;
      img.onload = () => { if (!settled) { settled = true; resolve(); } };
      img.onerror = () => { if (!settled) { settled = true; reject(new Error('Could not open this photo')); } };
      setTimeout(() => { if (!settled) { settled = true; reject(new Error('Photo is taking too long to load')); } }, 20000);
    });
    state.image = img;
    state.imageURL = url;
    state.imageName = file.name || 'photo';
    resetPhotoEdits();
    rebuildPhotoBase();
    state.srcW = state.photoBase.width;
    state.srcH = state.photoBase.height;
    openPhotoEditor(pendingTool || 'EDIT');
  } catch (err) {
    toast(err && err.message ? err.message : 'Could not open this photo');
  }
}

function rebuildPhotoBase() {
  if (!state.image) return;
  const img = state.image;
  const p = state.photo;
  const rot = ((p.rotate % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const cw = swap ? ih : iw;
  const ch = swap ? iw : ih;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const x = c.getContext('2d');
  x.translate(cw / 2, ch / 2);
  x.rotate(rot * Math.PI / 180);
  x.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);
  x.drawImage(img, -iw / 2, -ih / 2);
  state.photoBase = c;
}

/* ============================================================
   CANVAS MATH + RENDERING
   ============================================================ */

function mediaWidth() {
  if (state.mode === 'photo' && state.photoBase) return state.photoBase.width;
  return state.srcW;
}
function mediaHeight() {
  if (state.mode === 'photo' && state.photoBase) return state.photoBase.height;
  return state.srcH;
}

function getAspect() {
  const map = { '1:1': 1, '4:5': 0.8, '9:16': 9 / 16, '16:9': 16 / 9 };
  if (state.cropRatio !== 'original' && map[state.cropRatio]) return map[state.cropRatio];
  const w = mediaWidth();
  const h = mediaHeight();
  if (!w || !h) return 9 / 16;
  return w / h;
}

function outputSize(quality) {
  const A = getAspect();
  const long = quality === '1080' ? 1920 : 1280;
  let w, h;
  if (A <= 1) {
    h = long;
    w = Math.round(long * A);
  } else {
    w = long;
    h = Math.round(long / A);
  }
  w = Math.max(2, w - (w % 2));
  h = Math.max(2, h - (h % 2));
  return { w, h };
}

function computeCropRect(srcW, srcH, aspect) {
  let cw, ch;
  if (srcW / srcH > aspect) {
    ch = srcH;
    cw = srcH * aspect;
  } else {
    cw = srcW;
    ch = srcW / aspect;
  }
  return { sx: (srcW - cw) / 2, sy: (srcH - ch) / 2, sw: cw, sh: ch };
}

function filterString() {
  const p = FILTERS[state.filterId] || FILTERS.Original;
  const a = state.adjust;
  const parts = [];
  if (p.f) parts.push(p.f);
  parts.push('brightness(' + (a.brightness / 100) + ')');
  parts.push('contrast(' + (a.contrast / 100) + ')');
  parts.push('saturate(' + (a.saturation / 100) + ')');
  if (a.warmth > 0) parts.push('sepia(' + (a.warmth / 100 * 0.4).toFixed(3) + ')');
  return parts.join(' ');
}

function drawCover(ctx, img, dx, dy, dw, dh) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const ir = iw / ih;
  const dr = dw / dh;
  let sx, sy, sw, sh;
  if (ir > dr) {
    sh = ih;
    sw = ih * dr;
    sx = (iw - sw) / 2;
    sy = 0;
  } else {
    sw = iw;
    sh = iw / dr;
    sx = 0;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function applyChroma(ctx, W, H) {
  const key = hexToRgb(state.chroma.color);
  const tol = state.chroma.tolerance * 2.8;
  const tol2 = tol * tol;
  let img;
  try {
    img = ctx.getImageData(0, 0, W, H);
  } catch (e) {
    return;
  }
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const dr = d[i] - key.r;
    const dg = d[i + 1] - key.g;
    const db = d[i + 2] - key.b;
    if (dr * dr + dg * dg + db * db < tol2) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function applyEffect(ctx, W, H) {
  const e = state.effect;
  if (!e || e === 'none' || e === 'mirror') return;
  ctx.save();
  if (e === 'vignette') {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (e === 'scanlines') {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#000';
    const step = Math.max(3, Math.round(H / 180));
    for (let y = 0; y < H; y += step * 2) ctx.fillRect(0, y, W, step);
  } else if (e === 'lightleak') {
    let g = ctx.createLinearGradient(0, 0, W * 0.7, H * 0.7);
    g.addColorStop(0, 'rgba(255,120,40,0.38)');
    g.addColorStop(0.5, 'rgba(255,80,140,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen';
    g = ctx.createLinearGradient(W, H, W * 0.4, H * 0.6);
    g.addColorStop(0, 'rgba(120,80,255,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (e === 'matte') {
    ctx.fillStyle = 'rgba(24,16,20,0.22)';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawTexts(ctx, W, H) {
  for (const t of state.texts) {
    const size = t.size * H;
    ctx.save();
    ctx.font = '900 ' + size + 'px "Arial Black", Arial, "Noto Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = t.x * W;
    const y = t.y * H;
    if (t.stroke) {
      ctx.lineWidth = Math.max(2, size * 0.13);
      ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.lineJoin = 'round';
      ctx.strokeText(t.text, x, y);
    }
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, x, y);
    ctx.restore();
  }
}

function drawStickers(ctx, W, H) {
  for (const s of state.stickers) {
    const size = s.size * H;
    ctx.save();
    ctx.translate(s.x * W, s.y * H);
    ctx.rotate((s.rot * Math.PI) / 180);
    ctx.font = size + 'px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.emoji, 0, 0);
    ctx.restore();
  }
}

function renderVideoFrame(ctx, W, H, video, timeSec) {
  const sw = state.srcW;
  const sh = state.srcH;
  if (!sw || !sh) return;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  const aspect = W / H;
  const crop = computeCropRect(sw, sh, aspect);
  const span = Math.max(0.001, state.trimEnd - state.trimStart);
  const progress = clamp((timeSec - state.trimStart) / span, 0, 1);
  const zoom = state.zoomStart + (state.zoomEnd - state.zoomStart) * progress;

  ctx.save();
  ctx.translate(W / 2, H / 2);
  if (state.effect === 'mirror') ctx.scale(-1, 1);
  ctx.scale(zoom, zoom);
  ctx.filter = filterString();
  try {
    ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, -W / 2, -H / 2, W, H);
  } catch (e) {}
  ctx.restore();

  if (state.chroma.on) applyChroma(ctx, W, H);

  const p = FILTERS[state.filterId] || FILTERS.Original;
  if (p.overlay) {
    ctx.save();
    ctx.globalCompositeOperation = p.overlay[2] || 'soft-light';
    ctx.globalAlpha = p.overlay[1];
    ctx.fillStyle = p.overlay[0];
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  applyEffect(ctx, W, H);

  if (state.fadeIn || state.fadeOut) {
    const clipDur = span / state.speed;
    const outT = (timeSec - state.trimStart) / state.speed;
    let alpha = 1;
    if (state.fadeIn && outT < state.fadeDur) alpha = Math.min(alpha, outT / state.fadeDur);
    if (state.fadeOut && clipDur - outT < state.fadeDur) alpha = Math.min(alpha, (clipDur - outT) / state.fadeDur);
    alpha = clamp(alpha, 0, 1);
    if (alpha < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - alpha;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  ctx.filter = 'none';
  drawTexts(ctx, W, H);
  drawStickers(ctx, W, H);
  ctx.restore();
}

function renderPhotoFrame(ctx, W, H) {
  const p = state.photo;
  ctx.save();
  ctx.fillStyle = p.bg || '#000000';
  ctx.fillRect(0, 0, W, H);

  const aspect = W / H;
  if (p.collage !== 'none' && state.image && state.image2) {
    ctx.save();
    ctx.filter = filterString();
    if (p.collage === 'v') {
      drawCover(ctx, state.image, 0, 0, W / 2, H);
      drawCover(ctx, state.image2, W / 2, 0, W / 2, H);
    } else {
      drawCover(ctx, state.image, 0, 0, W, H / 2);
      drawCover(ctx, state.image2, 0, H / 2, W, H / 2);
    }
    ctx.restore();
  } else {
    const base = state.photoBase;
    if (base) {
      const zoom = state.zoomStart || 1;
      const crop = computeCropRect(base.width, base.height, aspect);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      if (state.effect === 'mirror') ctx.scale(-1, 1);
      ctx.scale(zoom, zoom);
      ctx.filter = filterString();
      if (p.fit === 'fit') {
        const scale = Math.min(W / base.width, H / base.height);
        const dw = base.width * scale;
        const dh = base.height * scale;
        ctx.drawImage(base, -dw / 2, -dh / 2, dw, dh);
      } else {
        ctx.drawImage(base, crop.sx, crop.sy, crop.sw, crop.sh, -W / 2, -H / 2, W, H);
      }
      ctx.restore();
    }
  }

  const f = FILTERS[state.filterId] || FILTERS.Original;
  if (f.overlay) {
    ctx.save();
    ctx.globalCompositeOperation = f.overlay[2] || 'soft-light';
    ctx.globalAlpha = f.overlay[1];
    ctx.fillStyle = f.overlay[0];
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  applyEffect(ctx, W, H);
  ctx.filter = 'none';
  drawTexts(ctx, W, H);
  drawStickers(ctx, W, H);
  ctx.restore();
}

function redrawNow() {
  if (state.mode === 'photo') drawPhotoNow();
}

function drawPhotoNow() {
  const c = $('photo-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  renderPhotoFrame(ctx, c.width, c.height);
}
