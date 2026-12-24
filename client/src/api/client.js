const TOKEN_KEY = 'bakehouse_admin_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const apiUrl = (path) => `${API_BASE}${path}`;

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

function authHeaders() {
  const token = getToken();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

async function handleJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export async function loginAdmin(username, password) {
  const res = await fetch(apiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return handleJson(res);
}

export async function checkAuth() {
  const token = getToken();
  if (!token) return null;
  const res = await fetch(apiUrl('/api/auth/me'), { headers: authHeaders() });
  if (!res.ok) {
    setToken('');
    return null;
  }
  return res.json();
}

export async function getContent() {
  const res = await fetch(apiUrl('/api/content'));
  return handleJson(res);
}

export async function saveContent(content) {
  const res = await fetch(apiUrl('/api/content'), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(content),
  });
  return handleJson(res);
}

export async function getProducts() {
  const res = await fetch(apiUrl('/api/products'));
  return handleJson(res);
}

export async function createProduct(product) {
  const res = await fetch(apiUrl('/api/products'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(product),
  });
  return handleJson(res);
}

export async function updateProduct(slug, product) {
  const res = await fetch(apiUrl(`/api/products/${encodeURIComponent(slug)}`), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(product),
  });
  return handleJson(res);
}

export async function deleteProduct(slug) {
  const res = await fetch(apiUrl(`/api/products/${encodeURIComponent(slug)}`), {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleJson(res);
}

export function uploadImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = async () => {
      try {
        const res = await fetch(apiUrl('/api/upload'), {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result }),
        });
        const data = await handleJson(res);
        resolve(data);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsDataURL(file);
  });
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/api/')) return `${API_BASE}${url}`;
  return url;
}
