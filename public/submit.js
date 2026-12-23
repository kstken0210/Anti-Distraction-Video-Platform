(function () {
  'use strict';

  const {
    fetchConfig,
    hydrateHeader,
    formatBytes,
    formatDuration,
    detectVideoDuration,
    uploadVideoWithProgress
  } = window.Unfocus;

  const loadingEl = document.getElementById('submitLoading');
  const closedEl = document.getElementById('submitClosed');
  const openEl = document.getElementById('submitOpen');

  const form = document.getElementById('submitForm');
  const fileInput = document.getElementById('subFile');
  const dropZone = document.getElementById('subDropZone');
  const fileInfo = document.getElementById('subFileInfo');
  const limitHint = document.getElementById('subLimitHint');
  const titleInput = document.getElementById('subTitle');
  const categorySelect = document.getElementById('subCategory');
  const authorInput = document.getElementById('subAuthor');
  const noteInput = document.getElementById('subNote');
  const progressWrap = document.getElementById('subProgressWrap');
  const progressBar = document.getElementById('subProgressBar');
  const statusMsg = document.getElementById('subStatusMsg');
  const submitBtn = document.getElementById('subSubmitBtn');

  let selectedFile = null;
  let detectedDuration = 0;
  let maxUploadMb = 200;

  function showStatus(text) {
    statusMsg.textContent = text;
    statusMsg.classList.remove('hidden');
  }

  async function pickFile(file) {
    if (!file) return;
    selectedFile = file;
    fileInfo.textContent = `已選擇：${file.name}（${formatBytes(file.size)}）· 偵測片長中⋯`;
    detectedDuration = await detectVideoDuration(file);
    const durText = detectedDuration ? ` · 約 ${formatDuration(detectedDuration)}` : '';
    fileInfo.textContent = `已選擇：${file.name}（${formatBytes(file.size)}${durText}）`;
  }

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      pickFile(fileInput.files[0]);
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('is-dragover');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('is-dragover');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('is-dragover');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      pickFile(e.dataTransfer.files[0]);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      return showStatus('請先選擇一支影片檔案。');
    }
    if (selectedFile.size > maxUploadMb * 1024 * 1024) {
      return showStatus(`檔案大小超過上限（${maxUploadMb} MB）。`);
    }
    const title = titleInput.value.trim();
    if (!title) {
      return showStatus('請填寫標題。');
    }

    submitBtn.disabled = true;
    progressWrap.classList.remove('hidden');
    progressBar.style.width = '0%';
    showStatus('正在上傳影片⋯');

    try {
      await uploadVideoWithProgress({
        url: '/api/submissions',
        file: selectedFile,
        meta: {
          title,
          category: categorySelect.value,
          author: authorInput.value.trim(),
          note: noteInput.value.trim(),
          durationSec: detectedDuration
        },
        onProgress: (pct) => {
          progressBar.style.width = `${pct}%`;
          showStatus(`正在上傳影片⋯ ${pct}%`);
        }
      });

      progressBar.style.width = '100%';
      showStatus('已收到你的投遞。它會先停留在審查佇列中，站長確認後才會出現在放映目錄。');
      form.reset();
      selectedFile = null;
      detectedDuration = 0;
      fileInfo.textContent = '';
    } catch (err) {
      showStatus(err.message || '投遞失敗，請稍後再試。');
    } finally {
      submitBtn.disabled = false;
    }
  });

  async function init() {
    try {
      const config = await fetchConfig();
      hydrateHeader(config);
      maxUploadMb = Number(config.maxUploadMb) || 200;
      limitHint.textContent = `單檔上限 ${maxUploadMb} MB。`;

      loadingEl.classList.add('hidden');
      if (config.allowPublicSubmissions) {
        openEl.classList.remove('hidden');
      } else {
        closedEl.classList.remove('hidden');
      }
    } catch {
      loadingEl.textContent = '無法讀取投遞設定，請稍後再試。';
    }
  }

  init();
})();
