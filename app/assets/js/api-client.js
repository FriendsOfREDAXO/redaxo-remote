const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

const apiLog = [];
const MAX_LOG = 200;
const logListeners = new Set();

function pushLog(entry) {
  apiLog.unshift(entry);
  if (apiLog.length > MAX_LOG) apiLog.length = MAX_LOG;
  logListeners.forEach((fn) => fn(apiLog));
}

export function onApiLog(fn) {
  logListeners.add(fn);
  return () => logListeners.delete(fn);
}

export function getApiLog() {
  return apiLog;
}

export function clearApiLog() {
  apiLog.length = 0;
  logListeners.forEach((fn) => fn(apiLog));
}

export class ApiError extends Error {
  constructor(status, body, requiredScope) {
    super((body && body.error) || `HTTP ${status}`);
    this.status = status;
    this.body = body;
    this.requiredScope = requiredScope;
  }
}

function toQueryString(query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, value);
  }
  return params.toString();
}

async function rawRequest(url, method, { body, isJson = true, isFormData = false } = {}) {
  const headers = {};
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let payload = body;
  if (body !== undefined && body !== null && isJson && !isFormData) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const start = performance.now();
  let res;
  try {
    res = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' });
  } catch (err) {
    pushLog({ method, url, status: 0, elapsed: Math.round(performance.now() - start), time: new Date() });
    throw new ApiError(0, { error: err.message });
  }

  const elapsed = Math.round(performance.now() - start);
  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('json')) {
    data = await res.json().catch(() => null);
  } else if (!contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
    data = await res.text().catch(() => null);
  }

  pushLog({ method, url, status: res.status, elapsed, time: new Date() });

  if (!res.ok) {
    throw new ApiError(res.status, typeof data === 'object' ? data : { error: String(data) }, data && data.required_scope);
  }

  return { data, response: res };
}

/** Generic proxy passthrough to the active REDAXO instance's /api/* routes. */
export const proxy = {
  async get(path, query) {
    const qs = toQueryString({ path, ...query });
    const { data } = await rawRequest(`api/proxy.php?${qs}`, 'GET');
    return data;
  },
  async post(path, body, query) {
    const qs = toQueryString({ path, ...query });
    const { data } = await rawRequest(`api/proxy.php?${qs}`, 'POST', { body });
    return data;
  },
  async put(path, body, query) {
    const qs = toQueryString({ path, ...query });
    const { data } = await rawRequest(`api/proxy.php?${qs}`, 'PUT', { body });
    return data;
  },
  async patch(path, body, query) {
    const qs = toQueryString({ path, ...query });
    const { data } = await rawRequest(`api/proxy.php?${qs}`, 'PATCH', { body });
    return data;
  },
  async del(path, query) {
    const qs = toQueryString({ path, ...query });
    const { data } = await rawRequest(`api/proxy.php?${qs}`, 'DELETE');
    return data;
  },
  /** Same-origin URL for <img src>/downloads (browser sends the session cookie automatically). */
  fileUrl(path, query) {
    const qs = toQueryString({ path, ...query });
    return `api/proxy.php?${qs}`;
  },
  /** Multipart upload with progress events (XHR — fetch has no upload progress). */
  upload(path, formData, { query, onProgress } = {}) {
    const qs = toQueryString({ path, ...query });
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const start = performance.now();
      xhr.open('POST', `api/proxy.php?${qs}`);
      xhr.setRequestHeader('X-CSRF-Token', csrfToken);
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
      });
      xhr.addEventListener('load', () => {
        const elapsed = Math.round(performance.now() - start);
        let data = null;
        try { data = JSON.parse(xhr.responseText); } catch { /* not json */ }
        pushLog({ method: 'POST', url: `api/proxy.php?${qs}`, status: xhr.status, elapsed, time: new Date() });
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new ApiError(xhr.status, data || { error: xhr.statusText }, data && data.required_scope));
      });
      xhr.addEventListener('error', () => {
        pushLog({ method: 'POST', url: `api/proxy.php?${qs}`, status: 0, elapsed: Math.round(performance.now() - start), time: new Date() });
        reject(new ApiError(0, { error: 'network error' }));
      });
      xhr.send(formData);
    });
  },
  /** Raw octet-stream PUT with progress, used for chunked upload chunks. */
  putRaw(path, blob, { query, onProgress } = {}) {
    const qs = toQueryString({ path, ...query });
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const start = performance.now();
      xhr.open('PUT', `api/proxy.php?${qs}`);
      xhr.setRequestHeader('X-CSRF-Token', csrfToken);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
      });
      xhr.addEventListener('load', () => {
        const elapsed = Math.round(performance.now() - start);
        let data = null;
        try { data = JSON.parse(xhr.responseText); } catch { /* not json */ }
        pushLog({ method: 'PUT', url: `api/proxy.php?${qs}`, status: xhr.status, elapsed, time: new Date() });
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new ApiError(xhr.status, data || { error: xhr.statusText }));
      });
      xhr.addEventListener('error', () => {
        pushLog({ method: 'PUT', url: `api/proxy.php?${qs}`, status: 0, elapsed: Math.round(performance.now() - start), time: new Date() });
        reject(new ApiError(0, { error: 'network error' }));
      });
      xhr.send(blob);
    });
  },
};

/** Our own app API: session auth check, instance CRUD, active-instance switch. */
export const appApi = {
  async me() {
    const { data } = await rawRequest('api/app.php?action=me', 'GET');
    return data;
  },
  async listInstances() {
    const { data } = await rawRequest('api/app.php?action=instances.list', 'GET');
    return data;
  },
  async createInstance(payload) {
    const { data } = await rawRequest('api/app.php?action=instances.create', 'POST', { body: payload });
    return data;
  },
  async updateInstance(id, payload) {
    const { data } = await rawRequest(`api/app.php?action=instances.update&id=${encodeURIComponent(id)}`, 'PUT', { body: payload });
    return data;
  },
  async deleteInstance(id) {
    const { data } = await rawRequest(`api/app.php?action=instances.delete&id=${encodeURIComponent(id)}`, 'DELETE');
    return data;
  },
  async activateInstance(id) {
    const { data } = await rawRequest(`api/app.php?action=instances.activate&id=${encodeURIComponent(id)}`, 'POST');
    return data;
  },
  async testInstance(id) {
    const { data } = await rawRequest(`api/app.php?action=instances.test&id=${encodeURIComponent(id)}`, 'POST');
    return data;
  },
};
