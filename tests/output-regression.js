const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');

function load(filename) {
  return new JSDOM(fs.readFileSync(path.join(ROOT, filename), 'utf8'), {
    runScripts: 'dangerously',
    url: `https://notas.local/${filename}`,
  });
}

function hashCard(window) {
  const card = window.document.getElementById('preview-card');
  assert.ok(card, 'La plantilla debe conservar #preview-card');
  return crypto.createHash('sha256').update(card.innerHTML).digest('hex');
}

function setValue(document, id, value) {
  const field = document.getElementById(id);
  assert.ok(field, `No existe el campo ${id}`);
  field.value = value;
}

function testIrpf() {
  const dom = load('IRPF_2025_Pro.html');
  const { window } = dom;
  const { document } = window;

  assert.equal(
    hashCard(window),
    '033908928b73f86636b6e50d3793a475544d3ee69585d963b8275534c2ae3293',
    'El aviso IRPF vacío ha cambiado',
  );

  setValue(document, 'f-nombre', 'María López García');
  setValue(document, 'f-dni', '12345678Z');
  setValue(document, 'f-tipo', 'devolver');
  setValue(document, 'f-importe', '-1.234,56');
  setValue(document, 'f-iban', 'ES91 2100 0418 4502 0005 1332');
  window.toggleConjunta();
  setValue(document, 'f-conyuge', 'Juan Pérez');
  setValue(document, 'f-dni2', '00000000T');
  setValue(
    document,
    'f-nota',
    'La AEAT dispone hasta el 31 de diciembre para efectuar la devolución. Le rogamos verifique que el IBAN indicado es correcto.',
  );
  window.render();

  assert.equal(
    hashCard(window),
    '118671d7879589678e4620866d672089587ba87fa4054be68ebd99b3b2b258b9',
    'El aviso IRPF completo ha cambiado',
  );
  window.close();
}

function testHonorarios() {
  const dom = load('Honorarios_Gestoria_Pro.html');
  const { window } = dom;
  const { document } = window;

  assert.equal(
    hashCard(window),
    'cef10224b92ae4991ee1673717218d823e0c62852fcdbfc6757ae0b490fdc310',
    'El aviso de honorarios vacío ha cambiado',
  );

  setValue(document, 'cl-nombre', 'Cliente Ejemplo S.L.');
  setValue(document, 'cl-dni', 'B12345678');
  setValue(document, 'cl-dir', 'Calle Mayor, 1 · Murcia');
  setValue(document, 'cl-iban', 'ES91 2100 0418 4502 0005 1332');
  setValue(document, 'doc-fecha', '17/07/2026');
  setValue(document, 'doc-num', '2026/0042');
  window.services[0].checked = true;
  window.services[0].price = 75;
  window.services[8].checked = true;
  window.services[8].price = 120;
  window.render();

  assert.equal(
    hashCard(window),
    'b3e635d1dc6b2bee25b71696e9f6e5866bd6daa695a0a9926cb74fd017151c4c',
    'El aviso de honorarios completo ha cambiado',
  );

  // Catálogo editable: nombre interno, texto público, categoría y tarifa habitual.
  window.startCatalogEditor(0);
  setValue(document, 'ce-internal', 'Renta individual rápida');
  setValue(document, 'ce-public', 'Preparación y presentación de la Renta');
  setValue(document, 'ce-cat', 'Campaña de Renta');
  setValue(document, 'ce-price', '80');
  window.saveCatalogEditor();
  assert.equal(window.services[0].internalName, 'Renta individual rápida');
  assert.equal(window.services[0].publicName, 'Preparación y presentación de la Renta');
  assert.equal(window.services[0].defaultPrice, 80);

  // Un precio puntual no modifica la tarifa habitual guardada.
  window.services[0].price = 95;
  window.saveSettings();
  const saved = JSON.parse(window.localStorage.getItem('hon_settings'));
  assert.equal(saved.__services.find((s) => s.id === 0).price, 80);
  assert.equal(saved.__services.some((s) => Object.hasOwn(s, 'checked')), false);

  // Plantillas, edición puntual, duplicación y aprendizaje automático.
  window.applyTemplate('renta-ind');
  assert.deepEqual(Array.from(window.selectedServices(), (s) => s.id), [0]);
  window.updateLineField(0, 'docName', 'Concepto puntual para el cliente');
  window.updateLineField(0, 'description', 'Incluye revisión y presentación');
  window.updateLineField(0, 'lineDiscount', 10);
  window.duplicateLine(0);
  assert.equal(window.selectedServices().length, 2);
  window.recordUsage();
  assert.equal(window.services.find((s) => s.id === 0).usageCount, 1);

  // La forma de cobro sigue siendo domiciliación incluso si cambia el tipo de aviso.
  setValue(document, 'doc-tipo', 'factura');
  window.render();
  assert.match(document.getElementById('preview-card').textContent, /Cargo en cuenta/);
  assert.doesNotMatch(document.getElementById('preview-card').textContent, /Datos de pago/);

  // Al recargar ajustes, nunca reaparecen conceptos del aviso anterior.
  window.saveSettings();
  window.loadSettings();
  assert.equal(window.services.some((s) => s.checked), false);
  window.close();
}

testIrpf();
testHonorarios();
console.log('Avisos IRPF y honorarios: salida final idéntica.');
