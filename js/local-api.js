/* Режим «просто открыть файл»: все данные хранятся в localStorage.
   Подключается после api.js и заменяет Api/Auth только для file://. */
(function () {
  'use strict';

  if (location.protocol !== 'file:') return;

  const DB_KEY = 'vh_file_db';
  const TOKEN_KEY = 'vh_file_token';
  const USER_KEY = 'vh_file_user';

  function makeError(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  function hashPassword(password, salt) {
    const source = String(password) + ':' + salt;
    let hash = 5381;
    for (let i = 0; i < source.length; i += 1) {
      hash = ((hash << 5) + hash + source.charCodeAt(i)) | 0;
    }
    return (hash >>> 0).toString(16);
  }

  function createPassword(password) {
    const salt = Math.random().toString(36).slice(2, 10);
    return { salt, passwordHash: hashPassword(password, salt) };
  }

  /* Ролики с площадок, доступных в РФ без VPN */
  function rfDemoVideos(now) {
    const sample = {
      ispring: 'https://pic.rtbcdn.ru/video/2024-11-06/60/fd/60fd405fd7c430cb8dcc846325fa7e03.jpg?size=l',
      oembed: 'https://pic.rtbcdn.ru/video/59/95/5995979df8d1a9948a6a821505d338e2.jpg?size=l',
      bitrix: 'https://pic.rtbcdn.ru/video/6e/ce/6ece6f8f30177518c97e604e7abdd2fd.png?size=l',
      figma: 'https://iv.okcdn.ru/i?r=BEH7dJIjJJO0pjyIf46vcZ9AoSczKlA7HM7irDSSKqq_6OsQRQWLLZFsvveR5pBK46m5CqdNleAEysdLnA60zUgQ&fn=external_8'
    };

    return [
      {
        id: 'v6', title: 'Rutube — пример интерактивного видео',
        description: 'Ролик с Rutube. Площадка доступна в РФ без VPN, воспроизводится встроенным плеером.',
        videoUrl: 'https://rutube.ru/video/c58d26a4cee64df61b940e8d8d5d4445/', thumbnailUrl: sample.ispring,
        authorId: 'u_anna', authorName: 'Анна', status: 'published', commentsEnabled: true,
        views: 634, createdAt: now - 43200000
      },
      {
        id: 'v7', title: 'Одноклассники — основы веб-дизайна',
        description: 'Видео с ok.ru: практика в Figma и создание первого макета. Доступно в РФ.',
        videoUrl: 'https://ok.ru/video/1570439958787', thumbnailUrl: sample.figma,
        authorId: 'u_user', authorName: 'Иван', status: 'published', commentsEnabled: true,
        views: 358, createdAt: now - 32400000
      },
      {
        id: 'v8', title: 'Rutube — что такое oEmbed',
        description: 'Ещё один пример ролика с Rutube: как сайты встраивают видео со сторонних площадок.',
        videoUrl: 'https://rutube.ru/video/190d1d5f4081959426a3b2c915849291/', thumbnailUrl: sample.oembed,
        authorId: 'u_anna', authorName: 'Анна', status: 'published', commentsEnabled: false,
        views: 271, createdAt: now - 18000000
      },
      {
        id: 'v9', title: 'Rutube — вставка html-кода',
        description: 'Видео из документации 1С-Битрикс о размещении роликов на сайте через html-код.',
        videoUrl: 'https://rutube.ru/video/58e22e43f86683faa867bf647286ac76/', thumbnailUrl: sample.bitrix,
        authorId: 'u_user', authorName: 'Иван', status: 'published', commentsEnabled: true,
        views: 196, createdAt: now - 10800000
      }
    ];
  }

  function seed() {
    const now = Date.now();
    const adminPass = createPassword('admin123');
    const userPass = createPassword('user123');
    const annaPass = createPassword('anna123');
    const sample = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample';

    return {
      users: [
        { id: 'u_admin', email: 'admin@video.local', username: 'Администратор', ...adminPass, role: 'admin', createdAt: now - 864000000 },
        { id: 'u_user', email: 'user@video.local', username: 'Иван', ...userPass, role: 'user', createdAt: now - 691200000 },
        { id: 'u_anna', email: 'anna@video.local', username: 'Анна', ...annaPass, role: 'user', createdAt: now - 518400000 }
      ],
      videos: [
        {
          id: 'v1', title: 'Big Buck Bunny — классика анимации',
          description: 'Короткометражный анимационный фильм Blender Foundation.',
          videoUrl: `${sample}/BigBuckBunny.mp4`, thumbnailUrl: `${sample}/images/BigBuckBunny.jpg`,
          authorId: 'u_user', authorName: 'Иван', status: 'published', commentsEnabled: true,
          views: 1284, createdAt: now - 345600000
        },
        {
          id: 'v2', title: 'Elephants Dream — первый открытый фильм',
          description: 'Экспериментальный анимационный фильм сообщества Blender.',
          videoUrl: `${sample}/ElephantsDream.mp4`, thumbnailUrl: `${sample}/images/ElephantsDream.jpg`,
          authorId: 'u_anna', authorName: 'Анна', status: 'published', commentsEnabled: true,
          views: 742, createdAt: now - 259200000
        },
        {
          id: 'v3', title: 'Sintel — фэнтези-история',
          description: 'Анимационный фильм о девушке и её драконе.',
          videoUrl: `${sample}/Sintel.mp4`, thumbnailUrl: `${sample}/images/Sintel.jpg`,
          authorId: 'u_user', authorName: 'Иван', status: 'published', commentsEnabled: true,
          views: 986, createdAt: now - 172800000
        },
        {
          id: 'v4', title: 'Rutube — пример интерактивного видео',
          description: 'Ролик с Rutube, доступный в РФ без VPN. Откройте форму «Добавить по ссылке», чтобы добавить свой.',
          videoUrl: 'https://rutube.ru/video/c58d26a4cee64df61b940e8d8d5d4445/',
          thumbnailUrl: 'https://pic.rtbcdn.ru/video/2024-11-06/60/fd/60fd405fd7c430cb8dcc846325fa7e03.jpg?size=l',
          authorId: 'u_anna', authorName: 'Анна', status: 'published', commentsEnabled: false,
          views: 415, createdAt: now - 64800000
        },
        {
          id: 'v5', title: 'Tears of Steel — научная фантастика',
          description: 'Скрытый ролик для примера модерации.',
          videoUrl: `${sample}/TearsOfSteel.mp4`, thumbnailUrl: `${sample}/images/TearsOfSteel.jpg`,
          authorId: 'u_user', authorName: 'Иван', status: 'hidden', commentsEnabled: true,
          views: 132, createdAt: now - 21600000
        },
        ...rfDemoVideos(now)
      ],
      likes: [
        { userId: 'u_anna', videoId: 'v1', value: 1 },
        { userId: 'u_user', videoId: 'v2', value: 1 },
        { userId: 'u_anna', videoId: 'v3', value: 1 },
        { userId: 'u_user', videoId: 'v4', value: -1 }
      ],
      comments: [
        { id: 'c1', videoId: 'v1', userId: 'u_anna', username: 'Анна', text: 'Обожаю этот мультфильм!', createdAt: now - 72000000 },
        { id: 'c2', videoId: 'v1', userId: 'u_user', username: 'Иван', text: 'Отличный пример открытой анимации.', createdAt: now - 61200000 },
        { id: 'c3', videoId: 'v2', userId: 'u_user', username: 'Иван', text: 'Интересный эксперимент.', createdAt: now - 36000000 }
      ],
      sessions: {},
      seedVersion: 2
    };
  }

  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DB_KEY));
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.videos)) {
        /* Добавляем демо-ролики с российских площадок в уже существующую базу */
        if (parsed.seedVersion !== 2) {
          const known = new Set(parsed.videos.map(v => v.id));
          const oldExample = parsed.videos.find(v => v.id === 'v4' && /youtube/i.test(v.videoUrl));
          if (oldExample) Object.assign(oldExample, seed().videos.find(v => v.id === 'v4'));
          rfDemoVideos(Date.now()).forEach(video => {
            if (!known.has(video.id)) parsed.videos.push(video);
          });
          parsed.seedVersion = 2;
          try {
            localStorage.setItem(DB_KEY, JSON.stringify(parsed));
          } catch (_error) {
            // хранилище недоступно — данные останутся в памяти
          }
        }
        return parsed;
      }
    } catch (_error) {
      // ниже создадим исходные данные
    }
    const fresh = seed();
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    } catch (_error) {
      // persistent storage может быть недоступен — работаем в памяти
    }
    return fresh;
  }

  function save(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (_error) {
      throw makeError('Хранилище браузера переполнено. Для больших файлов используйте серверный запуск.', 413);
    }
  }

  function publicUser(user) {
    if (!user) return null;
    return { id: user.id, email: user.email, username: user.username, role: user.role, createdAt: user.createdAt };
  }

  function findUser(db, login) {
    const query = String(login || '').trim().toLowerCase();
    return db.users.find(u => u.email.toLowerCase() === query || u.username.toLowerCase() === query);
  }

  function currentUser(db) {
    const token = localStorage.getItem(TOKEN_KEY);
    const id = db.sessions && token ? db.sessions[token] : null;
    return id ? db.users.find(u => u.id === id) || null : null;
  }

  function issueToken(db, userId) {
    const token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    db.sessions[token] = userId;
    return token;
  }

  function likeCounts(db, videoId) {
    const rows = db.likes.filter(l => l.videoId === videoId);
    return {
      likes: rows.filter(l => l.value === 1).length,
      dislikes: rows.filter(l => l.value === -1).length
    };
  }

  function serializeVideo(db, video, extra) {
    return {
      id: video.id,
      title: video.title,
      description: video.description || '',
      videoUrl: video.videoUrl,
      thumbnailUrl: video.thumbnailUrl || '',
      authorId: video.authorId,
      authorName: video.authorName,
      status: video.status,
      commentsEnabled: !!video.commentsEnabled,
      views: video.views || 0,
      createdAt: video.createdAt,
      ...likeCounts(db, video.id),
      ...(extra || {})
    };
  }

  function visibleComments(db, videoId) {
    return db.comments
      .filter(c => c.videoId === videoId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(c => ({
        id: c.id, videoId: c.videoId, userId: c.userId,
        username: c.username, text: c.text, createdAt: c.createdAt
      }));
  }

  function validateText(value, label, max = 2000) {
    const text = String(value || '').trim();
    if (!text) return { error: `Укажите ${label}` };
    if (text.length > max) return { error: `${label}: не более ${max} символов` };
    return { value: text };
  }

  function validateUrl(value, label, required = true) {
    const raw = String(value || '').trim();
    if (!raw) return required ? { error: `Укажите ${label}` } : { value: '' };
    try {
      const parsed = new URL(raw);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
      return { value: raw };
    } catch (_error) {
      return { error: `${label}: нужна ссылка http:// или https://` };
    }
  }

  function validateThumbnail(value) {
    const raw = String(value || '').trim();
    if (!raw) return { value: '' };
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(raw) && raw.length <= 2 * 1024 * 1024) {
      return { value: raw };
    }
    return validateUrl(raw, 'ссылка на обложку', false);
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(makeError('Не удалось прочитать файл'));
      reader.readAsDataURL(file);
    });
  }

  function requireUser(user) {
    if (!user) throw makeError('Требуется авторизация', 401);
    return user;
  }

  function requireAdmin(user) {
    requireUser(user);
    if (user.role !== 'admin') throw makeError('Доступ только для администратора', 403);
    return user;
  }

  function createVideo(db, data, user) {
    const video = {
      id: 'v_' + Math.random().toString(36).slice(2, 10),
      title: data.title,
      description: data.description || '',
      videoUrl: data.videoUrl,
      thumbnailUrl: data.thumbnailUrl || '',
      authorId: user.id,
      authorName: user.username,
      status: 'published',
      commentsEnabled: true,
      views: 0,
      createdAt: Date.now()
    };
    db.videos.push(video);
    save(db);
    return serializeVideo(db, video);
  }

  async function handle(method, path, body, params) {
    const db = load();
    const user = currentUser(db);
    const segments = path.split('/').filter(Boolean);

    // AUTH
    if (path === '/auth/me' && method === 'GET') return publicUser(user);

    if (path === '/auth/login' && method === 'POST') {
      const found = findUser(db, body?.login);
      if (!found || hashPassword(String(body?.password || ''), found.salt) !== found.passwordHash) {
        throw makeError('Неверный логин или пароль', 401);
      }
      const token = issueToken(db, found.id);
      save(db);
      return { token, user: publicUser(found) };
    }

    if (path === '/auth/register' && method === 'POST') {
      const email = String(body?.email || '').trim().toLowerCase();
      const username = String(body?.username || '').trim();
      const password = String(body?.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw makeError('Некорректный email');
      if (username.length < 2 || username.length > 40) throw makeError('Имя должно быть от 2 до 40 символов');
      if (password.length < 6) throw makeError('Пароль должен быть не короче 6 символов');
      if (db.users.some(u => u.email === email)) throw makeError('Этот email уже занят', 409);
      if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) throw makeError('Это имя уже занято', 409);

      const created = {
        id: 'u_' + Math.random().toString(36).slice(2, 10),
        email, username, ...createPassword(password), role: 'user', createdAt: Date.now()
      };
      db.users.push(created);
      const token = issueToken(db, created.id);
      save(db);
      return { token, user: publicUser(created) };
    }

    if (path === '/auth/logout' && method === 'POST') {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && db.sessions) delete db.sessions[token];
      save(db);
      return { ok: true };
    }

    // VIDEOS
    if (path === '/videos' && method === 'GET') {
      const query = String(params.get('q') || '').trim().toLowerCase();
      let videos = db.videos.filter(v => v.status === 'published');
      if (query) {
        videos = videos.filter(v =>
          v.title.toLowerCase().includes(query) ||
          (v.description || '').toLowerCase().includes(query) ||
          (v.authorName || '').toLowerCase().includes(query)
        );
      }
      videos.sort((a, b) => b.createdAt - a.createdAt);
      return videos.map(v => serializeVideo(db, v));
    }

    if (path === '/me/videos' && method === 'GET') {
      requireUser(user);
      return db.videos
        .filter(v => v.authorId === user.id && v.status !== 'deleted')
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(v => serializeVideo(db, v));
    }

    if (path === '/videos' && method === 'POST') {
      requireUser(user);
      const form = body;
      const title = validateText(form?.get?.('title'), 'название', 120);
      if (title.error) throw makeError(title.error);
      const videoFile = form?.get?.('video');
      if (!videoFile || !videoFile.name) throw makeError('Выберите видеофайл');
      const thumbFile = form?.get?.('thumbnail');
      return createVideo(db, {
        title: title.value,
        description: String(form.get('description') || '').trim(),
        videoUrl: await readFile(videoFile),
        thumbnailUrl: thumbFile && thumbFile.name ? await readFile(thumbFile) : ''
      }, user);
    }

    if (path === '/videos/link' && method === 'POST') {
      requireUser(user);
      const title = validateText(body?.title, 'название', 120);
      if (title.error) throw makeError(title.error);
      const videoUrl = validateUrl(body?.videoUrl, 'ссылка на видео');
      if (videoUrl.error) throw makeError(videoUrl.error);
      const thumbnailUrl = validateThumbnail(body?.thumbnailUrl);
      if (thumbnailUrl.error) throw makeError(thumbnailUrl.error);
      return createVideo(db, {
        title: title.value,
        description: String(body?.description || '').trim(),
        videoUrl: videoUrl.value,
        thumbnailUrl: thumbnailUrl.value
      }, user);
    }

    if (segments[0] === 'videos' && segments.length >= 2) {
      const id = decodeURIComponent(segments[1]);

      if (segments[2] === 'view' && method === 'POST') {
        const video = db.videos.find(v => v.id === id && v.status === 'published');
        if (!video) throw makeError('Видео не найдено', 404);
        video.views = (video.views || 0) + 1;
        save(db);
        return { views: video.views };
      }

      if (segments[2] === 'like' && method === 'POST') {
        requireUser(user);
        const video = db.videos.find(v => v.id === id && v.status === 'published');
        if (!video) throw makeError('Видео не найдено', 404);
        const value = Number(body?.value);
        if (![1, -1, 0].includes(value)) throw makeError('Некорректная оценка');
        const index = db.likes.findIndex(l => l.userId === user.id && l.videoId === id);
        if (value === 0) {
          if (index !== -1) db.likes.splice(index, 1);
        } else if (index === -1) {
          db.likes.push({ userId: user.id, videoId: id, value });
        } else {
          db.likes[index].value = value;
        }
        save(db);
        return { ...likeCounts(db, id), myRating: value };
      }

      if (segments[2] === 'comments' && method === 'POST') {
        requireUser(user);
        const video = db.videos.find(v => v.id === id && v.status === 'published');
        if (!video) throw makeError('Видео не найдено', 404);
        if (!video.commentsEnabled) throw makeError('Комментарии заблокированы администратором', 403);
        const text = validateText(body?.text, 'комментарий');
        if (text.error) throw makeError(text.error);
        const comment = {
          id: 'c_' + Math.random().toString(36).slice(2, 10),
          videoId: id, userId: user.id, username: user.username,
          text: text.value, createdAt: Date.now()
        };
        db.comments.push(comment);
        save(db);
        return comment;
      }

      if (method === 'GET') {
        const video = db.videos.find(v => v.id === id);
        const allowed = video && (
          video.status === 'published' ||
          user?.role === 'admin' ||
          (user && video.authorId === user.id)
        );
        if (!allowed || video.status === 'deleted') throw makeError('Видео не найдено или недоступно', 404);
        return {
          ...serializeVideo(db, video),
          myRating: user ? db.likes.find(l => l.userId === user.id && l.videoId === id)?.value || 0 : 0,
          comments: visibleComments(db, id)
        };
      }
    }

    // COMMENTS
    if (segments[0] === 'comments' && segments[1] && method === 'DELETE') {
      requireUser(user);
      const id = decodeURIComponent(segments[1]);
      const comment = db.comments.find(c => c.id === id);
      if (!comment) throw makeError('Комментарий не найден', 404);
      if (comment.userId !== user.id && user.role !== 'admin') {
        throw makeError('Нельзя удалить чужой комментарий', 403);
      }
      db.comments = db.comments.filter(c => c.id !== id);
      save(db);
      return { ok: true };
    }

    // ADMIN
    if (path === '/admin/videos' && method === 'GET') {
      requireAdmin(user);
      return db.videos.slice().sort((a, b) => b.createdAt - a.createdAt)
        .map(v => serializeVideo(db, v, { hiddenReason: v.hiddenReason || null }));
    }

    if (segments[0] === 'admin' && segments[1] === 'videos' && segments[2]) {
      requireAdmin(user);
      const id = decodeURIComponent(segments[2]);
      const video = db.videos.find(v => v.id === id);
      if (!video) throw makeError('Видео не найдено', 404);

      if (method === 'PATCH') {
        if (body?.status !== undefined) {
          if (!['published', 'hidden', 'deleted'].includes(body.status)) throw makeError('Некорректный статус');
          video.status = body.status;
          if (body.status === 'hidden' && !video.hiddenReason) video.hiddenReason = 'Скрыто администратором';
          if (body.status === 'published') delete video.hiddenReason;
        }
        if (body?.commentsEnabled !== undefined) video.commentsEnabled = Boolean(body.commentsEnabled);
        save(db);
        return serializeVideo(db, video, { hiddenReason: video.hiddenReason || null });
      }

      if (method === 'DELETE') {
        video.status = 'deleted';
        video.hiddenReason = 'Удалено за нарушение правил';
        save(db);
        return { ok: true };
      }
    }

    throw makeError('Маршрут не найден', 404);
  }

  const Api = {
    token() {
      return localStorage.getItem(TOKEN_KEY);
    },

    setSession(token, user) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },

    clearSession() {
      const db = load();
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && db.sessions) delete db.sessions[token];
      try { save(db); } catch (_error) { /* игнорируем */ }
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    async request(path, options = {}) {
      const { method = 'GET', body } = options;
      const [pathname, search = ''] = String(path).split('?');
      try {
        return await handle(method, pathname, body, new URLSearchParams(search));
      } catch (error) {
        if (error.status === 401) this.clearSession();
        throw error;
      }
    },

    get(path, options) { return this.request(path, { ...options, method: 'GET' }); },
    post(path, body, options) { return this.request(path, { ...options, method: 'POST', body }); },
    patch(path, body, options) { return this.request(path, { ...options, method: 'PATCH', body }); },
    del(path, options) { return this.request(path, { ...options, method: 'DELETE' }); }
  };

  const Auth = {
    user() {
      const db = load();
      return publicUser(currentUser(db));
    },

    isLogged() {
      return Boolean(this.user() && Api.token());
    },

    isAdmin() {
      return this.user()?.role === 'admin';
    },

    async login(login, password) {
      const data = await Api.post('/auth/login', { login, password });
      Api.setSession(data.token, data.user);
      return data.user;
    },

    async register(email, username, password) {
      const data = await Api.post('/auth/register', { email, username, password });
      Api.setSession(data.token, data.user);
      return data.user;
    },

    async refresh() {
      return this.user();
    },

    logout() {
      Api.clearSession();
      location.href = 'index.html';
    }
  };

  window.Api = Api;
  window.Auth = Auth;
})();
