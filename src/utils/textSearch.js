import { getActiveLocale, t } from '../i18n/index.js';

const MAX_PRICE = 9_999_999_999.99;
const MAX_STOCK = 1_000_000;
const PRICE_PATTERN = /^\d+(?:\.\d{1,2})?$/;
const INT_PATTERN = /^\d+$/;
const RIF_PATTERN = /^[JVEGP]-\d{7,9}(?:-\d)?$/i;

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function validatePriceInput(raw, { allowDecimalComma = false } = {}) {
  const str = String(raw ?? '').trim();
  if (!str) {
    return { ok: false, error: t('errors.validation.priceRequired') };
  }

  let normalized = str;
  if (allowDecimalComma && /^\d+,\d{1,2}$/.test(str)) {
    normalized = str.replace(',', '.');
  }

  if (!PRICE_PATTERN.test(normalized)) {
    return {
      ok: false,
      error: t('errors.validation.priceInvalid'),
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > MAX_PRICE) {
    return {
      ok: false,
      error: t('errors.validation.priceOutOfRange'),
    };
  }

  return { ok: true, value: Math.round(value * 100) / 100 };
}

export function validateStockInput(raw) {
  const str = String(raw ?? '').trim();
  if (!str || !INT_PATTERN.test(str)) {
    return { ok: false, error: t('errors.validation.stockInvalid') };
  }

  const value = Number(str);
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_STOCK) {
    const numberLocale = getActiveLocale() === 'en' ? 'en-US' : 'es-VE';
    return {
      ok: false,
      error: t('errors.validation.stockOutOfRange', {
        max: MAX_STOCK.toLocaleString(numberLocale),
      }),
    };
  }

  return { ok: true, value };
}

export function validateRif(raw) {
  const str = String(raw ?? '').trim().toUpperCase();
  if (!str || str.length > 30 || !RIF_PATTERN.test(str)) {
    return {
      ok: false,
      error: t('errors.validation.rifInvalid'),
    };
  }
  return { ok: true, value: str };
}
