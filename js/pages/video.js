/* Страница просмотра видео */
(function () {
  'use strict';

  let currentVideo = null;

  function showState(message) {
    const state = document.getElementById('videoState');
    state.textContent = message;
    state.classList.remove('hidden');
    document.getElementById('watchLayout').classList.add('hidden');
    document.getElementById('commentsSection').classList.add('hidden');
  }

  function renderVideo(video) {
    const { escapeHtml, formatDate, formatCount } = App;
    document.title = `${video.title} — ВидеоХаб`;

    document.getElementById('videoTitle').textContent = video.title;
    document.getElementById('videoAuthor').textContent = `Автор: ${video.authorName}`;
    document.getElementById('videoDate').textContent = formatDate(video.createdAt, true);
    document.getElementById('videoViews').textContent = `${formatCount(video.views)} просмотров`;
    document.getElementById('videoDescription').textContent = video.description || 'Описание отсутствует.';

    const host = document.getElementById('playerHost');
    const media = Media.parseMediaUrl(video.videoUrl);

    if (media.type === 'file') {
      host.innerHTML = '<video id="player" class="player" controls playsinline preload="metadata" aria-label="Видеоплеер"></video>';
      const player = document.getElementById('player');
      player.src = video.videoUrl;
      const poster = Media.thumbnailFor(video);
      if (poster) {
        player.poster = poster;
      } else {
        // Обложки нет — пробуем взять её с сайта-источника или кадр из видео.
        Media.resolveThumbnail(video.videoUrl, '', { time: 1 }).then(thumb => {
          if (thumb) player.poster = thumb;
        });
      }
    } else {
      host.innerHTML = `<iframe class="player player--embed" src="${App.escapeHtml(media.embedUrl)}"
        title="${App.escapeHtml(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }

    const sourceLink = document.getElementById('sourceLink');
    if (media.type === 'file') {
      sourceLink.hidden = true;
    } else {
      sourceLink.hidden = false;
      sourceLink.href = video.videoUrl;
      sourceLink.textContent = `Открыть на ${Media.sourceLabel(media)} ↗`;
    }

    renderRating();
    renderComments();
  }

  function renderRating() {
    const video = currentVideo;
    const user = Auth.user();
    const unavailable = video.status !== 'published';
    const disabled = (!user || unavailable)
      ? 'disabled title="' + (unavailable ? 'Видео недоступно для оценок' : 'Войдите, чтобы оценить видео') + '"'
      : '';

    document.getElementById('ratingBlock').innerHTML = `
      <button type="button" class="rating__btn ${video.myRating === 1 ? 'is-active' : ''}"
              data-value="1" ${disabled}>
        <span aria-hidden="true">♥</span> Нравится <strong>${App.formatCount(video.likes)}</strong>
      </button>
      <button type="button" class="rating__btn ${video.myRating === -1 ? 'is-active' : ''}"
              data-value="-1" ${disabled}>
        <span aria-hidden="true">👎</span> Не нравится <strong>${App.formatCount(video.dislikes)}</strong>
      </button>`;
  }

  function renderComments() {
    const video = currentVideo;
    const user = Auth.user();
    const list = video.comments || [];

    document.getElementById('commentsCount').textContent = `(${list.length})`;

    const formHost = document.getElementById('commentFormHost');
    if (video.status !== 'published') {
      formHost.innerHTML = '<p class="notice">Этот ролик недоступен для взаимодействий.</p>';
    } else if (!video.commentsEnabled) {
      formHost.innerHTML = '<p class="notice">Комментарии к этому ролику заблокированы администратором.</p>';
    } else if (user) {
      formHost.innerHTML = `
        <form class="comment-form" id="commentForm">
          <label class="field">
            <span>Ваш комментарий</span>
            <textarea class="input" name="text" maxlength="2000" required
                      placeholder="Поделитесь мнением о видео..."></textarea>
          </label>
          <div class="comment-form__footer">
            <span class="field__hint">До 2000 символов</span>
            <button class="btn btn--primary" type="submit">Отправить</button>
          </div>
        </form>`;
    } else {
      formHost.innerHTML = '<p class="notice"><a href="auth.html?next=' +
        encodeURIComponent(location.pathname + location.search) +
        '">Войдите</a>, чтобы оставить комментарий.</p>';
    }

    document.getElementById('commentList').innerHTML = list.length
      ? list.map(comment => {
          const canDelete = user && (user.id === comment.userId || user.role === 'admin');
          return `
            <article class="comment">
              <div class="comment__head">
                <span class="comment__avatar" aria-hidden="true">${App.escapeHtml(comment.username.slice(0, 1).toUpperCase())}</span>
                <strong>${App.escapeHtml(comment.username)}</strong>
                <time class="muted" datetime="${new Date(comment.createdAt).toISOString()}">${App.formatDate(comment.createdAt, true)}</time>
                ${canDelete ? `<button class="link-button" type="button" data-delete="${App.escapeHtml(comment.id)}">Удалить</button>` : ''}
              </div>
              <p class="comment__text">${App.escapeHtml(comment.text)}</p>
            </article>`;
        }).join('')
      : '<p class="notice">Комментариев пока нет. Будьте первым!</p>';
  }

  async function rate(value) {
    if (!currentVideo || !Auth.isLogged()) return;
    try {
      const result = await Api.post(`/videos/${currentVideo.id}/like`, { value });
      Object.assign(currentVideo, result);
      renderRating();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  async function addComment(event) {
    event.preventDefault();
    const form = event.target;
    const text = form.elements.text.value.trim();
    if (!text) return;

    try {
      const comment = await Api.post(`/videos/${currentVideo.id}/comments`, { text });
      currentVideo.comments.unshift(comment);
      renderComments();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  async function deleteComment(id) {
    if (!confirm('Удалить комментарий?')) return;
    try {
      await Api.del(`/comments/${encodeURIComponent(id)}`);
      currentVideo.comments = currentVideo.comments.filter(c => c.id !== id);
      renderComments();
    } catch (error) {
      App.toast(error.message, 'error');
    }
  }

  function countViewOnce(id) {
    const key = 'vh_viewed_' + id;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');

    Api.post(`/videos/${encodeURIComponent(id)}/view`, undefined, { auth: false })
      .then(result => {
        if (currentVideo?.id === id) {
          currentVideo.views = result.views;
          document.getElementById('videoViews').textContent =
            `${App.formatCount(currentVideo.views)} просмотров`;
        }
      })
      .catch(() => {});
  }

  async function loadVideo() {
    const id = App.getQueryParam('id');
    if (!id) {
      showState('Видеоролик не указан.');
      return;
    }

    try {
      currentVideo = await Api.get('/videos/' + encodeURIComponent(id));
      renderVideo(currentVideo);
      countViewOnce(id);
    } catch (error) {
      showState(error.status === 404
        ? 'Видео не найдено, скрыто или удалено.'
        : error.message);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('ratingBlock').addEventListener('click', event => {
      const button = event.target.closest('[data-value]');
      if (button) rate(Number(button.dataset.value));
    });

    document.getElementById('commentFormHost').addEventListener('submit', addComment);

    document.getElementById('commentList').addEventListener('click', event => {
      const button = event.target.closest('[data-delete]');
      if (button) deleteComment(button.dataset.delete);
    });

    loadVideo();
  });
})();
