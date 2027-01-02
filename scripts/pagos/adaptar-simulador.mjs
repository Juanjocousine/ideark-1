// Completa el Stripe fingido de pagos.test.mjs con lo que exige el cobro: cuenta, lista de sesiones e intento.
export function adaptar(pagar) {
  return async (ev) => {
    let b; try { b = JSON.parse(ev.body); } catch { return pagar(ev); }
    return pagar(b && typeof b === 'object' && !Array.isArray(b) ? { ...ev, body: JSON.stringify({ intento: 'a'.repeat(32), ...b }) } : ev);
  };
}
export function preparar() {
  process.env.IDEARK_STRIPE_CUENTA = 'acct_prueba';
  const base = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    const ruta = new URL(url).pathname;
    if (ruta === '/v1/account') return Response.json({ id: 'acct_prueba', charges_enabled: true });
    if (ruta.startsWith('/v1/tax_rates/')) return Response.json({ active: true, inclusive: false, percentage: 21 });
    if (ruta === '/v1/checkout/sessions' && o.method !== 'POST') return Response.json({ data: [], has_more: false });
    return base(url, o);
  };
}
