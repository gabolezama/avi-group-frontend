import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_CSV_BYTES,
  MAX_CSV_ROWS,
  validateCsvFile,
  sanitizeCsvCell,
  parseCsvInventory,
  buildPharmacyTemplateCsv,
} from '../csvParser.js';
import {
  normalizeSearchText,
  validatePriceInput,
  validateStockInput,
  validateRif,
} from '../textSearch.js';

describe('csvParser — validación de archivo, RFC 4180, BOM UTF-8, tildes y Formula Injection', () => {
  it('rechaza archivos .xlsx/.xls y archivos > 2 MB con mensajes claros', () => {
    const xlsx = validateCsvFile({ name: 'inventario.xlsx', size: 1024, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    assert.equal(xlsx.ok, false);
    assert.match(xlsx.error, /\.csv/i);

    const xls = validateCsvFile({ name: 'stock.XLS', size: 500, type: '' });
    assert.equal(xls.ok, false);

    const tooBig = validateCsvFile({ name: 'grande.csv', size: MAX_CSV_BYTES + 1, type: 'text/csv' });
    assert.equal(tooBig.ok, false);
    assert.match(tooBig.error, /2\s*MB/i);

    const empty = validateCsvFile({ name: 'vacio.csv', size: 0, type: 'text/csv' });
    assert.equal(empty.ok, false);

    const valid = validateCsvFile({ name: 'farmacia.csv', size: 1024, type: 'text/csv' });
    assert.equal(valid.ok, true);
  });

  it('parsea CSV exportado de Excel con BOM UTF-8, delimitador ";", comillas RFC 4180, coma decimal y tildes', () => {
    const csv =
      '\uFEFFid_medicamento;nombre_comercial;stock_disponible;precio_venta\r\n' +
      '1;"Acetaminofén; Caja x 10";25;"2,50"\r\n' +
      '2;"Solución ""Fisiológica"" 0.9%";0;3,75\r\n';

    const res = parseCsvInventory(csv);
    assert.equal(res.errors.length, 0, `Errores inesperados: ${res.errors.join('; ')}`);
    assert.equal(res.items.length, 2);
    assert.deepEqual(res.items[0], {
      id_medicamento: 1,
      nombre_comercial: 'Acetaminofén; Caja x 10',
      stock_disponible: 25,
      precio_venta: 2.5,
    });
    assert.deepEqual(res.items[1], {
      id_medicamento: 2,
      nombre_comercial: 'Solución "Fisiológica" 0.9%',
      stock_disponible: 0,
      precio_venta: 3.75,
    });
  });

  it('neutraliza CSV Formula Injection (=, +, -, @, tab, cr) en campos de texto', () => {
    assert.equal(sanitizeCsvCell('=CMD|\' /C calc\'!A0'), "'=CMD|' /C calc'!A0");
    assert.equal(sanitizeCsvCell('+1+1'), "'+1+1");
    assert.equal(sanitizeCsvCell('-2+3'), "'-2+3");
    assert.equal(sanitizeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
    assert.equal(sanitizeCsvCell('\t=1+1'), "'=1+1");
    assert.equal(sanitizeCsvCell('\r=1+1'), "'=1+1");
    assert.equal(sanitizeCsvCell('  =HYPERLINK("http://x")'), "'=HYPERLINK(\"http://x\")");
    assert.equal(sanitizeCsvCell('Acetaminofén 500mg'), 'Acetaminofén 500mg');

    const csv =
      'id_medicamento,nombre_comercial,stock_disponible,precio_venta\n' +
      '10,"=SUM(A1:A5)",5,4.20\n';
    const res = parseCsvInventory(csv);
    assert.equal(res.errors.length, 0);
    assert.equal(res.items[0].nombre_comercial, "'=SUM(A1:A5)");
  });

  it('rechaza precios negativos, NaN, texto, duplicados y exceso de filas (> 500)', () => {
    const badCsv =
      'id_medicamento,nombre_comercial,stock_disponible,precio_venta\n' +
      '1,Med A,10,-2.50\n' +
      '2,Med B,10,abc\n' +
      '3,Med C,-1,3.00\n' +
      '4,Med D,5,2.00\n' +
      '4,Med D Dup,8,2.50\n';

    const res = parseCsvInventory(badCsv);
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].id_medicamento, 4);
    assert.ok(res.errors.length >= 4, `Esperados >=4 errores, recibidos ${res.errors.length}`);

    const rows501 = ['id_medicamento,nombre_comercial,stock_disponible,precio_venta'];
    for (let i = 1; i <= MAX_CSV_ROWS + 1; i += 1) {
      rows501.push(`${i},Med ${i},1,1.00`);
    }
    const overLimit = parseCsvInventory(rows501.join('\n'));
    assert.equal(overLimit.items.length, 0);
    assert.ok(overLimit.errors.some((e) => e.includes(String(MAX_CSV_ROWS))));
  });

  it('plantilla CSV AVI refleja dominio farmacéutico, usa IDs reales del catálogo y es 100% re-parseable', () => {
    const tpl = buildPharmacyTemplateCsv();
    assert.equal(tpl.startsWith('\uFEFF'), true);
    assert.doesNotMatch(tpl, /Harina|Aceite Vegetal|Arroz/i);
    assert.match(tpl, /Acetaminofén/i);
    const parsed = parseCsvInventory(tpl);
    assert.equal(parsed.errors.length, 0);
    assert.deepEqual(
      parsed.items.map((i) => i.id_medicamento),
      [1, 4, 5]
    );
  });
});

describe('textSearch — normalización NFD sin tildes y validadores estrictos', () => {
  it('normaliza tildes y mayúsculas (acetaminofen encuentra Acetaminofén)', () => {
    assert.equal(normalizeSearchText('Acetaminofén 500mg').includes(normalizeSearchText('acetaminofen')), true);
    assert.equal(normalizeSearchText('Solución Fisiológica').includes(normalizeSearchText('solucion')), true);
  });

  it('valida precios, stocks y RIF estrictamente', () => {
    assert.deepEqual(validatePriceInput('2.50'), { ok: true, value: 2.5 });
    assert.deepEqual(validatePriceInput('0'), { ok: true, value: 0 });
    assert.equal(validatePriceInput('-1').ok, false);
    assert.equal(validatePriceInput('NaN').ok, false);
    assert.equal(validatePriceInput('abc').ok, false);
    assert.equal(validatePriceInput('1e5').ok, false);
    assert.equal(validatePriceInput('').ok, false);

    assert.deepEqual(validateStockInput('0'), { ok: true, value: 0 });
    assert.deepEqual(validateStockInput(25), { ok: true, value: 25 });
    assert.equal(validateStockInput('-3').ok, false);
    assert.equal(validateStockInput('2.5').ok, false);

    assert.equal(validateRif('J-12345678-9').ok, true);
    assert.equal(validateRif('j-12345678-9').ok, true);
    assert.equal(validateRif('INVALIDO').ok, false);
  });
});
