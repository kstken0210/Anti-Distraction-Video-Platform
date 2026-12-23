'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  ROOT_DIR,
  UPLOADS_DIR,
  VALID_CATEGORIES,
  initStore,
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
} = require('./lib/store');
const {
  getNormalizedWeights,
  summarizeVideoMetrics,
  rankVideosWithAlgorithm
} = require('./lib/algorithm');

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();
initStore();

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'quiet-admin';
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const SAFE_MEDIA_REGEX = /^[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v|ogv)$/i;

const VIDEO_MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogv': 'video/ogg'
};

const EXT_BY_MIME = {
  'video/mp4': '.mp4',
  'video/x-m4v': '.m4v',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv'
};

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const PAGE_ROUTES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/watch': 'watch.html',
  '/watch.html': 'watch.html',
  '/submit': 'submit.html',
  '/submit.html': 'submit.html',
  '/admin': 'admin.html',
  '/admin.html': 'admin.html'
};

function sendJson(res, statusCode, payload) {
  if (res.headersSent) return;
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { error: message });
}

function safeDecodeHeader(value) {
  if (typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function verifyPassword(candidate) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  const expectedBuf = Buffer.from(ADMIN_PASSWORD, 'utf8');
  const candidateBuf = Buffer.from(candidate, 'utf8');
  if (expectedBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

function isAdminHeader(req) {
  const headerVal = req.headers['x-admin-password'];
  return verifyPassword(typeof headerVal === 'string' ? headerVal : '');
}

function requireAdmin(req, res) {
  if (!isAdminHeader(req)) {
    sendError(res, 401, '管理員密碼錯誤或尚未登入。');
    return false;
  }
  return true;
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function unlinkSafe(filePath) {
  fs.unlink(filePath, () => {});
}

function resolveUploadExtension(filenameHeader, contentTypeHeader) {
  const cleanName = path.basename(filenameHeader || '').toLowerCase();
  const extFromName = path.extname(cleanName);
  if (VIDEO_MIME_BY_EXT[extFromName]) {
    return extFromName;
  }
  const cleanMime = String(contentTypeHeader || '').split(';')[0].trim().toLowerCase();
  if (EXT_BY_MIME[cleanMime]) {
    return EXT_BY_MIME[cleanMime];
  }
  return null;
}

function handleVideoUpload(req, res, { status }) {
  const settings = getSettings();
  const maxBytes = settings.maxUploadMb * 1024 * 1024;

  const title = safeDecodeHeader(req.headers['x-video-title']).trim().slice(0, 120);
  const rawCategory = safeDecodeHeader(req.headers['x-video-category']).trim();
  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : '無聊';
  const note = safeDecodeHeader(req.headers['x-video-note']).trim().slice(0, 500);
  const rawAuthor = safeDecodeHeader(req.headers['x-video-author']).trim().slice(0, 40);
  const author = rawAuthor || (status === 'published' ? '站長' : '匿名訪客');
  const rawDuration = Number(safeDecodeHeader(req.headers['x-video-duration']));
  const durationSec = Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : 0;
  const originalFilename = safeDecodeHeader(req.headers['x-filename']);

  if (!title) {
    req.resume();
    return sendError(res, 400, '請填寫影片標題。');
  }

  const ext = resolveUploadExtension(originalFilename, req.headers['content-type']);
  if (!ext) {
    req.resume();
    return sendError(res, 400, '不支援的影片格式，請使用 MP4、WebM、MOV、M4V 或 OGV。');
  }

  const declaredLen = Number(req.headers['content-length']);
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    req.resume();
    return sendError(res, 413, `檔案超過上限（目前上限為 ${settings.maxUploadMb} MB）。`);
  }

  const id = crypto.randomUUID();
  const filename = `${id}${ext}`;
  const destPath = path.join(UPLOADS_DIR, filename);
  const mimeType = VIDEO_MIME_BY_EXT[ext] || 'video/mp4';

  const writeStream = fs.createWriteStream(destPath);
  let bytesWritten = 0;
  let finished = false;

  const abortWith = (code, message) => {
    if (finished) return;
    finished = true;
    writeStream.destroy();
    unlinkSafe(destPath);
    if (!res.headersSent) {
      sendError(res, code, message);
    }
  };

  writeStream.on('error', () => {
    abortWith(500, '寫入影片檔案時發生錯誤。');
  });

  req.on('aborted', () => {
    abortWith(400, '上傳已中斷。');
  });

  req.on('close', () => {
    if (!finished && !req.complete) {
      abortWith(400, '上傳連線已中斷。');
    }
  });

  req.on('error', () => {
    abortWith(500, '接收上傳資料時發生錯誤。');
  });

  req.on('data', (chunk) => {
    if (finished) return;
    bytesWritten += chunk.length;
    if (bytesWritten > maxBytes) {
      req.pause();
      abortWith(413, `檔案超過上限（目前上限為 ${settings.maxUploadMb} MB）。`);
      req.destroy();
      return;
    }
    if (!writeStream.write(chunk)) {
      req.pause();
      writeStream.once('drain', () => {
        if (!finished) req.resume();
      });
    }
  });

  req.on('end', () => {
    if (finished) return;
    writeStream.end(() => {
      if (finished) return;
      if (bytesWritten === 0) {
        finished = true;
        unlinkSafe(destPath);
        return sendError(res, 400, '沒有接收到任何影片內容。');
      }
      finished = true;
      const nowIso = new Date().toISOString();
      const record = addVideo({
        id,
        title,
        category,
        note,
        author,
        type: 'file',
        demoKind: null,
        filename,
        mimeType,
        sizeBytes: bytesWritten,
        durationSec,
        status,
        createdAt: nowIso,
        publishedAt: status === 'published' ? nowIso : null
      });
      return sendJson(res, 201, { video: record });
    });
  });
}

function handleMediaStream(req, res, parsedUrl, filename) {
  if (!SAFE_MEDIA_REGEX.test(filename)) {
    return sendError(res, 400, '無效的媒體檔名。');
  }

  const record = getVideoByFilename(filename);
  if (!record || record.type !== 'file') {
    return sendError(res, 404, '找不到這支影片。');
  }

  if (record.status !== 'published') {
    const queryKey = parsedUrl.searchParams.get('adminKey') || '';
    if (!isAdminHeader(req) && !verifyPassword(queryKey)) {
      return sendError(res, 403, '這支影片尚未公開。');
    }
  }

  const filePath = path.join(UPLOADS_DIR, filename);
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      return sendError(res, 404, '影片檔案已遺失。');
    }

    const total = stat.size;
    const ext = path.extname(filename).toLowerCase();
    const contentType = record.mimeType || VIDEO_MIME_BY_EXT[ext] || 'application/octet-stream';
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      let start = match[1] === '' ? 0 : parseInt(match[1], 10);
      let end = match[2] === '' ? total - 1 : parseInt(match[2], 10);
      if (match[1] === '' && match[2] !== '') {
        // suffix range: bytes=-N
        const suffixLen = parseInt(match[2], 10);
        start = Math.max(0, total - suffixLen);
        end = total - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      end = Math.min(end, total - 1);
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600'
      });

      if (req.method === 'HEAD') {
        return res.end();
      }

      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', () => {
        if (!res.headersSent) sendError(res, 500, '讀取影片失敗。');
        else res.end();
      });
      res.on('close', () => stream.destroy());
      stream.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': total,
      'Content-Type': contentType,
      'Cache-Control': 'private, max-age=3600'
    });

    if (req.method === 'HEAD') {
      return res.end();
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) sendError(res, 500, '讀取影片失敗。');
      else res.end();
    });
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
}

function serveStaticFile(req, res, pathname) {
  let targetRel = PAGE_ROUTES[pathname];
  if (!targetRel) {
    targetRel = pathname.replace(/^\/+/, '');
  }
  const resolved = path.resolve(PUBLIC_DIR, targetRel);
  const publicPrefix = PUBLIC_DIR.endsWith(path.sep) ? PUBLIC_DIR : PUBLIC_DIR + path.sep;
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(publicPrefix)) {
    return sendError(res, 403, '禁止存取。');
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('找不到這個頁面。');
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = STATIC_MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    });
    if (req.method === 'HEAD') {
      return res.end();
    }
    const stream = fs.createReadStream(resolved);
    stream.on('error', () => res.end());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
}

function stripPrivateMetrics(video) {
  if (!video || typeof video !== 'object') return video;
  const copy = { ...video };
  delete copy.metrics;
  return copy;
}

function buildAnalyticsPayload(settings) {
  const all = listVideos();
  const videos = all.map((v) => {
    const summary = summarizeVideoMetrics(v);
    return {
      id: v.id,
      title: v.title,
      category: v.category,
      status: v.status,
      type: v.type,
      author: v.author,
      durationSec: summary.durationSec,
      summary
    };
  });

  const publishedForAlgo = all.filter((v) => v.status === 'published');
  const sampleRanking = rankVideosWithAlgorithm(publishedForAlgo, settings).map((v) => ({
    id: v.id,
    title: v.title,
    category: v.category,
    durationSec: v.durationSec,
    algoBreakdown: v.algoBreakdown
  }));

  let totalStarts = 0;
  let totalWatchSec = 0;
  let totalExits = 0;
  let totalStays = 0;
  let retentionWeightedSum = 0;
  let totalDurationSec = 0;

  for (const item of videos) {
    const s = item.summary;
    totalStarts += s.starts;
    totalWatchSec += s.totalWatchSec;
    totalExits += s.postWatchExits;
    totalStays += s.postWatchStays;
    retentionWeightedSum += s.avgRetentionPct * s.starts;
    totalDurationSec += s.durationSec;
  }

  const exitSamples = totalExits + totalStays;
  const overallExitRatePct = exitSamples > 0 ? Math.round((totalExits / exitSamples) * 100) : 0;
  const avgRetentionPct = totalStarts > 0 ? Math.round(retentionWeightedSum / totalStarts) : 0;
  const avgDurationSec = videos.length > 0 ? Math.round(totalDurationSec / videos.length) : 0;

  return {
    totals: {
      videoCount: videos.length,
      totalStarts,
      totalWatchMin: Math.round((totalWatchSec / 60) * 10) / 10,
      totalExits,
      totalStays,
      exitSamples,
      overallExitRatePct,
      avgRetentionPct,
      avgDurationSec
    },
    weights: getNormalizedWeights(settings),
    videos,
    sampleRanking
  };
}

async function handleRequest(req, res) {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method || 'GET';

  try {
    // Public config
    if (method === 'GET' && pathname === '/api/config') {
      return sendJson(res, 200, getSettings());
    }

    // Public video list (defaults to random-dominant anti-algorithm)
    if (method === 'GET' && pathname === '/api/videos') {
      const settings = getSettings();
      const category = parsedUrl.searchParams.get('category') || undefined;
      const sort = parsedUrl.searchParams.get('sort') === 'latest' ? 'latest' : 'algo';
      const rawVideos = listVideos({ status: 'published', category });
      const weights = getNormalizedWeights(settings);

      if (sort === 'latest') {
        const publicVideos = rawVideos.map((v) => ({
          ...stripPrivateMetrics(v),
          algoBreakdown: null
        }));
        return sendJson(res, 200, { videos: publicVideos, sort: 'latest', weights });
      }

      const ranked = rankVideosWithAlgorithm(rawVideos, settings).map(stripPrivateMetrics);
      return sendJson(res, 200, { videos: ranked, sort: 'algo', weights });
    }

    // Single public video
    const publicVideoMatch = /^\/api\/videos\/([^/]+)$/.exec(pathname);
    if (method === 'GET' && publicVideoMatch) {
      const id = safeDecodeHeader(publicVideoMatch[1]);
      const video = getVideoById(id);
      if (!video || video.status !== 'published') {
        return sendError(res, 404, '找不到這支已公開的影片。');
      }
      return sendJson(res, 200, { video: stripPrivateMetrics(video) });
    }

    // Anonymous playback telemetry (used by Creator Anti-Studio graphs & exit-rate KPI)
    if (method === 'POST' && pathname === '/api/telemetry/start') {
      const body = await readJsonBody(req).catch(() => null);
      const videoId = body && typeof body.videoId === 'string' ? body.videoId : '';
      if (!videoId) return sendError(res, 400, '缺少 videoId。');
      const result = recordVideoStart(videoId);
      if (!result) return sendError(res, 404, '找不到這支影片。');
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname === '/api/telemetry/end') {
      const body = await readJsonBody(req).catch(() => null);
      const videoId = body && typeof body.videoId === 'string' ? body.videoId : '';
      const outcome = body && (body.outcome === 'exit' || body.outcome === 'stay') ? body.outcome : null;
      if (!videoId) return sendError(res, 400, '缺少 videoId。');
      const result = recordVideoEnd(videoId, {
        watchedSec: body && body.watchedSec,
        maxBucket: body && body.maxBucket,
        outcome
      });
      if (!result) return sendError(res, 404, '找不到這支影片。');
      return sendJson(res, 200, { ok: true });
    }

    // Public submission (Phase 2, gated by allowPublicSubmissions)
    if (method === 'POST' && pathname === '/api/submissions') {
      const settings = getSettings();
      if (!settings.allowPublicSubmissions) {
        req.resume();
        return sendError(res, 403, '目前尚未開放訪客投稿，僅由站長自行上傳。');
      }
      return handleVideoUpload(req, res, { status: 'pending' });
    }

    // Admin login check
    if (method === 'POST' && pathname === '/api/admin/login') {
      const body = await readJsonBody(req).catch(() => null);
      const pw = body && typeof body.password === 'string' ? body.password : '';
      if (!verifyPassword(pw)) {
        return sendError(res, 401, '密碼不正確。');
      }
      return sendJson(res, 200, { ok: true });
    }

    // Admin analytics (Anti-Studio graphs & exit-rate KPI)
    if (method === 'GET' && pathname === '/api/admin/analytics') {
      if (!requireAdmin(req, res)) return;
      return sendJson(res, 200, buildAnalyticsPayload(getSettings()));
    }

    if (method === 'POST' && pathname === '/api/admin/analytics/reset') {
      if (!requireAdmin(req, res)) return;
      resetAllMetrics();
      return sendJson(res, 200, { ok: true });
    }

    // Admin list all videos & settings
    if (method === 'GET' && pathname === '/api/admin/videos') {
      if (!requireAdmin(req, res)) return;
      return sendJson(res, 200, {
        settings: getSettings(),
        videos: listVideos()
      });
    }

    // Admin upload (published immediately)
    if (method === 'POST' && pathname === '/api/admin/videos') {
      if (!requireAdmin(req, res)) {
        req.resume();
        return;
      }
      return handleVideoUpload(req, res, { status: 'published' });
    }

    // Admin update / delete video
    const adminVideoMatch = /^\/api\/admin\/videos\/([^/]+)$/.exec(pathname);
    if (adminVideoMatch) {
      if (!requireAdmin(req, res)) return;
      const id = safeDecodeHeader(adminVideoMatch[1]);

      if (method === 'PATCH') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendError(res, 400, '請求內容格式錯誤。');
        }
        const updated = updateVideo(id, body || {});
        if (!updated) return sendError(res, 404, '找不到這支影片。');
        return sendJson(res, 200, { video: updated });
      }

      if (method === 'DELETE') {
        const removed = deleteVideo(id);
        if (!removed) return sendError(res, 404, '找不到這支影片。');
        if (removed.type === 'file' && removed.filename && SAFE_MEDIA_REGEX.test(removed.filename)) {
          unlinkSafe(path.join(UPLOADS_DIR, removed.filename));
        }
        return sendJson(res, 200, { ok: true, id: removed.id });
      }
    }

    // Admin update settings
    if (method === 'PUT' && pathname === '/api/admin/settings') {
      if (!requireAdmin(req, res)) return;
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendError(res, 400, '設定格式錯誤。');
      }
      const settings = updateSettings(body || {});
      return sendJson(res, 200, { settings });
    }

    // Media streaming
    const mediaMatch = /^\/media\/([^/]+)$/.exec(pathname);
    if ((method === 'GET' || method === 'HEAD') && mediaMatch) {
      const filename = safeDecodeHeader(mediaMatch[1]);
      return handleMediaStream(req, res, parsedUrl, filename);
    }

    // Static pages & assets
    if (method === 'GET' || method === 'HEAD') {
      return serveStaticFile(req, res, pathname);
    }

    return sendError(res, 405, '不支援的請求方式。');
  } catch (err) {
    console.error('Unhandled error:', err);
    return sendError(res, 500, '伺服器發生未預期的錯誤。');
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  失焦放映室 · UNFOCUS 已啟動');
  console.log(`  前台頁面: http://localhost:${PORT}`);
  console.log(`  管理後台: http://localhost:${PORT}/admin`);
  console.log(`  後台密碼: ${ADMIN_PASSWORD === 'quiet-admin' ? 'quiet-admin（預設，建議於 .env 修改）' : '已由環境變數設定'}`);
  console.log('');
});
