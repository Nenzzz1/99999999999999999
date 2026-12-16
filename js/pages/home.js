/* Каталог видеороликов */
(function () {
  'use strict';

  function renderCard(video) {
    const { escapeHtml, formatCount, formatDate } = App;
    const media = Media.parseMediaUrl(video.videoUrl);
    const poster = Media.thumbnailFor(video);
    const thumb = poster
      ? `<img src="${escapeHtml(poster)}" alt="Обложка видео «${escapeHtml(video.title)}»" loading="lazy">`
      : media.type === 'file'
        ? `<video src="${escapeHtml(video.videoUrl)}" muted preload="metadata" playsinline></video>`
        : Media.placeholder(media);
    const hoverSource = media.type === 'file' ? video.videoUrl : Media.hoverUrl(media);
    const hover = hoverSource
      ? media.type === 'file'
        ? `<video class="card-hover-media" data-src="${escapeHtml(hoverSource)}" muted playsinline loop preload="none"></video>`
        : `<iframe class="card-hover-media" data-src="${escapeHtml(hoverSource)}" title="Предпросмотр видео" tabindex="-1" allow="autoplay; encrypted-media"></iframe>`
      : '';

    return `
      <a class="video-card" href="video.html?id=${encodeURIComponent(video.id)}" data-video-id="${escapeHtml(video.id)}">
        <div class="video-card__thumb">
          ${thumb}
          ${hover}
          <span class="video-card__play" aria-hidden="true">▶</span>
        </div>
        <div class="video-card__body">
          <h3 class="video-card__title">${escapeHtml(video.title)}</h3>
          <div class="video-card__meta">
            <span>${escapeHtml(video.authorName)}</span>
            <time datetime="${new Date(video.createdAt).toISOString()}">${formatDate(video.createdAt)}</time>
          </div>
          <div class="video-card__stats">
            <span aria-label="Лайки">♥ ${formatCount(video.likes)}</span>
            <span aria-label="Просмотры">◉ ${formatCount(video.views)}</span>
          </div>
        </div>
      </a>`;
  }

  async function loadCatalog() {
    const grid = document.getElementById('videoGrid');
    const state = document.getElementById('catalogState');
    const title = document.getElementById('pageTitle');
    const subtitle = document.getElementById('pageSubtitle');
    const query = App.getQueryParam('q').trim();

    if (query) {
      title.textContent = `Поиск: «${query}»`;
      subtitle.textContent = 'Результаты по названию, описанию и автору.';
    }

    grid.innerHTML = Array.from({ length: 6 }, () => `
      <div class="video-card skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton--thumb"></div>
        <div>
          <div class="skeleton skeleton--line"></div>
          <div class="skeleton skeleton--line short"></div>
        </div>
      </div>`).join('');

    try {
      const suffix = query ? '?q=' + encodeURIComponent(query) : '';
      const videos = await Api.get('/videos' + suffix, { auth: false });

      document.getElementById('heroVideos').textContent = videos.length;
      document.getElementById('heroViews').textContent = App.formatCount(
        videos.reduce((sum, v) => sum + (v.views || 0), 0)
      );
      document.getElementById('heroAuthors').textContent = new Set(videos.map(v => v.authorId)).size;

      if (!videos.length) {
        grid.innerHTML = `
          <div class="empty-state">
            <h3>${query ? 'Ничего не найдено' : 'Видео пока нет'}</h3>
            <p>${query ? 'Попробуйте изменить поисковый запрос.' : 'Станьте первым автором — загрузите ролик.'}</p>
          </div>`;
        return;
      }

      subtitle.textContent = query
        ? `Найдено роликов: ${videos.length}`
        : 'Смотрите, оценивайте и обсуждайте видео от авторов сообщества.';
      grid.innerHTML = videos.map(renderCard).join('');
      Media.bindHoverPreviews(grid);
      await Media.enhanceCards(videos, grid);
    } catch (error) {
      state.textContent = error.message;
      state.classList.remove('hidden');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCatalog);
})();
