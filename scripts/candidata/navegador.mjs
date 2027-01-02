// Recorrido en Chrome contra el simulador. Requiere playwright-core y un Chrome instalado:
// node scripts/candidata/servidor.mjs 5197 &  PLAYWRIGHT=/ruta/playwright-core/index.mjs node scripts/candidata/navegador.mjs http://127.0.0.1:5197 [carpeta-capturas]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENTORNO } from './stripe-simulado.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const B = process.argv[2] || 'http://127.0.0.1:5197', CAP = process.argv[3];
assert.match(B, /^http:\/\/127\.0\.0\.1:/, 'solo contra el simulador local');
const ctl = (q) => fetch(B + '/__sim/control', { method: 'POST', body: q, redirect: 'manual' });
const datos = () => fetch(B + '/__sim/datos').then((r) => r.json());
const nav = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome' });
const raiz = new URL('../../', import.meta.url);
const conForm = fs.readdirSync(raiz).filter((f) => f.endsWith('.html') && fs.readFileSync(new URL(f, raiz), 'utf8').includes('name="contacto-ideark"')).map((f) => '/' + f.replace(/(index)?\.html$/, ''));
let n = 0; const ok = (m) => { n++; console.log('  ✓ ' + m); };

for (const [nombre, width, height] of [['escritorio', 1440, 900], ['movil', 390, 844]]) {
  console.log(nombre);
  await ctl('pagos=1&stripe=0&form=0');
  const ctx = await nav.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|fonts\.g|cdnjs\.cloudflare)/, (r) => r.abort());
  await ctx.addInitScript(() => localStorage.setItem('id_consent', '0'));
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  const errores = [];
  p.on('pageerror', (e) => errores.push(p.url() + ' ' + e.message));
  p.on('response', (r) => { if (r.url().startsWith(B) && r.status() >= 400 && !/functions|\/$/.test(new URL(r.url()).pathname)) errores.push(r.status() + ' ' + r.url()); });
  const cap = async (c, full = false) => { if (CAP) { await p.waitForTimeout(500); await p.screenshot({ path: `${CAP}/${nombre}-${c}.png`, fullPage: full }); } };
  const cabe = async () => { const w = await p.evaluate(() => document.documentElement.scrollWidth); assert.ok(w <= width, `${p.url()} desborda: ${w}`); };
  const titulo = (t) => p.locator('#titulo', { hasText: t }).waitFor();
  const form = p.locator('form[name="contacto-ideark"]');
  const rellenar = async () => {
    await form.locator('[name=nombre]').fill('Cliente Inventado'); await form.locator('[name=telefono]').fill('600000001'); await form.locator('[name=ciudad]').fill('Sagunto');
    if (await form.locator('[name=mensaje]').count()) await form.locator('[name=mensaje]').fill('Tengo un taller');
    await form.locator('[name=privacidad]').check();
  };
  const enviar = () => form.locator('button[type=submit]').click();
  const aceptar = async () => { await p.check('#profesional'); await p.check('#acepto'); await p.click('#pagar'); };

  // Portada → plan → formulario
  await p.goto(B + '/'); await cabe(); await cap('inicio');
  await p.click('text=Ver planes y precios'); await p.locator('[data-reservar]').first().waitFor(); await cap('precios');
  await p.click('text=Pedir presupuesto de Business'); await p.waitForFunction(() => document.getElementById('plan').value === 'IDEARK Business');
  ok('portada: CTA a precios y plan preseleccionado');
  await p.click('text=Ver IDEARK Business'); await p.waitForURL('**/plan-pro'); await cabe(); await p.locator('#reservar').waitFor(); await cap('plan'); await cap('plan-completo', true);
  await p.locator('.pl-faq summary').first().click(); assert.ok(await p.locator('.pl-faq details[open] p').isVisible());
  if (width < 500) { await p.click('#i2-burger'); await p.locator('#i2-menu a[href="/contacto"]').waitFor(); await p.click('#i2-burger'); }
  await p.click('.pl-tabs a[href="/plan-web"]'); await p.waitForURL('**/plan-web'); await cabe();
  await p.click('.pedir');
  let antes = (await datos()).envios.length;
  await enviar(); await rellenar(); await form.locator('[name=telefono]').fill('12'); await enviar();
  assert.equal((await datos()).envios.length, antes);
  await form.locator('[name=telefono]').fill('600000001');
  await ctl('form=1'); await enviar(); await p.locator('.idf-error').waitFor(); await cap('form-error');
  assert.equal(await form.locator('[name=nombre]').inputValue(), 'Cliente Inventado');
  await ctl('form=0');
  await form.evaluate((f) => { f.requestSubmit(); f.requestSubmit(); });
  await p.waitForURL('**/gracias?plan=start'); await p.locator('text=solicitud de IDEARK Start').waitFor(); await cabe(); await cap('gracias');
  const env = (await datos()).envios; assert.equal(env.length, antes + 1); assert.equal(env.at(-1).plan, 'IDEARK Start'); assert.equal(env.at(-1).privacidad, 'aceptada');
  ok('formulario: validación, error con datos conservados, reintento y un solo envío');

  // Pago
  await p.goto(B + '/plan-pro'); await p.click('#reservar'); await titulo('Reserva IDEARK Business'); await cabe();
  assert.match(await p.locator('.hoy').innerText(), /301,90/); await cap('pagar');
  await p.click('#pagar'); await p.locator('#error', { hasText: 'dos casillas' }).waitFor();
  await ctl('stripe=1'); await aceptar(); await p.locator('#error', { hasText: 'No se ha podido abrir' }).waitFor(); await ctl('stripe=0');
  await p.click('#pagar'); await p.waitForURL('**/__sim/pago/**');
  const primera = p.url();
  await p.click('text=Cancelar y volver'); await p.locator('#cancelado', { hasText: 'Has cancelado' }).waitFor(); await cap('cancelado');
  ok('pago: importe con IVA, casillas, fallo de Stripe y cancelación');
  await aceptar(); await p.waitForURL('**/__sim/pago/**'); assert.equal(p.url(), primera);
  await p.click('text=Simular tarjeta rechazada'); await p.locator('[role=alert]').waitFor();
  await p.click('button[value=pagar]'); await titulo('Pago confirmado'); await p.locator('#material').waitFor(); await cabe(); await cap('confirmado');
  const vuelta = p.url(), ref = new URL(vuelta).searchParams.get('ref');
  await p.reload(); await titulo('Pago confirmado');
  assert.match(p.url(), /sesion=cs_test_/);
  ok('pago: tarjeta rechazada, confirmación y recarga');
  await p.goto(B + '/pagar?plan=business'); await aceptar(); await titulo('ya está hecho'); await cabe(); await cap('ya-hecho');
  await p.click('#verEstado'); await titulo('Pago confirmado');
  await p.goto(B + '/pagar?plan=business'); await aceptar(); await p.click('#otra'); await titulo('Reserva IDEARK Business');
  await aceptar(); await p.waitForURL('**/__sim/pago/**'); assert.notEqual(p.url(), primera);
  ok('reserva: el reintento reutiliza la sesión y una pagada no se repite');
  await ctl('stripe=1'); await p.goto(vuelta); await titulo('No hemos podido comprobar'); await ctl('stripe=0'); await p.click('#comprobar'); await titulo('Pago confirmado');
  await p.goto(B + '/pago-recibido'); await titulo('No encontramos');
  await p.goto(B + '/pago-recibido?ref=IDK-AAAAAAAA'); await titulo('Aún no vemos'); assert.ok(await p.locator('#siguiente').isHidden()); await cap('sin-confirmar');
  await p.goto(B + '/pagar?plan=start'); await aceptar(); await p.click('text=Simular pago pendiente'); await titulo('procesando'); assert.ok(await p.locator('#siguiente').isHidden());
  ok('retorno: sin éxito si no hay pago confirmado');

  // Cuota
  await p.goto(B + '/cobros'); await p.fill('#clave', 'mala'); await p.selectOption('#rapido', { index: 1 }); await p.click('#crear'); await p.locator('#error').waitFor();
  await p.fill('#clave', ENTORNO.IDEARK_COBROS_CLAVE); await p.click('#crear'); await p.locator('#hecho').waitFor();
  const link = await p.inputValue('#enlace');
  await p.goto(link); await titulo('Pago final'); assert.match(await p.locator('.hoy').innerText(), /167,59/); await cabe();
  await aceptar(); await p.waitForURL('**/__sim/pago/**'); await p.click('text=Cancelar y volver'); await p.locator('#cancelado', { hasText: 'Has cancelado' }).waitFor();
  await aceptar(); await p.click('button[value=pagar]'); await titulo('Pago confirmado'); await p.locator('text=cuota de mantenimiento ya está activa').waitFor();
  await p.goto(link); await aceptar(); await titulo('ya está hecho'); assert.ok(await p.locator('#otra').isHidden());
  await p.goto(B + '/'); await p.goto(B + '/pagar#e=roto.roto'); await titulo('No se puede pagar');
  await p.goto(B + '/pagar?plan=premium'); await titulo('No se puede pagar'); assert.match(await p.getAttribute('#alternativa', 'href'), /Premium/);
  ok('cuota: enlace, cancelación, activación y bloqueo del segundo pago');

  // Solo enlaces
  await ctl('pagos=enlaces');
  await p.goto(B + '/cobros'); await p.selectOption('#rapido', { index: 1 }); await p.click('#crear'); await p.locator('#hecho').waitFor();
  const solo = await p.inputValue('#enlace');
  await p.goto(solo); await aceptar(); await p.click('button[value=pagar]'); await titulo('Pago confirmado');
  await p.goto(B + '/plan-web'); await p.waitForLoadState('networkidle'); assert.ok(await p.locator('#reservar').isHidden());
  await p.goto(B + '/pagar?plan=start'); await titulo('No se puede pagar');
  ok('solo enlaces: se cobra por enlace y no hay reserva directa');

  // Pagos apagados, como en producción
  await ctl('pagos=0');
  await p.goto(B + '/pago-recibido?ref=' + ref); await titulo('No podemos comprobar');
  await p.goto(B + '/pagar?plan=start'); await titulo('No se puede pagar'); await cap('apagado');
  await p.click('#alternativa'); await p.waitForURL('**/contacto**'); assert.equal(await p.inputValue('#plan'), 'IDEARK Start');
  await p.goto(B + '/plan-web?plan=x'); await p.waitForLoadState('networkidle'); assert.ok(await p.locator('#reservar').isHidden()); await cap('plan-apagado');
  ok('pagos apagados: sin botón y salida al formulario');

  // Regresiones
  for (const r of conForm) {
    await p.goto(B + r); await cabe();
    assert.equal(await p.locator('[data-reservar]:visible,#reservar:visible').count(), 0, r);
    antes = (await datos()).envios.length; await rellenar(); await enviar(); await p.waitForURL('**/gracias**');
    assert.equal((await datos()).envios.length, antes + 1, r);
  }
  ok(`${conForm.length} formularios envían y no desbordan`);
  for (const r of ['/preguntas-frecuentes', '/soluciones', '/sobre-mi', '/web-para-fontaneros', '/diseno-web-sagunto', '/blog', '/demos/taller/', '/privacidad']) { await p.goto(B + r); await cabe(); }
  ok('páginas vecinas cargan');
  assert.deepEqual(errores, []); ok('sin errores de JavaScript ni recursos rotos');
  await ctx.close();
}
await nav.close(); console.log(n + ' bloques correctos');
