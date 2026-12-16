/* Вход и регистрация */
(function () {
  'use strict';

  function redirectAfterAuth() {
    const next = App.getQueryParam('next');
    const safe = next && !/^(https?:)?\/\//i.test(next) && !/^javascript:/i.test(next);
    location.href = safe ? next : 'index.html';
  }

  function showError(id, message) {
    document.getElementById(id).textContent = message;
  }

  function setTab(name) {
    document.querySelectorAll('.tab').forEach(tab => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    document.getElementById('loginForm').classList.toggle('hidden', name !== 'login');
    document.getElementById('registerForm').classList.toggle('hidden', name !== 'register');
  }

  async function login(event) {
    event.preventDefault();
    const form = event.target;
    const loginValue = form.elements.login.value.trim();
    const password = form.elements.password.value;
    showError('loginError', '');

    if (!loginValue || !password) {
      showError('loginError', 'Заполните логин и пароль');
      return;
    }

    try {
      await Auth.login(loginValue, password);
      redirectAfterAuth();
    } catch (error) {
      showError('loginError', error.message);
    }
  }

  async function register(event) {
    event.preventDefault();
    const form = event.target;
    const email = form.elements.email.value.trim();
    const username = form.elements.username.value.trim();
    const password = form.elements.password.value;
    showError('registerError', '');

    if (!email || !username || !password) {
      showError('registerError', 'Заполните все поля');
      return;
    }
    if (password.length < 6) {
      showError('registerError', 'Пароль должен быть не короче 6 символов');
      return;
    }

    try {
      await Auth.register(email, username, password);
      redirectAfterAuth();
    } catch (error) {
      showError('registerError', error.message);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => setTab(tab.dataset.tab));
    });
    document.getElementById('loginForm').addEventListener('submit', login);
    document.getElementById('registerForm').addEventListener('submit', register);
  });
})();
