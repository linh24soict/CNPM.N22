const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080') + '/api/v1';
const read = (k) => localStorage.getItem(k);

export function clearSession() {
  ['bm_token', 'bm_refresh', 'bm_user'].forEach((k) => localStorage.removeItem(k));
}
function saveTokens(d) {
  localStorage.setItem('bm_token', d.accessToken);
  localStorage.setItem('bm_refresh', d.refreshToken);
}
function send(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = read('bm_token');
  if (token && !['/auth/login', '/auth/refresh'].includes(path)) headers.Authorization = `Bearer ${token}`;
  return fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
}
let refreshing = null;
function refresh() {
  refreshing ||= send('POST', '/auth/refresh', { refreshToken: read('bm_refresh') })
    .then(async (r) => {
      if (!r.ok) return false;
      saveTokens((await r.json()).data);
      return true;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}
export async function api(method, path, body) {
  let res = await send(method, path, body);
  if (res.status === 401 && !path.startsWith('/auth/')) {
    if (await refresh()) {
      // logout cần refresh token mới nhất
      const next = path === '/auth/logout' ? { refreshToken: read('bm_refresh') } : body;
      res = await send(method, path, next);
    } else {
      clearSession();
      window.dispatchEvent(new Event('bm-logout'));
    }
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || `Lỗi ${res.status}`);
  return json.data;
}
export async function login(username, password) {
  saveTokens(await api('POST', '/auth/login', { username, password }));
  const user = await api('GET', '/users/me');
  localStorage.setItem('bm_user', JSON.stringify(user));
  return user;
}
export async function logout() {
  try {
    await send('POST', '/auth/logout', { refreshToken: read('bm_refresh') }).then(async (r) => {
      if (r.status === 401 && (await refresh())) await send('POST', '/auth/logout', { refreshToken: read('bm_refresh') });
    });
  } catch { /* mất mạng vẫn xoá phiên ở máy */ }
  clearSession();
}
