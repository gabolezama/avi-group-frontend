import { getActiveLocale, t } from '../i18n/index.js';

const API_BASE_URL = String(import.meta.env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

let accessToken = null;
let sessionEpoch = 0;
let tokenEpoch = 0;
let refreshInFlight = null;
let lastRefreshWasTransientError = false;
let onSessionExpired = null;
let onTokenRefreshed = null;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', payload = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export function setAccessToken(token) {
  sessionEpoch += 1;
  tokenEpoch += 1;
  accessToken = typeof token === 'string' && token.trim() ? token : null;
}

export function getAccessToken() {
  return accessToken;
}

export function clearAccessToken() {
  sessionEpoch += 1;
  tokenEpoch += 1;
  accessToken = null;
}

export function setAuthCallbacks({ onExpired, onRefreshed } = {}) {
  onSessionExpired = typeof onExpired === 'function' ? onExpired : null;
  onTokenRefreshed = typeof onRefreshed === 'function' ? onRefreshed : null;
}

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    return await response.json();
  } catch (parseErr) {
    console.warn(
      '[API] Respuesta con Content-Type JSON inválida:',
      parseErr?.message || parseErr
    );
    return null;
  }
}

export async function refreshSessionSingleFlight() {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const sessionAtStart = sessionEpoch;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Accept-Language': getActiveLocale() },
        credentials: 'include',
      });
      const payload = await parseJsonSafe(response);

      // Si ocurrió un login/logout mientras el refresh estaba en vuelo, descartar resultado obsoleto
      if (sessionAtStart !== sessionEpoch) {
        return null;
      }

      if (!response.ok || !payload?.accessToken) {
        // Solo invalidar sesión ante rechazo real de auth (401/403), nunca ante 429 o 5xx transitorios
        if (response.status === 401 || response.status === 403) {
          lastRefreshWasTransientError = false;
          accessToken = null;
        } else {
          lastRefreshWasTransientError = true;
        }
        return null;
      }

      lastRefreshWasTransientError = false;
      tokenEpoch += 1;
      accessToken =
        typeof payload.accessToken === 'string' && payload.accessToken.trim()
          ? payload.accessToken
          : null;
      if (onTokenRefreshed) {
        onTokenRefreshed(payload);
      }
      return payload;
    } catch (refreshErr) {
      lastRefreshWasTransientError = true;
      console.warn(
        '[API] Error de red o fallo inesperado al refrescar sesión:',
        refreshErr?.message || refreshErr
      );
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

const NO_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
]);

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, signal, skipAuthRefresh = false } = {},
  hasRetried = false
) {
  const sessionAtRequestStart = sessionEpoch;
  const tokenAtRequestStart = tokenEpoch;
  const requestHeaders = { ...headers };
  if (!requestHeaders['Accept-Language'] && !requestHeaders['accept-language']) {
    requestHeaders['Accept-Language'] = getActiveLocale();
  }
  if (accessToken && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${accessToken}`;
  }

  let requestBody = body;
  if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
    requestHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: requestBody,
      credentials: 'include',
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(t('errors.api.NETWORK_ERROR'), {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 401 && !skipAuthRefresh && !NO_REFRESH_PATHS.has(path)) {
    if (!hasRetried) {
      if (sessionAtRequestStart !== sessionEpoch) {
        // Ocurrió logout o cambio de sesión mientras la petición estaba en vuelo: nunca refrescar ni reintentar
      } else if (tokenAtRequestStart !== tokenEpoch && accessToken) {
        // Otra petición de la misma sesión ya rotó el token: reintentar directo sin segundo /refresh
        return apiRequest(path, { method, body, headers, signal, skipAuthRefresh }, true);
      } else {
        const refreshed = await refreshSessionSingleFlight();
        if (refreshed?.accessToken && sessionAtRequestStart === sessionEpoch) {
          return apiRequest(path, { method, body, headers, signal, skipAuthRefresh }, true);
        }
        if (sessionAtRequestStart === sessionEpoch && !lastRefreshWasTransientError) {
          clearAccessToken();
          if (onSessionExpired) {
            onSessionExpired();
          }
        }
      }
    } else if (sessionAtRequestStart === sessionEpoch && tokenAtRequestStart === tokenEpoch) {
      clearAccessToken();
      if (onSessionExpired) {
        onSessionExpired();
      }
    }
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new ApiError(
      payload?.error ||
        payload?.message ||
        t('errors.api.HTTP_ERROR', { status: response.status }),
      {
        status: response.status,
        code: payload?.code || 'HTTP_ERROR',
        payload,
      }
    );
  }

  return payload;
}

export const authApi = {
  login: (credentials) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials,
      skipAuthRefresh: true,
    }),
  refresh: () => refreshSessionSingleFlight(),
  logout: () =>
    apiRequest('/api/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    }),
};

export const farmaciaApi = {
  register: (payload) =>
    apiRequest('/api/farmacias/registro', {
      method: 'POST',
      body: payload,
      skipAuthRefresh: true,
    }),
  getPerfil: ({ signal } = {}) => apiRequest('/api/farmacias/perfil', { signal }),
  updatePerfil: (payload) =>
    apiRequest('/api/farmacias/perfil', {
      method: 'PATCH',
      body: payload,
    }),
  getSucursal: (idSucursal, { signal } = {}) =>
    apiRequest(`/api/farmacias/sucursales/${idSucursal}`, { signal }),
  updateSucursal: (idSucursal, payload) =>
    apiRequest(`/api/farmacias/sucursales/${idSucursal}`, {
      method: 'PATCH',
      body: payload,
    }),
};

export const inventarioApi = {
  listBySucursal: (idSucursal, params = {}, { signal } = {}) => {
    const query = new URLSearchParams();
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.disponible !== undefined && params.disponible !== '') {
      query.set('disponible', String(params.disponible));
    }
    if (params.search !== undefined && params.search !== '') {
      query.set('search', String(params.search));
    }
    if (params.sort !== undefined && params.sort !== '') {
      query.set('sort', String(params.sort));
    }
    const qs = query.toString();
    return apiRequest(`/api/inventario/sucursal/${idSucursal}${qs ? `?${qs}` : ''}`, {
      signal,
    });
  },
  upsertItem: (payload) =>
    apiRequest('/api/inventario/actualizar', {
      method: 'POST',
      body: payload,
    }),
  uploadBatch: (payload) =>
    apiRequest('/api/inventario/lote', {
      method: 'POST',
      body: payload,
    }),
  deleteItem: (idSucursal, idInventario) =>
    apiRequest(`/api/inventario/sucursal/${idSucursal}/item/${idInventario}`, {
      method: 'DELETE',
    }),
};

export const mensajesApi = {
  listConversaciones: (idSucursal, { limit = 50, signal } = {}) => {
    const query = new URLSearchParams({
      id_sucursal: String(idSucursal),
      limit: String(limit),
    });
    return apiRequest(`/api/mensajes/conversaciones?${query.toString()}`, { signal });
  },
  getConversacion: (idConversacion, { signal } = {}) =>
    apiRequest(`/api/mensajes/conversaciones/${idConversacion}`, { signal }),
  setMode: (idConversacion, mode) =>
    apiRequest(`/api/mensajes/conversaciones/${idConversacion}/modo`, {
      method: 'PATCH',
      body: { mode },
    }),
  sendOperatorMessage: (idConversacion, text) =>
    apiRequest(`/api/mensajes/conversaciones/${idConversacion}/mensajes`, {
      method: 'POST',
      body: { text },
    }),
  copilotPreview: ({ id_sucursal, instruction }) =>
    apiRequest('/api/mensajes/copiloto/preview', {
      method: 'POST',
      body: { id_sucursal, instruction },
    }),
  copilotConfirm: (id_propuesta) =>
    apiRequest('/api/mensajes/copiloto/confirm', {
      method: 'POST',
      body: { id_propuesta },
    }),
  copilotCancel: (id_propuesta) =>
    apiRequest('/api/mensajes/copiloto/cancel', {
      method: 'POST',
      body: { id_propuesta },
    }),
};
