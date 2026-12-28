import es from './locales/es.json' with { type: 'json' };
import en from './locales/en.json' with { type: 'json' };

export const DEFAULT_LOCALE = 'es';
export const SUPPORTED_LOCALES = Object.freeze(['es', 'en']);
export const LOCALE_STORAGE_KEY = 'avi_locale';

export const DICTIONARIES = Object.freeze({
  es,
  en,
});

const INTERPOLATION_REGEX = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

// Códigos donde el backend entrega un detalle específico (ya traducido por Accept-Language)
const SERVER_DETAIL_PRIORITY_CODES = new Set([
  'VALIDATION_ERROR',
  'BAD_REQUEST',
  'PROTECTED_FIELD',
  'MEDICAMENTOS_NOT_FOUND',
  'DUPLICATE_MEDICAMENTO_IN_BATCH',
  'INVALID_BATCH_SIZE',
  'INVALID_PAGINATION',
  'INVALID_INSTRUCTION',
  'PRODUCT_NOT_FOUND',
  'AMBIGUOUS_PRODUCT',
  'PROPOSAL_NOT_PENDING',
  'INVENTORY_CHANGED',
  'RATE_LIMIT_EXCEEDED',
]);

let currentLocale = null;
const localeListeners = new Set();

export function normalizeLocale(rawLocale) {
  if (typeof rawLocale !== 'string') return null;
  const cleaned = rawLocale.trim().toLowerCase();
  if (!cleaned) return null;
  const primary = cleaned.split(/[-_]/)[0];
  return SUPPORTED_LOCALES.includes(primary) ? primary : null;
}

export function resolveLocale(acceptLanguage) {
  if (typeof acceptLanguage !== 'string' || !acceptLanguage.trim()) {
    return DEFAULT_LOCALE;
  }

  const candidates = acceptLanguage
    .split(',')
    .map((part, index) => {
      const [rawTag, ...params] = part.trim().split(';');
      let quality = 1;
      for (const param of params) {
        const [k, v] = param.trim().split('=');
        if (k === 'q') {
          const parsed = Number(v);
          quality = Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : 0;
        }
      }
      return { tag: rawTag?.trim() || '', quality, index };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const candidate of candidates) {
    const matched = normalizeLocale(candidate.tag);
    if (matched) return matched;
  }

  return DEFAULT_LOCALE;
}

function detectInitialLocale() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      const stored = normalizeLocale(globalThis.localStorage.getItem(LOCALE_STORAGE_KEY));
      if (stored) return stored;
    }
  } catch {
    // Entornos sin acceso a storage (modo privado / SSR / Node test)
  }

  if (typeof globalThis.document !== 'undefined') {
    const htmlLang = normalizeLocale(globalThis.document.documentElement?.lang);
    if (htmlLang) return htmlLang;
  }

  if (typeof globalThis.navigator !== 'undefined') {
    const navLang = normalizeLocale(globalThis.navigator.language);
    if (navLang) return navLang;
  }

  return DEFAULT_LOCALE;
}

export function getActiveLocale() {
  if (!currentLocale) {
    currentLocale = detectInitialLocale();
  }
  return currentLocale;
}

export function setActiveLocale(nextLocale) {
  const normalized = normalizeLocale(nextLocale) || DEFAULT_LOCALE;
  currentLocale = normalized;

  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    }
  } catch {
    // Ignorar errores de cuota o privacidad
  }

  if (typeof globalThis.document !== 'undefined') {
    if (globalThis.document.documentElement) {
      globalThis.document.documentElement.lang = normalized;
    }
    const localizedTitle = translate(normalized, 'common.appTitle');
    if (localizedTitle && localizedTitle !== 'common.appTitle') {
      globalThis.document.title = localizedTitle;
    }
  }

  for (const listener of localeListeners) {
    listener(normalized);
  }
  return normalized;
}

export function resetLocaleForTests() {
  currentLocale = null;
}

export function subscribeLocaleChange(listener) {
  localeListeners.add(listener);
  return () => localeListeners.delete(listener);
}

function lookupKey(dictionary, key) {
  if (!dictionary || typeof key !== 'string' || !key) return undefined;
  const parts = key.split('.');
  let current = dictionary;
  for (const part of parts) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(template, params) {
  if (!params || typeof params !== 'object') return template;
  return template.replace(INTERPOLATION_REGEX, (match, token) => {
    if (!Object.prototype.hasOwnProperty.call(params, token)) {
      return match;
    }
    const value = params[token];
    return value === undefined || value === null ? '' : String(value);
  });
}

export function translate(locale, key, params) {
  const safeLocale = normalizeLocale(locale) || DEFAULT_LOCALE;
  const template =
    lookupKey(DICTIONARIES[safeLocale], key) ??
    lookupKey(DICTIONARIES[DEFAULT_LOCALE], key);

  if (template === undefined) {
    if (params && typeof params.defaultValue === 'string') {
      return interpolate(params.defaultValue, params);
    }
    return key;
  }

  return interpolate(template, params);
}

const TRANSLATORS = Object.freeze(
  SUPPORTED_LOCALES.reduce((acc, locale) => {
    acc[locale] = function tr(key, params) {
      return translate(locale, key, params);
    };
    return acc;
  }, {})
);

export function createTranslator(locale) {
  const safeLocale = normalizeLocale(locale) || DEFAULT_LOCALE;
  return TRANSLATORS[safeLocale];
}

export function t(key, params, locale) {
  return translate(locale || getActiveLocale(), key, params);
}

/**
 * Resuelve un mensaje legible en el idioma activo para cualquier ApiError o Error.
 * Prioriza el código semántico (`error.code`) y respeta mensajes detallados de validación del servidor.
 */
export function resolveApiError(error, fallbackKey = 'errors.api.UNKNOWN_ERROR', tr = t) {
  const code = typeof error?.code === 'string' ? error.code.trim() : '';
  const rawMessage = typeof error?.message === 'string' ? error.message.trim() : '';

  if (code) {
    if (SERVER_DETAIL_PRIORITY_CODES.has(code) && rawMessage) {
      return rawMessage;
    }
    const apiKey = `errors.api.${code}`;
    const localized = tr(apiKey, { status: error?.status ?? '' });
    if (localized !== apiKey) {
      return localized;
    }
  }

  if (rawMessage) {
    return rawMessage;
  }

  return tr(fallbackKey);
}
