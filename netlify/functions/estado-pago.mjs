import { NEGOCIO, PLANES, activo, enPrueba, conIva, json, stripe } from './_lib/pagos.mjs';
import { SESION, exigirCuenta, sesionesDe } from './_lib/sesiones.mjs';

// /pago-recibido: consulta de solo lectura. Confirma un pago únicamente si Stripe lo da por cobrado.
// Lee la sesión por su identificador; sin él (sesiones anteriores) la busca por referencia. No devuelve datos del cliente.
const REF = /^IDK-[A-Z0-9]{8}$/;
const VENTANA = 3 * 86400;   // una sesión de Checkout dura como mucho 24 h

export function estadoDe(s, ref, prueba = enPrueba()) {
  const m = s.metadata || {};
  if (s.client_reference_id !== ref || m.referencia !== ref || m.negocio !== NEGOCIO) return null;
  if (s.livemode !== !prueba || s.currency !== 'eur') return null;
  if (m.origen === 'web') {
    const plan = Object.values(PLANES).find((p) => m.concepto === 'Reserva ' + p.nombre + ' (50 % del alta)');
    if (!plan || s.mode !== 'payment' || Math.abs(s.amount_total - conIva(plan.alta / 2)) > 1) return null;
  } else if (m.origen !== 'enlace') return null;
  if (s.status === 'complete' && s.payment_status === 'paid' && s.amount_total > 0) return 'pagado';
  if (s.status === 'complete') return 'pendiente';
  return s.status === 'open' ? 'abierto' : 'caducado';
}

export const handler = async (event) => {
  if (event.httpMethod !== 'GET') return json(405, { error: 'Método no permitido' });
  if (!activo()) return json(404, { estado: 'apagado' });
  let ref = String(event.queryStringParameters?.ref || '');
  const id = String(event.queryStringParameters?.sesion || '');
  if (id ? !SESION.test(id) || (ref && !REF.test(ref)) : !REF.test(ref)) return json(400, { estado: 'desconocido' });
  try {
    await exigirCuenta();
    let lista;
    if (id) {
      const s = await stripe('checkout/sessions/' + id).catch((e) => { if (e.status === 404) return null; throw e; });
      lista = s ? [s] : [];
      ref ||= String(s?.client_reference_id || '');
    } else lista = await sesionesDe(ref, VENTANA / 86400);
    const suyas = lista.map((s) => ({ e: estadoDe(s, ref), s })).filter((x) => x.e);
    const mejor = ['pagado', 'pendiente', 'abierto', 'caducado'].map((e) => suyas.find((x) => x.e === e)).find(Boolean);
    if (!mejor) return json(200, { estado: 'desconocido', prueba: enPrueba() });
    const { e, s } = mejor;
    return json(200, { estado: e, prueba: enPrueba(), ref, ...(e === 'pagado' ? { concepto: s.metadata.concepto, total: s.amount_total, origen: s.metadata.origen, cuota: s.mode === 'subscription' } : {}) });
  } catch (err) {
    console.log('Error estado-pago:', err.message);
    return json(503, { estado: 'error' });
  }
};
