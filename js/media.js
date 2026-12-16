/* Работа со ссылками на видео: площадка, обложка, превью при наведении */
(function () {
  'use strict';

  /* Обложки демо-роликов: oEmbed-запросы к площадкам блокируются CORS. */
  const KNOWN_THUMBS = {
    'c58d26a4cee64df61b940e8d8d5d4445': 'https://pic.rtbcdn.ru/video/2024-11-06/60/fd/60fd405fd7c430cb8dcc846325fa7e03.jpg?size=l',
    '190d1d5f4081959426a3b2c915849291': 'https://pic.rtbcdn.ru/video/59/95/5995979df8d1a9948a6a821505d338e2.jpg?size=l',
    '58e22e43f86683faa867bf647286ac76': 'https://pic.rtbcdn.ru/video/6e/ce/6ece6f8f30177518c97e604e7abdd2fd.png?size=l',
    '1570439958787': 'https://iv.okcdn.ru/i?r=BEH7dJIjJJO0pjyIf46vcZ9AoSczKlA7HM7irDSSKqq_6OsQRQWLLZFsvveR5pBK46m5CqdNleAEysdLnA60zUgQ&fn=external_8'
  };

  const LABELS = {
    file: 'Видеофайл',
    rutube: 'Rutube',
    ok: 'Одноклассники',
    vk: 'VK Видео',
    youtube: 'YouTube',
    vimeo: 'Vimeo'
  };

  const CACHE_KEY = 'vh_thumb_cache';

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function firstSegment(pathname) {
    return (String(pathname).match(/\/([^/]+)/) || [])[1] || '';
  }

  function parseMediaUrl(url) {
    const raw = String(url || '').trim();
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      const parts = parsed.pathname.split('/').filter(Boolean);
      let id = '';
      let embedUrl = '';
      let type = '';
      let thumbnailUrl = '';

      // Rutube — работает в РФ без VPN
      if (host === 'rutube.ru' || host === 'm.rutube.ru') {
        id = parts[0] === 'video' ? parts[1] || ''
          : parts[0] === 'play' ? (parts[1] === 'embed' ? parts[2] || '' : parts[1] || '')
            : '';
        if (id) {
          type = 'rutube';
          embedUrl = `https://rutube.ru/play/embed/${encodeURIComponent(id)}`;
          thumbnailUrl = KNOWN_THUMBS[id] || '';
        }
      }

      // Одноклассники — работает в РФ без VPN
      if (!type && (host === 'ok.ru' || host === 'm.ok.ru' || host === 'ok.com')) {
        id = parts[0] === 'video' || parts[0] === 'videoembed' ? parts[1] || '' : '';
        if (/^\d+$/.test(id)) {
          type = 'ok';
          embedUrl = `https://ok.ru/videoembed/${id}`;
          thumbnailUrl = KNOWN_THUMBS[id] || '';
        }
      }

      // VK Видео: ссылка со страницы или готовый embed-код video_ext.php
      if (!type && (host === 'vk.com' || host === 'vkvideo.ru' || host === 'm.vk.com')) {
        if (String(parsed.pathname).includes('video_ext.php')) {
          type = 'vk';
          embedUrl = raw;
        } else {
          const match = String(parsed.pathname).match(/video(-?\d+)_(\d+)/);
          const hash = parsed.searchParams.get('hash');
          if (match) {
            type = 'vk';
            embedUrl = `https://vkvideo.ru/video_ext.php?oid=${match[1]}&id=${match[2]}` +
              (hash ? `&hash=${encodeURIComponent(hash)}` : '');
          }
        }
      }

      // YouTube
      if (!type && (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com')) {
        id = parsed.searchParams.get('v') || '';
        if (!id) {
          const match = String(parsed.pathname).match(/\/(?:embed|shorts|live)\/([^/]+)/);
          id = match ? match[1] : '';
        }
        if (id) {
          type = 'youtube';
          embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
          thumbnailUrl = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        }
      }

      if (!type && host === 'youtu.be') {
        id = parts[0] || '';
        if (id) {
          type = 'youtube';
          embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
          thumbnailUrl = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        }
      }

      // Vimeo
      if (!type && (host === 'vimeo.com' || host === 'player.vimeo.com')) {
        id = firstSegment(parsed.pathname);
        if (/^\d+$/.test(id)) {
          type = 'vimeo';
          embedUrl = `https://player.vimeo.com/video/${id}`;
        }
      }

      if (type) return { type, id, embedUrl, thumbnailUrl };
    } catch (_error) {
      // Обычная ссылка на видеофайл — обрабатываем ниже
    }

    return { type: 'file', url: raw };
  }

  function thumbnailFor(video) {
    if (video.thumbnailUrl) return video.thumbnailUrl;
    return parseMediaUrl(video.videoUrl).thumbnailUrl || '';
  }

  function sourceLabel(media) {
    return LABELS[media.type] || 'Видео';
  }

  function placeholder(media) {
    return `<div class="thumb-placeholder"><span aria-hidden="true">▶</span><small>${escapeHtml(sourceLabel(media))}</small></div>`;
  }

  function hoverUrl(media) {
    if (!media.embedUrl) return '';
    const separator = media.embedUrl.includes('?') ? '&' : '?';
    if (media.type === 'youtube') {
      return media.embedUrl + separator + 'autoplay=1&mute=1&controls=0&start=5&loop=1&playlist=' + encodeURIComponent(media.id);
    }
    if (media.type === 'vimeo') return media.embedUrl + separator + 'autoplay=1&muted=1';
    if (media.type === 'rutube' || media.type === 'ok') return media.embedUrl + separator + 'autoplay=true';
    return media.embedUrl;
  }

  function readCache(url) {
    if (String(url).startsWith('data:')) return '';
    try {
      const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      return cache[url] || '';
    } catch (_error) {
      return '';
    }
  }

  function writeCache(url, thumbnail) {
    if (!thumbnail || String(url).startsWith('data:')) return;
    try {
      const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      cache[url] = thumbnail;
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (_error) {
      // кэш необязателен
    }
  }

  /* Кадр из видео через canvas. Работает с локальными файлами и mp4 с CORS. */
  function grabFrame(source, time = 1, timeout = 9000) {
    return new Promise(resolve => {
      const video = document.createElement('video');
      let finished = false;
      let timer = null;

      function finish(value) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch (_error) {
          // элемент уже очищен
        }
        resolve(value || '');
      }

      function draw() {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 480;
          canvas.height = 270;
          canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL('image/jpeg', 0.72));
        } catch (_error) {
          finish(''); // кадр с чужого домена без CORS недоступен
        }
      }

      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.crossOrigin = 'anonymous';
      timer = setTimeout(() => finish(''), timeout);
      video.addEventListener('loadeddata', () => {
        try {
          const duration = video.duration;
          if (Number.isFinite(duration) && duration > 0.2) {
            video.currentTime = Math.min(time, duration - 0.1);
          } else {
            draw();
          }
        } catch (_error) {
          draw();
        }
      }, { once: true });
      video.addEventListener('seeked', draw, { once: true });
      video.addEventListener('error', () => finish(''), { once: true });
      video.src = source;
    });
  }

  function grabFrameFromFile(file, time = 1) {
    const objectUrl = URL.createObjectURL(file);
    return grabFrame(objectUrl, time).then(result => {
      URL.revokeObjectURL(objectUrl);
      return result;
    });
  }

  async function fetchRemoteThumbnail(url) {
    if (location.protocol === 'file:') return '';

    try {
      const response = await fetch('/api/thumb?url=' + encodeURIComponent(url), {
        headers: { 'Accept': 'application/json' }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.thumbnailUrl) return data.thumbnailUrl;
      }
    } catch (_error) {
      // серверный прокси недоступен — пробуем напрямую
    }

    // Vimeo отдаёт oEmbed с CORS, иногда получается запросить напрямую
    const media = parseMediaUrl(url);
    if (media.type === 'vimeo') {
      try {
        const response = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`);
        if (response.ok) {
          const data = await response.json();
          if (data.thumbnail_url) return data.thumbnail_url;
        }
      } catch (_error) {
        // игнорируем
      }
    }

    return '';
  }

  /* Obtain cover: заданная -> известная/детерминированная -> сайт-источник -> кадр из видео. */
  async function resolveThumbnail(url, provided = '', options = {}) {
    if (provided) return provided;

    const media = parseMediaUrl(url);
    if (media.thumbnailUrl) return media.thumbnailUrl;

    const cached = readCache(url);
    if (cached) return cached;

    const remote = await fetchRemoteThumbnail(url);
    if (remote) {
      writeCache(url, remote);
      return remote;
    }

    if (media.type !== 'file') return ''; // iframe не даёт снять кадр

    const frame = await grabFrame(url, options.time || 1);
    if (frame) writeCache(url, frame);
    return frame;
  }

  /* Ищем позицию внутри видео; если метаданные ещё не загрузились — ждём их */
  function seekHoverVideo(element, time) {
    return new Promise(resolve => {
      function seek() {
        try {
          if (Number.isFinite(element.duration) && element.duration > 0) {
            element.currentTime = Math.min(time, element.duration - 0.1);
          }
        } catch (_error) {
          // элемент ещё не готов
        }
        resolve();
      }
      if (element.readyState >= 1) return seek();
      element.addEventListener('loadedmetadata', seek, { once: true });
    });
  }

  function bindHoverPreviews(container) {
    if (!container) return;

    container.querySelectorAll('.card-hover-media').forEach(element => {
      const card = element.closest('.video-card');
      if (!card) return;

      card.addEventListener('mouseenter', () => {
        const source = element.dataset.src;
        if (!source) return;
        if (element.dataset.loaded !== '1') {
          element.src = source;
          element.dataset.loaded = '1';
        }
        if (element.tagName === 'VIDEO') {
          seekHoverVideo(element, 2).then(() => element.play().catch(() => {}));
        }
        element.classList.add('is-playing');
      });

      card.addEventListener('mouseleave', () => {
        element.classList.remove('is-playing');
        if (element.tagName === 'VIDEO') {
          element.pause();
        } else {
          element.src = 'about:blank';
          element.dataset.loaded = '';
        }
      });
    });
  }

  async function enhanceCards(videos, container) {
    if (!container) return;
    const list = Array.isArray(videos) ? videos : [];

    await Promise.all(list.map(async video => {
      if (thumbnailFor(video)) return;
      const card = Array.from(container.querySelectorAll('.video-card'))
        .find(item => item.dataset.videoId === video.id);
      if (!card) return;

      const thumb = await resolveThumbnail(video.videoUrl, '', { time: 0.6 });
      if (!thumb) return;
      const holder = card.querySelector('.video-card__thumb');
      if (!holder) return;

      // Убираем только запасную заглушку или видео без обложки.
      // Элемент с классом card-hover-media (превью по наведению) оставляем.
      holder.querySelectorAll('.thumb-placeholder').forEach(el => el.remove());
      holder.querySelectorAll('.video-card__thumb > video:not(.card-hover-media)').forEach(el => el.remove());
      if (!holder.querySelector('img')) {
        holder.insertAdjacentHTML('afterbegin',
          `<img src="${escapeHtml(thumb)}" alt="Обложка видео «${escapeHtml(video.title)}»" loading="lazy">`);
      }
    }));
  }

  window.Media = {
    parseMediaUrl,
    thumbnailFor,
    sourceLabel,
    placeholder,
    hoverUrl,
    resolveThumbnail,
    grabFrame,
    grabFrameFromFile,
    bindHoverPreviews,
    enhanceCards,
    KNOWN_THUMBS
  };
})();
