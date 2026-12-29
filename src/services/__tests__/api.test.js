import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  apiRequest,
  apiStreamSse,
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  setAuthCallbacks,
} from '../api.js';

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('api.js — prevención de resurrección de sesión tras logout y rotaciones duplicadas', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearAccessToken();
    setAuthCallbacks({});
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAccessToken();
    setAuthCallbacks({});
  });

  it('un 401 rezagado tras logout NO llama a /api/auth/refresh ni resucita la sesión', async () => {
    setAccessToken('expired-token-user-a');

    let releaseFirstRequest;
    const firstRequestGate = new Promise((resolve) => {
      releaseFirstRequest = resolve;
    });

    const calls = [];
    globalThis.fetch = async (url) => {
      calls.push(url);
      if (url.endsWith('/api/farmacias/perfil')) {
        await firstRequestGate;
        return jsonResponse(401, { success: false, error: 'Token expirado', code: 'TOKEN_EXPIRED' });
      }
      if (url.endsWith('/api/auth/refresh')) {
        return jsonResponse(200, {
          success: true,
          accessToken: 'resurrected-token',
          user: { id: 1, role: 'PHARMACY_ADMIN' },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    let refreshedCalled = false;
    setAuthCallbacks({
      onRefreshed: () => {
        refreshedCalled = true;
      },
    });

    const inFlight = apiRequest('/api/farmacias/perfil');
    // El usuario cierra sesión mientras la petición sigue en vuelo
    clearAccessToken();
    releaseFirstRequest();

    await assert.rejects(inFlight, (err) => err.status === 401);
    assert.equal(refreshedCalled, false, 'onRefreshed no debe ejecutarse tras logout');
    assert.equal(getAccessToken(), null, 'accessToken debe permanecer null tras logout');
    assert.equal(
      calls.filter((u) => u.endsWith('/api/auth/refresh')).length,
      0,
      'No debe llamar a /api/auth/refresh después de logout'
    );
  });

  it('un 401 rezagado tras logout + re-login con otro usuario NO reintenta bajo la sesión nueva', async () => {
    setAccessToken('expired-token-user-a');

    let releaseStaleRequest;
    const staleGate = new Promise((resolve) => {
      releaseStaleRequest = resolve;
    });

    const authHeadersSeen = [];
    globalThis.fetch = async (url, opts = {}) => {
      authHeadersSeen.push(opts.headers?.Authorization || null);
      await staleGate;
      return jsonResponse(401, { success: false, error: 'Token expirado', code: 'TOKEN_EXPIRED' });
    };

    const staleMutation = apiRequest('/api/inventario/actualizar', {
      method: 'POST',
      body: { id_sucursal: 1 },
    });

    // Logout de A + Login de B
    clearAccessToken();
    setAccessToken('fresh-token-user-b');
    releaseStaleRequest();

    await assert.rejects(staleMutation, (err) => err.status === 401);
    assert.deepEqual(
      authHeadersSeen,
      ['Bearer expired-token-user-a'],
      'La mutación de A nunca debe reintentarse con el token de B'
    );
  });

  it('dos 401 secuenciales de la misma sesión solo ejecutan un único /api/auth/refresh', async () => {
    setAccessToken('expired-token-1');

    let releaseSecond401;
    const second401Gate = new Promise((resolve) => {
      releaseSecond401 = resolve;
    });

    let refreshCount = 0;
    globalThis.fetch = async (url, opts = {}) => {
      if (url.endsWith('/api/auth/refresh')) {
        refreshCount += 1;
        return jsonResponse(200, {
          success: true,
          accessToken: 'fresh-token-2',
          user: { id: 1, role: 'PHARMACY_ADMIN' },
        });
      }
      if (url.endsWith('/api/first')) {
        if (opts.headers?.Authorization === 'Bearer expired-token-1') {
          return jsonResponse(401, { success: false, error: 'Token expirado' });
        }
        return jsonResponse(200, { success: true, ok: 'first' });
      }
      if (url.endsWith('/api/second')) {
        if (opts.headers?.Authorization === 'Bearer expired-token-1') {
          await second401Gate;
          return jsonResponse(401, { success: false, error: 'Token expirado' });
        }
        return jsonResponse(200, { success: true, ok: 'second' });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    // Lanzar ambas peticiones con el token expirado
    const secondPromise = apiRequest('/api/second');
    const firstResult = await apiRequest('/api/first');
    assert.equal(firstResult.ok, 'first');
    assert.equal(refreshCount, 1);

    // Ahora llega el 401 rezagado de la segunda petición: debe reintentar directo sin segundo refresh
    releaseSecond401();
    const secondResult = await secondPromise;
    assert.equal(secondResult.ok, 'second');
    assert.equal(refreshCount, 1, 'No debe disparar una segunda rotación de refresh token');
  });

  it('un 429 o 5xx transitorio en /api/auth/refresh NO borra el token ni dispara onSessionExpired', async () => {
    setAccessToken('still-present-token');

    globalThis.fetch = async (url) => {
      if (url.endsWith('/api/farmacias/perfil')) {
        return jsonResponse(401, { success: false, error: 'Token expirado', code: 'TOKEN_EXPIRED' });
      }
      if (url.endsWith('/api/auth/refresh')) {
        return jsonResponse(429, { success: false, error: 'Rate limited', code: 'RATE_LIMIT_EXCEEDED' });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    let expiredCalled = false;
    setAuthCallbacks({
      onExpired: () => {
        expiredCalled = true;
      },
    });

    await assert.rejects(apiRequest('/api/farmacias/perfil'), (err) => err.status === 401);
    assert.equal(expiredCalled, false, 'Un 429 transitorio no debe cerrar sesión');
    assert.equal(getAccessToken(), 'still-present-token', 'El token no debe limpiarse por 429');
  });

  it('apiStreamSse refresca token tras 401 y parsea eventos SSE (meta, delta, done) con Authorization Bearer', async () => {
    setAccessToken('expired-token-sse');
    let chatCalls = 0;

    globalThis.fetch = async (url, init) => {
      if (url.endsWith('/api/auth/refresh')) {
        return jsonResponse(200, { accessToken: 'fresh-token-sse' });
      }
      if (url.endsWith('/api/mensajes/asistente/chat')) {
        chatCalls += 1;
        if (chatCalls === 1) {
          assert.equal(init.headers.Authorization, 'Bearer expired-token-sse');
          return jsonResponse(401, { success: false, code: 'TOKEN_EXPIRED' });
        }
        assert.equal(init.headers.Authorization, 'Bearer fresh-token-sse');
        const ssePayload = [
          'event: meta\ndata: {"modo":"SOLO_LECTURA"}\n\n',
          'event: delta\ndata: {"texto":"Hola "}\n\n',
          'event: done\ndata: {"respuesta":"Hola AVI","fuentes":[]}\n\n',
        ].join('');
        return new Response(ssePayload, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const recibidos = [];
    await apiStreamSse('/api/mensajes/asistente/chat', {
      body: { pregunta: '¿Cómo funciona el Atlas?' },
      onEvent: (evt) => recibidos.push(evt),
    });

    assert.equal(chatCalls, 2);
    assert.deepEqual(
      recibidos.map((e) => e.event),
      ['meta', 'delta', 'done']
    );
    assert.equal(recibidos[2].data.respuesta, 'Hola AVI');
  });
});
