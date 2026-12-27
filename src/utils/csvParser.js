import { normalizeSearchText, validatePriceInput, validateStockInput } from './textSearch.js';

export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_ROWS = 500;
const MAX_INT4 = 2147483647;
const FORMULA_PREFIX_REGEX = /^[=+\-@]/;

export function validateCsvFile(file) {
  if (!file || typeof file.name !== 'string') {
    return { ok: false, error: 'Selecciona un archivo .csv válido.' };
  }

  const lowerName = file.name.trim().toLowerCase();
  if (!lowerName.endsWith('.csv')) {
    return {
      ok: false,
      error:
        'Formato no compatible. Sube únicamente archivos .csv (en Excel usa "Guardar como -> CSV UTF-8").',
    };
  }

  if (typeof file.size !== 'number' || file.size <= 0) {
    return { ok: false, error: 'El archivo CSV está vacío.' };
  }

  if (file.size > MAX_CSV_BYTES) {
    return {
      ok: false,
      error: 'El archivo supera el límite máximo permitido de 2 MB.',
    };
  }

  return { ok: true };
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  const withoutControlLead = str.replace(/^[\t\r\n]+/, '');
  if (!withoutControlLead) return '';
  if (FORMULA_PREFIX_REGEX.test(withoutControlLead)) {
    return `'${withoutControlLead}`;
  }
  return withoutControlLead;
}

function detectDelimiter(text) {
  let inQuotes = false;
  let commaCount = 0;
  let semicolonCount = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes && (ch === '\n' || ch === '\r')) break;
    if (!inQuotes && ch === ',') commaCount += 1;
    if (!inQuotes && ch === ';') semicolonCount += 1;
  }

  return semicolonCount > commaCount ? ';' : ',';
}

function parseRfc4180Rows(rawText, delimiter) {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
      continue;
    }

    if (ch === delimiter) {
      row.push(field);
      field = '';
      continue;
    }

    if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      continue;
    }

    field += ch;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function normalizeHeaderKey(header) {
  return normalizeSearchText(header).replace(/[\s-]+/g, '_');
}

function resolveColumnIndex(headers, aliases) {
  for (const alias of aliases) {
    const idx = headers.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseCsvInventory(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { items: [], errors: ['El archivo CSV está vacío.'] };
  }

  const cleanedText = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(cleanedText);
  const rows = parseRfc4180Rows(cleanedText, delimiter);

  if (rows.length < 2) {
    return {
      items: [],
      errors: ['El archivo CSV debe incluir encabezados y al menos una fila de datos.'],
    };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_CSV_ROWS) {
    return {
      items: [],
      errors: [
        `El archivo contiene ${dataRows.length} filas y supera el límite máximo de ${MAX_CSV_ROWS} filas por lote.`,
      ],
    };
  }

  const headers = rows[0].map(normalizeHeaderKey);
  const idIdx = resolveColumnIndex(headers, ['id_medicamento', 'medicamento_id', 'id']);
  const nameIdx = resolveColumnIndex(headers, ['nombre_comercial', 'medicamento', 'nombre']);
  const stockIdx = resolveColumnIndex(headers, ['stock_disponible', 'stock', 'cantidad']);
  const priceIdx = resolveColumnIndex(headers, ['precio_venta', 'precio']);

  if (idIdx === -1 || stockIdx === -1 || priceIdx === -1) {
    return {
      items: [],
      errors: [
        'Encabezados requeridos faltantes. Usa: id_medicamento, nombre_comercial, stock_disponible, precio_venta.',
      ],
    };
  }

  const items = [];
  const errors = [];
  const seenIds = new Set();

  for (let i = 0; i < dataRows.length; i += 1) {
    const lineNum = i + 2;
    const cols = dataRows[i];

    const rawId = String(cols[idIdx] ?? '').trim();
    const idMedicamento = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
    if (!Number.isSafeInteger(idMedicamento) || idMedicamento <= 0 || idMedicamento > MAX_INT4) {
      errors.push(`Fila ${lineNum}: id_medicamento "${rawId}" inválido (entero positivo requerido).`);
      continue;
    }

    if (seenIds.has(idMedicamento)) {
      errors.push(`Fila ${lineNum}: id_medicamento ${idMedicamento} duplicado en el archivo.`);
      continue;
    }

    const stockCheck = validateStockInput(cols[stockIdx]);
    if (!stockCheck.ok) {
      errors.push(`Fila ${lineNum}: ${stockCheck.error}`);
      continue;
    }

    const priceCheck = validatePriceInput(cols[priceIdx], { allowDecimalComma: true });
    if (!priceCheck.ok) {
      errors.push(`Fila ${lineNum}: ${priceCheck.error}`);
      continue;
    }

    const rawName = nameIdx !== -1 ? cols[nameIdx] : '';
    const nombreComercial = sanitizeCsvCell(rawName) || `Medicamento #${idMedicamento}`;

    seenIds.add(idMedicamento);
    items.push({
      id_medicamento: idMedicamento,
      nombre_comercial: nombreComercial,
      stock_disponible: stockCheck.value,
      precio_venta: priceCheck.value,
    });
  }

  return { items, errors };
}

export function buildPharmacyTemplateCsv() {
  const lines = [
    'id_medicamento,nombre_comercial,stock_disponible,precio_venta',
    '1,"Atamel (Acetaminofén 500mg)",25,2.50',
    '4,"Losartana Potásica 50mg",40,3.25',
    '5,"Medicina Variada 1 250mg",0,3.10',
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
