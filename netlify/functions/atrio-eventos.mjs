import crypto from 'node:crypto';
import { NEGOCIO, IVA, igual, json, stripe } from './_lib/pagos.mjs';

// Cobros de Ideark para Atrio. Solo lectura: se leen de las facturas pagadas en Stripe y solo las que llevan negocio=ideark.
// Mismo contrato y misma firma que la función de Multiservicios. No sale ningún dato del cliente. Apagado sin ATRIO_EVENTOS_CLAVE.
export const firmar = (clave, desde, fecha) => crypto.createHmac('sha256', clave).update(['GET', 'atrio-eventos', desde, fecha].join('\n')).digest('hex');
const MARGEN = 45 * 86400;   // una cuota puede cobrarse días después de emitirse, tras varios intentos

const datosDe = (f) => (f.metadata?.negocio ? f.metadata : f.parent?.subscription_details?.metadata || f.subscription_details?.metadata || {});
export function evento(f) {
  const m = datosDe(f), total = f.amount_paid;
  const sinIva = Number.isSafeInteger(f.total_excluding_tax) && f.total_excluding_tax < f.total ? f.total_excluding_tax : Math.round(total / (1 + IVA));
  const cuota = f.billing_reason === 'subscription_cycle';
  return { id: 'id:' + f.id, negocio: NEGOCIO, tipo: cuota ? 'cuota.cobrada' : 'servicio.cobrado', fecha: new Date(f.status_transitions.paid_at * 1000).toISOString(), referencia: m.referencia,
    oficio: m.origen === 'web' ? 'Reserva desde la web' : 'Enlace de pago', lugar: '', entorno: f.livemode ? 'real' : 'prueba', importe: { clase: 'cobrado', netoCent: sinIva, totalCent: total } };
}
// Devolución: se busca a qué factura pertenece, para saber de qué servicio es. El importe va en positivo; Atrio lo resta
export function eventoDevolucion(r, f) {
  const c = evento(f), total = r.amount;
  return { ...c, id: 'id:' + r.id, tipo: 'devolucion.hecha', fecha: new Date(r.created * 1000).toISOString(), importe: { clase: 'devuelto', netoCent: Math.round(total * c.importe.netoCent / c.importe.totalCent), totalCent: total } };
}
// Lee todas las páginas de una lista de Stripe
async function lista(ruta) {
  const filas = [];
  for (let tras = ''; ;) {
    const r = await stripe(ruta + (tras ? '&starting_after=' + tras : ''));
    filas.push(...r.data);
    if (!r.has_more) return filas;
    if (filas.length >= 3000) throw new Error('Demasiados datos en Stripe');
    tras = r.data[r.data.length - 1].id;
  }
}
const deIdeark = (f) => datosDe(f).negocio === NEGOCIO && datosDe(f).referencia && f.amount_paid > 0 && f.status_transitions?.paid_at;
// Atrio cuenta en euros. Si aparece otra moneda se para todo y se avisa, en vez de sumarla como si fueran euros
const enEuros = (x) => { if (x.currency !== 'eur') throw new Error('Moneda distinta del euro en ' + x.id); return true; };
async function devoluciones(seg) {
  const hechas = (await lista('refunds?limit=100&created[gte]=' + seg)).filter((r) => r.status === 'succeeded' && r.payment_intent && r.amount > 0), eventos = [];
  for (const r of hechas) {
    const p = await stripe('invoice_payments?limit=1&payment[type]=payment_intent&payment[payment_intent]=' + encodeURIComponent(r.payment_intent) + '&expand[]=data.invoice');
    const f = p.data[0]?.invoice;
    if (f && typeof f === 'object' && deIdeark(f) && enEuros(f) && enEuros(r)) eventos.push(eventoDevolucion(r, f));
    else console.log('Devolución que no es de un cobro de la web de Ideark:', r.id);
  }
  return eventos;
}

export const handler = async (event) => {
  const clave = String(process.env.ATRIO_EVENTOS_CLAVE || '').trim();
  if (clave.length < 32 || !process.env.STRIPE_SECRET_KEY) return json(404, { error: 'No encontrado' });
  if (event.httpMethod !== 'GET') return json(405, { error: 'Método no permitido' });
  const h = event.headers || {}, desde = String(event.queryStringParameters?.desde || ''), fecha = String(h['x-atrio-fecha'] || '');
  if (!/^\d{13}$/.test(fecha) || Math.abs(Date.now() - Number(fecha)) > 300000 || !igual(firmar(clave, desde, fecha), h['x-atrio-firma'] || '')) return json(401, { error: 'Firma no válida' });
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(desde) || isNaN(Date.parse(desde))) return json(400, { error: 'Fecha no válida' });
  try {
    const seg = Math.floor(Date.parse(desde) / 1000);
    const [facturas, devueltas] = await Promise.all([lista('invoices?status=paid&limit=100&created[gte]=' + (seg - MARGEN)), devoluciones(seg)]);
    const eventos = [...facturas.filter((f) => deIdeark(f) && enEuros(f)).map(evento), ...devueltas].filter((e) => e.fecha >= desde).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    return json(200, { ok: true, contrato: 'ideark.actividad.v1', eventos, mas: false, siguiente: eventos.length ? eventos[eventos.length - 1].fecha : desde });
  } catch (e) { console.log('Error atrio-eventos:', e.message); return json(500, { error: 'Error interno' }); }
};
