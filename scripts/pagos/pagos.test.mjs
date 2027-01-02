import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { handler as pagar } from '../../netlify/functions/pagar.mjs';
import { handler as atrio, firmar } from '../../netlify/functions/atrio-eventos.mjs';

// Stripe fingido: ninguna prueba sale a la red
const real = globalThis.fetch; let llamadas, busqueda, facturas, reembolsos, pagosDe;
const VARS = { IDEARK_PAGOS: '1', STRIPE_SECRET_KEY: 'sk_test_prueba', IDEARK_PAGOS_SECRETO: 's'.repeat(40), IDEARK_COBROS_CLAVE: 'clave-de-prueba-123456', ATRIO_EVENTOS_CLAVE: 'k'.repeat(40) };
beforeEach(() => {
  Object.assign(process.env, VARS); llamadas = []; busqueda = { payment_intents: [], subscriptions: [] }; facturas = []; reembolsos = []; pagosDe = {};
  globalThis.fetch = async (url, o = {}) => {
    const u = new URL(url); assert.equal(u.host, 'api.stripe.com');
    const ruta = u.pathname.replace('/v1/', ''), c = { ruta, u, idem: o.headers['Idempotency-Key'], d: Object.fromEntries(new URLSearchParams(o.body || '')) }; llamadas.push(c);
    if (ruta === 'checkout/sessions') return Response.json({ url: 'https://checkout.stripe.com/c/prueba' });
    if (ruta.endsWith('/search')) { if (busqueda.falla) return Response.json({ error: { message: 'caído' } }, { status: 500 }); return Response.json({ data: busqueda[ruta.split('/')[0]] }); }
    if (ruta === 'refunds') return Response.json({ data: reembolsos, has_more: false });
    if (ruta === 'invoice_payments') return Response.json({ data: (pagosDe[u.searchParams.get('payment[payment_intent]')] || []).map((invoice) => ({ invoice })) });
    if (ruta === 'invoices') { const i = u.searchParams.get('starting_after') ? facturas.findIndex((f) => f.id === u.searchParams.get('starting_after')) + 1 : 0; return Response.json({ data: facturas.slice(i, i + 100), has_more: facturas.length > i + 100 }); }
    throw new Error('ruta ' + ruta);
  };
});
afterEach(() => { globalThis.fetch = real; for (const k of [...Object.keys(VARS), 'STRIPE_IVA_ID']) delete process.env[k]; });
const post = async (d, h = {}) => { const r = await pagar({ httpMethod: 'POST', headers: h, body: JSON.stringify(d) }); return { s: r.statusCode, ...JSON.parse(r.body) }; };
const SI = { accion: 'pagar', profesional: true, acepto: true }, CL = { 'x-ideark-clave': VARS.IDEARK_COBROS_CLAVE };
const enlace = async (d) => (await post({ accion: 'crear-enlace', concepto: 'Pago final IDEARK Start', ahora: 9950, cuota: 3900, periodo: 'mes', ...d }, CL));
const e = (r) => r.enlace.split('#e=')[1];

test('apagado: no cobra ni enseña el botón', async () => {
  for (const k of ['IDEARK_PAGOS', 'STRIPE_SECRET_KEY', 'IDEARK_PAGOS_SECRETO']) {
    Object.assign(process.env, VARS); delete process.env[k];
    assert.equal(JSON.parse((await pagar({ httpMethod: 'GET' })).body).activo, false); assert.equal((await post({ ...SI, plan: 'start' })).s, 404);
  }
  assert.equal(llamadas.length, 0);
});
test('reserva: la mitad del alta con IVA, marcada como Ideark, y el precio no lo pone el navegador', async () => {
  const v = await post({ accion: 'ver', plan: 'start', ahora: 1 }); assert.equal(v.hoy, 12040); assert.equal(v.cuota, 0); assert.equal(v.prueba, true);
  assert.equal((await post({ accion: 'ver', plan: 'business' })).hoy, 30190);
  assert.match((await post({ ...SI, plan: 'start', ahora: 1, precio: 1 })).url, /^https:\/\/checkout\.stripe\.com/);
  const d = llamadas[0].d;
  assert.equal(d.mode, 'payment'); assert.equal(d['line_items[0][price_data][unit_amount]'], '12040');
  for (const k of ['metadata[negocio]', 'payment_intent_data[metadata][negocio]', 'invoice_creation[invoice_data][metadata][negocio]']) assert.equal(d[k], 'ideark');
  assert.equal(d['branding_settings[display_name]'], 'Ideark'); assert.match(d['payment_intent_data[description]'], /^Ideark · /); assert.equal(d['metadata[envio_id]'], undefined);
});
test('Premium, planes inventados y casillas sin marcar no llegan al pago', async () => {
  for (const plan of ['premium', '', '__proto__', 'constructor', null]) assert.equal((await post({ ...SI, plan })).s, 400);
  assert.equal((await post({ accion: 'pagar', plan: 'start', acepto: true })).s, 400); assert.equal((await post({ accion: 'pagar', plan: 'start', profesional: true })).s, 400);
  assert.equal(llamadas.length, 0);
});
test('enlace con cuota: pago final y suscripción, con los importes de Juanjo', async () => {
  const r = await enlace(); assert.equal(r.s, 200); assert.equal(r.hoy, 12040 + 4719);
  assert.equal((await post({ ...SI, e: e(r) })).s, 200);
  const c = llamadas.find((x) => x.ruta === 'checkout/sessions').d;
  assert.equal(c.mode, 'subscription'); assert.equal(c['line_items[0][price_data][unit_amount]'], '12040'); assert.equal(c['line_items[0][price_data][recurring][interval]'], undefined);
  assert.equal(c['line_items[1][price_data][unit_amount]'], '4719'); assert.equal(c['line_items[1][price_data][recurring][interval]'], 'month');
  assert.equal(c['subscription_data[metadata][negocio]'], 'ideark'); assert.equal(c.customer_creation, undefined); assert.equal(c['invoice_creation[enabled]'], undefined);
});
test('dos pulsaciones mandan exactamente lo mismo: una sola página de pago', async () => {
  const r = await enlace(); await post({ ...SI, e: e(r) }); await post({ ...SI, e: e(r) });
  const [a, b] = llamadas.filter((x) => x.ruta === 'checkout/sessions'); assert.equal(a.idem, b.idem); assert.deepEqual(a.d, b.d);
});
test('un enlace pagado no se paga otra vez; si no se puede comprobar, no se arriesga', async () => {
  const r = await enlace(); busqueda.subscriptions = [{ status: 'active' }]; assert.equal((await post({ ...SI, e: e(r) })).s, 409);
  busqueda = { payment_intents: [{ status: 'succeeded' }], subscriptions: [] }; assert.equal((await post({ ...SI, e: e(r) })).s, 409);
  busqueda = { payment_intents: [{ status: 'requires_payment_method' }], subscriptions: [{ status: 'incomplete' }] }; assert.equal((await post({ ...SI, e: e(r) })).s, 200);
  busqueda.falla = true; assert.equal((await post({ ...SI, e: e(r) })).s, 503);
});
test('enlaces tocados, caducados o de otra clave no valen', async () => {
  const t = e(await enlace()), [d, f] = t.split('.'), o = JSON.parse(Buffer.from(d, 'base64url'));
  for (const malo of [Buffer.from(JSON.stringify({ ...o, a: 100 })).toString('base64url') + '.' + f, d + '.x', d, t + '.x', 'a.b', 'x'.repeat(2000)]) assert.equal((await post({ accion: 'ver', e: malo })).s, 400);
  const ahora = Date.now; Date.now = () => ahora() + 31 * 864e5; try { assert.match((await post({ accion: 'ver', e: t })).error, /caducado/); } finally { Date.now = ahora; }
  process.env.IDEARK_PAGOS_SECRETO = 'z'.repeat(40); assert.equal((await post({ accion: 'ver', e: t })).s, 400);
});
test('la web de pruebas solo se usa con clave de prueba', async () => {
  process.env.IDEARK_BASE = 'https://pagos--ideark-business-preview.netlify.app';
  try {
    assert.ok((await enlace()).enlace.startsWith(process.env.IDEARK_BASE + '/pagar#e='));
    process.env.STRIPE_SECRET_KEY = 'sk_live_x'; assert.ok((await enlace()).enlace.startsWith('https://ideark.es/pagar#e='));
    process.env.STRIPE_SECRET_KEY = 'sk_test_x'; process.env.IDEARK_BASE = 'https://otro.test'; assert.ok((await enlace()).enlace.startsWith('https://ideark.es/'));
  } finally { delete process.env.IDEARK_BASE; }
});
test('solo Juanjo crea enlaces, y con importes con sentido', async () => {
  assert.equal((await post({ accion: 'crear-enlace', concepto: 'Algo', ahora: 1000, cuota: 0 })).s, 401);
  assert.equal((await post({ accion: 'crear-enlace', concepto: 'Algo', ahora: 1000, cuota: 0 }, { 'x-ideark-clave': 'mala' })).s, 401);
  for (const d of [{ ahora: 0, cuota: 0 }, { ahora: -1 }, { ahora: 99.5 }, { ahora: 50 }, { ahora: 9e9 }, { concepto: '' }, { periodo: 'semana' }, { ahora: '9950' }]) assert.equal((await enlace(d)).s, 400, JSON.stringify(d));
  assert.equal((await enlace({ ahora: 29900, cuota: 0, periodo: '' })).hoy, 36179);
  delete process.env.IDEARK_COBROS_CLAVE; assert.equal((await enlace()).s, 401);
});
test('con tipo de IVA de Stripe, el precio va sin IVA y Stripe lo desglosa', async () => {
  process.env.STRIPE_IVA_ID = 'txr_prueba'; await post({ ...SI, plan: 'start' }); const d = llamadas[0].d;
  assert.equal(d['line_items[0][price_data][unit_amount]'], '9950'); assert.equal(d['line_items[0][tax_rates][0]'], 'txr_prueba'); assert.equal(d['line_items[0][price_data][tax_behavior]'], 'exclusive');
});
test('Atrio: solo lo de Ideark, reserva y cuota distinguidas, sin datos del cliente', async () => {
  const f = (id, x) => ({ id, currency: 'eur', amount_paid: 12040, total: 12040, livemode: true, billing_reason: 'manual', status_transitions: { paid_at: 1767312000 }, customer_email: 'cliente@prueba.test', customer_name: 'Cliente Ficticio', metadata: {}, ...x });
  const m = { negocio: 'ideark', referencia: 'IDK-AAAA2222', origen: 'web', concepto: 'Reserva' };
  facturas = [f('in_1', { metadata: m }), f('in_2', { metadata: { envio_id: 'x' } }), f('in_3', { amount_paid: 4719, total: 4719, total_excluding_tax: 3900, billing_reason: 'subscription_cycle', parent: { subscription_details: { metadata: { ...m, origen: 'enlace' } } } }), f('in_4', { metadata: m, status_transitions: { paid_at: 1700000000 } }), f('in_5', { metadata: m, livemode: false }), ...Array.from({ length: 120 }, (_, i) => f('ms_' + i, { metadata: { negocio: 'multiservicios' } })), f('in_6', { metadata: m })];
  const desde = '2026-01-01T00:00:00.000Z', fe = String(Date.now());
  const pedir = (firma) => atrio({ httpMethod: 'GET', queryStringParameters: { desde }, headers: { 'x-atrio-fecha': fe, 'x-atrio-firma': firma } });
  assert.equal((await pedir('mala')).statusCode, 401);
  const r = await pedir(firmar(VARS.ATRIO_EVENTOS_CLAVE, desde, fe)), ev = JSON.parse(r.body).eventos;
  assert.deepEqual(ev.map((x) => x.id).sort(), ['id:in_1', 'id:in_3', 'id:in_5', 'id:in_6']);
  assert.deepEqual(ev.find((x) => x.id === 'id:in_1').importe, { clase: 'cobrado', netoCent: 9950, totalCent: 12040 });
  const cu = ev.find((x) => x.id === 'id:in_3'); assert.equal(cu.tipo, 'cuota.cobrada'); assert.equal(cu.importe.netoCent, 3900); assert.equal(ev.find((x) => x.id === 'id:in_5').entorno, 'prueba');
  assert.ok(!/Ficticio|@/.test(r.body));
});

test('Atrio: una devolución, entera o parcial, sale aparte y solo si es de Ideark', async () => {
  const f = (id, x) => ({ id, currency: 'eur', amount_paid: 12040, total: 12040, livemode: false, billing_reason: 'manual', status_transitions: { paid_at: 1767312000 }, metadata: { negocio: 'ideark', referencia: 'IDK-AAAA2222', origen: 'web' }, ...x });
  const re = (id, pi, x) => ({ id, currency: 'eur', payment_intent: pi, amount: 12040, created: 1767400000, status: 'succeeded', ...x });
  facturas = [f('in_1')]; pagosDe = { pi_1: [f('in_1')], pi_viejo: [f('in_0')], pi_ms: [f('in_9', { metadata: { negocio: 'multiservicios', referencia: 'x' } })] };
  reembolsos = [re('re_1', 'pi_1', { amount: 6020 }), re('re_2', 'pi_ms'), re('re_3', 'pi_suelto'), re('re_4', 'pi_1', { status: 'failed' }), re('re_5', 'pi_viejo')];
  const desde = '2026-01-01T00:00:00.000Z', fe = String(Date.now()), log = console.log; console.log = () => {};
  const r = await atrio({ httpMethod: 'GET', queryStringParameters: { desde }, headers: { 'x-atrio-fecha': fe, 'x-atrio-firma': firmar(VARS.ATRIO_EVENTOS_CLAVE, desde, fe) } }); console.log = log;
  const ev = JSON.parse(r.body).eventos; assert.deepEqual(ev.map((e) => e.id).sort(), ['id:in_1', 'id:re_1', 'id:re_5']);
  const d = ev.find((e) => e.id === 'id:re_1'); assert.equal(d.tipo, 'devolucion.hecha'); assert.deepEqual(d.importe, { clase: 'devuelto', netoCent: 4975, totalCent: 6020 }); assert.equal(d.entorno, 'prueba'); assert.equal(d.referencia, 'IDK-AAAA2222');
  // Otra moneda en algo de Ideark para la entrega entera; en lo que no es de Ideark da igual
  const pide = async () => { console.log = () => {}; const x = await atrio({ httpMethod: 'GET', queryStringParameters: { desde }, headers: { 'x-atrio-fecha': fe, 'x-atrio-firma': firmar(VARS.ATRIO_EVENTOS_CLAVE, desde, fe) } }); console.log = log; return x.statusCode; };
  facturas = [f('in_1'), f('in_7', { currency: 'usd', metadata: {} })]; assert.equal(await pide(), 200);
  facturas = [f('in_1', { currency: 'usd' })]; assert.equal(await pide(), 500);
  facturas = [f('in_1')]; reembolsos = [re('re_1', 'pi_1', { currency: 'usd' })]; assert.equal(await pide(), 500);
});
