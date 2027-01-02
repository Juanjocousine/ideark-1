import { test } from 'node:test';
import assert from 'node:assert/strict';
import { humo, confirmarCuenta, pedirClave } from './humo-stripe.mjs';
import { crearStripe, ENTORNO } from './stripe-simulado.mjs';

const base = (st, x = {}) => ({ clave: ENTORNO.STRIPE_SECRET_KEY, cuenta: ENTORNO.IDEARK_STRIPE_CUENTA, red: st.fetch, completar: (s) => st.completar(s.id), log: () => {}, espera: 1, intentos: 2, ...x });
const limpio = (st) => { assert.ok(st.sesiones.length > 0); assert.ok(st.sesiones.every((s) => s.status !== 'open')); };

test('humo: recorrido completo y limpieza', async () => {
  const st = crearStripe();
  assert.equal((await humo(base(st))).length, 8);
  limpio(st);
  assert.equal(st.devueltos.length, 1); assert.equal(st.borrados.length, 2);
  assert.deepEqual(st.cuotas.map((c) => c.status), ['canceled']);
  assert.equal(process.env.IDEARK_PAGOS, undefined);
});

test('humo: sin pago manual también limpia', async () => {
  const st = crearStripe();
  assert.equal((await humo(base(st, { completar: null }))).length, 6);
  limpio(st);
});

test('humo: rechaza claves reales sin llamar a Stripe', async () => {
  const st = crearStripe();
  for (const clave of ['sk_live_x', 'rk_live_x', 'pk_test_x', '', undefined, ' sk_test_x']) await assert.rejects(humo(base(st, { clave })), /Rechazada/);
  await assert.rejects(humo(base(st, { cuenta: '' })), /Rechazada/);
  assert.equal(st.llamadas, 0);
});

test('humo: rechaza otra cuenta y respuestas en modo real', async () => {
  const st = crearStripe(); st.cuenta = 'acct_otra';
  await assert.rejects(humo(base(st)), /otra cuenta/);
  assert.equal(st.llamadas, 1);
  await assert.rejects(humo(base(st, { red: async () => Response.json({ id: ENTORNO.IDEARK_STRIPE_CUENTA, livemode: true }) })), /modo real/);
});

test('humo: limpia aunque falle a medias y no toca sesiones ajenas', async () => {
  const st = crearStripe();
  const ajena = { id: 'cs_test_ajena', status: 'open', created: Math.floor(Date.now() / 1000), client_reference_id: 'IDK-AJENA222', metadata: { negocio: 'ideark' } };
  st.sesiones.push(ajena);
  await assert.rejects(humo(base(st, { completar: () => {} })), /no se confirmó/);
  assert.equal(ajena.status, 'open');
  assert.ok(st.sesiones.filter((s) => s !== ajena).every((s) => s.status === 'expired'));
});

test('humo: modo solo enlaces con un único pago', async () => {
  const st = crearStripe(); let pagos = 0;
  assert.equal((await humo(base(st, { enlaces: true, completar: (s) => { pagos++; st.completar(s.id); } }))).length, 7);
  assert.equal(pagos, 1); assert.equal(st.devueltos.length, 1); limpio(st);
  assert.ok(st.sesiones.every((s) => s.metadata.origen === 'enlace'));
});

test('humo: el modo guiado exige confirmar la cuenta', async () => {
  const st = crearStripe();
  await assert.rejects(humo(base(st, { cuenta: (c) => confirmarCuenta(c, async () => 'no') })), /Rechazada/);
  assert.equal(st.llamadas, 1);
  await humo(base(st, { enlaces: true, cuenta: (c) => confirmarCuenta(c, async () => 'Sí') }));
});

test('humo: lee la clave del portapapeles, lo vacía y solo enseña prefijo y final', async () => {
  const prueba = async (texto, pegado = '') => {
    const r = { vacio: false, log: '' };
    try { r.clave = await pedirClave({ preguntar: async () => pegado, clip: { leer: () => texto, vaciar: () => { r.vacio = true; } }, log: (m) => { r.log += m; } }); }
    catch (e) { r.error = e.message; }
    return r;
  };
  const a = await prueba('  sk_test_secreto1234\r\n');
  assert.deepEqual(a, { vacio: true, log: 'Clave leída: sk_test_…1234', clave: 'sk_test_secreto1234' });
  assert.equal((await prueba('', ' sk_test_otra5678 ')).clave, 'sk_test_otra5678');
  for (const mala of ['sk_live_secreto1234', 'rk_live_x', '']) {
    const m = await prueba(mala);
    assert.ok(m.vacio); assert.match(m.error, /Rechazada/); assert.doesNotMatch(m.error + m.log, /secreto/);
  }
});
