// Pagos con tarjeta de Ideark por Stripe, sin librerías. Los precios salen siempre de aquí, nunca del navegador.
// Apagado hasta poner en Netlify IDEARK_PAGOS=1, STRIPE_SECRET_KEY, IDEARK_STRIPE_CUENTA (acct_…) e IDEARK_PAGOS_SECRETO (32 caracteres o más).
// Ideark usa su propia cuenta de Stripe. Aun así, todo lleva metadata negocio=ideark para distinguirlo de Multiservicios.
import crypto from 'node:crypto';

// Con clave de prueba se puede volver a la web de pruebas (IDEARK_BASE); con la real, siempre a ideark.es
const base = (env = process.env) => enPrueba(env) && /^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(env.IDEARK_BASE || '') ? env.IDEARK_BASE : 'https://ideark.es';
export const NEGOCIO = 'ideark';
export const IVA = 0.21;
// Tarifas publicadas en /plan-web, /plan-pro y /plan-premium, en céntimos y sin IVA. Premium es «desde»: va con presupuesto.
export const PLANES = {
  start: { nombre: 'IDEARK Start', alta: 19900, mes: 3900, anio: 39000, pagina: '/plan-web' },
  business: { nombre: 'IDEARK Business', alta: 49900, mes: 6900, anio: 69000, pagina: '/plan-pro' },
};
const DIAS_ENLACE = 30, API = 'https://api.stripe.com/v1/', VERSION = '2026-05-27.dahlia';
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // el mismo que scripts/alta/cobros.mjs: sin letras que se confundan

// IDEARK_PAGOS=1 abre reservas y enlaces; IDEARK_PAGOS=enlaces, solo los enlaces creados en /cobros.
export const reservas = (env = process.env) => env.IDEARK_PAGOS === '1';
export const activo = (env = process.env) => (reservas(env) || env.IDEARK_PAGOS === 'enlaces') && /^[sr]k_(test|live)_/.test(env.STRIPE_SECRET_KEY || '') && /^acct_[A-Za-z0-9]+$/.test(env.IDEARK_STRIPE_CUENTA || '') && String(env.IDEARK_PAGOS_SECRETO || '').length >= 32;
export const enPrueba = (env = process.env) => /^[sr]k_test_/.test(env.STRIPE_SECRET_KEY || '');
export const conIva = (c) => c + Math.round(c * IVA);
export const referencia = () => 'IDK-' + Array.from(crypto.randomBytes(8), (b) => ALFABETO[b % ALFABETO.length]).join('');
export const igual = (a, b) => { const h = (s) => crypto.createHash('sha256').update(String(s)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
export const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, body: JSON.stringify(obj) });

// ---- Enlaces de pago: los datos van firmados dentro del propio enlace, así no hace falta base de datos ----
const firma = (datos) => crypto.createHmac('sha256', process.env.IDEARK_PAGOS_SECRETO).update('enlace:' + datos).digest('base64url');
export function crearEnlace({ concepto, ahora, cuota, periodo }) {
  const c = String(concepto || '').replace(/\s+/g, ' ').trim();
  const entero = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  if (c.length < 3 || c.length > 120) return { error: 'Escribe el concepto (de 3 a 120 letras)' };
  if (!entero(ahora, 3000000) || !entero(cuota, 200000)) return { error: 'Importe no válido' };
  if (!ahora && !cuota) return { error: 'Pon un importe o una cuota' };
  if ((ahora && ahora < 100) || (cuota && cuota < 100)) return { error: 'El mínimo es 1 €' };
  if (cuota && !['mes', 'anio'].includes(periodo)) return { error: 'Elige si la cuota es al mes o al año' };
  const r = referencia(), e = Math.floor(Date.now() / 1000) + DIAS_ENLACE * 86400;
  const datos = Buffer.from(JSON.stringify({ r, c, a: ahora, m: cuota, p: cuota ? periodo : '', e })).toString('base64url');
  return { enlace: base() + '/pagar#e=' + datos + '.' + firma(datos), referencia: r };
}
// → { ref, concepto, ahora, cuota, periodo } o { error }
export function leerEnlace(t) {
  const [datos, f, resto] = String(t || '').split('.');
  if (!datos || !f || resto !== undefined || t.length > 1500 || !igual(f, firma(datos))) return { error: 'Este enlace de pago no es válido. Pídenos otro.' };
  const d = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
  if (d.e * 1000 < Date.now()) return { error: 'Este enlace de pago ha caducado. Pídenos otro.' };
  return { ref: d.r, concepto: d.c, ahora: d.a, cuota: d.m, periodo: d.p };
}

// ---- Stripe ----
function form(obj, prefijo = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const clave = prefijo ? prefijo + '[' + k + ']' : k;
    if (typeof v === 'object') form(v, clave, out); else out.push(encodeURIComponent(clave) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
}
export async function stripe(ruta, datos, idempotencia) {
  const res = await fetch(API + ruta, {
    method: datos ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY, 'Stripe-Version': VERSION, ...(datos ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(idempotencia ? { 'Idempotency-Key': idempotencia } : {}) },
    body: datos ? form(datos) : undefined, signal: AbortSignal.timeout(9000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error('Stripe ' + res.status + ': ' + (j.error?.message || '').slice(0, 200)), { status: res.status, repetido: res.headers.get('idempotent-replayed') === 'true' });
  return j;
}

// ¿Este enlace ya se pagó? Evita que el mismo cliente pague dos veces o se quede con dos cuotas
export async function yaPagado(ref) {
  const q = encodeURIComponent("metadata['referencia']:'" + ref + "'");
  const [pagos, cuotas] = await Promise.all([stripe('payment_intents/search?limit=10&query=' + q), stripe('subscriptions/search?limit=10&query=' + q)]);
  return pagos.data.some((p) => ['succeeded', 'processing'].includes(p.status)) || cuotas.data.some((s) => !['incomplete', 'incomplete_expired'].includes(s.status));
}

function linea(nombre, cent, periodo) {
  const iva = process.env.STRIPE_IVA_ID;   // con él, Stripe desglosa el IVA en la factura
  return { quantity: 1, ...(iva ? { tax_rates: [iva] } : {}), price_data: { currency: 'eur', unit_amount: iva ? cent : conIva(cent), ...(iva ? { tax_behavior: 'exclusive' } : {}),
    ...(periodo ? { recurring: { interval: periodo === 'anio' ? 'year' : 'month' } } : {}), product_data: { name: nombre + (iva ? '' : ' (IVA incluido)') } } };
}

function cancelada(volver) {
  const [ruta, ancla] = volver.split('#');
  return ruta + (ruta.includes('?') ? '&' : '?') + 'cancelado=1&sesion={CHECKOUT_SESSION_ID}' + (ancla ? '#' + ancla : '');
}

// p = { ref, concepto, ahora, cuota, periodo, origen, volver }
export async function crearSesion(p, clave) {
  const hora = Math.floor(Date.now() / 3600000);
  const metadata = { negocio: NEGOCIO, referencia: p.ref, origen: p.origen, concepto: p.concepto, acepto: clave ? 'si' : new Date(hora * 3600000).toISOString() };   // con clave propia el envío no depende de la hora; la fecha es la de la sesión
  const lineas = [];
  if (p.ahora) lineas.push(linea(p.concepto, p.ahora));
  if (p.cuota) lineas.push(linea('Mantenimiento ' + (p.periodo === 'anio' ? 'anual' : 'mensual') + ' · ' + p.concepto, p.cuota, p.periodo));
  const descripcion = 'Ideark · ' + p.concepto + ' · ' + p.ref;
  return stripe('checkout/sessions', {
    mode: p.cuota ? 'subscription' : 'payment', line_items: lineas, client_reference_id: p.ref, metadata, locale: 'es',
    // El cliente ve Ideark en la página de pago aunque la cuenta tenga otro nombre
    branding_settings: { display_name: 'Ideark', icon: { type: 'url', url: 'https://ideark.es/android-chrome-512x512.png' }, background_color: '#0b1120', button_color: '#00e5ff' },
    ...(p.cuota ? { subscription_data: { metadata, description: descripcion.slice(0, 500) } }
      : { customer_creation: 'always', payment_intent_data: { description: descripcion, metadata }, invoice_creation: { enabled: true, invoice_data: { description: descripcion, metadata } } }),
    billing_address_collection: 'required', phone_number_collection: { enabled: true }, tax_id_collection: { enabled: true, required: 'if_supported' },
    success_url: base() + '/pago-recibido?ref=' + p.ref + '&sesion={CHECKOUT_SESSION_ID}', cancel_url: base() + cancelada(p.volver),
  }, clave || 'ideark-' + p.ref + '-' + hora);   // dos pulsaciones seguidas abren la misma página de pago: por eso todo lo enviado debe ser idéntico
}
