(function () {
  'use strict';

  const {
    escapeHtml,
    formatDate,
    formatDuration,
    fetchConfig,
    hydrateHeader,
    getDailyWatchState
  } = window.Unfocus;

  let currentCategory = '';
  let currentSort = 'algo';
  let inspectorOpen = false;
  let lastVideos = [];
  let lastWeights = null;
  let config = null;
  let screenLockTimer = null;

  const screenLockOverlay = document.getElementById('screenLockOverlay');
  const screenLockCountdown = document.getElementById('screenLockCountdown');
  const screenLockFill = document.getElementById('screenLockFill');

  const containerEl = document.getElementById('catalogContainer');
  const endEl = document.getElementById('catalogEnd');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const sortToggleBtn = document.getElementById('sortToggleBtn');
  const algoInspectorBtn = document.getElementById('algoInspectorBtn');
  const algoInspectorPanel = document.getElementById('algoInspectorPanel');
  const algoFormulaText = document.getElementById('algoFormulaText');
  const rerollAlgoBtn = document.getElementById('rerollAlgoBtn');
  const manifestoBtn = document.getElementById('toggleManifestoBtn');
  const manifestoPanel = document.getElementById('manifestoPanel');
  const quotaIndicator = document.getElementById('quotaIndicator');
  const quotaBanner = document.getElementById('quotaLimitBanner');
  const quotaBannerCount = document.getElementById('quotaBannerCount');
  const quotaBannerLimit = document.getElementById('quotaBannerLimit');

  function pctLabel(weight) {
    return `${Math.round((Number(weight) || 0) * 100)}%`;
  }

  function startScreenLock(seconds) {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    if (total <= 0) return;

    let remaining = total;
    document.body.classList.add('is-screen-locked');
    screenLockCountdown.textContent = String(remaining);
    screenLockFill.style.width = '0%';
    screenLockOverlay.classList.remove('hidden');

    // Trigger CSS width transition smoothly on next tick
    requestAnimationFrame(() => {
      screenLockFill.style.width = `${Math.round((1 / total) * 100)}%`;
    });

    if (screenLockTimer) clearInterval(screenLockTimer);
    screenLockTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(screenLockTimer);
        screenLockTimer = null;
        screenLockFill.style.width = '100%';
        screenLockOverlay.classList.add('hidden');
        document.body.classList.remove('is-screen-locked');
      } else {
        screenLockCountdown.textContent = String(remaining);
        const doneRatio = Math.min(1, (total - remaining + 1) / total);
        screenLockFill.style.width = `${Math.round(doneRatio * 100)}%`;
      }
    }, 1000);
  }

  function updateAlgoFormula() {
    if (!lastWeights) {
      algoFormulaText.textContent = '推薦公式：隨機 70% + 片長 12% + 離站KPI 12% + 留存 6%';
      return;
    }
    algoFormulaText.textContent =
      `推薦公式：隨機 ${pctLabel(lastWeights.random)} + 片長 ${pctLabel(lastWeights.length)} + 離站KPI ${pctLabel(lastWeights.exitRate)} + 留存 ${pctLabel(lastWeights.retention)}`;
  }

  function updateSortUi() {
    sortToggleBtn.textContent =
      currentSort === 'algo' ? '排序：反常推薦（隨機為主）' : '排序：最新上架';
    rerollAlgoBtn.classList.toggle('hidden', currentSort !== 'algo');
  }

  function updateQuotaUi() {
    if (!config || !config.dailyLimit || config.dailyLimit <= 0) {
      quotaIndicator.classList.add('hidden');
      quotaBanner.classList.add('hidden');
      return;
    }
    const state = getDailyWatchState();
    quotaIndicator.textContent = `今日已看 ${state.count} / ${config.dailyLimit} 支`;
    quotaIndicator.classList.remove('hidden');

    if (state.count >= config.dailyLimit) {
      quotaBannerCount.textContent = String(state.count);
      quotaBannerLimit.textContent = String(config.dailyLimit);
      quotaBanner.classList.remove('hidden');
    } else {
      quotaBanner.classList.add('hidden');
    }
  }

  function renderVideos(videos) {
    if (!Array.isArray(videos) || videos.length === 0) {
      containerEl.innerHTML = '<div class="empty-state">這個分類目前沒有影片。沒關係，什麼都不看也很好。</div>';
      endEl.classList.add('hidden');
      return;
    }

    const itemsHtml = videos
      .map((video, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const noteHtml = video.note
          ? `<p class="catalog-note">${escapeHtml(video.note)}</p>`
          : '';
        const dateText = formatDate(video.publishedAt || video.createdAt);
        const durText = formatDuration(video.durationSec);
        const demoSuffix = video.type === 'demo' ? ' · 示範' : '';

        let breakdownHtml = '';
        if (inspectorOpen && video.algoBreakdown) {
          const b = video.algoBreakdown;
          const total = Math.max(0.0001, Number(b.totalScore) || 0.0001);
          const wRand = ((b.randomPart / total) * 100).toFixed(1);
          const wLen = ((b.lengthPart / total) * 100).toFixed(1);
          const wExit = ((b.exitPart / total) * 100).toFixed(1);
          const wRet = ((b.retentionPart / total) * 100).toFixed(1);
          const exitNote = b.exitSamples > 0 ? `${b.exitRatePct}%` : '樣本不足(中立)';

          breakdownHtml = `
            <div class="algo-item-breakdown">
              <span>總分 ${b.totalScore.toFixed(3)}</span>
              <span>隨機 +${b.randomPart.toFixed(3)}</span>
              <span>片長 +${b.lengthPart.toFixed(3)}</span>
              <span>離站KPI(${escapeHtml(exitNote)}) +${b.exitPart.toFixed(3)}</span>
              <span>留存(${b.avgRetentionPct}%) +${b.retentionPart.toFixed(3)}</span>
              <div class="algo-score-bar" aria-hidden="true">
                <div class="algo-seg-random" style="width:${wRand}%"></div>
                <div class="algo-seg-length" style="width:${wLen}%"></div>
                <div class="algo-seg-exit" style="width:${wExit}%"></div>
                <div class="algo-seg-retention" style="width:${wRet}%"></div>
              </div>
            </div>
          `;
        }

        return `
          <li class="catalog-item">
            <a class="catalog-link" href="/watch?id=${encodeURIComponent(video.id)}">
              <span class="catalog-index">${num}</span>
              <div class="catalog-main">
                <div class="catalog-title-row">
                  <span class="catalog-tag">[${escapeHtml(video.category)}]</span>
                  <span class="catalog-title">${escapeHtml(video.title)}</span>
                </div>
                ${noteHtml}
                ${breakdownHtml}
              </div>
              <div class="catalog-meta">
                <div>${escapeHtml(dateText)}${escapeHtml(demoSuffix)}</div>
                <div>${escapeHtml(durText)}</div>
              </div>
            </a>
          </li>
        `;
      })
      .join('');

    containerEl.innerHTML = `<ol class="catalog-list">${itemsHtml}</ol>`;
    endEl.classList.remove('hidden');
  }

  async function loadCatalog(category) {
    containerEl.innerHTML = '<div class="empty-state">正在翻閱目錄⋯</div>';
    endEl.classList.add('hidden');
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      params.set('sort', currentSort);
      const res = await fetch(`/api/videos?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('讀取失敗');
      const data = await res.json();
      lastVideos = data.videos || [];
      lastWeights = data.weights || null;
      updateAlgoFormula();
      renderVideos(lastVideos);
    } catch {
      containerEl.innerHTML = '<div class="empty-state">暫時讀取不到放映目錄，請稍後再試。</div>';
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-category') || '';
      if (next === currentCategory) return;
      currentCategory = next;
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      loadCatalog(currentCategory);
    });
  });

  sortToggleBtn.addEventListener('click', () => {
    currentSort = currentSort === 'algo' ? 'latest' : 'algo';
    updateSortUi();
    loadCatalog(currentCategory);
  });

  algoInspectorBtn.addEventListener('click', () => {
    inspectorOpen = !inspectorOpen;
    algoInspectorPanel.classList.toggle('hidden', !inspectorOpen);
    algoInspectorBtn.textContent = inspectorOpen ? '收起透視' : '演算法透視';
    updateAlgoFormula();
    renderVideos(lastVideos);
  });

  rerollAlgoBtn.addEventListener('click', () => {
    currentSort = 'algo';
    updateSortUi();
    loadCatalog(currentCategory);
  });

  manifestoBtn.addEventListener('click', () => {
    const isHidden = manifestoPanel.classList.toggle('hidden');
    manifestoBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  async function init() {
    updateSortUi();
    try {
      config = await fetchConfig();
      hydrateHeader(config);
      updateQuotaUi();
      if (config && config.screenLockSec > 0) {
        startScreenLock(config.screenLockSec);
      }
    } catch {
      // Keep default header
    }
    await loadCatalog(currentCategory);
  }

  init();
})();
