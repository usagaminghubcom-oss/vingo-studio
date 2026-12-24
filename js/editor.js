/* ============================================================
   VIDEO EDITOR
   ============================================================ */

function openVideoEditor(tool) {
  state.mode = 'video';
  state.tool = tool || 'EDIT';
  state.playing = false;
  state.activeOverlay = null;
  const c = $('video-canvas');
  const s = outputSize('720');
  c.width = s.w;
  c.height = s.h;
  $('v-empty').classList.toggle('hidden', !!state.video);
  $('v-playbtn').classList.toggle('hidden', !state.video);
  $('v-playbtn').textContent = '▶';
  updateTimelineUI();
  renderVideoTools();
  renderVideoPanel();
  showScreen('screen-video');
  startPreviewLoop();
}

function startPreviewLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  const tick = () => {
    if (state.mode === 'video' && state.video && $('screen-video').classList.contains('active')) {
      const v = state.video;
      const c = $('video-canvas');
      const ctx = c.getContext('2d');
      if (!state.exporting) {
        if (state.playing && !state.reverse) {
          if (v.currentTime >= state.trimEnd - 0.01 || v.ended) {
            stopPlayback(true);
          }
        }
        renderVideoFrame(ctx, c.width, c.height, v, v.currentTime);
        updateTimeUI(v.currentTime);
      }
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function updateTimeUI(t) {
  const total = Math.max(0, (state.trimEnd - state.trimStart) / state.speed);
  const cur = clamp((t - state.trimStart) / state.speed, 0, total);
  $('v-time').textContent = fmtTime(cur) + ' / ' + fmtTime(total);
}

function updateTimelineUI() {
  const s = $('v-trim-start');
  const e = $('v-trim-end');
  const d = Math.max(0.1, state.duration || 0.1);
  s.max = d;
  e.max = d;
  s.value = state.trimStart;
  e.value = state.trimEnd;
  $('v-trim-start-val').textContent = fmtTime(state.trimStart);
  $('v-trim-end-val').textContent = fmtTime(state.trimEnd);
  updateTimeUI(state.video ? state.video.currentTime : state.trimStart);
}

function stopPlayback(reset) {
  state.playing = false;
  if (reverseTimer) { clearInterval(reverseTimer); reverseTimer = null; }
  const v = state.video;
  if (v) {
    try { v.pause(); } catch (e) {}
    if (reset) {
      try { v.currentTime = state.trimStart; } catch (e) {}
    }
  }
  if (state.music && state.music.el) {
    try { state.music.el.pause(); } catch (e) {}
  }
  const btn = $('v-playbtn');
  if (btn) btn.textContent = '▶';
}

function togglePlay() {
  const v = state.video;
  if (!v) return;
  if (state.playing) {
    stopPlayback(false);
    updateTimeUI(v.currentTime);
    return;
  }
  if (v.currentTime < state.trimStart || v.currentTime >= state.trimEnd - 0.02) {
    try { v.currentTime = state.trimStart; } catch (e) {}
  }
  state.playing = true;
  $('v-playbtn').textContent = '❚❚';
  if (state.reverse) {
    startReversePreview();
    return;
  }
  try { v.playbackRate = clamp(state.speed, 0.25, 4); } catch (e) {}
  try { v.volume = clamp(state.videoVolume, 0, 1); } catch (e) {}
  if (state.music && state.music.el) {
    try {
      state.music.el.volume = clamp(state.musicVolume, 0, 1);
      state.music.el.currentTime = 0;
      state.music.el.play().catch(() => {});
    } catch (e) {}
  }
  v.play().catch(() => {
    state.playing = false;
    $('v-playbtn').textContent = '▶';
    toast('Tap play again');
  });
}

function startReversePreview() {
  const v = state.video;
  if (reverseTimer) clearInterval(reverseTimer);
  if (state.music && state.music.el) { try { state.music.el.pause(); } catch (e) {} }
  try { v.pause(); } catch (e) {}
  let t = state.trimEnd;
  try { v.currentTime = t; } catch (e) {}
  reverseTimer = setInterval(() => {
    if (!state.playing) {
      clearInterval(reverseTimer);
      reverseTimer = null;
      return;
    }
    t -= state.speed * 0.1;
    if (t <= state.trimStart) {
      stopPlayback(true);
      return;
    }
    try { v.currentTime = t; } catch (e) {}
  }, 100);
}

function renderVideoTools() {
  const grid = $('v-toolgrid');
  grid.innerHTML = '';
  VIDEO_TOOLS.forEach((name) => {
    const b = document.createElement('button');
    b.className = 'tool' + (state.tool === name ? ' active' : '');
    b.textContent = name;
    b.addEventListener('click', () => {
      state.tool = name;
      state.activeOverlay = null;
      renderVideoTools();
      renderVideoPanel();
    });
    grid.appendChild(b);
  });
}
