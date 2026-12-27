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
    return { ok: false, error: 'El precio es obligatorio.' };
  }

  let normalized = str;
  if (allowDecimalComma && /^\d+,\d{1,2}$/.test(str)) {
    normalized = str.replace(',', '.');
  }

  if (!PRICE_PATTERN.test(normalized)) {
    return {
      ok: false,
      error: 'Ingresa un precio numérico válido (>= 0, máximo 2 decimales).',
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > MAX_PRICE) {
    return {
      ok: false,
      error: 'El precio está fuera del rango permitido.',
    };
  }

  return { ok: true, value: Math.round(value * 100) / 100 };
}

export function validateStockInput(raw) {
  const str = String(raw ?? '').trim();
  if (!str || !INT_PATTERN.test(str)) {
    return { ok: false, error: 'El stock debe ser un número entero mayor o igual a 0.' };
  }

  const value = Number(str);
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_STOCK) {
    return {
      ok: false,
      error: `El stock debe estar entre 0 y ${MAX_STOCK.toLocaleString('es-VE')}.`,
    };
  }

  return { ok: true, value };
}

export function validateRif(raw) {
  const str = String(raw ?? '').trim().toUpperCase();
  if (!str || str.length > 30 || !RIF_PATTERN.test(str)) {
    return {
      ok: false,
      error: 'Ingresa un RIF válido (ej. J-12345678-9).',
    };
  }
  return { ok: true, value: str };
}
