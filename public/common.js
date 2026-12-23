(function () {
  'use strict';

  const WATCH_STORAGE_PREFIX = 'unfocus_watched_';

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '—';
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${mins}:${String(rem).padStart(2, '0')}`;
  }

  function formatBytes(bytes) {
    const num = Number(bytes) || 0;
    if (num <= 0) return '示範片';
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function fetchConfig() {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error('無法讀取網站設定');
    }
    return res.json();
  }

  function hydrateHeader(config) {
    const titleEl = document.getElementById('siteTitleText');
    const subtitleEl = document.getElementById('siteSubtitleText');
    const submitNavEl = document.getElementById('navSubmitLink');

    if (config && config.siteTitle) {
      if (titleEl) titleEl.textContent = config.siteTitle;
      const baseTitle = document.title.split('·')[1];
      document.title = baseTitle
        ? `${config.siteTitle} · ${baseTitle.trim()}`
        : config.siteTitle;
    }
    if (config && config.siteSubtitle !== undefined && subtitleEl) {
      subtitleEl.textContent = config.siteSubtitle;
    }
    if (submitNavEl) {
      if (config && config.allowPublicSubmissions) {
        submitNavEl.classList.remove('hidden');
      } else {
        submitNavEl.classList.add('hidden');
      }
    }
  }

  function getDailyWatchState() {
    const key = WATCH_STORAGE_PREFIX + getTodayKey();
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      const ids = Array.isArray(parsed) ? parsed : [];
      return { dateKey: getTodayKey(), ids, count: ids.length };
    } catch {
      return { dateKey: getTodayKey(), ids: [], count: 0 };
    }
  }

  function recordVideoWatched(videoId) {
    if (!videoId) return getDailyWatchState();
    const state = getDailyWatchState();
    if (!state.ids.includes(videoId)) {
      state.ids.push(videoId);
      try {
        localStorage.setItem(WATCH_STORAGE_PREFIX + state.dateKey, JSON.stringify(state.ids));
      } catch {
        // Ignore quota errors
      }
    }
    return { dateKey: state.dateKey, ids: state.ids, count: state.ids.length };
  }

  function resetDailyWatchState() {
    const key = WATCH_STORAGE_PREFIX + getTodayKey();
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  function detectVideoDuration(file) {
    return new Promise((resolve) => {
      if (!file) return resolve(0);
      const url = URL.createObjectURL(file);
      const temp = document.createElement('video');
      temp.preload = 'metadata';

      const cleanup = (sec) => {
        URL.revokeObjectURL(url);
        temp.removeAttribute('src');
        resolve(sec);
      };

      const timer = setTimeout(() => cleanup(0), 6000);

      temp.onloadedmetadata = () => {
        clearTimeout(timer);
        const dur = Number.isFinite(temp.duration) ? Math.round(temp.duration) : 0;
        cleanup(dur);
      };
      temp.onerror = () => {
        clearTimeout(timer);
        cleanup(0);
      };
      temp.src = url;
    });
  }

  function uploadVideoWithProgress({ url, file, meta, adminPassword, onProgress }) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.setRequestHeader('x-filename', encodeURIComponent(file.name || 'video.mp4'));
      xhr.setRequestHeader('x-video-title', encodeURIComponent(meta.title || ''));
      xhr.setRequestHeader('x-video-category', encodeURIComponent(meta.category || '無聊'));
      xhr.setRequestHeader('x-video-note', encodeURIComponent(meta.note || ''));
      xhr.setRequestHeader('x-video-author', encodeURIComponent(meta.author || ''));
      xhr.setRequestHeader('x-video-duration', encodeURIComponent(String(meta.durationSec || 0)));
      if (adminPassword) {
        xhr.setRequestHeader('X-Admin-Password', adminPassword);
      }

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(Math.round((evt.loaded / evt.total) * 100), evt.loaded, evt.total);
        }
      };

      xhr.onload = () => {
        let data = {};
        try {
          data = JSON.parse(xhr.responseText || '{}');
        } catch {
          data = {};
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.error || `上傳失敗（HTTP ${xhr.status}）`));
        }
      };

      xhr.onerror = () => reject(new Error('網路連線中斷，上傳失敗。'));
      xhr.onabort = () => reject(new Error('上傳已取消。'));
      xhr.send(file);
    });
  }

  window.Unfocus = {
    escapeHtml,
    formatDate,
    formatDuration,
    formatBytes,
    fetchConfig,
    hydrateHeader,
    getDailyWatchState,
    recordVideoWatched,
    resetDailyWatchState,
    detectVideoDuration,
    uploadVideoWithProgress
  };
})();
