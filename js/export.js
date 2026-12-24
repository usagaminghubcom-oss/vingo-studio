/* ============================================================
   OVERLAY DRAGGING ON THE PREVIEW
   ============================================================ */

function hitOverlay(nx, ny, aspect) {
  let hit = null;
  let bestD = 9;
  state.stickers.forEach((s, i) => {
    const dx = (s.x - nx) * aspect;
    const dy = s.y - ny;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < s.size * 0.7 && d < bestD) {
      bestD = d;
      hit = { type: 'sticker', index: i };
    }
  });
  state.texts.forEach((t, i) => {
    const dx = Math.abs((t.x - nx) * aspect);
    const dy = Math.abs(t.y - ny);
    if (dx < 0.5 * aspect && dy < t.size * 0.85) {
      const d = dx + dy * 0.6;
      if (d < bestD || !hit) {
        bestD = d;
        hit = { type: 'text', index: i };
      }
    }
  });
  return hit;
}

function setupCanvasDrag(canvas) {
  let drag = null;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  canvas.addEventListener('pointerdown', (e) => {
    const p = pos(e);
    let hit = hitOverlay(p.x, p.y, canvas.width / canvas.height);
    if (!hit) {
      const act = state.activeOverlay;
      if (act && (act.type === 'text' ? state.texts[act.index] : state.stickers[act.index])) hit = act;
    }
    if (!hit) {
      state.activeOverlay = null;
      return;
    }
    state.activeOverlay = hit;
    const obj = hit.type === 'text' ? state.texts[hit.index] : state.stickers[hit.index];
    drag = { hit: hit, dx: obj.x - p.x, dy: obj.y - p.y };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (state.tool === 'TEXT' || state.tool === 'STICKERS') refreshPanels();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.preventDefault();
    const p = pos(e);
    const obj = drag.hit.type === 'text' ? state.texts[drag.hit.index] : state.stickers[drag.hit.index];
    if (!obj) return;
    obj.x = clamp(p.x + drag.dx, 0.02, 0.98);
    obj.y = clamp(p.y + drag.dy, 0.02, 0.98);
    redrawNow();
  });
  const end = () => { drag = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

/* ============================================================
   EXPORT — VIDEO
   ============================================================ */

function pickMime() {
  const cands = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
  for (const c of cands) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch (e) {}
  }
  return '';
}

function showExportOverlay(pct, status) {
  $('export-overlay').classList.remove('hidden');
  $('export-bar').style.width = clamp(pct, 0, 100) + '%';
  $('export-status').textContent = status || '';
}

function hideExportOverlay() {
  $('export-overlay').classList.add('hidden');
}

function showResult(url, kind, ext, bytes, duration) {
  if (resultURL) { try { URL.revokeObjectURL(resultURL); } catch (e) {} }
  resultURL = url;
  const prev = $('result-preview');
  prev.innerHTML = '';
  if (kind === 'video') {
    const v = document.createElement('video');
    v.src = url;
    v.controls = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    prev.appendChild(v);
  } else {
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Edited photo';
    prev.appendChild(img);
  }
  const a = $('result-download');
  a.href = url;
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  a.download = 'vingo-' + stamp + '.' + ext;
  $('result-info').textContent =
    (kind === 'video' ? fmtTime(duration || 0) + ' video' : 'Photo') + ' · ' +
    (bytes / (1024 * 1024)).toFixed(1) + ' MB · ' + ext.toUpperCase();
  hideExportOverlay();
  $('result-overlay').classList.remove('hidden');
}

async function exportVideo() {
  if (state.exporting) return;
  if (!state.video) { toast('Choose a video first'); return; }
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    toast('Video export is not supported in this browser. Try Chrome.');
    return;
  }
  const mime = pickMime();
  if (!mime) {
    toast('Video export is not supported in this browser. Try Chrome.');
    return;
  }
  stopPlayback(true);

  const canvas = $('video-canvas');
  const size = outputSize(state.settings.quality);
  const W = size.w;
  const H = size.h;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const trimStart = state.trimStart;
  const trimEnd = state.trimEnd;
  const span = Math.max(0.1, trimEnd - trimStart);
  const outDur = span / state.speed;

  state.exporting = true;
  state.exportCancel = false;
  showExportOverlay(0, 'Preparing…');

  const v = document.createElement('video');
  v.className = 'hidden-media';
  v.src = state.videoURL;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.preload = 'auto';
  document.body.appendChild(v);

  let actx = null;
  let mEl = null;
  let stream = null;
  try {
    await waitEvent(v, 'loadedmetadata', 15000);
    try { v.currentTime = trimStart; } catch (e) {}
    await waitEvent(v, 'seeked', 4000);
    try { v.playbackRate = clamp(state.speed, 0.25, 4); } catch (e) {}

    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      await actx.resume();
    } catch (e) { actx = null; }

    const dest = actx ? actx.createMediaStreamDestination() : null;
    if (actx && dest) {
      try {
        const vSrc = actx.createMediaElementSource(v);
        const vGain = actx.createGain();
        vGain.gain.value = clamp(state.videoVolume, 0, 1);
        vSrc.connect(vGain);
        vGain.connect(dest);
        vGain.connect(actx.destination);
      } catch (e) {}
      if (state.music && state.music.url) {
        try {
          mEl = new Audio(state.music.url);
          mEl.loop = true;
          mEl.crossOrigin = 'anonymous';
          const mSrc = actx.createMediaElementSource(mEl);
          const mGain = actx.createGain();
          mGain.gain.value = clamp(state.musicVolume, 0, 1);
          mSrc.connect(mGain);
          mGain.connect(dest);
          mGain.connect(actx.destination);
        } catch (e) { mEl = null; }
      }
    }

    stream = canvas.captureStream(state.settings.fps);
    if (dest) dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

    const chunks = [];
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: state.settings.quality === '1080' ? 9000000 : 4500000
    });
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

    const draw = (t) => {
      try { renderVideoFrame(ctx, W, H, v, t); } catch (e) {}
    };

    let running = true;
    let drawRaf = null;
    const loop = () => {
      if (!running) return;
      draw(v.currentTime);
      drawRaf = requestAnimationFrame(loop);
    };

    rec.start(100);

    if (!state.reverse) {
      loop();
      if (mEl) { try { await mEl.play(); } catch (e) {} }
      let playOk = true;
      try { await v.play(); } catch (e) { playOk = false; }
      if (!playOk) throw new Error('Playback was blocked — tap Export again');
      await new Promise((resolve) => {
        const check = () => {
          if (state.exportCancel) { resolve(); return; }
          const t = v.currentTime;
          const p = clamp((t - trimStart) / span, 0, 1);
          showExportOverlay(p * 100, 'Recording… ' + fmtTime((t - trimStart) / state.speed) + ' / ' + fmtTime(outDur));
          if (t >= trimEnd - 0.02 || v.ended) { resolve(); return; }
          setTimeout(check, 100);
        };
        check();
      });
    } else {
      const fps = state.settings.fps;
      const frames = Math.max(1, Math.round((span / state.speed) * fps));
      const stepMs = 1000 / fps;
      for (let i = 0; i < frames; i++) {
        if (state.exportCancel) break;
        const t = Math.max(trimStart, trimEnd - (i * state.speed) / fps);
        try { v.currentTime = t; } catch (e) {}
        await waitEvent(v, 'seeked', 1200);
        draw(t);
        showExportOverlay((i / frames) * 100, 'Reversing… ' + Math.round((i / frames) * 100) + '%');
        await sleep(stepMs * 1.2);
      }
    }

    running = false;
    if (drawRaf) cancelAnimationFrame(drawRaf);
    try { v.pause(); } catch (e) {}
    if (mEl) { try { mEl.pause(); } catch (e) {} }
    await sleep(220);
    await new Promise((resolve) => {
      try {
        rec.onstop = resolve;
        rec.stop();
      } catch (e) {
        resolve();
      }
    });
    try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {}

    if (state.exportCancel) {
      hideExportOverlay();
      toast('Export cancelled');
      return;
    }
    if (!chunks.length) throw new Error('Recording produced no video');

    const type = mime.split(';')[0];
    const blob = new Blob(chunks, { type: type });
    const ext = type.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    showResult(URL.createObjectURL(blob), 'video', ext, blob.size, outDur);
  } catch (err) {
    hideExportOverlay();
    toast('Export failed: ' + (err && err.message ? err.message : 'unknown error'));
  } finally {
    state.exporting = false;
    try { v.remove(); } catch (e) {}
    if (actx) { try { actx.close(); } catch (e) {} }
    if (state.mode === 'video') {
      const s = outputSize('720');
      canvas.width = s.w;
      canvas.height = s.h;
    }
    hideExportOverlay();
  }
}

/* ============================================================
   EXPORT — PHOTO
   ============================================================ */

function exportPhoto() {
  if (!state.image) { toast('Choose a photo first'); return; }
  const s = outputSize('1080');
  const c = document.createElement('canvas');
  c.width = s.w;
  c.height = s.h;
  const ctx = c.getContext('2d');
  renderPhotoFrame(ctx, s.w, s.h);
  const fmt = state.settings.photoFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
  c.toBlob((blob) => {
    if (!blob) { toast('Could not export photo'); return; }
    showResult(
      URL.createObjectURL(blob),
      'photo',
      state.settings.photoFormat === 'jpeg' ? 'jpg' : 'png',
      blob.size,
      0
    );
  }, fmt, 0.92);
}

/* ============================================================
   INIT + EVENTS
   ============================================================ */

function init() {
  buildHome();
  bindSettings();

  // home buttons
  $('btn-new-video').addEventListener('click', () => requestFeature('video', 'EDIT'));
  $('btn-new-photo').addEventListener('click', () => requestFeature('photo', 'EDIT'));
  $('btn-settings').addEventListener('click', openSettings);
  $('s-back').addEventListener('click', () => showScreen('screen-home'));

  // file pickers
  $('video-input').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) loadVideoFile(f);
  });
  $('photo-input').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) loadPhotoFile(f);
  });
  $('photo2-input').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.src = url;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('Could not open photo'));
      });
      if (state.image2URL) { try { URL.revokeObjectURL(state.image2URL); } catch (err) {} }
      state.image2 = img;
      state.image2URL = url;
      if (state.photo.collage === 'none') state.photo.collage = 'v';
      refreshPanels();
    } catch (err) {
      toast('Could not open that photo');
    }
  });
  $('audio-input').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (state.music) {
      try { state.music.el.pause(); } catch (err) {}
      try { URL.revokeObjectURL(state.music.url); } catch (err) {}
    }
    const url = URL.createObjectURL(f);
    const el = new Audio(url);
    el.loop = true;
    state.music = { name: f.name || 'music', url: url, el: el };
    refreshPanels();
    toast('Music added');
  });

  // editor headers
  $('v-back').addEventListener('click', goHome);
  $('v-export-top').addEventListener('click', () => {
    state.tool = 'EXPORT';
    renderVideoTools();
    renderVideoPanel();
  });
  $('p-back').addEventListener('click', goHome);
  $('p-export-top').addEventListener('click', () => {
    state.tool = 'EXPORT';
    renderPhotoTools();
    renderPhotoPanel();
  });

  // play
  $('v-playbtn').addEventListener('click', togglePlay);

  // trim sliders
  $('v-trim-start').addEventListener('input', (e) => {
    let val = parseFloat(e.target.value);
    if (val > state.trimEnd - 0.2) val = Math.max(0, state.trimEnd - 0.2);
    state.trimStart = val;
    if (state.video) { try { state.video.currentTime = val; } catch (err) {} }
    updateTimelineUI();
  });
  $('v-trim-end').addEventListener('input', (e) => {
    let val = parseFloat(e.target.value);
    if (val < state.trimStart + 0.2) val = Math.min(state.duration, state.trimStart + 0.2);
    state.trimEnd = val;
    updateTimelineUI();
  });

  // overlays
  $('export-cancel').addEventListener('click', () => { state.exportCancel = true; });
  $('result-close').addEventListener('click', () => {
    $('result-overlay').classList.add('hidden');
    const prev = $('result-preview');
    prev.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch (e) {} });
    prev.innerHTML = '';
  });

  setupCanvasDrag($('video-canvas'));
  setupCanvasDrag($('photo-canvas'));
}

document.addEventListener('DOMContentLoaded', init);
