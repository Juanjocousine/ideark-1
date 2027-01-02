// Protecciones del cobro: cuenta de Stripe esperada y una sola sesión de pago viva por referencia.
import crypto from 'node:crypto';
import { NEGOCIO, enPrueba, stripe, crearSesion, yaPagado } from './pagos.mjs';

export const SESION = /^cs_(test|live)_[A-Za-z0-9]{1,200}$/;
export const INTENTO = /^[a-f0-9]{32}$/;
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// La clave tiene que ser de la cuenta de Ideark (IDEARK_STRIPE_CUENTA). Si no, o si no se puede comprobar, no se cobra.
let comprobada = null;
export async function exigirCuenta() {
  const esperada = process.env.IDEARK_STRIPE_CUENTA || '';
  const huella = crypto.createHash('sha256').update(esperada + '|' + process.env.STRIPE_SECRET_KEY).digest('hex');
  if (comprobada?.huella === huella && Date.now() - comprobada.t < 600000) return;
  comprobada = null;
  if (!esperada) throw new Error('Falta IDEARK_STRIPE_CUENTA');
  const c = await stripe('account');
  if (c.id !== esperada) throw new Error('La clave de Stripe no es de la cuenta de Ideark');
  if (!enPrueba() && c.charges_enabled !== true) throw new Error('Stripe no tiene habilitados los cobros en esta cuenta');
  comprobada = { huella, t: Date.now() };
}

// El importe mostrado suma un 21 %. Si el tipo configurado en Stripe es otro, se cobraría algo distinto.
let ivaOk = null;
export async function exigirIva() {
  const id = process.env.STRIPE_IVA_ID;
  if (!id) return;
  const huella = id + '|' + comprobada?.huella;
  if (ivaOk?.huella === huella && Date.now() - ivaOk.t < 600000) return;
  const t = await stripe('tax_rates/' + encodeURIComponent(id));
  if (t.active !== true || t.inclusive !== false || t.percentage !== 21) throw new Error('STRIPE_IVA_ID debe ser un tipo activo del 21 % no incluido');
  ivaOk = { huella, t: Date.now() };
}

// El mismo intento del navegador da siempre la misma referencia.
export function refDeIntento(plan, intento) {
  const h = crypto.createHmac('sha256', process.env.IDEARK_PAGOS_SECRETO).update('intento:' + plan + ':' + intento).digest();
  return 'IDK-' + Array.from(h.subarray(0, 8), (b) => ALFABETO[b % ALFABETO.length]).join('');
}

export const rutaEstado = (s) => '/pago-recibido?ref=' + s.client_reference_id + '&sesion=' + s.id;

// Sesiones de esa referencia, de la más nueva a la más antigua. La lista de Stripe es inmediata; la búsqueda tarda.
export async function sesionesDe(ref, dias) {
  const desde = Math.floor(Date.now() / 1000) - dias * 86400, suyas = [];
  for (let vuelta = 0, tras = ''; ; vuelta++) {
    if (vuelta >= 20) throw new Error('Demasiadas sesiones de pago');
    const r = await stripe('checkout/sessions?limit=100&created[gte]=' + desde + (tras ? '&starting_after=' + encodeURIComponent(tras) : ''));
    suyas.push(...r.data.filter((s) => s.client_reference_id === ref && s.metadata?.negocio === NEGOCIO));
    if (!r.has_more) return suyas;
    tras = r.data[r.data.length - 1].id;
  }
}

const ROTACIONES = 10;
const buscar = (p) => sesionesDe(p.ref, p.origen === 'enlace' ? 32 : 8);
function viva(suyas) {
  const hecha = suyas.find((s) => s.status === 'complete');
  if (hecha) return { hecha: rutaEstado(hecha) };
  const abierta = suyas.find((s) => s.status === 'open' && s.url);
  return abierta ? { url: abierta.url } : null;
}
async function crear(p, clave) {
  try { return await crearSesion(p, clave); }
  catch (e) {
    if (e.status !== 409) throw e;
    await new Promise((r) => setTimeout(r, 800));
    return crearSesion(p, clave);
  }
}

// → { url } o { hecha: ruta | '' }
export async function abrirSesion(p) {
  const suyas = await buscar(p);
  const hecha = suyas.find((s) => s.status === 'complete');
  if (hecha) return { hecha: rutaEstado(hecha) };
  if (p.origen === 'enlace' && await yaPagado(p.ref)) return { hecha: '' };
  const ya = viva(suyas);
  if (ya) return ya;
  // La clave depende de la última sesión cerrada: dos peticiones a la vez obtienen la misma, sea la hora que sea.
  const clave = 'ideark-' + p.ref + '-' + (suyas[0]?.id || 'inicio');
  let s;
  for (let n = 0; ; n++) {
    try { s = await crear(p, n ? clave + '-r' + n : clave); break; }
    catch (e) {
      // Stripe repite durante 24 h un error interno guardado bajo la misma clave. Un error nuevo, un corte
      // o un 409 no rotan: el siguiente intento usa la misma clave y recoge la sesión si llegó a crearse.
      if (!(e.status >= 500 && e.repetido) || n >= ROTACIONES) throw e;
      const creada = viva(await buscar(p));
      if (creada) return creada;
    }
  }
  // Una respuesta repetida de Stripe puede traer la sesión como estaba al crearla.
  if (s.id) s = await stripe('checkout/sessions/' + encodeURIComponent(s.id));
  if (s.status === 'complete') return { hecha: rutaEstado(s) };
  if (!s.url) throw new Error('Sesión de pago sin dirección');
  return { url: s.url };
}
