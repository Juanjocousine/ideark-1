import { PLANES, activo, reservas, enPrueba, conIva, igual, json, crearEnlace, leerEnlace } from './_lib/pagos.mjs';
import { INTENTO, exigirCuenta, exigirIva, refDeIntento, abrirSesion } from './_lib/sesiones.mjs';

// /pagar: el cliente reserva un plan de precio cerrado (50 % del alta) o paga un enlace preparado por Juanjo en /cobros.
const resumen = (p) => ({ concepto: p.concepto, ahora: p.ahora, ahoraTotal: conIva(p.ahora), cuota: p.cuota, cuotaTotal: conIva(p.cuota), periodo: p.periodo, hoy: conIva(p.ahora) + conIva(p.cuota) });
function pedido(b) {
  if (b.e) return { ...leerEnlace(b.e), origen: 'enlace', volver: '/pagar#e=' + b.e };
  const plan = Object.hasOwn(PLANES, b.plan || '') ? PLANES[b.plan] : null;
  if (!plan || !reservas()) return { error: 'Ese plan necesita un presupuesto. Escríbenos y te lo pasamos en 24 horas.' };
  return { ref: typeof b.intento === 'string' && INTENTO.test(b.intento) ? refDeIntento(b.plan, b.intento) : '', concepto: 'Reserva ' + plan.nombre + ' (50 % del alta)', ahora: plan.alta / 2, cuota: 0, periodo: '', origen: 'web', volver: '/pagar?plan=' + b.plan, plan };
}

export const handler = async (event) => {
  if (event.httpMethod === 'GET') return json(200, { activo: activo() && reservas() && await exigirCuenta().then(exigirIva).then(() => true, (e) => { console.log('Error pagar:', e.message); return false; }) });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Método no permitido' });
  if (!activo()) return json(404, { error: 'El pago con tarjeta todavía no está disponible. Escríbenos y te ayudamos.' });
  if ((event.body || '').length > 5000) return json(413, { error: 'Demasiado largo' });
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch { return json(400, { error: 'Petición no válida' }); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return json(400, { error: 'Petición no válida' });
  try {
    if (b.accion === 'crear-enlace') {
      const clave = String(process.env.IDEARK_COBROS_CLAVE || '');
      if (clave.length < 20 || !igual(clave, event.headers?.['x-ideark-clave'] || '')) return json(401, { error: 'Clave incorrecta' });
      await exigirCuenta(); await exigirIva();
      const r = crearEnlace({ concepto: b.concepto, ahora: b.ahora, cuota: b.cuota, periodo: b.periodo });
      return r.error ? json(400, r) : json(200, { ...r, ...resumen(leerEnlace(r.enlace.split('#e=')[1])), prueba: enPrueba() });
    }
    const p = pedido(b);
    if (p.error) return json(400, { error: p.error });
    if (b.accion === 'ver') {
      await exigirCuenta(); await exigirIva();
      return json(200, { ...resumen(p), prueba: enPrueba(), ...(p.plan ? { plan: { nombre: p.plan.nombre, alta: p.plan.alta, mes: p.plan.mes, anio: p.plan.anio, pagina: p.plan.pagina } } : {}) });
    }
    if (b.accion === 'pagar') {
      if (b.profesional !== true || b.acepto !== true) return json(400, { error: 'Marca las dos casillas para seguir' });
      if (!p.ref) return json(400, { error: 'Recarga la página e inténtalo de nuevo.' });
      await exigirCuenta(); await exigirIva();
      const s = await abrirSesion(p);
      return s.url ? json(200, { url: s.url }) : json(409, { error: 'Este pago ya está hecho. Si crees que es un error, escríbenos.', hecho: true, estado: s.hecha });
    }
    return json(400, { error: 'Acción no válida' });
  } catch (e) {
    console.log('Error pagar:', e.message);
    return json(503, { error: 'No se ha podido abrir el pago. Inténtalo en un momento o escríbenos al 611 661 557.' });
  }
};
