// Prueba de humo del cobro contra el sandbox de Stripe de Ideark. Ejecuta en local las funciones reales.
//   node scripts/candidata/humo-stripe.mjs --simulado
//   STRIPE_SECRET_KEY=sk_test_… IDEARK_STRIPE_CUENTA=acct_… node scripts/candidata/humo-stripe.mjs [--pagar] [--enlaces]
//   node scripts/candidata/humo-stripe.mjs --guiada   (pide la clave, confirma la cuenta y prueba un enlace de pago único)
// Rechaza claves que no sean de prueba y cuentas distintas antes de crear nada. Al acabar limpia lo creado.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { Writable } from 'node:stream';
import readline from 'node:readline/promises';
import { handler as pagar } from '../../netlify/functions/pagar.mjs';
import { handler as estado } from '../../netlify/functions/estado-pago.mjs';
import { refDeIntento, sesionesDe } from '../../netlify/functions/_lib/sesiones.mjs';

const API = 'https://api.stripe.com/v1/';
const VARS = ['IDEARK_PAGOS', 'STRIPE_SECRET_KEY', 'IDEARK_STRIPE_CUENTA', 'IDEARK_PAGOS_SECRETO', 'IDEARK_COBROS_CLAVE', 'IDEARK_BASE', 'STRIPE_IVA_ID'];
const esPrueba = (k) => /^(sk|rk)_test_[A-Za-z0-9_]+$/.test(k || '');
const hayLive = (x) => x && typeof x === 'object' && (x.livemode === true || Object.values(x).some(hayLive));

export async function humo({ clave, cuenta, red = globalThis.fetch, completar = null, log = console.log, espera = 2000, intentos = 150, enlaces = false }) {
  if (!esPrueba(clave)) throw new Error('Rechazada: solo se admiten claves de prueba (sk_test_ o rk_test_)');
  if (typeof cuenta !== 'function' && !/^acct_[A-Za-z0-9]+$/.test(cuenta || '')) throw new Error('Rechazada: falta IDEARK_STRIPE_CUENTA (acct_…)');

  // Toda llamada pasa por aquí: solo Stripe, solo esta clave y ninguna respuesta en modo real.
  const guardia = async (url, o = {}) => {
    if (!String(url).startsWith(API) || o.headers?.Authorization !== 'Bearer ' + clave) throw new Error('Llamada bloqueada por la prueba de humo');
    const r = await red(url, o);
    const j = await r.clone().json().catch(() => ({}));
    if (hayLive(j)) throw new Error('Stripe respondió con datos en modo real');
    return r;
  };
  const api = async (ruta, method = 'GET', datos) => {
    const r = await guardia(API + ruta, { method, headers: { Authorization: 'Bearer ' + clave, ...(datos ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined, signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    if (!r.ok) throw new Error(`Stripe ${r.status} en ${method} ${ruta.split('?')[0]}: ${j.error?.message || ''}`);
    return j;
  };
  const c = await api('account');
  if (typeof cuenta === 'function') cuenta = await cuenta(c);   // modo guiado: la persona confirma la cuenta
  if (!cuenta || c.id !== cuenta) throw new Error('Rechazada: la clave pertenece a otra cuenta de Stripe');

  const antes = Object.fromEntries(VARS.map((k) => [k, process.env[k]])), fetchAntes = globalThis.fetch;
  const azar = () => crypto.randomBytes(24).toString('hex');
  const cobros = azar();
  delete process.env.IDEARK_BASE; delete process.env.STRIPE_IVA_ID;
  Object.assign(process.env, { IDEARK_PAGOS: enlaces ? 'enlaces' : '1', STRIPE_SECRET_KEY: clave, IDEARK_STRIPE_CUENTA: cuenta, IDEARK_PAGOS_SECRETO: azar(), IDEARK_COBROS_CLAVE: cobros });
  globalThis.fetch = guardia;

  const refs = new Set(), pasos = [], restos = [];
  const ok = (m) => { pasos.push(m); log('  ✓ ' + m); };
  const post = async (d, headers = {}) => { const r = await pagar({ httpMethod: 'POST', headers, body: JSON.stringify(d) }); return { s: r.statusCode, ...JSON.parse(r.body) }; };
  const ver = async (q) => JSON.parse((await estado({ httpMethod: 'GET', queryStringParameters: q })).body);
  const SI = { accion: 'pagar', profesional: true, acepto: true };
  const reserva = (plan) => { const intento = crypto.randomBytes(16).toString('hex'), ref = refDeIntento(plan, intento); refs.add(ref); return { ref, d: { ...SI, plan, intento } }; };
  const enlace = async (x = {}) => {
    const r = await post({ accion: 'crear-enlace', concepto: 'Prueba de humo', ahora: 9950, cuota: 3900, periodo: 'mes', ...x }, { 'x-ideark-clave': cobros });
    assert.equal(r.s, 200, r.error); refs.add(r.referencia);
    const e = r.enlace.split('#e=')[1];
    return { ref: r.referencia, e, d: { ...SI, e } };
  };
  const abrir = async ({ ref, d }) => {
    const [a, b] = await Promise.all([post(d), post(d)]);
    const buena = a.s === 200 ? a : b;
    assert.equal(buena.s, 200, buena.error);
    if (a.s === 200 && b.s === 200) assert.equal(a.url, b.url);
    assert.equal((await post(d)).url, buena.url);
    const suyas = await sesionesDe(ref, 1);
    assert.equal(suyas.length, 1, 'más de una sesión para la misma referencia');
    const s = suyas[0];
    assert.equal(s.livemode, false); assert.equal(s.currency, 'eur'); assert.equal(s.metadata.negocio, 'ideark');
    assert.match(s.id, /^cs_test_/);
    assert.equal(new URL(s.success_url).pathname, '/pago-recibido');
    assert.equal(new URL(s.success_url).searchParams.get('ref'), ref);
    assert.match(new URL(s.success_url).searchParams.get('sesion') || '', /^(\{CHECKOUT_SESSION_ID\}|cs_test_)/);
    assert.equal(new URL(s.cancel_url).searchParams.get('cancelado'), '1');
    assert.equal((await ver({ ref, sesion: s.id })).estado, 'abierto');
    return s;
  };
  const cobrar = async (s, d) => {
    await completar(s);
    let r;
    for (let i = 0; i < intentos; i++) { r = await ver({ ref: s.client_reference_id, sesion: s.id }); if (r.estado === 'pagado') break; await new Promise((f) => setTimeout(f, espera)); }
    assert.equal(r.estado, 'pagado', 'el pago no se confirmó a tiempo');
    assert.equal(r.total, s.amount_total);
    assert.equal((await post(d)).s, 409);
    return r;
  };

  let fallo = null;
  try {
    ok('clave de prueba y cuenta esperada');
    assert.equal(JSON.parse((await pagar({ httpMethod: 'GET' })).body).activo, !enlaces);
    const unico = { ahora: 9950, cuota: 0, periodo: '' };
    if (enlaces) assert.equal((await post(reserva('start').d)).s, 400);
    const r1 = enlaces ? await enlace(unico) : reserva('start'), s1 = await abrir(r1);
    assert.deepEqual([s1.mode, s1.amount_total], ['payment', 12040]);
    if (!enlaces) assert.equal(new URL(s1.cancel_url).searchParams.get('plan'), 'start');
    ok((enlaces ? 'enlace de pago único, sin reserva directa' : 'reserva Start') + ': 120,40 €, una sola sesión en reintentos simultáneos');
    assert.equal((await ver({ ref: r1.ref })).estado, 'abierto');
    assert.equal((await ver({ sesion: s1.id })).ref, r1.ref);
    ok('cancelación y retorno: una sesión sin pagar no se confirma');
    await api(`checkout/sessions/${s1.id}/expire`, 'POST');
    assert.equal((await ver({ ref: r1.ref, sesion: s1.id })).estado, 'caducado');
    const otra = await post(r1.d); assert.equal(otra.s, 200, otra.error); assert.notEqual(otra.url, s1.url);
    ok('una sesión caducada se puede reabrir');
    const l1 = await enlace(), s2 = await abrir(l1);
    assert.deepEqual([s2.mode, s2.amount_total], ['subscription', 16759]);
    assert.equal(new URL(s2.cancel_url).hash, '#e=' + l1.e);
    assert.equal((await ver({ ref: r1.ref, sesion: s2.id })).estado, 'desconocido');
    ok('enlace con cuota: 167,59 €, suscripción y una sola sesión');
    if (completar && enlaces) {
      const r2 = await enlace(unico); await cobrar(await abrir(r2), r2.d);
      ok('enlace pagado: confirmado y no se cobra otra vez');
    } else if (completar) {
      const r2 = reserva('business'), s3 = await abrir(r2);
      assert.equal(s3.amount_total, 30190);
      await cobrar(s3, r2.d); ok('reserva pagada: confirmada y no se cobra otra vez');
      assert.equal((await cobrar(s2, l1.d)).cuota, true); ok('cuota pagada: confirmada y no se cobra otra vez');
    } else log('  – pago completado omitido (usa --pagar)');
  } catch (e) { fallo = e; }
  finally {
    for (const ref of refs) {
      try {
        for (const s of await sesionesDe(ref, 1)) {
          try {
            if (s.status === 'open') await api(`checkout/sessions/${s.id}/expire`, 'POST');
            if (s.status === 'complete') {
              if (s.subscription) await api('subscriptions/' + s.subscription, 'DELETE');
              if (s.payment_intent && s.payment_status === 'paid') await api('refunds', 'POST', { payment_intent: s.payment_intent });
              if (s.customer) await api('customers/' + s.customer, 'DELETE');
            }
          } catch (e) { restos.push(`${s.id}: ${e.message}`); }
        }
      } catch (e) { restos.push(`${ref}: ${e.message}`); }
    }
    globalThis.fetch = fetchAntes;
    for (const k of VARS) if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k];
  }
  if (restos.length) log('  ✗ sin limpiar: ' + restos.join('; ')); else ok('limpieza terminada');
  if (fallo) throw fallo;
  if (restos.length) throw new Error('Quedaron restos en Stripe');
  return pasos;
}

// Portapapeles de Windows. La clave viaja por la salida del proceso, nunca como argumento.
const ps = (orden) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-Command', orden], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 15000 });
const portapapeles = {
  leer: () => ps('Get-Clipboard -Raw'),
  vaciar: () => { try { ps('Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Clipboard]::Clear()'); } catch { ps("Set-Clipboard -Value ' '"); } },
};
export const resumenClave = (k) => k.match(/^[sr]k_test_/)[0] + '…' + k.slice(-4);

// En Windows se copia la clave y se pulsa Intro. También vale pegarla; no se muestra.
export async function pedirClave({ preguntar, clip = process.platform === 'win32' ? portapapeles : null, log = console.log }) {
  let v = (await preguntar(clip ? 'Copia la clave secreta de prueba (sk_test_…) y pulsa Intro: ' : 'Pega la clave secreta de prueba (sk_test_…) y pulsa Intro. No se verá: ')).trim();
  if (clip) {
    try { if (!v) v = String(clip.leer() || '').trim(); }
    catch { throw new Error('No se pudo leer el portapapeles'); }
    finally { try { clip.vaciar(); } catch { log('Aviso: no se pudo vaciar el portapapeles. Copia otro texto para borrarlo.'); } }
  }
  if (!esPrueba(v)) throw new Error('Rechazada: solo se admiten claves de prueba (sk_test_ o rk_test_). Copia solo la clave y vuelve a abrir la prueba.');
  log('Clave leída: ' + resumenClave(v));
  return v;
}

// Lee una línea sin mostrarla. readline recoge también el pegado con Ctrl+V en Windows.
async function pedirOculto(texto) {
  if (!process.stdin.isTTY) throw new Error('Abre este script en una terminal');
  process.stdout.write(texto);
  const mudo = new Writable({ write(_c, _e, cb) { cb(); } });
  const rl = readline.createInterface({ input: process.stdin, output: mudo, terminal: true });
  try {
    return await new Promise((ok, mal) => { rl.once('line', ok); rl.once('SIGINT', () => mal(new Error('Cancelado'))); rl.once('close', () => mal(new Error('Cancelado'))); });
  } finally { rl.close(); process.stdout.write('\n'); }
}
export async function confirmarCuenta(c, preguntar) {
  const nombre = c.settings?.dashboard?.display_name || c.business_profile?.name || '(sin nombre)';
  const r = await preguntar(`Esta clave es de la cuenta «${nombre}» (${c.id}). ¿Es la de Ideark? Escribe si: `);
  return /^s[ií]$/i.test(r.trim()) ? c.id : '';
}
const preguntar = async (t) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); try { return await rl.question(t); } finally { rl.close(); } };
function abrirNavegador(url) {
  if (!/^https:\/\/checkout\.stripe\.com\//.test(url)) return;
  const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
const manual = (s) => {
  console.log(`  → Se abre Stripe. Paga en 5 minutos con la tarjeta de prueba 4242 4242 4242 4242, fecha futura y datos ficticios.\n    Después ideark.es dirá que no puede comprobar el pago: es normal, vuelve aquí.\n    Si no se abre: ${s.url}`);
  abrirNavegador(s.url);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (a) => process.argv.includes(a);
  try {
    if (arg('--simulado')) {
      const { crearStripe, ENTORNO } = await import('./stripe-simulado.mjs');
      const st = crearStripe();
      console.log('Prueba de humo con Stripe SIMULADO');
      await humo({ clave: ENTORNO.STRIPE_SECRET_KEY, cuenta: ENTORNO.IDEARK_STRIPE_CUENTA, red: st.fetch, completar: (s) => st.completar(s.id), enlaces: arg('--enlaces') });
    } else if (arg('--guiada')) {
      console.log('Prueba guiada con el sandbox de Stripe. No se cobra dinero real.');
      const clave = await pedirClave({ preguntar: pedirOculto });
      await humo({ clave, enlaces: true, completar: manual, cuenta: (c) => confirmarCuenta(c, preguntar) });
    } else {
      console.log('Prueba de humo con el sandbox de Stripe');
      await humo({ clave: process.env.STRIPE_SECRET_KEY, cuenta: process.env.IDEARK_STRIPE_CUENTA, enlaces: arg('--enlaces'), completar: arg('--pagar') ? manual : null });
    }
    console.log('Correcto');
  } catch (e) { console.error('FALLO: ' + e.message); process.exitCode = 1; }
}
