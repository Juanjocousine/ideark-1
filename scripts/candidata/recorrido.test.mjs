// Recorrido comercial con Stripe simulado: node --test scripts/candidata/*.test.mjs
// Las pruebas marcadas «todo» describen carencias conocidas del backend de pagos y no rompen la batería.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearStripe, ENTORNO } from './stripe-simulado.mjs';
import { handler as pagar } from '../../netlify/functions/pagar.mjs';
import { handler as estado } from '../../netlify/functions/estado-pago.mjs';
import { handler as atrio, firmar } from '../../netlify/functions/atrio-eventos.mjs';
import { PLANES } from '../../netlify/functions/_lib/pagos.mjs';
import { PLANES as CATALOGO } from '../fabrica/comun.mjs';
import { prepararAlta } from '../alta/presupuesto.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
let st;
beforeEach(() => { Object.assign(process.env, ENTORNO); delete process.env.STRIPE_IVA_ID; st = crearStripe(); globalThis.fetch = st.fetch; });
const post = async (d, headers = {}) => { const r = await pagar({ httpMethod: 'POST', headers, body: JSON.stringify(d) }); return { s: r.statusCode, ...JSON.parse(r.body) }; };
const ver = async (ref) => { const r = await estado({ httpMethod: 'GET', queryStringParameters: { ref } }); return { s: r.statusCode, ...JSON.parse(r.body) }; };
const SI = { accion: 'pagar', profesional: true, acepto: true };
const reservar = async (plan = 'start') => { await post({ ...SI, plan }); return st.sesiones[0]; };
const enlace = async (d = {}) => { const r = await post({ accion: 'crear-enlace', concepto: 'Pago final IDEARK Start', ahora: 9950, cuota: 3900, periodo: 'mes', ...d }, { 'x-ideark-clave': ENTORNO.IDEARK_COBROS_CLAVE }); return { ...r, e: r.enlace.split('#e=')[1] }; };

test('tarifas: catálogo, cobro y páginas publicadas coinciden', () => {
  assert.deepEqual(Object.values(CATALOGO).map((p) => [p.alta, p.mes, p.ano]), [[199, 39, 390], [499, 69, 690], [899, 99, 990]]);
  for (const p of Object.values(PLANES)) assert.deepEqual([p.alta, p.mes, p.anio], [CATALOGO[p.nombre].alta, CATALOGO[p.nombre].mes, CATALOGO[p.nombre].ano].map((n) => n * 100));
  for (const [f, n] of [['plan-web', 'IDEARK Start'], ['plan-pro', 'IDEARK Business'], ['plan-premium', 'IDEARK Premium']]) {
    const h = leer(f + '.html'), c = CATALOGO[n];
    assert.ok(h.includes(`${c.alta} €`) && h.includes(`${c.mes} €/mes`) && h.includes(`${c.ano} € al año`), f);
    assert.ok(h.includes(`name="plan" value="${n}"`), f);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    const [alta, mes] = ld[0].offers.priceSpecification;
    assert.equal(Number(alta.price ?? alta.minPrice), c.alta); assert.equal(Number(mes.price), c.mes);
    for (const q of ld[1].mainEntity) assert.ok(h.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`), q.name);
  }
});

test('oferta: sin nombres antiguos ni promesas retiradas en el recorrido', () => {
  for (const f of ['index', 'empezar', 'contacto', 'gracias', 'plan-web', 'plan-pro', 'plan-premium', 'web-y-ecommerce']) {
    assert.doesNotMatch(leer(f + '.html'), /Web básica|Web a medida|Cinco avisos gratis|promoción de lanzamiento|asistente 24 h|te atendemos al momento|Hosting, dominio/i, f);
  }
  for (const f of fs.readdirSync(raiz).filter((x) => x.endsWith('.html'))) {
    const h = leer(f);
    assert.doesNotMatch(h, /href="\/plan-premium"[^>]*>(<span>)?chatbot/i, f);
    if (h.includes('name="contacto-ideark"')) assert.ok(h.includes('/js/formulario.js'), f);
  }
});

test('SEO: cada página del recorrido tiene título, descripción, canónica y un solo h1', () => {
  for (const f of ['index', 'contacto', 'plan-web', 'plan-pro', 'plan-premium']) {
    const h = leer(f + '.html');
    for (const r of [/<title>[^<]+<\/title>/, /name="description" content="[^"]{50,}"/, /rel="canonical" href="https:\/\/ideark\.es\//, /property="og:title"/, /name="robots" content="index, follow/]) assert.ok(r.test(h), f + ' ' + r);
    assert.equal(h.match(/<h1[\s>]/g).length, 1, f);
    for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1]);
  }
  for (const f of ['gracias', 'pagar', 'pago-recibido', 'cobros']) assert.match(leer(f + '.html'), /name="robots" content="noindex/, f);
});

test('formulario: cada plan llega al presupuesto correcto', () => {
  const b = { nombre: 'Cliente Inventado', telefono: '600000001', ciudad: 'Sagunto', privacidad: 'aceptada', mensaje: 'taller' };
  assert.equal(prepararAlta({ ...b, plan: 'IDEARK Business' }).importes.alta, 499);
  assert.equal(prepararAlta({ ...b, plan: 'Tienda online', division: 'Web y ecommerce' }).importes.alta, 1490);
  const m = prepararAlta({ ...b, plan: 'Reservas o desarrollo a medida', division: 'Web y ecommerce' });
  assert.equal(m.plan, 'medida'); assert.equal(m.importes.alta, 0);
});

test('reserva: producto, euros, IVA y separación de Multiservicios', async () => {
  for (const [plan, nombre, total] of [['start', 'IDEARK Start', 12040], ['business', 'IDEARK Business', 30190]]) {
    const s = await reservar(plan);
    assert.equal(s.currency, 'eur'); assert.equal(s.amount_total, total); assert.equal(s.mode, 'payment');
    assert.equal(s.lineas[0].price_data.product_data.name, `Reserva ${nombre} (50 % del alta) (IVA incluido)`);
    assert.equal(s.metadata.negocio, 'ideark'); assert.equal(s.d.payment_intent_data.metadata.negocio, 'ideark');
    assert.doesNotMatch(JSON.stringify(s.d), /multiservicios|envio_id/i);
    assert.equal(s.cancel_url, 'https://ideark.es/pagar?plan=' + plan);
    assert.equal(s.success_url, 'https://ideark.es/pago-recibido?ref=' + s.client_reference_id);
  }
});

test('confirmación: solo hay éxito con el pago cobrado', async () => {
  const s = await reservar(), ref = s.client_reference_id;
  assert.equal((await ver(ref)).estado, 'abierto');
  st.completar(s.id);
  const r = await ver(ref);
  assert.deepEqual([r.estado, r.total, r.origen, r.prueba], ['pagado', 12040, 'web', true]);
  assert.equal((await ver('IDK-AAAAAAAA')).estado, 'desconocido');
  assert.equal((await ver('../x')).s, 400);
  const p = await reservar('business'); st.completar(p.id, false);
  assert.equal((await ver(p.client_reference_id)).estado, 'pendiente');
  const c = await reservar(); c.status = 'expired';
  assert.equal((await ver(c.client_reference_id)).estado, 'caducado');
});

test('confirmación: rechaza otro negocio, otra moneda, otro importe u otro entorno', async () => {
  const s = await reservar(); st.completar(s.id); const ref = s.client_reference_id, bien = structuredClone(s);
  for (const mal of [{ metadata: { ...s.metadata, negocio: 'multiservicios' } }, { currency: 'usd' }, { amount_total: 100 }, { livemode: true }, { mode: 'subscription' }, { metadata: { ...s.metadata, origen: 'otro' } }]) {
    Object.assign(s, structuredClone(bien), mal);
    assert.equal((await ver(ref)).estado, 'desconocido', JSON.stringify(mal));
  }
});

test('fallos: Stripe caído o pagos apagados nunca confirman', async () => {
  const s = await reservar(); st.completar(s.id);
  st.caido = true;
  assert.equal((await post({ ...SI, plan: 'start' })).s, 503);
  assert.deepEqual(await ver(s.client_reference_id), { s: 503, estado: 'error' });
  delete process.env.IDEARK_PAGOS;
  assert.equal((await ver(s.client_reference_id)).estado, 'apagado');
});

test('cuota mensual y anual: reintentos sin duplicar y cobro visible en Atrio', async () => {
  for (const [cuota, periodo, cada, total] of [[3900, 'mes', 'month', 4719], [39000, 'anio', 'year', 47190]]) {
    const l = await enlace({ cuota, periodo });
    const [a, b] = await Promise.all([post({ ...SI, e: l.e }), post({ ...SI, e: l.e })]);
    assert.equal(a.url, b.url);
    const s = st.sesiones[0];
    assert.equal(s.mode, 'subscription'); assert.equal(s.lineas[1].price_data.recurring.interval, cada); assert.equal(Number(s.lineas[1].price_data.unit_amount), total);
    st.completar(s.id);
    assert.equal((await post({ ...SI, e: l.e })).s, 409);
    assert.equal((await ver(l.referencia)).cuota, true);
  }
  assert.equal(st.cuotas.length, 2);
  st.facturas.push({ ...st.facturas[0], id: 'in_ms', parent: undefined, metadata: { negocio: 'multiservicios', referencia: 'X' } });
  const desde = new Date(Date.now() - 60000).toISOString(), fe = String(Date.now());
  const r = await atrio({ httpMethod: 'GET', queryStringParameters: { desde }, headers: { 'x-atrio-fecha': fe, 'x-atrio-firma': firmar(ENTORNO.ATRIO_EVENTOS_CLAVE, desde, fe) } });
  const ev = JSON.parse(r.body).eventos;
  assert.equal(ev.length, 2); assert.ok(ev.every((e) => e.negocio === 'ideark' && e.entorno === 'prueba'));
});

test('la página de retorno no anuncia éxito en el HTML', () => {
  assert.doesNotMatch(leer('pago-recibido.html'), /Gracias, ya está|Pago recibido|Pago confirmado/);
});

test('carencia: reintentar una reserva web reutiliza la sesión', { todo: 'cada intento de reserva web crea otra referencia' }, async () => {
  const a = await post({ ...SI, plan: 'start' }), b = await post({ ...SI, plan: 'start' });
  assert.equal(a.url, b.url);
});
test('carencia: un enlace no abre dos sesiones al cambiar de hora', { todo: 'la clave de idempotencia cambia cada hora' }, async () => {
  const l = await enlace(), ahora = Date.now;
  const a = await post({ ...SI, e: l.e });
  Date.now = () => ahora() + 3600000;
  try { assert.equal((await post({ ...SI, e: l.e })).url, a.url); } finally { Date.now = ahora; }
});

test('oferta: las páginas públicas usan los nombres actuales de los planes', () => {
  const paginas = [...fs.readdirSync(raiz), ...fs.readdirSync(path.join(raiz, 'blog')).map((f) => 'blog/' + f)].filter((f) => f.endsWith('.html'));
  for (const f of [...paginas, 'llms.txt']) {
    const h = leer(f);
    // «Una web básica … ronda los 800-1.200€» describe precios de mercado, no un plan de Ideark
    assert.equal(h.match(/.{0,30}(web básica(?![^.]*ronda los)|web a medida|\b50 ?€ de reserva).{0,30}/i)?.[0], undefined, f);
    for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1]);
  }
});
