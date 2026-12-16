/* Административная панель: данные загружаются из базы через серверный API */
(function () {
  'use strict';

  let allVideos = [];
  let allUsers = [];
  let allActions = [];

  function filteredVideos() {
    const adminFilter = document.getElementById('adminFilter');
    const query = adminFilter?.value?.trim().toLowerCase() || '';
    if (!query) return allVideos;
    return allVideos.filter(v =>
      (v.title || '').toLowerCase().includes(query) ||
      (v.authorName || '').toLowerCase().includes(query)
    );
  }

  function actionButtons(video) {
    const id = App.escapeHtml(video.id);
    if (video.status === 'deleted') {
      return `<button class="btn btn--small btn--ghost" type="button" data-action="restore" data-id="${id}">Восстановить</button>`;
    }
    return `
      <button class="btn btn--small btn--ghost" type="button" data-action="toggle-hide" data-id="${id}">
        ${video.status === 'hidden' ? 'Опубликовать' : 'Скрыть'}
      </button>
      <button class="btn btn--small btn--ghost" type="button" data-action="toggle-comments" data-id="${id}">
        ${video.commentsEnabled ? 'Запретить коммент.' : 'Открыть коммент.'}
      </button>
      <button class="btn btn--small btn--danger" type="button" data-action="delete" data-id="${id}">Удалить</button>`;
  }

  function renderRows() {
    const videos = filteredVideos();
    const count = document.getElementById('adminCount');
    if (count) count.textContent = `(${videos.length})`;

    const rows = document.getElementById('adminRows');
    if (!rows) return;
    rows.innerHTML = videos.length
      ? videos.map(video => `
          <tr>
            <td data-label="Название">
              <span class="admin-table__title">${App.escapeHtml(video.title)}</span>
              ${video.hiddenReason ? `<br><span class="field__hint">${App.escapeHtml(video.hiddenReason)}</span>` : ''}
            </td>
            <td data-label="Автор">${App.escapeHtml(video.authorName || '')}</td>
            <td data-label="Статус">${App.statusBadge(video.status)}</td>
            <td data-label="Дата">${App.formatDate(video.createdAt)}</td>
            <td data-label="Действия">
              <div class="admin-table__actions">${actionButtons(video)}</div>
            </td>
          </tr>`).join('')
      : '<tr><td data-label="Результат" colspan="5">Видеоролики не найдены</td></tr>';
  }

  function renderUsers() {
    const filterRole = document.getElementById('adminUserFilter')?.value || '';
    const filteredUsers = filterRole
      ? allUsers.filter(u => u.role === filterRole)
      : allUsers;

    const count = document.getElementById('usersCount');
    if (count) count.textContent = `(${filteredUsers.length})`;

    const rowsHtml = filteredUsers.length
      ? filteredUsers.map(user => `
        <div class="admin-user-card" style="
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          margin: 8px 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
        ">
          <span style="font-weight: 600;">${App.escapeHtml(user.username || '')}</span>
          <span style="color: var(--text-dim); font-size: .78rem;">${App.escapeHtml(String(user.role || '').toUpperCase())}</span>
        </div>`).join('')
      : '<div style="text-align: center; color: var(--text-dim); padding: 20px;">Пользователи не найдены</div>';

    const host = document.getElementById('adminUsersRows');
    if (host) host.innerHTML = rowsHtml;
  }

  function renderActions() {
    const actionTypeFilter = (document.getElementById('adminActionFilter')?.value
      || document.getElementById('adminActionsTypeFilter')?.value
      || '');
    const userFilter = document.getElementById('adminActionsUserFilter')?.value || '';
    const withVideoFilter = document.getElementById('adminActionsWithVideoFilter')?.value || '';

    let actions = (allActions || []).slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (actionTypeFilter) {
      actions = actions.filter(a => a.actionType === actionTypeFilter);
    }
    if (userFilter) {
      actions = actions.filter(a => a.userId === userFilter);
    }
    if (withVideoFilter === 'with') {
      actions = actions.filter(a => a.videoUrl && String(a.videoUrl).length > 0);
    } else if (withVideoFilter === 'without') {
      actions = actions.filter(a => !(a.videoUrl && String(a.videoUrl).length > 0));
    }

    const count = document.getElementById('actionsCount');
    if (count) count.textContent = `(${actions.length})`;

    const actionLabels = {
      login: 'Вход',
      logout: 'Выход',
      video_upload: 'Загрузка видео',
      like: 'Оценка',
      comment: 'Комментарий'
    };

    const rowsHtml = actions.length
      ? actions.map(action => {
        const videoInfo = action.videoUrl && String(action.videoUrl).length > 0
          ? `<span class="muted small" title="Связано с видео"> (видео)</span>`
          : '';
        const label = actionLabels[action.actionType] || action.actionType || '';
        return `
          <div class="admin-action-card" style="
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-sm);
            padding: 10px 14px;
            margin: 6px 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
          ">
            <span style="font-weight: 500; color: var(--text);">
              ${App.escapeHtml(action.userUsername || 'Неизвестно')}
            </span>
            <span style="color: var(--text-dim); font-size: .78rem;" title="${App.escapeHtml(action.description || '')}">
              ${App.escapeHtml(label)}${videoInfo}
            </span>
          </div>
          <div style="font-size: .72rem; color: var(--text-dim); margin: 0 0 8px 2px;">
            ${App.escapeHtml(action.description || '')} · ${App.formatDate(action.createdAt, true)}
          </div>`;
      }).join('')
      : '<div style="text-align: center; color: var(--text-dim); padding: 20px;">Действия не найдены</div>';

    const host = document.getElementById('adminActionsRows');
    if (host) host.innerHTML = rowsHtml;
  }

  async function loadVideos() {
    const state = document.getElementById('adminState');
    try {
      allVideos = await Api.get('/admin/videos');
      if (state) state.classList.add('hidden');
      renderRows();
    } catch (error) {
      if (state) {
        state.textContent = error.message || 'Не удалось загрузить видео из базы данных';
        state.classList.remove('hidden');
      }
    }
  }

  async function loadUsers() {
    try {
      allUsers = await Api.get('/admin/users');
      renderUsers();
    } catch (error) {
      App.toast(error.message || 'Не удалось загрузить пользователей', 'error');
    }
  }

  function fillActionsUserFilter() {
    const userSelect = document.getElementById('adminActionsUserFilter');
    if (!userSelect) return;
    const current = userSelect.value;
    const seen = new Set();
    let options = '<option value="">Все пользователи</option>';
    // Prefer full user list; fall back to ids present in actions
    const source = allUsers.length ? allUsers : (allActions || []).map(a => ({ id: a.userId, username: a.userUsername }));
    source.forEach(u => {
      const id = u.id;
      if (!id || seen.has(id)) return;
      seen.add(id);
      const name = u.username || id;
      options += `<option value="${App.escapeHtml(id)}">${App.escapeHtml(name)}</option>`;
    });
    userSelect.innerHTML = options;
    if (current && seen.has(current)) userSelect.value = current;
  }

  async function loadActions() {
    try {
      allActions = await Api.get('/admin/actions');
      fillActionsUserFilter();
      renderActions();
    } catch (error) {
      App.toast(error.message || 'Не удалось загрузить действия', 'error');
    }
  }

  async function handleAction(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    const video = allVideos.find(v => v.id === id);
    if (!video) return;

    try {
      if (action === 'toggle-hide') {
        await Api.patch(`/admin/videos/${encodeURIComponent(id)}`, {
          status: video.status === 'hidden' ? 'published' : 'hidden'
        });
      } else if (action === 'toggle-comments') {
        await Api.patch(`/admin/videos/${encodeURIComponent(id)}`, {
          commentsEnabled: !video.commentsEnabled
        });
      } else if (action === 'restore') {
        await Api.patch(`/admin/videos/${encodeURIComponent(id)}`, { status: 'published' });
      } else if (action === 'delete') {
        if (!confirm(`Удалить ролик "${video.title}"?`)) return;
        await Api.del(`/admin/videos/${encodeURIComponent(id)}`);
      }
      await loadVideos();
    } catch (error) {
      App.toast(error.message || 'Ошибка при обновлении видео', 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!App.requireRole('admin')) return;

    document.getElementById('adminFilter')?.addEventListener('input', renderRows);
    document.getElementById('adminRows')?.addEventListener('click', handleAction);
    document.getElementById('adminUserFilter')?.addEventListener('change', renderUsers);
    document.getElementById('adminActionFilter')?.addEventListener('change', renderActions);
    document.getElementById('adminActionsTypeFilter')?.addEventListener('change', renderActions);
    document.getElementById('adminActionsUserFilter')?.addEventListener('change', renderActions);
    document.getElementById('adminActionsWithVideoFilter')?.addEventListener('change', renderActions);

    // Загружаем данные из базы (через серверный API) последовательно,
    // чтобы фильтр по пользователям в действиях заполнялся корректно.
    await loadVideos();
    await loadUsers();
    await loadActions();
  });
})();
