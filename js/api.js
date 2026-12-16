/* Работа с API и сессией пользователя */
(function () {
  'use strict';

  const TOKEN_KEY = 'vh_token';
  const USER_KEY = 'vh_user';

  const Api = {
    token() {
      return localStorage.getItem(TOKEN_KEY);
    },

    setSession(token, user) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },

    clearSession() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    async request(path, options = {}) {
      const { method = 'GET', body, auth = true } = options;
      const headers = {};
      let payload;

      if (body instanceof FormData) {
        payload = body;
      } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
      }

      const token = this.token();
      if (auth && token) headers['Authorization'] = `Bearer ${token}`;

      let response;
      try {
        response = await fetch('/api' + path, { method, headers, body: payload });
      } catch (_error) {
        throw new Error('Не удалось связаться с сервером');
      }

      let data = {};
      try {
        data = await response.json();
      } catch (_error) {
        data = {};
      }

      if (!response.ok) {
        if (response.status === 401 && auth && path !== '/auth/logout') {
          this.clearSession();
        }
        const error = new Error(data.error || `Ошибка ${response.status}`);
        error.status = response.status;
        throw error;
      }

      return data;
    },

    get(path, options) {
      return this.request(path, { ...options, method: 'GET' });
    },

    post(path, body, options) {
      return this.request(path, { ...options, method: 'POST', body });
    },

    patch(path, body, options) {
      return this.request(path, { ...options, method: 'PATCH', body });
    },

    del(path, options) {
      return this.request(path, { ...options, method: 'DELETE' });
    }
  };

  const Auth = {
    user() {
      try {
        return JSON.parse(localStorage.getItem(USER_KEY));
      } catch (_error) {
        return null;
      }
    },

    isLogged() {
      return Boolean(this.user() && Api.token());
    },

    isAdmin() {
      return this.user()?.role === 'admin';
    },

    async login(login, password) {
      const data = await Api.post('/auth/login', { login, password }, { auth: false });
      Api.setSession(data.token, data.user);
      return data.user;
    },

    async register(email, username, password) {
      const data = await Api.post('/auth/register', { email, username, password }, { auth: false });
      Api.setSession(data.token, data.user);
      return data.user;
    },

    async refresh() {
      const token = Api.token();
      if (!token) return null;
      try {
        const user = await Api.get('/auth/me');
        if (Api.token() !== token) return null;
        if (user) Api.setSession(token, user);
        else Api.clearSession();
        return user;
      } catch (_error) {
        Api.clearSession();
        return null;
      }
    },

    logout() {
      const token = Api.token();
      if (token) {
        fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
      }
      Api.clearSession();
      location.href = 'index.html';
    }
  };

  window.Api = Api;
  window.Auth = Auth;
})();
