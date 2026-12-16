/* Загрузка видео: файлом или по ссылке */
(function () {
  'use strict';

  let currentMode = 'file';
  let previewTimer = null;
  let previewToken = 0;
  let resolvedLinkThumbnail = '';
  let fileFrameDataUrl = '';
  let frameTask = Promise.resolve();
  let resolveTask = Promise.resolve();

  function setMode(mode) {
    currentMode = mode;

    document.querySelectorAll('.segment').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });

    document.querySelectorAll('[data-panel]').forEach(panel => {
      panel.classList.toggle('hidden', panel.dataset.panel !== mode);
    });

    const form = document.getElementById('uploadForm');
    form.elements.video.required = mode === 'file';
    form.elements.videoUrl.required = mode === 'link';
    document.getElementById('uploadError').textContent = '';
  }

  function updateFileName(inputSelector, labelId, defaultText) {
    const input = document.querySelector(inputSelector);
    const label = document.getElementById(labelId);
    input.addEventListener('change', () => {
      const file = input.files[0];
      label.textContent = file ? file.name : defaultText;
    });
  }

  function renderPreview(overrideThumb = '') {
    const host = document.getElementById('linkPreview');
    const form = document.getElementById('uploadForm');
    const url = form.elements.videoUrl.value.trim();
    const cover = form.elements.thumbnailUrl.value.trim() || overrideThumb;

    if (!url) {
      host.innerHTML = `
        <div class="link-preview__empty">
          <span aria-hidden="true">🔗</span>
          <p>Введите ссылку — здесь появится предпросмотр.</p>
        </div>`;
      return;
    }

    const media = Media.parseMediaUrl(url);
    const poster = cover || media.thumbnailUrl;
    const sourceLabel = Media.sourceLabel(media);

    const visual = poster
      ? `<img src="${App.escapeHtml(poster)}" alt="Предпросмотр обложки">`
      : '<span class="link-preview__icon" aria-hidden="true">▶</span>';

    host.innerHTML = `
      <div class="link-preview__media">${visual}</div>
      <div class="link-preview__info">
        <span class="link-preview__kind">${sourceLabel}</span>
        <strong>${App.escapeHtml(url)}</strong>
        <p class="muted">Ролик будет доступен в каталоге сразу после публикации.</p>
      </div>`;
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      renderPreview();
      autoResolveThumbnail();
    }, 350);
  }

  async function autoResolveThumbnail() {
    const form = document.getElementById('uploadForm');
    const url = form.elements.videoUrl.value.trim();
    const manualCover = form.elements.thumbnailUrl.value.trim();
    const token = ++previewToken;

    resolvedLinkThumbnail = '';
    if (!url || manualCover) {
      resolveTask = Promise.resolve();
      return;
    }

    resolveTask = Media.resolveThumbnail(url, '', { time: 2 }).then(thumb => {
      if (token !== previewToken || form.elements.videoUrl.value.trim() !== url) return;
      resolvedLinkThumbnail = thumb;
      if (thumb) renderPreview(thumb);
    });
    return resolveTask;
  }

  function dataUrlToFile(dataUrl, filename) {
    const [meta, base64] = String(dataUrl).split(',');
    const mime = (String(meta).match(/:(.*?);/) || [])[1] || 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], filename, { type: mime });
  }

  function prepareVideoFrame(file) {
    const preview = document.getElementById('fileFramePreview');
    fileFrameDataUrl = '';
    preview.classList.add('hidden');
    preview.removeAttribute('src');
    if (!file) {
      frameTask = Promise.resolve();
      return frameTask;
    }

    frameTask = Media.grabFrameFromFile(file, 1).then(frame => {
      if (!frame) return;
      fileFrameDataUrl = frame;
      preview.src = frame;
      preview.classList.remove('hidden');
    });
    return frameTask;
  }

  function showError(message) {
    document.getElementById('uploadError').textContent = message;
  }

  async function uploadFile(form) {
    const progress = document.getElementById('uploadProgress');
    const bar = document.getElementById('uploadProgressBar');
    const percent = document.getElementById('uploadPercent');
    const videoFile = form.elements.video.files[0];

    if (!videoFile) {
      showError('Выберите видеофайл');
      return;
    }

    await frameTask;

    const data = new FormData();
    data.append('title', form.elements.title.value.trim());
    data.append('description', form.elements.description.value.trim());
    data.append('video', videoFile);
    const thumbFile = form.elements.thumbnail.files[0] ||
      (fileFrameDataUrl ? dataUrlToFile(fileFrameDataUrl, 'frame.jpg') : null);
    if (thumbFile) data.append('thumbnail', thumbFile);

    progress.classList.remove('hidden');
    bar.style.width = '0%';
    percent.textContent = 'Загрузка: 0%';

    /* Открытие через файл: сервера нет, сохраняем в localStorage */
    if (location.protocol === 'file:') {
      percent.textContent = 'Сохраняем в браузере...';
      try {
        const video = await Api.post('/videos', data);
        percent.textContent = 'Опубликовано!';
        App.toast('Видео опубликовано', 'success');
        location.href = 'video.html?id=' + encodeURIComponent(video.id);
      } catch (error) {
        progress.classList.add('hidden');
        if (error.status === 401) {
          location.href = 'auth.html?next=' + encodeURIComponent('upload.html');
          return;
        }
        showError(error.message);
        percent.textContent = '';
      }
      return;
    }

    /* Серверный режим: обычная загрузка с прогрессом */
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/videos');
    const token = Api.token();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.addEventListener('progress', event => {
      if (!event.lengthComputable) return;
      const value = Math.round(event.loaded / event.total * 100);
      bar.style.width = value + '%';
      percent.textContent = `Загрузка: ${value}%`;
    });

    xhr.addEventListener('load', () => {
      progress.classList.add('hidden');
      let response = {};
      try {
        response = JSON.parse(xhr.responseText);
      } catch (_error) {
        response = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        percent.textContent = 'Опубликовано!';
        App.toast('Видео опубликовано', 'success');
        location.href = 'video.html?id=' + encodeURIComponent(response.id);
        return;
      }
      if (xhr.status === 401) {
        Api.clearSession();
        location.href = 'auth.html?next=' + encodeURIComponent('upload.html');
        return;
      }
      showError(response.error || 'Не удалось загрузить видео');
      percent.textContent = '';
    });

    xhr.addEventListener('error', () => {
      progress.classList.add('hidden');
      showError('Сервер недоступен');
      percent.textContent = '';
    });

    xhr.send(data);
  }

  async function uploadLink(form) {
    const videoUrl = form.elements.videoUrl.value.trim();

    if (!videoUrl) {
      showError('Вставьте ссылку на видео');
      return;
    }
    try {
      new URL(videoUrl);
    } catch (_error) {
      showError('Введите корректную ссылку (начинается с http:// или https://)');
      return;
    }

    showError('');
    await resolveTask;
    const thumbnailUrl = form.elements.thumbnailUrl.value.trim() || resolvedLinkThumbnail;

    try {
      const video = await Api.post('/videos/link', {
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        videoUrl,
        thumbnailUrl
      });
      App.toast('Видео добавлено по ссылке', 'success');
      location.href = 'video.html?id=' + encodeURIComponent(video.id);
    } catch (error) {
      if (error.status === 401) {
        location.href = 'auth.html?next=' + encodeURIComponent('upload.html');
        return;
      }
      showError(error.message);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!App.requireRole('user')) return;

    updateFileName('input[name="video"]', 'videoFileName', 'Максимальный размер — 200 МБ');
    updateFileName('input[name="thumbnail"]', 'thumbFileName', 'Если не загрузить, возьмём кадр из видео');
    document.querySelector('input[name="video"]').addEventListener('change', event => {
      prepareVideoFrame(event.target.files[0]);
    });

    document.querySelectorAll('.segment').forEach(button => {
      button.addEventListener('click', () => setMode(button.dataset.mode));
    });

    if (App.getQueryParam('mode') === 'link') setMode('link');

    const form = document.getElementById('uploadForm');
    form.elements.videoUrl.addEventListener('input', schedulePreview);
    form.elements.thumbnailUrl.addEventListener('input', schedulePreview);

    form.addEventListener('submit', event => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) {
        showError('Укажите название ролика');
        return;
      }
      showError('');
      if (currentMode === 'link') uploadLink(form);
      else uploadFile(form);
    });
  });
})();
