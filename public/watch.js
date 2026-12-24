(function () {
  'use strict';

  const {
    formatDate,
    formatDuration,
    fetchConfig,
    hydrateHeader,
    getDailyWatchState,
    recordVideoWatched
  } = window.Unfocus;

  const loadingState = document.getElementById('loadingState');
  const watchContent = document.getElementById('watchContent');
  const watchMeta = document.getElementById('watchMeta');
  const watchTitle = document.getElementById('watchTitle');
  const watchNote = document.getElementById('watchNote');

  const realVideo = document.getElementById('realVideo');
  const demoCanvas = document.getElementById('demoCanvas');
  const whisperBar = document.getElementById('whisperBar');
  const audioCurtain = document.getElementById('audioCurtain');
  const closeCurtainBtn = document.getElementById('closeCurtainBtn');
  const audioOnlyBtn = document.getElementById('audioOnlyBtn');

  const preWatchOverlay = document.getElementById('preWatchOverlay');
  const preWatchTitle = document.getElementById('preWatchTitle');
  const preWatchText = document.getElementById('preWatchText');
  const preWatchCountdown = document.getElementById('preWatchCountdown');
  const startPlayBtn = document.getElementById('startPlayBtn');

  const quotaOverlay = document.getElementById('quotaOverlay');

  const stillnessOverlay = document.getElementById('stillnessOverlay');
  const stillnessCountdown = document.getElementById('stillnessCountdown');
  const stillnessActions = document.getElementById('stillnessActions');
  const replayBtn = document.getElementById('replayBtn');

  const demoControls = document.getElementById('demoControls');
  const demoTogglePlayBtn = document.getElementById('demoTogglePlayBtn');
  const demoSoundBtn = document.getElementById('demoSoundBtn');
  const demoTimeText = document.getElementById('demoTimeText');
  const playerHint = document.getElementById('playerHint');

  let config = null;
  let videoData = null;
  let isPlaying = false;
  let stareSeconds = 0;
  let stareInterval = null;
  let preWatchTimer = null;
  let stillnessTimer = null;
  let quotaRecorded = false;

  // Anonymous telemetry state (duration, retention curve buckets, exit-rate KPI)
  let sessionStarted = false;
  let telemetrySent = false;
  let watchedSec = 0;
  let maxBucket = 0;
  let watchClockTimer = null;

  // Demo canvas state
  let demoCtx = null;
  let demoRaf = null;
  let demoElapsed = 0;
  let demoLastTs = 0;
  let demoState = null;
  let demoAudioCtx = null;
  let demoAudioGain = null;
  let demoSoundOn = false;

  function getActiveMediaEl() {
    return videoData && videoData.type === 'demo' ? demoCanvas : realVideo;
  }

  function clearStareFade() {
    stareSeconds = 0;
    const media = getActiveMediaEl();
    media.classList.remove('stare-fading');
    media.classList.add('stare-clear');
    whisperBar.classList.add('hidden');
  }

  function startStareMonitor() {
    stopStareMonitor();
    if (!config || !config.antiStareEnabled) return;
    const threshold = Math.max(5, Number(config.antiStareDelaySec) || 20);
    stareInterval = setInterval(() => {
      if (!isPlaying || !audioCurtain.classList.contains('hidden')) return;
      stareSeconds += 1;
      if (stareSeconds >= threshold) {
        const media = getActiveMediaEl();
        media.classList.remove('stare-clear');
        media.classList.add('stare-fading');
        whisperBar.classList.remove('hidden');
      }
    }, 1000);
  }

  function stopStareMonitor() {
    if (stareInterval) {
      clearInterval(stareInterval);
      stareInterval = null;
    }
  }

  function updateRetentionProgress(currentSec, totalSec) {
    if (!totalSec || totalSec <= 0) return;
    const ratio = Math.max(0, Math.min(1, currentSec / totalSec));
    const bucket = Math.min(9, Math.floor(ratio * 10));
    if (bucket > maxBucket) {
      maxBucket = bucket;
    }
  }

  function startWatchClock() {
    if (watchClockTimer) return;
    watchClockTimer = setInterval(() => {
      if (!isPlaying || !sessionStarted) return;
      watchedSec += 1;
      if (videoData && videoData.type !== 'demo' && realVideo.duration > 0) {
        updateRetentionProgress(realVideo.currentTime, realVideo.duration);
      }
    }, 1000);
  }

  function stopWatchClock() {
    if (watchClockTimer) {
      clearInterval(watchClockTimer);
      watchClockTimer = null;
    }
  }

  function reportStart() {
    if (sessionStarted || !videoData) return;
    sessionStarted = true;
    telemetrySent = false;
    watchedSec = 0;
    maxBucket = 0;
    startWatchClock();

    fetch('/api/telemetry/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId: videoData.id }),
      keepalive: true
    }).catch(() => {});
  }

  function sendTelemetryEnd(outcome) {
    if (!sessionStarted || telemetrySent || !videoData) return;
    telemetrySent = true;
    stopWatchClock();

    const payload = JSON.stringify({
      videoId: videoData.id,
      watchedSec: Math.round(watchedSec),
      maxBucket,
      outcome: outcome === 'stay' ? 'stay' : 'exit'
    });

    if (navigator.sendBeacon) {
      const ok = navigator.sendBeacon(
        '/api/telemetry/end',
        new Blob([payload], { type: 'application/json' })
      );
      if (ok) return;
    }

    fetch('/api/telemetry/end', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  }

  function resetTelemetrySession() {
    sessionStarted = false;
    telemetrySent = false;
    watchedSec = 0;
    maxBucket = 0;
    stopWatchClock();
  }

  function markWatchedOnce() {
    if (quotaRecorded || !videoData) return;
    quotaRecorded = true;
    recordVideoWatched(videoData.id);
  }

  function showStillness() {
    isPlaying = false;
    maxBucket = 9;
    stopWatchClock();
    stopStareMonitor();
    clearStareFade();
    stopDemoSound();
    audioCurtain.classList.add('hidden');
    markWatchedOnce();

    stillnessOverlay.classList.remove('hidden');
    const sec = config ? Math.max(0, Number(config.postWatchStillnessSec) || 0) : 0;

    if (stillnessTimer) clearInterval(stillnessTimer);

    if (sec <= 0) {
      stillnessCountdown.classList.add('hidden');
      stillnessActions.classList.remove('hidden');
      return;
    }

    let remaining = sec;
    stillnessCountdown.textContent = String(remaining);
    stillnessCountdown.classList.remove('hidden');
    stillnessActions.classList.add('hidden');

    stillnessTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(stillnessTimer);
        stillnessTimer = null;
        stillnessCountdown.classList.add('hidden');
        stillnessActions.classList.remove('hidden');
      } else {
        stillnessCountdown.textContent = String(remaining);
      }
    }, 1000);
  }

  // ---- Demo Web Audio soft ambient noise ----
  function startDemoSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!demoAudioCtx) {
        demoAudioCtx = new AudioCtx();
        const bufferSize = demoAudioCtx.sampleRate * 2;
        const buffer = demoAudioCtx.createBuffer(1, bufferSize, demoAudioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i += 1) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 1.8;
        }
        const source = demoAudioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = demoAudioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 520;

        demoAudioGain = demoAudioCtx.createGain();
        demoAudioGain.gain.value = 0.12;

        source.connect(filter);
        filter.connect(demoAudioGain);
        demoAudioGain.connect(demoAudioCtx.destination);
        source.start();
      } else if (demoAudioCtx.state === 'suspended') {
        demoAudioCtx.resume();
      }
      if (demoAudioGain) demoAudioGain.gain.value = 0.12;
      demoSoundOn = true;
      demoSoundBtn.textContent = '關閉環境白噪音';
    } catch {
      demoSoundOn = false;
    }
  }

  function stopDemoSound() {
    if (demoAudioGain) {
      demoAudioGain.gain.value = 0;
    }
    demoSoundOn = false;
    demoSoundBtn.textContent = '開啟環境白噪音';
  }

  // ---- Demo Canvas Rendering (delegated to demo-renderer.js) ----
  function renderDemoFrame(dt) {
    if (!demoCtx || !videoData) return;
    const totalDur = Math.max(15, Number(videoData.durationSec) || 40);
    const kind = videoData.demoKind || 'rain';
    if (window.UnfocusDemoRenderer) {
      window.UnfocusDemoRenderer.renderFrame(
        demoCtx,
        demoCanvas.width,
        demoCanvas.height,
        kind,
        demoElapsed,
        totalDur,
        dt,
        demoState
      );
    }
    demoTimeText.textContent = `${formatDuration(demoElapsed)} / ${formatDuration(totalDur)}`;
  }

  function demoTick(ts) {
    if (!isPlaying) return;
    if (!demoLastTs) demoLastTs = ts;
    const dt = Math.min(0.1, (ts - demoLastTs) / 1000);
    demoLastTs = ts;
    demoElapsed += dt;

    const totalDur = Math.max(15, Number(videoData.durationSec) || 40);
    renderDemoFrame(dt);
    updateRetentionProgress(demoElapsed, totalDur);

    if (demoElapsed >= totalDur) {
      demoElapsed = totalDur;
      renderDemoFrame(0);
      cancelAnimationFrame(demoRaf);
      demoRaf = null;
      demoTogglePlayBtn.textContent = '播放';
      showStillness();
      return;
    }

    demoRaf = requestAnimationFrame(demoTick);
  }

  function startPlaybackNow() {
    preWatchOverlay.classList.add('hidden');
    stillnessOverlay.classList.add('hidden');
    clearStareFade();
    reportStart();

    if (videoData.type === 'demo') {
      isPlaying = true;
      demoLastTs = 0;
      demoTogglePlayBtn.textContent = '暫停';
      startStareMonitor();
      if (demoRaf) cancelAnimationFrame(demoRaf);
      demoRaf = requestAnimationFrame(demoTick);
    } else {
      realVideo.playbackRate = 1;
      const playPromise = realVideo.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Browser blocked autoplay; user can click native play control
        });
      }
      isPlaying = !realVideo.paused;
      if (isPlaying) startStareMonitor();
    }
  }

  function handleStartButtonClick() {
    const delay = config ? Math.max(0, Number(config.preWatchDelaySec) || 0) : 0;
    if (delay <= 0) {
      startPlaybackNow();
      return;
    }

    startPlayBtn.disabled = true;
    preWatchTitle.textContent = '先停幾秒';
    preWatchText.textContent = '確定現在想看嗎？不想看的話，現在關掉手機也很好。';
    let remaining = delay;
    preWatchCountdown.textContent = String(remaining);
    preWatchCountdown.classList.remove('hidden');

    if (preWatchTimer) clearInterval(preWatchTimer);
    preWatchTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(preWatchTimer);
        preWatchTimer = null;
        preWatchCountdown.classList.add('hidden');
        startPlayBtn.disabled = false;
        startPlaybackNow();
      } else {
        preWatchCountdown.textContent = String(remaining);
      }
    }, 1000);
  }

  function setupPlayer() {
    watchMeta.textContent = `[${videoData.category}] · ${videoData.author || '站長'} · ${formatDate(
      videoData.publishedAt || videoData.createdAt
    )} · ${formatDuration(videoData.durationSec)}`;
    watchTitle.textContent = videoData.title;
    document.title = `${config.siteTitle || '失焦放映室'} · ${videoData.title}`;

    if (videoData.note) {
      watchNote.textContent = videoData.note;
      watchNote.classList.remove('hidden');
    }

    if (config.antiStareEnabled) {
      playerHint.textContent = `已鎖定原速 1× · 連續觀看 ${config.antiStareDelaySec} 秒後畫面會慢慢失焦`;
    }

    if (videoData.type === 'demo') {
      demoCanvas.classList.remove('hidden');
      demoControls.classList.remove('hidden');
      realVideo.classList.add('hidden');
      demoCtx = demoCanvas.getContext('2d');
      demoState = window.UnfocusDemoRenderer
        ? window.UnfocusDemoRenderer.createState(videoData.demoKind || 'rain')
        : null;
      demoElapsed = 0;
      renderDemoFrame(0);
    } else {
      realVideo.classList.remove('hidden');
      demoCanvas.classList.add('hidden');
      demoControls.classList.add('hidden');
      realVideo.src = `/media/${encodeURIComponent(videoData.filename)}`;
    }

    // Check local daily quota (skip blocking if already watched this same video today)
    const dailyLimit = Number(config.dailyLimit) || 0;
    const watchState = getDailyWatchState();
    const alreadyWatchedThis = watchState.ids.includes(videoData.id);

    if (dailyLimit > 0 && watchState.count >= dailyLimit && !alreadyWatchedThis) {
      quotaOverlay.classList.remove('hidden');
      preWatchOverlay.classList.add('hidden');
    } else {
      preWatchOverlay.classList.remove('hidden');
    }

    loadingState.classList.add('hidden');
    watchContent.classList.remove('hidden');
  }

  // Event bindings
  startPlayBtn.addEventListener('click', handleStartButtonClick);

  replayBtn.addEventListener('click', () => {
    if (stillnessTimer) {
      clearInterval(stillnessTimer);
      stillnessTimer = null;
    }
    sendTelemetryEnd('stay');
    resetTelemetrySession();
    if (videoData.type === 'demo') {
      demoElapsed = 0;
    } else {
      realVideo.currentTime = 0;
    }
    startPlaybackNow();
  });

  realVideo.addEventListener('play', () => {
    isPlaying = true;
    realVideo.playbackRate = 1;
    reportStart();
    startStareMonitor();
  });

  realVideo.addEventListener('pause', () => {
    isPlaying = false;
    stopStareMonitor();
  });

  realVideo.addEventListener('timeupdate', () => {
    if (realVideo.duration > 0) {
      updateRetentionProgress(realVideo.currentTime, realVideo.duration);
    }
  });

  realVideo.addEventListener('ratechange', () => {
    if (realVideo.playbackRate !== 1) {
      realVideo.playbackRate = 1;
    }
  });

  realVideo.addEventListener('ended', () => {
    showStillness();
  });

  realVideo.addEventListener('error', () => {
    if (realVideo.getAttribute('src')) {
      preWatchOverlay.classList.remove('hidden');
      preWatchTitle.textContent = '影片暫時無法播放';
      preWatchText.textContent = '檔案格式可能不被目前瀏覽器支援，或檔案已遺失。';
      startPlayBtn.classList.add('hidden');
    }
  });

  demoCanvas.addEventListener('click', () => {
    if (whisperBar.classList.contains('hidden')) return;
    clearStareFade();
  });

  whisperBar.addEventListener('click', () => {
    clearStareFade();
  });

  realVideo.addEventListener('click', () => {
    if (!whisperBar.classList.contains('hidden')) {
      clearStareFade();
    }
  });

  audioOnlyBtn.addEventListener('click', () => {
    clearStareFade();
    audioCurtain.classList.remove('hidden');
  });

  closeCurtainBtn.addEventListener('click', () => {
    audioCurtain.classList.add('hidden');
    clearStareFade();
  });

  demoTogglePlayBtn.addEventListener('click', () => {
    if (!videoData || videoData.type !== 'demo') return;
    if (isPlaying) {
      isPlaying = false;
      stopStareMonitor();
      if (demoRaf) {
        cancelAnimationFrame(demoRaf);
        demoRaf = null;
      }
      demoTogglePlayBtn.textContent = '繼續播放';
    } else {
      const totalDur = Math.max(15, Number(videoData.durationSec) || 40);
      if (demoElapsed >= totalDur) demoElapsed = 0;
      isPlaying = true;
      demoLastTs = 0;
      demoTogglePlayBtn.textContent = '暫停';
      startStareMonitor();
      demoRaf = requestAnimationFrame(demoTick);
    }
  });

  demoSoundBtn.addEventListener('click', () => {
    if (demoSoundOn) {
      stopDemoSound();
    } else {
      startDemoSound();
    }
  });

  // Mark internal navigation links as "stay" (opposite of post-watch exit KPI)
  document.addEventListener('click', (evt) => {
    const link = evt.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('/')) {
      sendTelemetryEnd('stay');
    }
  });

  // Closing the tab/window after watching counts as a post-watch exit (ultimate KPI!)
  window.addEventListener('pagehide', () => {
    sendTelemetryEnd('exit');
  });

  window.addEventListener('beforeunload', () => {
    if (preWatchTimer) clearInterval(preWatchTimer);
    if (stillnessTimer) clearInterval(stillnessTimer);
    stopWatchClock();
    stopStareMonitor();
    if (demoRaf) cancelAnimationFrame(demoRaf);
    if (demoAudioCtx) {
      try {
        demoAudioCtx.close();
      } catch {
        // ignore
      }
    }
  });

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) {
      loadingState.textContent = '缺少影片編號，請從放映目錄重新選擇。';
      return;
    }

    try {
      config = await fetchConfig();
      hydrateHeader(config);

      const res = await fetch(`/api/videos/${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!res.ok) {
        loadingState.textContent = '找不到這支影片，可能已經被站長隱藏或移除了。';
        return;
      }
      const data = await res.json();
      videoData = data.video;
      setupPlayer();
    } catch {
      loadingState.textContent = '讀取影片資訊失敗，請稍後再試。';
    }
  }

  init();
})();
