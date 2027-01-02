// Ensayo local del recorrido completo: node scripts/publicar.mjs && node scripts/candidata/servidor.mjs [puerto] [--apagado]
// Usa las funciones reales de pago con un Stripe simulado. Formularios y pagos se quedan en memoria.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearStripe, ENTORNO } from './stripe-simulado.mjs';
import { handler as pagar } from '../../netlify/functions/pagar.mjs';
import { handler as estado } from '../../netlify/functions/estado-pago.mjs';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
const puerto = Number(process.argv.find((a) => /^\d+$/.test(a)) || 5196);
const aqui = 'http://127.0.0.1:' + puerto;
Object.assign(process.env, ENTORNO); delete process.env.STRIPE_IVA_ID; delete process.env.IDEARK_BASE;
if (process.argv.includes('--apagado')) delete process.env.IDEARK_PAGOS;
if (process.argv.includes('--enlaces')) process.env.IDEARK_PAGOS = 'enlaces';
const stripe = crearStripe(); globalThis.fetch = stripe.fetch;
const envios = []; let fallaForm = false;

const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const eur = (c) => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2 }) + ' €';
const local = (u) => u.replace('https://ideark.es', '');
const pagina = (t, c) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><style>body{font:16px/1.5 system-ui;max-width:460px;margin:40px auto;padding:0 20px;color:#1a1f36}.s{background:#ffd166;padding:10px 14px;border-radius:8px;font-weight:700}button,a.b{display:block;box-sizing:border-box;width:100%;margin:10px 0;padding:14px;border:1px solid #c9ced6;border-radius:8px;background:#fff;color:inherit;font:inherit;text-align:center;text-decoration:none;cursor:pointer}.p{background:#1a1f36;color:#fff}.e{color:#b42318}li{margin:8px 0}</style><p class="s">Simulador local de Stripe. No es Stripe y no cobra nada.</p><h1>${t}</h1>${c}</html>`;
const banda = '<div id="sim-banda" style="position:relative;z-index:100;background:#ffd166;color:#111;font:600 13px/1.4 system-ui;text-align:center;padding:6px 10px">Ensayo local: formularios y pagos simulados · <a href="/__sim" style="color:#111">panel</a></div>';

function archivo(p) {
  const rel = p === '/' ? '/index.html' : decodeURIComponent(p);
  for (const c of [rel, rel + '.html', path.posix.join(rel, 'index.html')]) {
    const f = path.join(dist, c);
    if (f.startsWith(dist + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, aqui), p = u.pathname;
  let body = ''; for await (const c of req) body += c;
  const enviar = (code, txt, tipo = 'text/html; charset=utf-8') => { res.writeHead(code, { 'content-type': tipo, 'cache-control': 'no-store' }); res.end(txt); };
  const json = (o, code = 200) => enviar(code, JSON.stringify(o), 'application/json');
  const ir = (l) => { res.writeHead(303, { location: l }); res.end(); };

  const fn = { '/.netlify/functions/pagar': pagar, '/.netlify/functions/estado-pago': estado }[p];
  if (fn) { const r = await fn({ httpMethod: req.method, headers: req.headers, body, queryStringParameters: Object.fromEntries(u.searchParams) }); return enviar(r.statusCode, r.body.replaceAll('https://ideark.es/pagar', aqui + '/pagar'), 'application/json'); }

  if (p === '/__sim') return enviar(200, pagina('Panel del ensayo', `<p>Formularios recibidos: ${envios.length}. Pagos completados: ${stripe.facturas.length}.</p><ul>${envios.map((e) => `<li>${esc(e.nombre || '')} · ${esc(e.plan || e.servicio || 'sin plan')} · ${esc(e.origen || '')}</li>`).join('')}</ul>
    <form method="post" action="/__sim/control"><button name="pagos" value="${process.env.IDEARK_PAGOS ? 0 : 1}">${process.env.IDEARK_PAGOS ? 'Apagar' : 'Encender'} pagos</button><button name="stripe" value="${stripe.caido ? 0 : 1}">${stripe.caido ? 'Recuperar' : 'Tumbar'} Stripe</button><button name="form" value="${fallaForm ? 0 : 1}">${fallaForm ? 'Recuperar' : 'Tumbar'} formulario</button></form>
    <p>Clave ficticia para <a href="/cobros">/cobros</a>: <code>${ENTORNO.IDEARK_COBROS_CLAVE}</code></p><a class="b p" href="/">Ir a la web</a>`));
  if (p === '/__sim/control' && req.method === 'POST') {
    const c = new URLSearchParams(body);
    if (c.has('pagos')) { if (c.get('pagos') === '1' || c.get('pagos') === 'enlaces') process.env.IDEARK_PAGOS = c.get('pagos'); else delete process.env.IDEARK_PAGOS; }
    if (c.has('stripe')) stripe.caido = c.get('stripe') === '1';
    if (c.has('form')) fallaForm = c.get('form') === '1';
    return ir('/__sim');
  }
  if (p === '/__sim/datos') return json({ envios, sesiones: stripe.sesiones, facturas: stripe.facturas });
  if (p.startsWith('/__sim/pago/')) {
    const s = stripe.buscar(p.split('/')[3]);
    if (!s) return enviar(404, pagina('Sesión desconocida', ''));
    if (s.status !== 'open') return enviar(200, pagina('Esta sesión ya terminó', '<a class="b" href="/">Ir a la web</a>'));
    const accion = new URLSearchParams(body).get('a');
    if (accion === 'pagar' || accion === 'pendiente') { stripe.completar(s.id, accion === 'pagar'); return ir(local(s.success_url)); }
    return enviar(200, pagina('Ideark', `<ul>${s.lineas.map((l) => `<li>${esc(l.price_data.product_data.name)}: <b>${eur(Number(l.price_data.unit_amount))}</b>${l.price_data.recurring ? (l.price_data.recurring.interval === 'year' ? ' / año' : ' / mes') : ''}</li>`).join('')}</ul><p>Total hoy: <b id="total">${eur(s.amount_total)}</b></p>${accion === 'rechazar' ? '<p class="e" role="alert">Tu tarjeta ha sido rechazada.</p>' : ''}<form method="post"><button class="p" name="a" value="pagar">Pagar</button><button name="a" value="rechazar">Simular tarjeta rechazada</button><button name="a" value="pendiente">Simular pago pendiente</button></form><a class="b" href="${esc(local(s.cancel_url))}">Cancelar y volver</a>`));
  }

  if (req.method === 'POST') {
    const d = Object.fromEntries(new URLSearchParams(body));
    if (!['contacto-ideark', 'chatbot'].includes(d['form-name'])) return enviar(404, 'Formulario desconocido');
    if (fallaForm) return enviar(500, 'Error simulado');
    if (!d['bot-field']) envios.push(d);
    return p === '/gracias' ? ir('/gracias') : enviar(200, 'ok');
  }
  const f = archivo(p);
  if (!f) return enviar(404, fs.readFileSync(path.join(dist, '404.html')));
  const ext = path.extname(f);
  if (ext === '.html') return enviar(200, fs.readFileSync(f, 'utf8').replace(/<body[^>]*>/, (b) => b + banda));
  // El cliente solo acepta checkout.stripe.com; en el ensayo se desvía al simulador.
  if (p === '/js/pagar.js') return enviar(200, fs.readFileSync(f, 'utf8').replace("location.href = d.url;", "location.href = d.url.replace('https://checkout.stripe.com/c/pay/', '/__sim/pago/');"), 'text/javascript');
  enviar(200, fs.readFileSync(f), tipos[ext] || 'application/octet-stream');
}).listen(puerto, '127.0.0.1', () => console.log('Ensayo local en ' + aqui + '/'));
