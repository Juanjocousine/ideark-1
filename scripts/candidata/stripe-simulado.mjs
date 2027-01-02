// Stripe fingido en memoria para ensayar el recorrido. No sale a la red ni usa claves reales.
export const ENTORNO = { IDEARK_PAGOS: '1', STRIPE_SECRET_KEY: 'sk_test_simulada', IDEARK_STRIPE_CUENTA: 'acct_idearksim', IDEARK_PAGOS_SECRETO: 'secreto-simulado-'.repeat(3), IDEARK_COBROS_CLAVE: 'clave-simulada-solo-local', ATRIO_EVENTOS_CLAVE: 'atrio-simulado-'.repeat(3) };

function deshacer(body) {
  const out = {};
  for (const [k, v] of new URLSearchParams(body || '')) {
    const partes = k.replace(/\]/g, '').split('['); let o = out;
    partes.forEach((p, i) => { if (i === partes.length - 1) o[p] = v; else o = o[p] ??= {}; });
  }
  return out;
}

export function crearStripe() {
  const st = { sesiones: [], pagos: [], cuotas: [], facturas: [], idem: new Map(), caido: false, llamadas: 0, cuenta: 'acct_idearksim', retrasoBusqueda: false, fallos: [], claves: [], devueltos: [], borrados: [] };
  st.fetch = async (url, o = {}) => {
    const u = new URL(url);
    if (u.host !== 'api.stripe.com') throw new Error('El simulador no sale a la red: ' + u.host);
    st.llamadas++;
    if (st.caido) return Response.json({ error: { message: 'caído' } }, { status: 500 });
    const ruta = u.pathname.replace('/v1/', '');
    if (ruta === 'account') return Response.json({ id: st.cuenta, charges_enabled: st.habilitada ?? true });
    if (ruta.startsWith('tax_rates/')) return Response.json(st.iva || { active: true, inclusive: false, percentage: 21 });
    const exp = ruta.match(/^checkout\/sessions\/(.+)\/expire$/);
    if (exp) return Response.json(st.caducar(exp[1]));
    const baja = ruta.match(/^(subscriptions|customers)\/(.+)$/);
    if (baja && o.method === 'DELETE') { const c = st.cuotas.find((x) => x.id === baja[2]); if (c) c.status = 'canceled'; else st.borrados.push(baja[2]); return Response.json({ id: baja[2] }); }
    if (ruta === 'refunds' && o.method === 'POST') { st.devueltos.push(deshacer(o.body).payment_intent); return Response.json({ id: 're_sim', livemode: false }); }
    const una = ruta.match(/^checkout\/sessions\/(.+)$/);
    if (una) { const s = st.buscar(una[1]); return s ? Response.json(s) : Response.json({ error: { message: 'No such session' } }, { status: 404 }); }
    if (ruta === 'checkout/sessions' && o.method === 'POST') {
      const k = o.headers['Idempotency-Key'], previa = st.idem.get(k);
      st.claves.push(k);
      if (previa?.fallo && st.oculta) { st.sesiones.unshift(st.oculta); st.oculta = null; }
      if (previa?.fallo) return Response.json({ error: { message: 'interno' } }, { status: 500, headers: { 'Idempotent-Replayed': 'true' } });
      // fallos: 'vacio' guarda un 500 sin crear nada; 'oculta' guarda un 500 pero crea la sesión, invisible hasta que se revele
      const fallo = previa ? '' : st.fallos.shift();
      if (fallo) st.idem.set(k, { fallo: true });
      if (fallo === 'vacio') return Response.json({ error: { message: 'interno' } }, { status: 500 });
      if (previa) return previa.body === o.body ? Response.json(previa.s) : Response.json({ error: { message: 'idempotency' } }, { status: 400 });
      const d = deshacer(o.body), id = 'cs_test_sim' + (st.n = (st.n || 0) + 1);
      const lineas = Object.values(d.line_items);
      const s = { id, url: 'https://checkout.stripe.com/c/pay/' + id, status: 'open', payment_status: 'unpaid', livemode: false, mode: d.mode, currency: lineas[0].price_data.currency,
        amount_total: lineas.reduce((t, l) => t + Number(l.price_data.unit_amount) * (l.tax_rates ? 1.21 : 1), 0), client_reference_id: d.client_reference_id, metadata: d.metadata,
        success_url: d.success_url.replace('{CHECKOUT_SESSION_ID}', id), cancel_url: d.cancel_url.replace('{CHECKOUT_SESSION_ID}', id), created: Math.floor(Date.now() / 1000), lineas, d };
      s.amount_total = Math.round(s.amount_total);
      if (fallo === 'oculta') { st.oculta = s; return Response.json({ error: { message: 'interno' } }, { status: 500 }); }
      st.sesiones.unshift(s); st.idem.set(k, { body: o.body, s: structuredClone(s) });
      return Response.json(s);
    }
    if (ruta === 'checkout/sessions') return Response.json({ data: st.sesiones.filter((s) => s.created >= Number(u.searchParams.get('created[gte]') || 0)).slice(0, 100), has_more: false });
    if (ruta.endsWith('/search')) {
      if (st.retrasoBusqueda) return Response.json({ data: [] });
      const ref = (u.searchParams.get('query').match(/:'(.+)'/) || [])[1];
      return Response.json({ data: (ruta.startsWith('payment') ? st.pagos : st.cuotas).filter((x) => x.metadata.referencia === ref) });
    }
    if (ruta === 'refunds') return Response.json({ data: [], has_more: false });
    if (ruta === 'invoices') return Response.json({ data: st.facturas, has_more: false });
    return Response.json({ error: { message: 'ruta no simulada ' + ruta } }, { status: 404 });
  };
  st.buscar = (id) => st.sesiones.find((s) => s.id === id);
  st.caducar = (id) => Object.assign(st.buscar(id), { status: 'expired', url: null });
  st.completar = (id, pagado = true) => {
    const s = st.buscar(id);
    if (s.status !== 'open') return s;
    s.status = 'complete'; s.payment_status = pagado ? 'paid' : 'unpaid'; s.url = null;
    s.customer = 'cus_' + id;
    if (s.mode === 'subscription') s.subscription = 'sub_' + id; else s.payment_intent = 'pi_' + id;
    if (s.mode === 'subscription') st.cuotas.push({ id: s.subscription, status: pagado ? 'active' : 'incomplete', metadata: s.metadata });
    else st.pagos.push({ status: pagado ? 'succeeded' : 'processing', metadata: s.metadata });
    if (pagado) st.facturas.push({ id: 'in_' + id, currency: 'eur', amount_paid: s.amount_total, total: s.amount_total, livemode: false, billing_reason: s.mode === 'subscription' ? 'subscription_create' : 'manual',
      status_transitions: { paid_at: Math.floor(Date.now() / 1000) }, metadata: s.mode === 'subscription' ? {} : s.metadata, ...(s.mode === 'subscription' ? { parent: { subscription_details: { metadata: s.metadata } } } : {}) });
    return s;
  };
  return st;
}
