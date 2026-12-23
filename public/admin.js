(function () {
  'use strict';

  const SESSION_KEY = 'unfocus_admin_password';

  const {
    escapeHtml,
    formatDate,
    formatDuration,
    formatBytes,
    detectVideoDuration,
    uploadVideoWithProgress,
    resetDailyWatchState
  } = window.Unfocus;

  let adminPassword = sessionStorage.getItem(SESSION_KEY) || '';
  let allVideos = [];
  let currentSettings = null;
  let analyticsData = null;
  let admSelectedFile = null;
  let admDetectedDuration = 0;

  const loginSection = document.getElementById('loginSection');
  const loginForm = document.getElementById('loginForm');
  const passwordInput = document.getElementById('adminPasswordInput');
  const loginMsg = document.getElementById('loginMsg');
  const logoutBtn = document.getElementById('logoutBtn');
  const adminWorkspace = document.getElementById('adminWorkspace');

  const tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = {
    upload: document.getElementById('tab-upload'),
    analytics: document.getElementById('tab-analytics'),
    pending: document.getElementById('tab-pending'),
    manage: document.getElementById('tab-manage'),
    settings: document.getElementById('tab-settings')
  };
  const pendingCountPill = document.getElementById('pendingCountPill');
  const pendingList = document.getElementById('pendingList');
  const manageList = document.getElementById('manageList');

  // Analytics elements
  const kpiExitRate = document.getElementById('kpiExitRate');
  const kpiExitSub = document.getElementById('kpiExitSub');
  const kpiAvgRetention = document.getElementById('kpiAvgRetention');
  const kpiAvgDuration = document.getElementById('kpiAvgDuration');
  const kpiTotalStarts = document.getElementById('kpiTotalStarts');
  const compareChartWrap = document.getElementById('compareChartWrap');
  const retentionVideoSelect = document.getElementById('retentionVideoSelect');
  const retentionChartWrap = document.getElementById('retentionChartWrap');
  const retentionCaption = document.getElementById('retentionCaption');
  const adminRerollBtn = document.getElementById('adminRerollBtn');
  const resetMetricsBtn = document.getElementById('resetMetricsBtn');
  const adminAlgoFormula = document.getElementById('adminAlgoFormula');
  const adminRankList = document.getElementById('adminRankList');
  const analyticsMsg = document.getElementById('analyticsMsg');

  // Upload form elements
  const admForm = document.getElementById('adminUploadForm');
  const admFile = document.getElementById('admFile');
  const admDropZone = document.getElementById('admDropZone');
  const admFileInfo = document.getElementById('admFileInfo');
  const admLimitHint = document.getElementById('admLimitHint');
  const admTitle = document.getElementById('admTitle');
  const admCategory = document.getElementById('admCategory');
  const admAuthor = document.getElementById('admAuthor');
  const admNote = document.getElementById('admNote');
  const admProgressWrap = document.getElementById('admProgressWrap');
  const admProgressBar = document.getElementById('admProgressBar');
  const admUploadMsg = document.getElementById('admUploadMsg');
  const admUploadBtn = document.getElementById('admUploadBtn');

  // Settings form elements
  const settingsForm = document.getElementById('settingsForm');
  const setSiteTitle = document.getElementById('setSiteTitle');
  const setSiteSubtitle = document.getElementById('setSiteSubtitle');
  const setAllowSubmissions = document.getElementById('setAllowSubmissions');
  const setScreenLockSec = document.getElementById('setScreenLockSec');
  const setPreWatchDelay = document.getElementById('setPreWatchDelay');
  const setPostWatchDelay = document.getElementById('setPostWatchDelay');
  const setAntiStareEnabled = document.getElementById('setAntiStareEnabled');
  const setAntiStareDelay = document.getElementById('setAntiStareDelay');
  const setDailyLimit = document.getElementById('setDailyLimit');
  const setMaxUploadMb = document.getElementById('setMaxUploadMb');
  const setAlgoRandom = document.getElementById('setAlgoRandom');
  const setAlgoLength = document.getElementById('setAlgoLength');
  const setAlgoExit = document.getElementById('setAlgoExit');
  const setAlgoRetention = document.getElementById('setAlgoRetention');
  const settingsMsg = document.getElementById('settingsMsg');
  const resetLocalQuotaBtn = document.getElementById('resetLocalQuotaBtn');

  function showBox(el, text) {
    el.textContent = text;
    el.classList.remove('hidden');
  }

  function adminHeaders(extra) {
    return Object.assign({ 'X-Admin-Password': adminPassword }, extra || {});
  }

  function switchTab(name) {
    tabBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === name);
    });
    Object.keys(tabPanels).forEach((key) => {
      tabPanels[key].classList.toggle('hidden', key !== name);
    });
    if (name === 'analytics' && adminPassword) {
      loadAnalytics().catch((err) => showBox(analyticsMsg, err.message || '讀取圖表失敗。'));
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  function fillSettingsForm(settings) {
    currentSettings = settings;
    const brandTitle = document.getElementById('siteTitleText');
    if (brandTitle && settings.siteTitle) brandTitle.textContent = settings.siteTitle;

    setSiteTitle.value = settings.siteTitle || '';
    setSiteSubtitle.value = settings.siteSubtitle || '';
    setAllowSubmissions.checked = Boolean(settings.allowPublicSubmissions);
    setScreenLockSec.value = String(settings.screenLockSec ?? 5);
    setPreWatchDelay.value = String(settings.preWatchDelaySec ?? 5);
    setPostWatchDelay.value = String(settings.postWatchStillnessSec ?? 10);
    setAntiStareEnabled.checked = Boolean(settings.antiStareEnabled);
    setAntiStareDelay.value = String(settings.antiStareDelaySec ?? 20);
    setDailyLimit.value = String(settings.dailyLimit ?? 3);
    setMaxUploadMb.value = String(settings.maxUploadMb ?? 200);
    setAlgoRandom.value = String(settings.algoRandomWeight ?? 70);
    setAlgoLength.value = String(settings.algoLengthWeight ?? 12);
    setAlgoExit.value = String(settings.algoExitWeight ?? 12);
    setAlgoRetention.value = String(settings.algoRetentionWeight ?? 6);
    admLimitHint.textContent = `單檔上限 ${settings.maxUploadMb || 200} MB。`;
  }

  function shortLabel(str, maxLen) {
    const chars = Array.from(String(str || ''));
    if (chars.length <= maxLen) return chars.join('');
    return chars.slice(0, maxLen).join('') + '…';
  }

  function renderCompareChart(videos) {
    if (!videos || videos.length === 0) {
      compareChartWrap.innerHTML = '<div class="empty-state">尚無影片可比較。</div>';
      return;
    }

    const rowH = 54;
    const padTop = 18;
    const padBottom = 26;
    const padLeft = 170;
    const padRight = 56;
    const width = 660;
    const height = padTop + padBottom + videos.length * rowH;
    const plotW = width - padLeft - padRight;

    const gridTicks = [0, 25, 50, 75, 100];
    const gridSvg = gridTicks
      .map((pct) => {
        const x = padLeft + (pct / 100) * plotW;
        return `
          <line x1="${x}" y1="${padTop - 4}" x2="${x}" y2="${height - padBottom}" stroke="#dcd8ce" stroke-width="1" stroke-dasharray="${pct === 0 ? '' : '3,3'}" />
          <text x="${x}" y="${height - 8}" text-anchor="middle" fill="#6e6c66" font-family="ui-monospace, monospace" font-size="11">${pct}%</text>
        `;
      })
      .join('');

    const rowsSvg = videos
      .map((v, idx) => {
        const y0 = padTop + idx * rowH;
        const s = v.summary || {};
        const retW = Math.max(0, Math.min(100, s.avgRetentionPct || 0)) / 100 * plotW;
        const exitW = Math.max(0, Math.min(100, s.exitRatePct || 0)) / 100 * plotW;
        const label = escapeHtml(shortLabel(v.title, 10));
        const durText = escapeHtml(formatDuration(v.durationSec));
        const retLabel = `${s.avgRetentionPct || 0}%`;
        const exitLabel = s.exitSamples > 0 ? `${s.exitRatePct || 0}%` : '—';

        return `
          <g>
            <text x="${padLeft - 10}" y="${y0 + 18}" text-anchor="end" fill="#1e1e1c" font-size="12">${label}</text>
            <text x="${padLeft - 10}" y="${y0 + 34}" text-anchor="end" fill="#6e6c66" font-family="ui-monospace, monospace" font-size="10">[${escapeHtml(v.category)}] · 片長 ${durText}</text>

            <rect x="${padLeft}" y="${y0 + 6}" width="${plotW}" height="12" fill="#efece4" />
            <rect x="${padLeft}" y="${y0 + 6}" width="${retW.toFixed(1)}" height="12" fill="#8f8b80" />
            <text x="${(padLeft + retW + 6).toFixed(1)}" y="${y0 + 16}" fill="#6e6c66" font-family="ui-monospace, monospace" font-size="10">${retLabel}</text>

            <rect x="${padLeft}" y="${y0 + 23}" width="${plotW}" height="12" fill="#efece4" />
            <rect x="${padLeft}" y="${y0 + 23}" width="${exitW.toFixed(1)}" height="12" fill="#1e1e1c" />
            <text x="${(padLeft + exitW + 6).toFixed(1)}" y="${y0 + 33}" fill="#1e1e1c" font-family="ui-monospace, monospace" font-size="10" font-weight="600">${exitLabel}</text>
          </g>
        `;
      })
      .join('');

    compareChartWrap.innerHTML = `
      <svg class="svg-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="各影片留存率與離站率比較圖">
        ${gridSvg}
        ${rowsSvg}
      </svg>
    `;
  }

  function renderRetentionCurve(video) {
    if (!video || !video.summary) {
      retentionChartWrap.innerHTML = '<div class="empty-state">沒有可顯示的留存曲線資料。</div>';
      retentionCaption.textContent = '';
      return;
    }

    const s = video.summary;
    const pts = Array.isArray(s.bucketsPct) && s.bucketsPct.length === 10
      ? s.bucketsPct
      : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    const width = 660;
    const height = 220;
    const padLeft = 42;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const coords = pts.map((val, idx) => {
      const x = padLeft + (idx / 9) * plotW;
      const y = padTop + (1 - Math.max(0, Math.min(100, val)) / 100) * plotH;
      return { x, y, val, pctLabel: `${(idx + 1) * 10}%` };
    });

    const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

    const yGrid = [0, 25, 50, 75, 100]
      .map((val) => {
        const y = padTop + (1 - val / 100) * plotH;
        return `
          <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#dcd8ce" stroke-width="1" stroke-dasharray="${val === 0 ? '' : '3,3'}" />
          <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" fill="#6e6c66" font-family="ui-monospace, monospace" font-size="10">${val}%</text>
        `;
      })
      .join('');

    const xLabels = coords
      .map(
        (p) =>
          `<text x="${p.x.toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#6e6c66" font-family="ui-monospace, monospace" font-size="10">${p.pctLabel}</text>`
      )
      .join('');

    const dots = coords
      .map(
        (p) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#1e1e1c"><title>${p.pctLabel} 進度留存 ${p.val}%</title></circle>`
      )
      .join('');

    retentionChartWrap.innerHTML = `
      <svg class="svg-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="影片留存曲線">
        ${yGrid}
        <path d="${areaPath}" fill="rgba(44, 43, 40, 0.12)" />
        <path d="${linePath}" fill="none" stroke="#1e1e1c" stroke-width="2" />
        ${dots}
        ${xLabels}
      </svg>
    `;

    const exitText = s.exitSamples > 0 ? `${s.exitRatePct}%（${s.postWatchExits} 離站 / ${s.postWatchStays} 留站）` : '尚無樣本';
    retentionCaption.textContent =
      `片長 ${formatDuration(video.durationSec)} · 播放 ${s.starts} 次 · 平均觀看 ${formatDuration(s.avgWatchSec)}（留存 ${s.avgRetentionPct}%）· 完播率 ${s.completionRatePct}% · 終極離站 KPI：${exitText}`;
  }

  function renderRankingList(ranking, weights) {
    if (weights) {
      adminAlgoFormula.textContent =
        `目前公式：隨機 ${Math.round(weights.random * 100)}% + 片長 ${Math.round(weights.length * 100)}% + 離站KPI ${Math.round(weights.exitRate * 100)}% + 留存 ${Math.round(weights.retention * 100)}%`;
    }
    if (!ranking || ranking.length === 0) {
      adminRankList.innerHTML = '<li class="rank-item">目前沒有已上架的影片可供排序。</li>';
      return;
    }

    adminRankList.innerHTML = ranking
      .map((item, idx) => {
        const b = item.algoBreakdown || {};
        return `
          <li class="rank-item">
            <div class="rank-item-top">
              <span><strong>#${idx + 1}</strong> [${escapeHtml(item.category)}] ${escapeHtml(item.title)}</span>
              <span style="font-family: var(--mono); font-size: 0.8rem;">總分 ${(b.totalScore || 0).toFixed(3)}</span>
            </div>
            <div class="rank-item-meta">
              隨機 +${(b.randomPart || 0).toFixed(3)} · 片長(${formatDuration(item.durationSec)}) +${(b.lengthPart || 0).toFixed(3)} · 離站KPI(${b.exitSamples > 0 ? `${b.exitRatePct}%` : '中立'}) +${(b.exitPart || 0).toFixed(3)} · 留存(${b.avgRetentionPct || 0}%) +${(b.retentionPart || 0).toFixed(3)}
            </div>
          </li>
        `;
      })
      .join('');
  }

  function renderAnalytics(data) {
    analyticsData = data;
    const t = data.totals || {};
    kpiExitRate.textContent = t.exitSamples > 0 ? `${t.overallExitRatePct}%` : '—';
    kpiExitSub.textContent = `共 ${t.totalExits || 0} 次看完直接離站 / ${t.totalStays || 0} 次繼續留站（越高越厲害）`;
    kpiAvgRetention.textContent = t.totalStarts > 0 ? `${t.avgRetentionPct}%` : '—';
    kpiAvgDuration.textContent = formatDuration(t.avgDurationSec || 0);
    kpiTotalStarts.textContent = String(t.totalStarts || 0);

    const videos = data.videos || [];
    renderCompareChart(videos);

    const prevId = retentionVideoSelect.value;
    retentionVideoSelect.innerHTML = videos
      .map(
        (v) =>
          `<option value="${escapeHtml(v.id)}">[${escapeHtml(v.category)}] ${escapeHtml(v.title)}</option>`
      )
      .join('');
    if (prevId && videos.some((v) => v.id === prevId)) {
      retentionVideoSelect.value = prevId;
    }
    const selected = videos.find((v) => v.id === retentionVideoSelect.value) || videos[0];
    renderRetentionCurve(selected);
    renderRankingList(data.sampleRanking || [], data.weights);
  }

  async function loadAnalytics() {
    analyticsMsg.classList.add('hidden');
    const res = await fetch('/api/admin/analytics', {
      cache: 'no-store',
      headers: adminHeaders()
    });
    if (res.status === 401) {
      logout();
      throw new Error('密碼已失效，請重新登入。');
    }
    if (!res.ok) throw new Error('無法讀取統計資料。');
    const data = await res.json();
    renderAnalytics(data);
  }

  function statusLabelText(status) {
    if (status === 'published') return '已上架';
    if (status === 'pending') return '待審查';
    return '已隱藏';
  }

  function renderPending() {
    const pending = allVideos.filter((v) => v.status === 'pending');
    pendingCountPill.textContent = `(${pending.length})`;

    if (pending.length === 0) {
      pendingList.innerHTML = '<div class="empty-state">目前沒有待審的訪客投稿。</div>';
      return;
    }

    pendingList.innerHTML = pending
      .map((v) => {
        const previewHtml =
          v.type === 'file' && v.filename
            ? `<video class="admin-preview" controls preload="metadata" src="/media/${encodeURIComponent(
                v.filename
              )}?adminKey=${encodeURIComponent(adminPassword)}"></video>`
            : '';

        return `
          <div class="admin-card" data-id="${escapeHtml(v.id)}">
            <div class="admin-card-header">
              <div class="admin-card-title">[${escapeHtml(v.category)}] ${escapeHtml(v.title)}</div>
              <div class="admin-card-meta">${escapeHtml(v.author)} · ${escapeHtml(
          formatDate(v.createdAt)
        )} · ${escapeHtml(formatDuration(v.durationSec))} · ${escapeHtml(formatBytes(v.sizeBytes))}</div>
            </div>
            ${v.note ? `<p class="admin-card-note">${escapeHtml(v.note)}</p>` : ''}
            ${previewHtml}
            <div class="admin-actions">
              <button type="button" class="btn btn-primary btn-sm" data-action="approve" data-id="${escapeHtml(
                v.id
              )}">通過上架</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="delete" data-id="${escapeHtml(
                v.id
              )}">拒絕並刪除</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderManage() {
    const items = allVideos.filter((v) => v.status !== 'pending');
    if (items.length === 0) {
      manageList.innerHTML = '<div class="empty-state">目前還沒有影片，去「站長上傳」新增第一支吧。</div>';
      return;
    }

    manageList.innerHTML = items
      .map((v) => {
        const isLive = v.status === 'published';
        const toggleLabel = isLive ? '先隱藏' : '重新上架';
        const nextStatus = isLive ? 'hidden' : 'published';
        const viewLink = isLive
          ? `<a class="btn btn-ghost btn-sm" href="/watch?id=${encodeURIComponent(v.id)}" target="_blank">開啟觀看頁</a>`
          : '';

        return `
          <div class="admin-card" data-id="${escapeHtml(v.id)}">
            <div class="admin-card-header">
              <div class="admin-card-title">
                <span class="status-label ${isLive ? 'status-label-live' : ''}">${statusLabelText(
          v.status
        )}</span>
                [${escapeHtml(v.category)}] ${escapeHtml(v.title)}
              </div>
              <div class="admin-card-meta">${escapeHtml(v.author)} · ${escapeHtml(
          formatDate(v.publishedAt || v.createdAt)
        )} · ${escapeHtml(formatDuration(v.durationSec))} · ${escapeHtml(formatBytes(v.sizeBytes))}</div>
            </div>
            ${v.note ? `<p class="admin-card-note">${escapeHtml(v.note)}</p>` : ''}
            <div class="admin-actions">
              ${viewLink}
              <button type="button" class="btn btn-sm" data-action="set-status" data-status="${nextStatus}" data-id="${escapeHtml(
          v.id
        )}">${toggleLabel}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="delete" data-id="${escapeHtml(
                v.id
              )}">永久刪除</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  async function refreshAdminData() {
    const res = await fetch('/api/admin/videos', {
      cache: 'no-store',
      headers: adminHeaders()
    });
    if (res.status === 401) {
      logout();
      throw new Error('密碼已失效，請重新登入。');
    }
    if (!res.ok) {
      throw new Error('讀取後台資料失敗。');
    }
    const data = await res.json();
    allVideos = data.videos || [];
    if (data.settings) fillSettingsForm(data.settings);
    renderPending();
    renderManage();
  }

  async function handleCardAction(evt) {
    const btn = evt.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    if (!id) return;

    btn.disabled = true;
    try {
      if (action === 'approve') {
        const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: adminHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ status: 'published' })
        });
        if (!res.ok) throw new Error('核准失敗');
        await refreshAdminData();
      } else if (action === 'set-status') {
        const nextStatus = btn.getAttribute('data-status');
        const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: adminHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ status: nextStatus })
        });
        if (!res.ok) throw new Error('更新狀態失敗');
        await refreshAdminData();
      } else if (action === 'delete') {
        const ok = window.confirm('確定要永久刪除這支影片與檔案嗎？此操作無法復原。');
        if (!ok) {
          btn.disabled = false;
          return;
        }
        const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: adminHeaders()
        });
        if (!res.ok) throw new Error('刪除失敗');
        await refreshAdminData();
      }
    } catch (err) {
      window.alert(err.message || '操作失敗');
      btn.disabled = false;
    }
  }

  pendingList.addEventListener('click', handleCardAction);
  manageList.addEventListener('click', handleCardAction);

  function showWorkspace() {
    loginSection.classList.add('hidden');
    adminWorkspace.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
  }

  function logout() {
    adminPassword = '';
    sessionStorage.removeItem(SESSION_KEY);
    adminWorkspace.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    loginSection.classList.remove('hidden');
    passwordInput.value = '';
  }

  logoutBtn.addEventListener('click', logout);

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const candidate = passwordInput.value;
    loginMsg.classList.add('hidden');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: candidate })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return showBox(loginMsg, data.error || '密碼不正確。');
      }
      adminPassword = candidate;
      sessionStorage.setItem(SESSION_KEY, adminPassword);
      showWorkspace();
      await refreshAdminData();
    } catch {
      showBox(loginMsg, '無法連線到伺服器。');
    }
  });

  // Upload handlers
  async function pickAdminFile(file) {
    if (!file) return;
    admSelectedFile = file;
    admFileInfo.textContent = `已選擇：${file.name}（${formatBytes(file.size)}）· 偵測片長中⋯`;
    admDetectedDuration = await detectVideoDuration(file);
    const durText = admDetectedDuration ? ` · 約 ${formatDuration(admDetectedDuration)}` : '';
    admFileInfo.textContent = `已選擇：${file.name}（${formatBytes(file.size)}${durText}）`;
  }

  admDropZone.addEventListener('click', () => admFile.click());
  admFile.addEventListener('change', () => {
    if (admFile.files && admFile.files[0]) pickAdminFile(admFile.files[0]);
  });

  admDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    admDropZone.classList.add('is-dragover');
  });
  admDropZone.addEventListener('dragleave', () => admDropZone.classList.remove('is-dragover'));
  admDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    admDropZone.classList.remove('is-dragover');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      pickAdminFile(e.dataTransfer.files[0]);
    }
  });

  admForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!admSelectedFile) return showBox(admUploadMsg, '請先選擇影片檔案。');
    const maxMb = (currentSettings && currentSettings.maxUploadMb) || 200;
    if (admSelectedFile.size > maxMb * 1024 * 1024) {
      return showBox(admUploadMsg, `檔案超過上限（${maxMb} MB）。`);
    }
    const title = admTitle.value.trim();
    if (!title) return showBox(admUploadMsg, '請填寫標題。');

    admUploadBtn.disabled = true;
    admProgressWrap.classList.remove('hidden');
    admProgressBar.style.width = '0%';
    showBox(admUploadMsg, '正在上傳影片⋯');

    try {
      await uploadVideoWithProgress({
        url: '/api/admin/videos',
        file: admSelectedFile,
        adminPassword,
        meta: {
          title,
          category: admCategory.value,
          author: admAuthor.value.trim() || '站長',
          note: admNote.value.trim(),
          durationSec: admDetectedDuration
        },
        onProgress: (pct) => {
          admProgressBar.style.width = `${pct}%`;
          showBox(admUploadMsg, `正在上傳影片⋯ ${pct}%`);
        }
      });

      admProgressBar.style.width = '100%';
      showBox(admUploadMsg, '已上傳並上架至放映目錄。');
      admForm.reset();
      admAuthor.value = '站長';
      admSelectedFile = null;
      admDetectedDuration = 0;
      admFileInfo.textContent = '';
      await refreshAdminData();
    } catch (err) {
      showBox(admUploadMsg, err.message || '上傳失敗。');
    } finally {
      admUploadBtn.disabled = false;
    }
  });

  // Analytics controls
  retentionVideoSelect.addEventListener('change', () => {
    if (!analyticsData) return;
    const selected = (analyticsData.videos || []).find((v) => v.id === retentionVideoSelect.value);
    renderRetentionCurve(selected);
  });

  adminRerollBtn.addEventListener('click', async () => {
    analyticsMsg.classList.add('hidden');
    try {
      const res = await fetch('/api/videos?sort=algo', { cache: 'no-store' });
      if (!res.ok) throw new Error('實測失敗');
      const data = await res.json();
      renderRankingList(data.videos || [], data.weights);
      showBox(analyticsMsg, '已重新擲骰一次（每次結果會以隨機為主、加上片長/離站KPI/留存微弱加權）。');
    } catch {
      showBox(analyticsMsg, '重新跑推薦算法失敗。');
    }
  });

  resetMetricsBtn.addEventListener('click', async () => {
    const ok = window.confirm('確定要將所有影片的播放、留存曲線與離站 KPI 歸零嗎？適合在開始正式錄影前重設。');
    if (!ok) return;
    try {
      const res = await fetch('/api/admin/analytics/reset', {
        method: 'POST',
        headers: adminHeaders()
      });
      if (!res.ok) throw new Error('重設失敗');
      await loadAnalytics();
      showBox(analyticsMsg, '已重設全部統計數據。');
    } catch {
      showBox(analyticsMsg, '重設統計數據失敗。');
    }
  });

  // Settings submit
  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    settingsMsg.classList.add('hidden');
    try {
      const payload = {
        siteTitle: setSiteTitle.value.trim(),
        siteSubtitle: setSiteSubtitle.value.trim(),
        allowPublicSubmissions: setAllowSubmissions.checked,
        screenLockSec: Number(setScreenLockSec.value),
        preWatchDelaySec: Number(setPreWatchDelay.value),
        postWatchStillnessSec: Number(setPostWatchDelay.value),
        antiStareEnabled: setAntiStareEnabled.checked,
        antiStareDelaySec: Number(setAntiStareDelay.value),
        dailyLimit: Number(setDailyLimit.value),
        maxUploadMb: Number(setMaxUploadMb.value),
        algoRandomWeight: Number(setAlgoRandom.value),
        algoLengthWeight: Number(setAlgoLength.value),
        algoExitWeight: Number(setAlgoExit.value),
        algoRetentionWeight: Number(setAlgoRetention.value)
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: adminHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return showBox(settingsMsg, data.error || '儲存設定失敗。');
      }
      const data = await res.json();
      fillSettingsForm(data.settings);
      showBox(settingsMsg, '設定已儲存並立即生效。');
    } catch {
      showBox(settingsMsg, '無法連線到伺服器。');
    }
  });

  resetLocalQuotaBtn.addEventListener('click', () => {
    resetDailyWatchState();
    showBox(settingsMsg, '已清除這個瀏覽器的今日觀看計數。');
  });

  // Auto-resume session if saved
  async function init() {
    if (!adminPassword) return;
    try {
      await refreshAdminData();
      showWorkspace();
    } catch {
      logout();
    }
  }

  init();
})();
