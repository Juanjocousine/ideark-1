import { NEGOCIO, PLANES, activo, enPrueba, conIva, json, stripe } from './_lib/pagos.mjs';

// /pago-recibido: consulta de solo lectura. Confirma un pago únicamente si Stripe lo da por cobrado.
// Reutiliza la librería de pagos sin cambiarla. No devuelve datos del cliente.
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
  const ref = String(event.queryStringParameters?.ref || '');
  if (!REF.test(ref)) return json(400, { estado: 'desconocido' });
  try {
    const desde = Math.floor(Date.now() / 1000) - VENTANA, suyas = [];
    for (let vuelta = 0, tras = ''; vuelta < 5; vuelta++) {
      const r = await stripe('checkout/sessions?limit=100&created[gte]=' + desde + (tras ? '&starting_after=' + encodeURIComponent(tras) : ''));
      for (const s of r.data) { const e = estadoDe(s, ref); if (e) suyas.push({ e, s }); }
      if (!r.has_more || !r.data.length) break;
      tras = r.data[r.data.length - 1].id;
    }
    const mejor = ['pagado', 'pendiente', 'abierto', 'caducado'].map((e) => suyas.find((x) => x.e === e)).find(Boolean);
    if (!mejor) return json(200, { estado: 'desconocido', prueba: enPrueba() });
    const { e, s } = mejor;
    return json(200, { estado: e, prueba: enPrueba(), ...(e === 'pagado' ? { concepto: s.metadata.concepto, total: s.amount_total, origen: s.metadata.origen, cuota: s.mode === 'subscription' } : {}) });
  } catch (err) {
    console.log('Error estado-pago:', err.message);
    return json(503, { estado: 'error' });
  }
};
