/* Общие элементы интерфейса и утилиты */
(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function formatCount(value) {
    const number = Number(value) || 0;
    if (number >= 1000000) return (number / 1000000).toFixed(1).replace(/\.0$/, '') + ' млн';
    if (number >= 1000) return (number / 1000).toFixed(1).replace(/\.0$/, '') + ' тыс.';
    return String(number);
  }

  function formatDate(timestamp, withTime = false) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const options = withTime
      ? { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'long', year: 'numeric' };
    return date.toLocaleDateString('ru-RU', options);
  }

  function statusBadge(status) {
    const labels = {
      published: 'Опубликовано',
      hidden: 'Скрыто',
      deleted: 'Удалено'
    };
    return `<span class="badge badge--${escapeHtml(status)}">${labels[status] || status}</span>`;
  }

  function getQueryParam(name) {
    return new URLSearchParams(location.search).get(name) || '';
  }

  function requireRole(role) {
    if (role === 'admin') {
      if (!Auth.isAdmin()) {
        location.href = 'index.html';
        return false;
      }
      return true;
    }
    if (role === 'user') {
      if (!Auth.isLogged()) {
        const next = encodeURIComponent(location.pathname + location.search);
        location.href = 'auth.html?next=' + next;
        return false;
      }
      return true;
    }
    return true;
  }

  function renderHeader() {
    const host = document.getElementById('siteHeader');
    if (!host) return;

    const user = Auth.user();
    const next = encodeURIComponent(location.pathname + location.search);

    host.innerHTML = `
      <a class="logo" href="index.html" aria-label="ВидеоХаб — на главную">
        <span class="logo__mark" aria-hidden="true">▶</span>
        <span class="brand-name">ВидеоХаб</span>
      </a>

      <form class="search" id="searchForm" role="search">
        <span class="search__icon" aria-hidden="true">⌕</span>
        <input id="searchInput" type="search" name="q" placeholder="Поиск видео и авторов"
               aria-label="Поиск видео и авторов" autocomplete="off">
      </form>

      <button class="nav-toggle" type="button" aria-label="Открыть меню" aria-expanded="false">☰</button>

      <nav class="header-nav" aria-label="Главное меню">
        ${user ? `
          <a class="btn btn--ghost" href="upload.html">
            <span aria-hidden="true">＋</span><span class="btn-text">Добавить видео</span>
          </a>
          ${user.role === 'admin' ? `
            <a class="btn btn--ghost" href="admin.html">
              <span aria-hidden="true">⚙</span><span class="btn-text">Админ</span>
            </a>` : ''}
          <a class="icon-btn" href="cabinet.html" title="Личный кабинет"
             aria-label="Личный кабинет">${escapeHtml(user.username.slice(0, 1).toUpperCase())}</a>
          <button class="btn btn--ghost" type="button" onclick="Auth.logout()">
            <span aria-hidden="true">↩</span><span class="btn-text">Выйти</span>
          </button>
        ` : `
          <a class="btn btn--ghost" href="auth.html?next=${next}">
            <span aria-hidden="true">👤</span><span class="btn-text">Регистрация</span>
          </a>
          <a class="btn btn--primary" href="auth.html?next=${next}">
            <span aria-hidden="true">🔑</span><span class="btn-text">Войти</span>
          </a>
        `}
        <button class="icon-btn icon-btn--theme" id="themeToggle" type="button"
                onclick="App.toggleTheme()" aria-label="Переключить тему">🌙</button>
      </nav>`;

    const query = getQueryParam('q');
    if (query) document.getElementById('searchInput').value = query;

    document.getElementById('searchForm').addEventListener('submit', event => {
      event.preventDefault();
      const value = document.getElementById('searchInput').value.trim();
      location.href = 'index.html' + (value ? '?q=' + encodeURIComponent(value) : '');
    });

    const toggle = host.querySelector('.nav-toggle');
    const nav = host.querySelector('.header-nav');
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    applyThemeButton();
  }

  function renderFooter() {
    const host = document.getElementById('siteFooter');
    if (!host) return;

    const user = Auth.user();
    host.innerHTML = `
      <div class="footer-inner">
        <div class="footer-brand">
          <a class="logo" href="index.html">
            <span class="logo__mark" aria-hidden="true">▶</span>
            <span class="brand-name">ВидеоХаб</span>
          </a>
          <p>Платформа для публикации, просмотра и обсуждения видеоконтента.</p>
        </div>

        <div>
          <h3 class="footer-title">Навигация</h3>
          <nav class="footer-links" aria-label="Навигация в футере">
            <a href="index.html">Каталог видео</a>
            <a href="auth.html">Вход и регистрация</a>
            ${user ? '<a href="cabinet.html">Личный кабинет</a><a href="upload.html">Загрузить видео</a>' : ''}
            ${user?.role === 'admin' ? '<a href="admin.html">Панель администратора</a>' : ''}
          </nav>
        </div>

        <div>
          <h3 class="footer-title">Правила использования</h3>
          <div class="footer-rules">
            Публикуйте только свой контент. Без оскорблений, спама и провокаций.
            Администрация вправе скрыть ролик, заблокировать комментарии или удалить материал,
            нарушающий правила платформы.
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        © ${new Date().getFullYear()} ВидеоХаб. Все права защищены.
      </div>`;
  }

  function initTheme() {
    const saved = localStorage.getItem('vh_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  }

  function applyThemeButton() {
    const button = document.getElementById('themeToggle');
    if (!button) return;
    const theme = document.documentElement.dataset.theme;
    const isLight = theme === 'light' ||
      (!theme && window.matchMedia('(prefers-color-scheme: light)').matches);
    button.textContent = isLight ? '☀️' : '🌙';
    button.setAttribute('aria-label', isLight ? 'Включить тёмную тему' : 'Включить светлую тему');
  }

  function toggleTheme() {
    const root = document.documentElement;
    const current = root.dataset.theme ||
      (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    const next = current === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    localStorage.setItem('vh_theme', next);
    applyThemeButton();
  }

  function toast(message, type = 'info') {
    const item = document.createElement('div');
    item.className = `toast toast--${type}`;
    item.setAttribute('role', 'status');
    item.textContent = message;
    document.body.appendChild(item);
    setTimeout(() => item.remove(), 3600);
  }

  window.App = {
    escapeHtml,
    formatCount,
    formatDate,
    statusBadge,
    getQueryParam,
    requireRole,
    renderHeader,
    renderFooter,
    initTheme,
    toggleTheme,
    applyThemeButton,
    toast
  };

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderHeader();
    renderFooter();
  });
})();
