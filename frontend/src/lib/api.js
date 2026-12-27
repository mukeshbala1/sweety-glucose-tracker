const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
const CSRF_COOKIE_NAME = 'sweety_csrf';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'REQUEST_ERROR', fields = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let unauthorizedListener = null;

export function setUnauthorizedListener(listener) {
  unauthorizedListener = listener;
}

export async function apiRequest(path, options = {}) {
  const { skipAuthRedirect = false, headers: customHeaders = {}, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  if (STATE_CHANGING_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    credentials: 'include',
    ...rest,
    method,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new ApiError(
      payload?.error?.message || `Request failed (${response.status})`,
      {
        status: response.status,
        code: payload?.error?.code || 'REQUEST_ERROR',
        fields: payload?.error?.fields || null,
      },
    );

    if (response.status === 401 && !skipAuthRedirect && unauthorizedListener) {
      unauthorizedListener(error);
    }

    throw error;
  }

  return payload;
}

export function fetchHealth(signal) {
  return apiRequest('/health', { signal, skipAuthRedirect: true });
}

export const authApi = {
  register(payload) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRedirect: true,
    });
  },
  login(payload) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRedirect: true,
    });
  },
  me(signal) {
    return apiRequest('/auth/me', {
      signal,
      skipAuthRedirect: true,
    });
  },
  logout() {
    return apiRequest('/auth/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    });
  },
};

export const usersApi = {
  updateTargets(payload) {
    return apiRequest('/users/targets', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
