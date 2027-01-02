// Recorrido comercial con Stripe simulado: node --test scripts/candidata/*.test.mjs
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
let n = 0; const intento = () => (++n).toString(16).padStart(32, '0');
const reservar = async (plan = 'start') => { await post({ ...SI, plan, intento: intento() }); return st.sesiones[0]; };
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
    assert.equal(s.cancel_url, `https://ideark.es/pagar?plan=${plan}&cancelado=1&sesion=${s.id}`);
    assert.match(s.d.success_url, /&sesion=\{CHECKOUT_SESSION_ID\}$/);
    assert.equal(s.success_url, 'https://ideark.es/pago-recibido?ref=' + s.client_reference_id + '&sesion=' + s.id);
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
  assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 503);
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

const sesion = async (q) => { const r = await estado({ httpMethod: 'GET', queryStringParameters: q }); return { s: r.statusCode, ...JSON.parse(r.body) }; };
const masTarde = async (ms, fn) => { const ahora = Date.now; Date.now = () => ahora() + ms; try { return await fn(); } finally { Date.now = ahora; } };

test('reserva: reintentos y peticiones simultáneas comparten sesión; otro intento es otra reserva', async () => {
  const d = { ...SI, plan: 'start', intento: intento() };
  const [a, b] = await Promise.all([post(d), post(d)]);
  assert.equal(a.url, b.url);
  assert.equal((await masTarde(7200000, () => post(d))).url, a.url);
  assert.equal(st.sesiones.length, 1);
  assert.notEqual((await post({ ...d, intento: intento() })).url, a.url);
  assert.notEqual((await post({ ...d, plan: 'business' })).url, a.url);
  for (const i of [undefined, 'x', ['a'.repeat(32)]]) assert.equal((await post({ ...d, intento: i })).s, 400);
});

test('reserva pagada o pendiente no se cobra otra vez; una caducada se reabre', async () => {
  for (const pagado of [true, false]) {
    const d = { ...SI, plan: 'start', intento: intento() };
    await post(d); const s = st.sesiones[0]; st.completar(s.id, pagado);
    const r = await post(d);
    assert.equal(r.s, 409); assert.equal(r.estado, `/pago-recibido?ref=${s.client_reference_id}&sesion=${s.id}`);
  }
  const d = { ...SI, plan: 'start', intento: intento() };
  const a = await post(d); st.caducar(st.sesiones[0].id);
  const b = await post(d); assert.equal(b.s, 200); assert.notEqual(b.url, a.url);
  assert.equal((await post(d)).url, b.url);
});

test('enlace: una sola sesión aunque cambie la hora, y bloqueo aunque la búsqueda de Stripe vaya con retraso', async () => {
  const l = await enlace();
  const [a, b] = await Promise.all([post({ ...SI, e: l.e }), post({ ...SI, e: l.e })]);
  assert.equal(a.url, b.url);
  assert.equal((await masTarde(3600000, () => post({ ...SI, e: l.e }))).url, a.url);
  assert.equal(st.sesiones.length, 1);
  const s = st.sesiones[0];
  assert.equal(s.cancel_url, `https://ideark.es/pagar?cancelado=1&sesion=${s.id}#e=${l.e}`);
  st.completar(s.id); st.retrasoBusqueda = true;
  assert.equal((await masTarde(20 * 864e5, () => post({ ...SI, e: l.e }))).s, 409);
});

test('confirmación por identificador de sesión', async () => {
  const s = await reservar(), otra = await reservar('business');
  assert.equal((await sesion({ sesion: s.id })).estado, 'abierto');
  st.completar(s.id);
  const r = await sesion({ ref: s.client_reference_id, sesion: s.id });
  assert.deepEqual([r.estado, r.ref], ['pagado', s.client_reference_id]);
  assert.equal((await sesion({ ref: otra.client_reference_id, sesion: s.id })).estado, 'desconocido');
  assert.equal((await sesion({ sesion: 'cs_test_noexiste' })).estado, 'desconocido');
  assert.equal((await sesion({ sesion: '../account' })).s, 400);
  s.metadata.negocio = 'multiservicios';
  assert.equal((await sesion({ sesion: s.id })).estado, 'desconocido');
});

test('cuenta: sin la cuenta esperada o con la clave de otra no se cobra', async () => {
  const activo = async () => JSON.parse((await pagar({ httpMethod: 'GET' })).body).activo;
  const l = await enlace(), s = await reservar(); st.completar(s.id);
  assert.equal(await activo(), true);
  process.env.STRIPE_SECRET_KEY = 'sk_test_otracuenta'; st.cuenta = 'acct_multiservicios';
  assert.equal(await activo(), false);
  assert.equal((await post({ accion: 'ver', plan: 'start' })).s, 503);
  assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 503);
  assert.equal((await post({ ...SI, e: l.e })).s, 503);
  assert.equal((await post({ accion: 'crear-enlace', concepto: 'Algo', ahora: 1000, cuota: 0 }, { 'x-ideark-clave': ENTORNO.IDEARK_COBROS_CLAVE })).s, 503);
  assert.equal((await sesion({ sesion: s.id })).estado, 'error');
  assert.equal(st.sesiones.length, 1);
  delete process.env.IDEARK_STRIPE_CUENTA;
  assert.equal(await activo(), false);
  assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 404);
  Object.assign(process.env, ENTORNO, { STRIPE_SECRET_KEY: 'pk_test_x' });
  assert.equal(await activo(), false);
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

test('un error interno guardado por Stripe no bloquea el pago ni lo duplica', async () => {
  const l = await enlace();
  for (const d of [{ ...SI, plan: 'start', intento: intento() }, { ...SI, e: l.e }]) {
    const antes = st.sesiones.length; st.claves = []; st.fallos = ['vacio', 'vacio'];
    assert.equal((await post(d)).s, 503);
    assert.equal((await post(d)).s, 503);   // rota una vez y vuelve a fallar
    const [a, b] = await Promise.all([post(d), post(d)]);
    assert.equal(a.s, 200); assert.equal(a.url, b.url);
    assert.equal(st.sesiones.length, antes + 1);
    const k = st.claves[0];
    assert.deepEqual([...new Set(st.claves)], [k, k + '-r1', k + '-r2']);
  }
});

test('si el error guardado sí creó la sesión, se reutiliza sin rotar la clave', async () => {
  const d = { ...SI, plan: 'start', intento: intento() };
  st.fallos = ['oculta'];
  assert.equal((await post(d)).s, 503);
  const url = st.oculta.url;
  assert.equal((await post(d)).url, url);
  assert.equal(new Set(st.claves).size, 1); assert.equal(st.sesiones.length, 1);
});

test('un corte de red o demasiados errores guardados no abren sesiones de más', async () => {
  const d = { ...SI, plan: 'start', intento: intento() };
  globalThis.fetch = async (u, o) => { if (o?.method === 'POST') { st.claves.push(o.headers['Idempotency-Key']); throw new Error('corte'); } return st.fetch(u, o); };
  assert.equal((await post(d)).s, 503); assert.equal(st.claves.length, 1);
  globalThis.fetch = st.fetch; st.fallos = Array(20).fill('vacio');
  for (let i = 0; i < 13; i++) assert.equal((await post(d)).s, 503);
  assert.equal(new Set(st.claves).size, 11); assert.equal(st.sesiones.length, 0);
});

test('modo solo enlaces: cobra enlaces y rechaza la reserva directa', async () => {
  process.env.IDEARK_PAGOS = 'enlaces';
  assert.equal(JSON.parse((await pagar({ httpMethod: 'GET' })).body).activo, false);
  assert.equal((await post({ accion: 'ver', plan: 'start' })).s, 400);
  assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 400);
  assert.equal(st.sesiones.length, 0);
  const l = await enlace();
  assert.equal((await post({ ...SI, e: l.e })).s, 200);
  st.completar(st.sesiones[0].id);
  assert.equal((await ver(l.referencia)).estado, 'pagado');
});

test('no se cobra si Stripe no habilita la cuenta real o el tipo de IVA no es el 21 %', async () => {
  process.env.STRIPE_SECRET_KEY = 'sk_live_ficticia'; st.habilitada = false;
  assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 503);
  process.env.STRIPE_SECRET_KEY = ENTORNO.STRIPE_SECRET_KEY;
  try {
    for (const [i, iva] of [{ percentage: 10 }, { inclusive: true }, { active: false }].entries()) {
      process.env.STRIPE_IVA_ID = 'txr_mal' + i; st.iva = { active: true, inclusive: false, percentage: 21, ...iva };
      assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 503);
    }
    assert.equal(st.sesiones.length, 0);
    process.env.STRIPE_IVA_ID = 'txr_bien'; st.iva = null;
    assert.equal((await post({ ...SI, plan: 'start', intento: intento() })).s, 200);
  } finally { delete process.env.STRIPE_IVA_ID; }
});
