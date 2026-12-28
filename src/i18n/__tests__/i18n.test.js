import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  DICTIONARIES,
  resolveLocale,
  getActiveLocale,
  setActiveLocale,
  resetLocaleForTests,
  subscribeLocaleChange,
  createTranslator,
  translate,
  resolveApiError,
} from '../index.js';
import { ApiError, apiRequest } from '../../services/api.js';

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe('i18n Frontend — paridad de diccionarios, resolución de idioma y mapeo de ApiError', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetLocaleForTests();
    setActiveLocale('es');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    setActiveLocale('es');
  });

  it('locales/es.json y locales/en.json mantienen paridad exacta de claves', () => {
    const esKeys = flattenKeys(DICTIONARIES.es);
    const enKeys = flattenKeys(DICTIONARIES.en);
    assert.ok(esKeys.length > 40);
    assert.deepEqual(enKeys, esKeys);
    assert.equal(DEFAULT_LOCALE, 'es');
    assert.deepEqual([...SUPPORTED_LOCALES], ['es', 'en']);
  });

  it('resolveLocale y cambio de idioma notifican suscriptores y traducen con {{param}}', () => {
    assert.equal(resolveLocale('en-GB,en;q=0.9,es;q=0.8'), 'en');
    assert.equal(resolveLocale('pt-BR,pt;q=0.9'), 'es');

    const seen = [];
    const unsubscribe = subscribeLocaleChange((next) => seen.push(next));

    setActiveLocale('en-US');
    assert.equal(getActiveLocale(), 'en');
    assert.deepEqual(seen, ['en']);
    assert.equal(createTranslator('es'), createTranslator('es-VE'));
    assert.equal(createTranslator('en'), createTranslator('en-GB'));
    assert.equal(
      translate('en', 'notifications.loadStock.batchSuccess', { count: 5, branch: 'Main' }),
      '5 products were saved successfully in Main.'
    );

    unsubscribe();
  });

  it('resolveApiError traduce códigos de API en el idioma activo y preserva detalles de validación', () => {
    setActiveLocale('en');

    const credErr = new ApiError('Credenciales inválidas.', {
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
    assert.equal(
      resolveApiError(credErr, 'notifications.login.failed'),
      'Invalid credentials. Check your email and password.'
    );

    const validationErr = new ApiError('Custom server validation message', {
      status: 400,
      code: 'VALIDATION_ERROR',
    });
    assert.equal(
      resolveApiError(validationErr, 'notifications.login.failed'),
      'Custom server validation message'
    );

    const unknownErr = new ApiError('', { status: 500, code: 'UNMAPPED_FUTURE_CODE' });
    assert.equal(
      resolveApiError(unknownErr, 'notifications.login.failed'),
      'Could not sign in. Check your credentials.'
    );
  });

  it('apiRequest envía automáticamente la cabecera Accept-Language del idioma activo', async () => {
    setActiveLocale('en');

    let capturedAcceptLanguage = null;
    globalThis.fetch = async (_url, opts = {}) => {
      capturedAcceptLanguage = opts.headers?.['Accept-Language'] || null;
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    await apiRequest('/api/test-i18n');
    assert.equal(capturedAcceptLanguage, 'en');
  });
});
