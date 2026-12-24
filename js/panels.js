/* ============================================================
   SHARED PANELS (video + photo)
   ============================================================ */

function renderFiltersPanel(panel) {
  panel.innerHTML =
    '<h3>FILTERS</h3><div class="chip-row">' +
    Object.keys(FILTERS).map((n) => '<button class="chip small' + (state.filterId === n ? ' active' : '') + '" data-filter="' + n + '">' + n + '</button>').join('') +
    '</div><p class="hint">Filters apply to the preview and to the exported file.</p>';
  panel.querySelectorAll('[data-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      state.filterId = b.dataset.filter;
      refreshPanels();
    });
  });
}

function renderAdjustPanel(panel) {
  const a = state.adjust;
  panel.innerHTML =
    '<h3>ADJUST / COLOR GRADING</h3>' +
    '<label>Brightness <span id="adj-b-val">' + a.brightness + '%</span></label>' +
    '<input type="range" id="adj-b" min="50" max="150" step="1" value="' + a.brightness + '">' +
    '<label>Contrast <span id="adj-c-val">' + a.contrast + '%</span></label>' +
    '<input type="range" id="adj-c" min="50" max="150" step="1" value="' + a.contrast + '">' +
    '<label>Saturation <span id="adj-s-val">' + a.saturation + '%</span></label>' +
    '<input type="range" id="adj-s" min="0" max="200" step="1" value="' + a.saturation + '">' +
    '<label>Warmth <span id="adj-w-val">' + a.warmth + '%</span></label>' +
    '<input type="range" id="adj-w" min="0" max="100" step="1" value="' + a.warmth + '">' +
    '<button class="btn small line" id="adj-reset">RESET ADJUSTMENTS</button>';
  const bind = (id, key, labelId) => {
    $(id).addEventListener('input', (e) => {
      state.adjust[key] = parseFloat(e.target.value);
      $(labelId).textContent = e.target.value + '%';
      redrawNow();
    });
  };
  bind('adj-b', 'brightness', 'adj-b-val');
  bind('adj-c', 'contrast', 'adj-c-val');
  bind('adj-s', 'saturation', 'adj-s-val');
  bind('adj-w', 'warmth', 'adj-w-val');
  $('adj-reset').addEventListener('click', () => {
    state.adjust = { brightness: 100, contrast: 100, saturation: 100, warmth: 0 };
    refreshPanels();
  });
}

function renderEffectsPanel(panel) {
  panel.innerHTML =
    '<h3>EFFECTS</h3><div class="chip-row">' +
    EFFECTS.map(([id, name]) => '<button class="chip small' + (state.effect === id ? ' active' : '') + '" data-effect="' + id + '">' + name + '</button>').join('') +
    '</div><p class="hint">Vignette darkens the corners, Scanlines adds a VHS look, Light Leak adds a warm glow, Mirror flips the picture.</p>';
  panel.querySelectorAll('[data-effect]').forEach((b) => {
    b.addEventListener('click', () => {
      state.effect = b.dataset.effect;
      refreshPanels();
    });
  });
}

function renderTextPanel(panel) {
  let h = '<h3>TEXT EDITOR</h3>';
  h += '<div class="row"><input type="text" id="txt-input" placeholder="Enter your text" maxlength="80" style="flex:1;min-width:160px"><button class="btn small" id="txt-add" style="flex:0 0 70px">ADD</button></div>';
  const activeIdx = state.activeOverlay && state.activeOverlay.type === 'text' ? state.activeOverlay.index : -1;
  if (state.texts.length) {
    h += state.texts.map((t, i) =>
      '<div class="panel-item selectable' + (activeIdx === i ? ' active' : '') + '" data-sel="text:' + i + '"><span>' + escapeHtml(t.text) + '</span><span>✎</span></div>'
    ).join('');
    if (activeIdx >= 0 && state.texts[activeIdx]) {
      const t = state.texts[activeIdx];
      h += '<label>Size <span id="txt-size-val">' + Math.round(t.size * 100) + '</span></label>';
      h += '<input type="range" id="txt-size" min="3" max="20" step="0.5" value="' + Math.round(t.size * 100) + '">';
      h += '<div class="swatches">' +
        TEXT_COLORS.map((c) => '<button class="swatch' + (t.color === c ? ' active' : '') + '" data-tcolor="' + c + '" style="background:' + c + '"></button>').join('') +
        '<input type="color" class="color-input" id="txt-color" value="' + t.color + '"></div>';
      h += '<div class="toggle-row"><span>Black outline</span><input type="checkbox" id="txt-stroke"' + (t.stroke ? ' checked' : '') + '></div>';
      h += '<div class="row"><button class="btn small line" data-tpos="0.15">TOP</button><button class="btn small line" data-tpos="0.5">MIDDLE</button><button class="btn small line" data-tpos="0.82">BOTTOM</button></div>';
      h += '<button class="btn small danger" id="txt-del">DELETE TEXT</button>';
      h += '<p class="hint">Drag the text on the preview to move it anywhere.</p>';
    }
  } else {
    h += '<p class="hint">Type a caption and tap ADD, then drag it on the preview to move it.</p>';
  }
  panel.innerHTML = h;

  const inp = $('txt-input');
  inp.value = state.draftText || '';
  inp.addEventListener('input', () => { state.draftText = inp.value; });
  $('txt-add').addEventListener('click', () => {
    const val = (state.draftText || '').trim();
    if (!val) { toast('Type some text first'); return; }
    state.texts.push({ text: val, x: 0.5, y: 0.78, size: 0.085, color: '#ffffff', stroke: true });
    state.activeOverlay = { type: 'text', index: state.texts.length - 1 };
    state.draftText = '';
    refreshPanels();
  });
  panel.querySelectorAll('[data-sel]').forEach((el) => {
    el.addEventListener('click', () => {
      const parts = el.dataset.sel.split(':');
      state.activeOverlay = { type: parts[0], index: parseInt(parts[1], 10) };
      refreshPanels();
    });
  });
  if (activeIdx >= 0 && state.texts[activeIdx]) {
    const t = state.texts[activeIdx];
    $('txt-size').addEventListener('input', (e) => {
      t.size = parseFloat(e.target.value) / 100;
      $('txt-size-val').textContent = e.target.value;
      redrawNow();
    });
    panel.querySelectorAll('[data-tcolor]').forEach((b) => {
      b.addEventListener('click', () => { t.color = b.dataset.tcolor; refreshPanels(); });
    });
    $('txt-color').addEventListener('input', (e) => { t.color = e.target.value; redrawNow(); });
    $('txt-stroke').addEventListener('change', (e) => { t.stroke = e.target.checked; redrawNow(); });
    panel.querySelectorAll('[data-tpos]').forEach((b) => {
      b.addEventListener('click', () => { t.y = parseFloat(b.dataset.tpos); redrawNow(); });
    });
    $('txt-del').addEventListener('click', () => {
      state.texts.splice(activeIdx, 1);
      state.activeOverlay = null;
      refreshPanels();
    });
  }
}

function renderStickerPanel(panel) {
  let h = '<h3>STICKERS</h3><div class="emoji-grid">';
  EMOJIS.forEach((e, i) => { h += '<button class="emoji-btn" data-emoji="' + i + '">' + e + '</button>'; });
  h += '</div>';
  const activeIdx = state.activeOverlay && state.activeOverlay.type === 'sticker' ? state.activeOverlay.index : -1;
  if (activeIdx >= 0 && state.stickers[activeIdx]) {
    const s = state.stickers[activeIdx];
    h += '<div class="info">' + s.emoji + ' selected</div>';
    h += '<label>Sticker size <span id="stk-size-val">' + Math.round(s.size * 100) + '</span></label>';
    h += '<input type="range" id="stk-size" min="5" max="45" step="1" value="' + Math.round(s.size * 100) + '">';
    h += '<label>Rotation <span id="stk-rot-val">' + Math.round(s.rot) + '°</span></label>';
    h += '<input type="range" id="stk-rot" min="-180" max="180" step="1" value="' + Math.round(s.rot) + '">';
    h += '<button class="btn small danger" id="stk-del">DELETE STICKER</button>';
    h += '<p class="hint">Drag the sticker on the preview to move it.</p>';
  } else if (state.stickers.length) {
    h += '<p class="hint">Tap a sticker on the preview to change its size or remove it.</p>';
  } else {
    h += '<p class="hint">Tap an emoji to add it on top of your ' + (state.mode === 'photo' ? 'photo' : 'video') + '.</p>';
  }
  panel.innerHTML = h;

  panel.querySelectorAll('[data-emoji]').forEach((b) => {
    b.addEventListener('click', () => {
      const emoji = EMOJIS[parseInt(b.dataset.emoji, 10)];
      state.stickers.push({ emoji: emoji, x: 0.5, y: 0.45, size: 0.18, rot: 0 });
      state.activeOverlay = { type: 'sticker', index: state.stickers.length - 1 };
      refreshPanels();
    });
  });
  if (activeIdx >= 0 && state.stickers[activeIdx]) {
    const s = state.stickers[activeIdx];
    $('stk-size').addEventListener('input', (e) => {
      s.size = parseFloat(e.target.value) / 100;
      $('stk-size-val').textContent = e.target.value;
      redrawNow();
    });
    $('stk-rot').addEventListener('input', (e) => {
      s.rot = parseFloat(e.target.value);
      $('stk-rot-val').textContent = e.target.value + '°';
      redrawNow();
    });
    $('stk-del').addEventListener('click', () => {
      state.stickers.splice(activeIdx, 1);
      state.activeOverlay = null;
      refreshPanels();
    });
  }
}

/* ============================================================
   VIDEO PANELS
   ============================================================ */

function renderVideoPanel() {
  const panel = $('v-panel');
  const tool = state.tool;

  if (tool === 'TEXT') { renderTextPanel(panel); return; }
  if (tool === 'FILTERS') { renderFiltersPanel(panel); return; }
  if (tool === 'EFFECTS') { renderEffectsPanel(panel); return; }
  if (tool === 'ADJUST') { renderAdjustPanel(panel); return; }
  if (tool === 'STICKERS') { renderStickerPanel(panel); return; }

  if (tool === 'EDIT') {
    panel.innerHTML =
      '<h3>VIDEO</h3>' +
      '<div class="info">' + escapeHtml(state.videoName) + ' · ' + state.srcW + '×' + state.srcH + ' · ' + fmtTime(state.duration) + '</div>' +
      '<button class="btn small line" id="v-change">CHANGE VIDEO</button>' +
      '<p class="hint">Trim with the two bars above. Tap any tool to edit. Press EXPORT to save your video.</p>';
    $('v-change').addEventListener('click', () => { pendingTool = 'EDIT'; $('video-input').click(); });
    return;
  }

  if (tool === 'AUDIO') {
    panel.innerHTML =
      '<h3>AUDIO MIXER</h3>' +
      '<label>Video sound <span id="vol-v-val">' + Math.round(state.videoVolume * 100) + '%</span></label>' +
      '<input type="range" id="vol-v" min="0" max="100" step="1" value="' + Math.round(state.videoVolume * 100) + '">' +
      '<div class="row"><button class="btn small" id="music-pick">' + (state.music ? 'CHANGE MUSIC' : '＋ CHOOSE MUSIC') + '</button>' +
      (state.music ? '<button class="btn small danger" id="music-remove" style="flex:0 0 auto">REMOVE</button>' : '') + '</div>' +
      (state.music
        ? '<div class="info">🎵 ' + escapeHtml(state.music.name) + '</div>' +
          '<label>Music volume <span id="vol-m-val">' + Math.round(state.musicVolume * 100) + '%</span></label>' +
          '<input type="range" id="vol-m" min="0" max="100" step="1" value="' + Math.round(state.musicVolume * 100) + '">'
        : '<p class="hint">Add background music from your phone. It loops and mixes with the video sound on export.</p>');
    $('vol-v').addEventListener('input', (e) => {
      state.videoVolume = parseFloat(e.target.value) / 100;
      $('vol-v-val').textContent = e.target.value + '%';
      if (state.video) state.video.volume = state.videoVolume;
    });
    $('music-pick').addEventListener('click', () => $('audio-input').click());
    if (state.music) {
      $('vol-m').addEventListener('input', (e) => {
        state.musicVolume = parseFloat(e.target.value) / 100;
        $('vol-m-val').textContent = e.target.value + '%';
        if (state.music && state.music.el) state.music.el.volume = state.musicVolume;
      });
      $('music-remove').addEventListener('click', () => {
        if (state.music) {
          try { state.music.el.pause(); } catch (e) {}
          try { URL.revokeObjectURL(state.music.url); } catch (e) {}
        }
        state.music = null;
        refreshPanels();
      });
    }
    return;
  }

  if (tool === 'SPEED') {
    panel.innerHTML =
      '<h3>SPEED / SLOW MOTION</h3>' +
      '<label>Speed <span id="speed-val">' + state.speed.toFixed(2) + 'x</span></label>' +
      '<input type="range" id="speed-range" min="0.25" max="3" step="0.05" value="' + state.speed + '">' +
      '<div class="chip-row">' + [0.25, 0.5, 1, 1.5, 2, 3].map((s) => '<button class="chip small' + (Math.abs(state.speed - s) < 0.001 ? ' active' : '') + '" data-speed="' + s + '">' + s + 'x</button>').join('') + '</div>' +
      '<p class="hint">0.25x–0.5x is slow motion. 2x–3x is fast forward. Applies to preview and export.</p>';
    $('speed-range').addEventListener('input', (e) => {
      state.speed = parseFloat(e.target.value);
      $('speed-val').textContent = state.speed.toFixed(2) + 'x';
      if (state.video) { try { state.video.playbackRate = clamp(state.speed, 0.25, 4); } catch (err) {} }
      updateTimeUI(state.video ? state.video.currentTime : 0);
    });
    panel.querySelectorAll('[data-speed]').forEach((b) => {
      b.addEventListener('click', () => {
        state.speed = parseFloat(b.dataset.speed);
        refreshPanels();
      });
    });
    return;
  }

  if (tool === 'CROP') {
    panel.innerHTML =
      '<h3>CROP / ASPECT RATIO</h3><div class="chip-row">' +
      [['original', 'Original'], ['9:16', '9:16'], ['1:1', '1:1'], ['4:5', '4:5'], ['16:9', '16:9']].map(([v, n]) =>
        '<button class="chip small' + (state.cropRatio === v ? ' active' : '') + '" data-ratio="' + v + '">' + n + '</button>'
      ).join('') +
      '</div><p class="hint">The frame is cropped from the centre. For a vertical reel use 9:16.</p>';
    panel.querySelectorAll('[data-ratio]').forEach((b) => {
      b.addEventListener('click', () => {
        state.cropRatio = b.dataset.ratio;
        const s = outputSize('720');
        const c = $('video-canvas');
        c.width = s.w;
        c.height = s.h;
        refreshPanels();
      });
    });
    return;
  }

  if (tool === 'SPLIT') {
    panel.innerHTML =
      '<h3>SPLIT CLIP</h3><p class="hint">Cut the clip in half and keep one part.</p>' +
      '<div class="row"><button class="btn small" id="split-first">KEEP FIRST HALF</button><button class="btn small" id="split-second">KEEP SECOND HALF</button></div>' +
      '<button class="btn small line" id="split-reset">RESET TRIM</button>';
    $('split-first').addEventListener('click', () => {
      state.trimEnd = Math.max(state.trimStart + 0.2, (state.trimStart + state.trimEnd) / 2);
      updateTimelineUI();
      toast('Kept the first half');
    });
    $('split-second').addEventListener('click', () => {
      state.trimStart = Math.min(state.trimEnd - 0.2, (state.trimStart + state.trimEnd) / 2);
      updateTimelineUI();
      toast('Kept the second half');
    });
    $('split-reset').addEventListener('click', () => {
      state.trimStart = 0;
      state.trimEnd = state.duration;
      updateTimelineUI();
    });
    return;
  }

  if (tool === 'TRIM') {
    panel.innerHTML =
      '<h3>TRIM</h3>' +
      '<div class="info">Start ' + state.trimStart.toFixed(1) + 's · End ' + state.trimEnd.toFixed(1) + 's · Clip ' + fmtTime((state.trimEnd - state.trimStart) / state.speed) + '</div>' +
      '<p class="hint">Drag the START and END bars above the tools to trim the clip.</p>' +
      '<button class="btn small line" id="trim-reset">RESET TRIM</button>';
    $('trim-reset').addEventListener('click', () => {
      state.trimStart = 0;
      state.trimEnd = state.duration;
      updateTimelineUI();
      refreshPanels();
    });
    return;
  }

  if (tool === 'REVERSE') {
    panel.innerHTML =
      '<h3>REVERSE</h3>' +
      '<div class="toggle-row"><span>Play clip backwards</span><input type="checkbox" id="rev-toggle"' + (state.reverse ? ' checked' : '') + '></div>' +
      '<p class="hint">Preview plays backwards. A reversed export is saved without sound.</p>';
    $('rev-toggle').addEventListener('change', (e) => {
      state.reverse = e.target.checked;
      if (state.playing) stopPlayback(true);
      toast(state.reverse ? 'Reverse on' : 'Reverse off');
    });
    return;
  }

  if (tool === 'TRANSITIONS') {
    panel.innerHTML =
      '<h3>TRANSITIONS</h3>' +
      '<div class="toggle-row"><span>Fade in</span><input type="checkbox" id="fade-in"' + (state.fadeIn ? ' checked' : '') + '></div>' +
      '<div class="toggle-row"><span>Fade out</span><input type="checkbox" id="fade-out"' + (state.fadeOut ? ' checked' : '') + '></div>' +
      '<label>Fade length</label>' +
      '<div class="chip-row">' + [0.3, 0.5, 1].map((d) => '<button class="chip small' + (Math.abs(state.fadeDur - d) < 0.001 ? ' active' : '') + '" data-fade="' + d + '">' + d + 's</button>').join('') + '</div>' +
      '<p class="hint">Fade in starts from black, fade out ends on black.</p>';
    $('fade-in').addEventListener('change', (e) => { state.fadeIn = e.target.checked; });
    $('fade-out').addEventListener('change', (e) => { state.fadeOut = e.target.checked; });
    panel.querySelectorAll('[data-fade]').forEach((b) => {
      b.addEventListener('click', () => { state.fadeDur = parseFloat(b.dataset.fade); refreshPanels(); });
    });
    return;
  }

  if (tool === 'KEYFRAME') {
    const opts = [1, 1.05, 1.1, 1.2, 1.4];
    panel.innerHTML =
      '<h3>KEYFRAMES (ZOOM)</h3>' +
      '<label>Zoom at start</label><div class="chip-row">' +
      opts.map((z) => '<button class="chip small' + (Math.abs(state.zoomStart - z) < 0.001 ? ' active' : '') + '" data-zs="' + z + '">' + z.toFixed(2) + 'x</button>').join('') + '</div>' +
      '<label>Zoom at end</label><div class="chip-row">' +
      opts.map((z) => '<button class="chip small' + (Math.abs(state.zoomEnd - z) < 0.001 ? ' active' : '') + '" data-ze="' + z + '">' + z.toFixed(2) + 'x</button>').join('') + '</div>' +
      '<p class="hint">The zoom moves smoothly from the start value to the end value across the clip — a slow zoom-in or zoom-out.</p>';
    panel.querySelectorAll('[data-zs]').forEach((b) => b.addEventListener('click', () => { state.zoomStart = parseFloat(b.dataset.zs); refreshPanels(); }));
    panel.querySelectorAll('[data-ze]').forEach((b) => b.addEventListener('click', () => { state.zoomEnd = parseFloat(b.dataset.ze); refreshPanels(); }));
    return;
  }

  if (tool === 'CHROMA KEY') {
    panel.innerHTML =
      '<h3>CHROMA KEY</h3>' +
      '<div class="toggle-row"><span>Remove green screen</span><input type="checkbox" id="chroma-on"' + (state.chroma.on ? ' checked' : '') + '></div>' +
      '<label>Key colour</label>' +
      '<div class="chip-row">' +
      '<button class="chip small' + (state.chroma.color.toLowerCase() === '#00ff00' ? ' active' : '') + '" data-ckey="#00ff00">GREEN</button>' +
      '<button class="chip small' + (state.chroma.color.toLowerCase() === '#0000ff' ? ' active' : '') + '" data-ckey="#0000ff">BLUE</button>' +
      '<input type="color" class="color-input" id="chroma-color" value="' + state.chroma.color + '">' +
      '</div>' +
      '<label>Tolerance <span id="chroma-tol-val">' + state.chroma.tolerance + '</span></label>' +
      '<input type="range" id="chroma-tol" min="10" max="100" step="1" value="' + state.chroma.tolerance + '">' +
      '<p class="hint">Keyed colour turns black. Raise the tolerance to remove more of the background.</p>';
    $('chroma-on').addEventListener('change', (e) => { state.chroma.on = e.target.checked; });
    panel.querySelectorAll('[data-ckey]').forEach((b) => b.addEventListener('click', () => { state.chroma.color = b.dataset.ckey; refreshPanels(); }));
    $('chroma-color').addEventListener('input', (e) => { state.chroma.color = e.target.value; });
    $('chroma-tol').addEventListener('input', (e) => {
      state.chroma.tolerance = parseFloat(e.target.value);
      $('chroma-tol-val').textContent = e.target.value;
    });
    return;
  }

  if (tool === 'TEMPLATES') {
    panel.innerHTML =
      '<h3>TEMPLATES</h3><p class="hint">One tap applies a filter, effect and motion look.</p>' +
      TEMPLATES.map((t, i) => '<button class="btn small line" data-tpl="' + i + '" style="margin:6px 0">' + t.name + '</button>').join('');
    panel.querySelectorAll('[data-tpl]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = TEMPLATES[parseInt(b.dataset.tpl, 10)];
        state.filterId = t.filter;
        state.effect = t.effect;
        state.adjust = Object.assign({}, t.adjust);
        state.fadeIn = t.fadeIn;
        state.fadeOut = t.fadeOut;
        state.zoomStart = t.zoomStart;
        state.zoomEnd = t.zoomEnd;
        toast(t.name + ' template applied');
        refreshPanels();
      });
    });
    return;
  }

  if (tool === 'EXPORT') {
    const s = outputSize(state.settings.quality);
    const outDur = (state.trimEnd - state.trimStart) / state.speed;
    panel.innerHTML =
      '<h3>EXPORT STUDIO</h3>' +
      '<div class="info">' + s.w + '×' + s.h + ' · ' + state.settings.fps + ' fps · ' + fmtTime(outDur) + ' · ' + state.settings.quality + 'p' + (state.music ? ' · with music 🎵' : '') + '</div>' +
      '<button class="btn big accent-bg" id="v-export">⬇ EXPORT VIDEO</button>' +
      '<p class="hint">Export records your video in real time, so a 15-second clip takes about 15 seconds. Keep this screen open until it finishes. Change quality in Settings.</p>';
    $('v-export').addEventListener('click', exportVideo);
    return;
  }

  panel.innerHTML = '<p class="hint">Select a tool.</p>';
}

/* ============================================================
   PHOTO EDITOR
   ============================================================ */

function openPhotoEditor(tool) {
  state.mode = 'photo';
  state.tool = tool || 'EDIT';
  state.activeOverlay = null;
  const c = $('photo-canvas');
  const s = outputSize('720');
  c.width = s.w;
  c.height = s.h;
  renderPhotoTools();
  renderPhotoPanel();
  drawPhotoNow();
  showScreen('screen-photo');
}

function renderPhotoTools() {
  const grid = $('p-toolgrid');
  grid.innerHTML = '';
  PHOTO_TOOLS.forEach((name) => {
    const b = document.createElement('button');
    b.className = 'tool' + (state.tool === name ? ' active' : '');
    b.textContent = name;
    b.addEventListener('click', () => {
      state.tool = name;
      renderPhotoTools();
      renderPhotoPanel();
    });
    grid.appendChild(b);
  });
}

function resizePhotoCanvas() {
  const c = $('photo-canvas');
  const s = outputSize('720');
  c.width = s.w;
  c.height = s.h;
}

function renderPhotoPanel() {
  const panel = $('p-panel');
  const tool = state.tool;

  if (tool === 'TEXT') { renderTextPanel(panel); return; }
  if (tool === 'FILTERS') { renderFiltersPanel(panel); return; }
  if (tool === 'EFFECTS') { renderEffectsPanel(panel); return; }
  if (tool === 'ADJUST') { renderAdjustPanel(panel); return; }
  if (tool === 'STICKERS') { renderStickerPanel(panel); return; }

  if (tool === 'EDIT') {
    panel.innerHTML =
      '<h3>PHOTO</h3>' +
      '<div class="info">' + escapeHtml(state.imageName) + ' · ' + mediaWidth() + '×' + mediaHeight() + '</div>' +
      '<button class="btn small line" id="p-change">CHANGE PHOTO</button>' +
      '<p class="hint">Use the tools below to crop, filter, add text, stickers and more. Press EXPORT to save.</p>';
    $('p-change').addEventListener('click', () => { pendingTool = 'EDIT'; $('photo-input').click(); });
    return;
  }

  if (tool === 'CROP') {
    panel.innerHTML =
      '<h3>CROP</h3><div class="chip-row">' +
      [['original', 'Original'], ['9:16', '9:16'], ['1:1', '1:1'], ['4:5', '4:5'], ['16:9', '16:9']].map(([v, n]) =>
        '<button class="chip small' + (state.cropRatio === v ? ' active' : '') + '" data-ratio="' + v + '">' + n + '</button>'
      ).join('') + '</div>' +
      '<div class="row">' +
      '<button class="btn small line" id="p-rot">⟳ ROTATE 90°</button>' +
      '<button class="btn small line" id="p-fliph">⇄ FLIP</button>' +
      '<button class="btn small line" id="p-flipv">⇅ FLIP</button>' +
      '</div>' +
      '<p class="hint">The crop keeps the centre of the photo.</p>';
    panel.querySelectorAll('[data-ratio]').forEach((b) => {
      b.addEventListener('click', () => {
        state.cropRatio = b.dataset.ratio;
        resizePhotoCanvas();
        refreshPanels();
      });
    });
    $('p-rot').addEventListener('click', () => {
      state.photo.rotate = (state.photo.rotate + 90) % 360;
      rebuildPhotoBase();
      if (state.cropRatio === 'original') resizePhotoCanvas();
      refreshPanels();
    });
    $('p-fliph').addEventListener('click', () => {
      state.photo.flipH = !state.photo.flipH;
      rebuildPhotoBase();
      refreshPanels();
    });
    $('p-flipv').addEventListener('click', () => {
      state.photo.flipV = !state.photo.flipV;
      rebuildPhotoBase();
      refreshPanels();
    });
    return;
  }

  if (tool === 'BACKGROUND') {
    panel.innerHTML =
      '<h3>BACKGROUND</h3>' +
      '<div class="swatches">' +
      BG_COLORS.map((c) => '<button class="swatch' + (state.photo.bg === c ? ' active' : '') + '" data-bg="' + c + '" style="background:' + c + '"></button>').join('') +
      '<input type="color" class="color-input" id="bg-color" value="' + state.photo.bg + '"></div>' +
      '<label>Photo fit</label>' +
      '<div class="chip-row">' +
      '<button class="chip small' + (state.photo.fit === 'fill' ? ' active' : '') + '" data-fit="fill">FILL FRAME</button>' +
      '<button class="chip small' + (state.photo.fit === 'fit' ? ' active' : '') + '" data-fit="fit">FIT ON COLOUR</button>' +
      '</div>' +
      '<p class="hint">Choose FIT ON COLOUR to see the background colour around your photo.</p>';
    panel.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => { state.photo.bg = b.dataset.bg; refreshPanels(); }));
    $('bg-color').addEventListener('input', (e) => { state.photo.bg = e.target.value; drawPhotoNow(); });
    panel.querySelectorAll('[data-fit]').forEach((b) => b.addEventListener('click', () => { state.photo.fit = b.dataset.fit; refreshPanels(); }));
    return;
  }

  if (tool === 'COLLAGE') {
    let h = '<h3>COLLAGE</h3>';
    if (!state.image2) {
      h += '<button class="btn small" id="col-add">＋ ADD SECOND PHOTO</button><p class="hint">Put two photos side by side or top and bottom in one picture.</p>';
    } else {
      h += '<div class="row">' +
        '<button class="btn small' + (state.photo.collage === 'v' ? '' : ' line') + '" data-col="v">SIDE BY SIDE</button>' +
        '<button class="btn small' + (state.photo.collage === 'h' ? '' : ' line') + '" data-col="h">TOP / BOTTOM</button>' +
        '</div>' +
        '<div class="row">' +
        '<button class="btn small line' + (state.photo.collage === 'none' ? ' active' : '') + '" data-col="none">OFF</button>' +
        '<button class="btn small danger" id="col-remove">REMOVE SECOND</button>' +
        '</div>';
    }
    panel.innerHTML = h;
    if (!state.image2) {
      $('col-add').addEventListener('click', () => $('photo2-input').click());
    } else {
      panel.querySelectorAll('[data-col]').forEach((b) => {
        b.addEventListener('click', () => {
          state.photo.collage = b.dataset.col;
          refreshPanels();
        });
      });
      $('col-remove').addEventListener('click', () => {
        if (state.image2URL) { try { URL.revokeObjectURL(state.image2URL); } catch (e) {} }
        state.image2 = null;
        state.image2URL = null;
        state.photo.collage = 'none';
        refreshPanels();
      });
    }
    return;
  }

  if (tool === 'EXPORT') {
    const s = outputSize('1080');
    panel.innerHTML =
      '<h3>EXPORT STUDIO</h3>' +
      '<div class="info">' + s.w + '×' + s.h + ' · ' + state.settings.photoFormat.toUpperCase() + '</div>' +
      '<button class="btn big accent-bg" id="p-export">⬇ EXPORT PHOTO</button>' +
      '<p class="hint">The edited photo is saved to your phone Downloads.</p>';
    $('p-export').addEventListener('click', exportPhoto);
    return;
  }

  panel.innerHTML = '<p class="hint">Select a tool.</p>';
}

function refreshPanels() {
  if (state.mode === 'video') {
    renderVideoPanel();
  } else if (state.mode === 'photo') {
    renderPhotoPanel();
    drawPhotoNow();
  }
}
