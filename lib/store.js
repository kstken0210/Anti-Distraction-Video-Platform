'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const DB_TMP_PATH = path.join(DATA_DIR, 'db.json.tmp');

const VALID_CATEGORIES = ['無聊', '新聞', '感悟'];
const VALID_STATUSES = ['published', 'pending', 'hidden'];

const DEFAULT_SETTINGS = {
  siteTitle: '失焦放映室',
  siteSubtitle: '一個不想留住你的影片平臺 — 無算法 · 無熱門 · 無訂閱 · 無數據',
  allowPublicSubmissions: false,
  screenLockSec: 5,
  preWatchDelaySec: 5,
  antiStareEnabled: true,
  antiStareDelaySec: 20,
  postWatchStillnessSec: 10,
  dailyLimit: 3,
  maxUploadMb: 200,
  algoRandomWeight: 70,
  algoLengthWeight: 12,
  algoExitWeight: 12,
  algoRetentionWeight: 6
};

function createEmptyMetrics() {
  return {
    starts: 0,
    totalWatchSec: 0,
    completions: 0,
    postWatchExits: 0,
    postWatchStays: 0,
    buckets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  };
}

function createDemoMetrics(id) {
  if (id === 'demo-boring-rain') {
    return {
      starts: 18,
      totalWatchSec: 690,
      completions: 14,
      postWatchExits: 15,
      postWatchStays: 3,
      buckets: [18, 18, 17, 16, 16, 15, 15, 14, 14, 13]
    };
  }
  if (id === 'demo-news-quiet') {
    return {
      starts: 14,
      totalWatchSec: 392,
      completions: 9,
      postWatchExits: 9,
      postWatchStays: 5,
      buckets: [14, 13, 12, 11, 10, 10, 9, 9, 8, 8]
    };
  }
  if (id === 'demo-thought-phone') {
    return {
      starts: 22,
      totalWatchSec: 946,
      completions: 19,
      postWatchExits: 19,
      postWatchStays: 3,
      buckets: [22, 22, 21, 21, 20, 20, 19, 19, 18, 17]
    };
  }
  if (id === 'demo-boring-duck-fishing') {
    return {
      starts: 26,
      totalWatchSec: 1456,
      completions: 21,
      postWatchExits: 23,
      postWatchStays: 3,
      buckets: [26, 26, 25, 25, 24, 24, 23, 22, 22, 21]
    };
  }
  if (id === 'demo-news-anchor') {
    return {
      starts: 19,
      totalWatchSec: 817,
      completions: 13,
      postWatchExits: 13,
      postWatchStays: 6,
      buckets: [19, 18, 17, 16, 16, 15, 14, 14, 13, 12]
    };
  }
  if (id === 'demo-news-weather') {
    return {
      starts: 15,
      totalWatchSec: 562,
      completions: 11,
      postWatchExits: 11,
      postWatchStays: 4,
      buckets: [15, 15, 14, 13, 13, 12, 12, 11, 11, 10]
    };
  }
  if (id === 'demo-news-archive') {
    return {
      starts: 16,
      totalWatchSec: 632,
      completions: 12,
      postWatchExits: 12,
      postWatchStays: 4,
      buckets: [16, 15, 15, 14, 14, 13, 13, 12, 12, 11]
    };
  }
  if (id === 'demo-boring-kettle') {
    return {
      starts: 11,
      totalWatchSec: 561,
      completions: 9,
      postWatchExits: 10,
      postWatchStays: 1,
      buckets: [11, 11, 11, 10, 10, 10, 9, 9, 9, 9]
    };
  }
  return createEmptyMetrics();
}

function normalizeMetrics(rawMetrics, videoId) {
  if (!rawMetrics || typeof rawMetrics !== 'object') {
    return createDemoMetrics(videoId);
  }
  const buckets = Array.from({ length: 10 }, (_, idx) => {
    const val = Array.isArray(rawMetrics.buckets) ? Number(rawMetrics.buckets[idx]) : 0;
    return Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  });
  return {
    starts: Math.max(0, Math.round(Number(rawMetrics.starts) || 0)),
    totalWatchSec: Math.max(0, Math.round(Number(rawMetrics.totalWatchSec) || 0)),
    completions: Math.max(0, Math.round(Number(rawMetrics.completions) || 0)),
    postWatchExits: Math.max(0, Math.round(Number(rawMetrics.postWatchExits) || 0)),
    postWatchStays: Math.max(0, Math.round(Number(rawMetrics.postWatchStays) || 0)),
    buckets
  };
}

function createSeedVideos() {
  const now = Date.now();
  return [
    {
      id: 'demo-boring-rain',
      title: '窗外下著小雨的灰色下午',
      category: '無聊',
      note: '內建示範片。沒有剪輯，沒有配樂，只有緩慢落下的灰白雨線。你可以把手機放在桌上，偶爾抬頭看一眼。',
      author: '站長',
      type: 'demo',
      demoKind: 'rain',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 45,
      status: 'published',
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-boring-rain')
    },
    {
      id: 'demo-news-quiet',
      title: '今天其實沒什麼非看不可的新聞',
      category: '新聞',
      note: '內建示範片。世界每天都在吵，但真正需要你立刻焦慮的事情少之又少。這段慢速簡報試著替你降一點噪音。',
      author: '站長',
      type: 'demo',
      demoKind: 'news',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 40,
      status: 'published',
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-news-quiet')
    },
    {
      id: 'demo-thought-phone',
      title: '關於為什麼你現在還拿著手機',
      category: '感悟',
      note: '內建示範片。當畫面開始變模糊，不要急著點它恢復清楚。試著問自己：我現在打開螢幕，原本想找什麼？',
      author: '站長',
      type: 'demo',
      demoKind: 'thought',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 50,
      status: 'published',
      createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-thought-phone')
    },
    {
      id: 'demo-boring-duck-fishing',
      title: '一隻咕咕嘎嘎在江邊釣魚',
      category: '無聊',
      note: '一隻不趕時間的咕咕嘎嘎坐在江邊釣魚。浮標偶爾抖一下，但今天大概率什麼都不會上鉤。',
      author: '站長',
      type: 'demo',
      demoKind: 'duck-fishing',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 65,
      status: 'published',
      createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-boring-duck-fishing')
    },
    {
      id: 'demo-news-anchor',
      title: '晚間失焦新聞播報：今日無突發事件',
      category: '新聞',
      note: '單色攝影棚裡的慢速新聞播報。沒有誇張標題，只報那些不需要你立刻生氣或焦慮的小事。',
      author: '站長',
      type: 'demo',
      demoKind: 'news-anchor',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 55,
      status: 'published',
      createdAt: new Date(now - 8 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 8 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-news-anchor')
    },
    {
      id: 'demo-news-weather',
      title: '江岸慢速氣象與潮汐簡報',
      category: '新聞',
      note: '沒有紅色警報與誇張箭頭，只有單色風向指針、江面潮汐波形與發呆建議。',
      author: '站長',
      type: 'demo',
      demoKind: 'news-weather',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 48,
      status: 'published',
      createdAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-news-weather')
    },
    {
      id: 'demo-news-archive',
      title: '昨日舊聞回顧：三天前大家都急著看什麼',
      category: '新聞',
      note: '刻意延遲 72 小時才播報的新聞。很多當時覺得天要塌下來的事，隔三天看其實沒什麼大不了。',
      author: '站長',
      type: 'demo',
      demoKind: 'news-archive',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 52,
      status: 'published',
      createdAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-news-archive')
    },
    {
      id: 'demo-boring-kettle',
      title: '等一壺水慢慢燒開（沒有快轉）',
      category: '無聊',
      note: '看著這只單色水壺從安靜到冒出細煙。看完差不多剛好可以起身去倒一杯溫水。',
      author: '站長',
      type: 'demo',
      demoKind: 'kettle',
      filename: null,
      mimeType: null,
      sizeBytes: 0,
      durationSec: 60,
      status: 'published',
      createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      publishedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      metrics: createDemoMetrics('demo-boring-kettle')
    }
  ];
}

let dbCache = null;

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function saveDb(db) {
  ensureDirs();
  const payload = JSON.stringify(db, null, 2);
  fs.writeFileSync(DB_TMP_PATH, payload, 'utf8');
  fs.renameSync(DB_TMP_PATH, DB_PATH);
  dbCache = db;
}

function normalizeDb(raw) {
  let migrated = false;
  const settings = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw.settings === 'object' && raw.settings !== null) {
    Object.keys(DEFAULT_SETTINGS).forEach((key) => {
      if (raw.settings[key] !== undefined) {
        settings[key] = raw.settings[key];
      } else {
        migrated = true;
      }
    });
  } else {
    migrated = true;
  }

  const rawVideos = Array.isArray(raw && raw.videos) ? raw.videos : [];
  const videos = rawVideos.map((v) => {
    if (!v || typeof v !== 'object') return v;
    if (!v.metrics || typeof v.metrics !== 'object') {
      migrated = true;
    }
    return {
      ...v,
      metrics: normalizeMetrics(v.metrics, v.id)
    };
  });

  // One-time demo seed migration: append newly added built-in demos without resurrecting deleted ones
  let seededDemoIds;
  if (raw && Array.isArray(raw.seededDemoIds)) {
    seededDemoIds = raw.seededDemoIds.filter((id) => typeof id === 'string');
  } else {
    seededDemoIds = videos.filter((v) => v && v.type === 'demo' && v.id).map((v) => v.id);
    migrated = true;
  }

  const seededSet = new Set(seededDemoIds);
  const existingIds = new Set(videos.map((v) => v && v.id).filter(Boolean));
  for (const seedVideo of createSeedVideos()) {
    if (!seededSet.has(seedVideo.id)) {
      if (!existingIds.has(seedVideo.id)) {
        videos.push(seedVideo);
        existingIds.add(seedVideo.id);
      }
      seededDemoIds.push(seedVideo.id);
      seededSet.add(seedVideo.id);
      migrated = true;
    }
  }

  return { db: { settings, videos, seededDemoIds }, migrated };
}

function initStore() {
  ensureDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seedVideos = createSeedVideos();
    const initial = {
      settings: { ...DEFAULT_SETTINGS },
      videos: seedVideos,
      seededDemoIds: seedVideos.map((v) => v.id)
    };
    saveDb(initial);
    return initial;
  }

  const rawText = fs.readFileSync(DB_PATH, 'utf8');
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const backupPath = path.join(DATA_DIR, `db.corrupt.${Date.now()}.json`);
    fs.copyFileSync(DB_PATH, backupPath);
    const seedVideos = createSeedVideos();
    const fresh = {
      settings: { ...DEFAULT_SETTINGS },
      videos: seedVideos,
      seededDemoIds: seedVideos.map((v) => v.id)
    };
    saveDb(fresh);
    return fresh;
  }

  const { db: normalized, migrated } = normalizeDb(parsed);
  if (migrated) {
    saveDb(normalized);
  } else {
    dbCache = normalized;
  }
  return normalized;
}

function getDb() {
  if (!dbCache) {
    return initStore();
  }
  return dbCache;
}

function getSettings() {
  return { ...getDb().settings };
}

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function updateSettings(patch) {
  const db = getDb();
  const next = { ...db.settings };

  if (typeof patch.siteTitle === 'string') {
    const t = patch.siteTitle.trim().slice(0, 40);
    if (t) next.siteTitle = t;
  }
  if (typeof patch.siteSubtitle === 'string') {
    next.siteSubtitle = patch.siteSubtitle.trim().slice(0, 120);
  }
  if (typeof patch.allowPublicSubmissions === 'boolean') {
    next.allowPublicSubmissions = patch.allowPublicSubmissions;
  }
  if (patch.preWatchDelaySec !== undefined) {
    next.preWatchDelaySec = clampInt(patch.preWatchDelaySec, 0, 120, next.preWatchDelaySec);
  }
  if (typeof patch.antiStareEnabled === 'boolean') {
    next.antiStareEnabled = patch.antiStareEnabled;
  }
  if (patch.antiStareDelaySec !== undefined) {
    next.antiStareDelaySec = clampInt(patch.antiStareDelaySec, 5, 600, next.antiStareDelaySec);
  }
  if (patch.postWatchStillnessSec !== undefined) {
    next.postWatchStillnessSec = clampInt(patch.postWatchStillnessSec, 0, 120, next.postWatchStillnessSec);
  }
  if (patch.dailyLimit !== undefined) {
    next.dailyLimit = clampInt(patch.dailyLimit, 0, 50, next.dailyLimit);
  }
  if (patch.maxUploadMb !== undefined) {
    next.maxUploadMb = clampInt(patch.maxUploadMb, 10, 2000, next.maxUploadMb);
  }
  if (patch.screenLockSec !== undefined) {
    next.screenLockSec = clampInt(patch.screenLockSec, 0, 30, next.screenLockSec);
  }
  if (patch.algoRandomWeight !== undefined) {
    next.algoRandomWeight = clampInt(patch.algoRandomWeight, 0, 100, next.algoRandomWeight);
  }
  if (patch.algoLengthWeight !== undefined) {
    next.algoLengthWeight = clampInt(patch.algoLengthWeight, 0, 100, next.algoLengthWeight);
  }
  if (patch.algoExitWeight !== undefined) {
    next.algoExitWeight = clampInt(patch.algoExitWeight, 0, 100, next.algoExitWeight);
  }
  if (patch.algoRetentionWeight !== undefined) {
    next.algoRetentionWeight = clampInt(patch.algoRetentionWeight, 0, 100, next.algoRetentionWeight);
  }

  db.settings = next;
  saveDb(db);
  return { ...next };
}

function listVideos({ status, category } = {}) {
  const db = getDb();
  let items = db.videos.slice();
  if (status) {
    items = items.filter((v) => v.status === status);
  }
  if (category && VALID_CATEGORIES.includes(category)) {
    items = items.filter((v) => v.category === category);
  }
  items.sort((a, b) => {
    const tA = new Date(a.publishedAt || a.createdAt || 0).getTime();
    const tB = new Date(b.publishedAt || b.createdAt || 0).getTime();
    return tB - tA;
  });
  return items.map((v) => ({ ...v }));
}

function getVideoById(id) {
  const found = getDb().videos.find((v) => v.id === id);
  return found ? { ...found } : null;
}

function getVideoByFilename(filename) {
  const found = getDb().videos.find((v) => v.filename === filename);
  return found ? { ...found } : null;
}

function addVideo(record) {
  const db = getDb();
  const next = {
    ...record,
    metrics: normalizeMetrics(record.metrics, record.id)
  };
  db.videos.push(next);
  saveDb(db);
  return { ...next };
}

function updateVideo(id, patch) {
  const db = getDb();
  const idx = db.videos.findIndex((v) => v.id === id);
  if (idx === -1) return null;

  const current = db.videos[idx];
  const updated = { ...current };

  if (typeof patch.title === 'string') {
    const t = patch.title.trim().slice(0, 120);
    if (t) updated.title = t;
  }
  if (typeof patch.category === 'string' && VALID_CATEGORIES.includes(patch.category)) {
    updated.category = patch.category;
  }
  if (typeof patch.note === 'string') {
    updated.note = patch.note.trim().slice(0, 500);
  }
  if (typeof patch.author === 'string') {
    updated.author = patch.author.trim().slice(0, 40) || '匿名';
  }
  if (typeof patch.status === 'string' && VALID_STATUSES.includes(patch.status)) {
    const wasPublished = current.status === 'published';
    updated.status = patch.status;
    if (patch.status === 'published' && (!wasPublished || !updated.publishedAt)) {
      updated.publishedAt = new Date().toISOString();
    }
  }

  db.videos[idx] = updated;
  saveDb(db);
  return { ...updated };
}

function deleteVideo(id) {
  const db = getDb();
  const idx = db.videos.findIndex((v) => v.id === id);
  if (idx === -1) return null;
  const [removed] = db.videos.splice(idx, 1);
  saveDb(db);
  return removed;
}

function recordVideoStart(id) {
  const db = getDb();
  const target = db.videos.find((v) => v.id === id);
  if (!target) return null;
  const m = normalizeMetrics(target.metrics, target.id);
  m.starts += 1;
  m.buckets[0] += 1;
  target.metrics = m;
  saveDb(db);
  return { ...target.metrics };
}

function recordVideoEnd(id, { watchedSec, maxBucket, outcome } = {}) {
  const db = getDb();
  const target = db.videos.find((v) => v.id === id);
  if (!target) return null;
  const m = normalizeMetrics(target.metrics, target.id);
  const dur = Math.max(0, Number(target.durationSec) || 0);
  const capSec = Math.max(dur > 0 ? Math.round(dur * 1.2) : 600, 60);
  const safeWatched = Math.max(0, Math.min(Math.min(capSec, 7200), Math.round(Number(watchedSec) || 0)));
  const safeBucket = Math.max(0, Math.min(9, Math.round(Number(maxBucket) || 0)));

  m.totalWatchSec += safeWatched;
  for (let i = 1; i <= safeBucket; i += 1) {
    m.buckets[i] += 1;
  }
  if (safeBucket >= 8) {
    m.completions += 1;
  }
  if (outcome === 'exit') {
    m.postWatchExits += 1;
  } else if (outcome === 'stay') {
    m.postWatchStays += 1;
  }

  target.metrics = m;
  saveDb(db);
  return { ...target.metrics };
}

function resetAllMetrics() {
  const db = getDb();
  for (const v of db.videos) {
    v.metrics = createEmptyMetrics();
  }
  saveDb(db);
  return true;
}

module.exports = {
  ROOT_DIR,
  DATA_DIR,
  UPLOADS_DIR,
  VALID_CATEGORIES,
  VALID_STATUSES,
  DEFAULT_SETTINGS,
  initStore,
  getDb,
  getSettings,
  updateSettings,
  listVideos,
  getVideoById,
  getVideoByFilename,
  addVideo,
  updateVideo,
  deleteVideo,
  recordVideoStart,
  recordVideoEnd,
  resetAllMetrics
};
