/* Личный кабинет */
(function () {
  'use strict';

  function renderVideoCard(video) {
    const { escapeHtml, formatCount, formatDate, statusBadge } = App;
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
      <a class="video-card" href="video.html?id=${encodeURIComponent(video.id)}">
        <div class="video-card__thumb">
          ${thumb}
          ${hover}
          <span class="video-card__play" aria-hidden="true">▶</span>
        </div>
        <div class="video-card__body">
          <h3 class="video-card__title">${escapeHtml(video.title)}</h3>
          <div class="video-card__meta">
            ${statusBadge(video.status)}
            <time datetime="${new Date(video.createdAt).toISOString()}">${formatDate(video.createdAt)}</time>
          </div>
          <div class="video-card__stats">
            <span>♥ ${formatCount(video.likes)}</span>
            <span>◉ ${formatCount(video.views)}</span>
          </div>
        </div>
      </a>`;
  }

  async function loadCabinet() {
    if (!App.requireRole('user')) return;

    const user = Auth.user();
    document.getElementById('profileAvatar').textContent = user.username.slice(0, 1).toUpperCase();
    document.getElementById('profileName').textContent = user.username;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileRole').textContent =
      user.role === 'admin' ? 'Роль: администратор' : 'Роль: пользователь';

    try {
      const videos = await Api.get('/me/videos');
      document.getElementById('statVideos').textContent = videos.length;
      document.getElementById('statViews').textContent = App.formatCount(
        videos.reduce((sum, v) => sum + (v.views || 0), 0)
      );
      document.getElementById('statLikes').textContent = App.formatCount(
        videos.reduce((sum, v) => sum + (v.likes || 0), 0)
      );

      const grid = document.getElementById('myVideos');
      grid.innerHTML = videos.length
        ? videos.map(renderVideoCard).join('')
        : '<div class="empty-state"><h3>Вы ещё не загружали видео</h3><p>Нажмите «Добавить видео», чтобы опубликовать первый ролик.</p></div>';
      Media.bindHoverPreviews(grid);
      await Media.enhanceCards(videos, grid);
    } catch (error) {
      const state = document.getElementById('cabinetState');
      state.textContent = error.message;
      state.classList.remove('hidden');
    }
  }

  document.addEventListener('DOMContentLoaded', loadCabinet);
})();
