import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLANES } from '../fabrica/comun.mjs';
import { PAGINA, alta, precio } from '../fabrica/oferta.mjs';
import { generarSitio } from '../fabrica/generar.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const sectores = fs.readdirSync(raiz).filter((f) => /^web-para-.*\.html$/.test(f));
const demos = fs.readdirSync(path.join(raiz, 'demos'), { recursive: true }).filter((f) => f.endsWith('.html') && f !== path.join('muestras', 'index.html')).map((f) => 'demos/' + f);

test('los 13 sectores muestran una demo, el plan recomendado con su precio y el enlace al plan', () => {
  assert.equal(sectores.length, 13);
  for (const f of sectores) {
    const h = leer(f), b = h.match(/<section class="of"[\s\S]*?<\/section>/)?.[0];
    assert.ok(b, f);
    const plan = b.match(/data-plan-recomendado="([^"]+)"/)[1];
    assert.ok(b.includes(`${alta(plan)} <small>+ ${PLANES[plan].mes} €/mes`), f);
    assert.ok(b.includes(`class="of-b of-ver" href="${PAGINA[plan]}"`), f);
    assert.ok(h.includes(`href="${PAGINA[plan]}" class="btn-primary"`), f);
    assert.ok(h.includes('/js/reserva.js'), f);
    assert.ok(fs.existsSync(path.join(raiz, b.match(/src="([^"]+)"/)[1])), f);
    const demo = leer(b.match(/href="\/(demos\/[^"]+)"/)[1] + 'index.html');
    assert.ok(demo.includes(`${plan} · ${precio(plan)}`), `${f}: la demo recomienda otro plan`);
    assert.doesNotMatch(h, /devol|devuelv|reembols/i, f);
  }
});

test('cada página de demo enlaza a su plan con el precio vigente', () => {
  assert.ok(demos.length > 100);
  for (const f of demos) {
    const h = leer(f), plan = h.match(/<b>(IDEARK \w+) · /)?.[1];
    assert.ok(plan && h.includes(`${plan} · ${precio(plan)} + IVA`), f);
    assert.ok(h.includes(`href="${PAGINA[plan]}">Ver el plan`), f);
    assert.equal(h.includes('data-reservar'), plan !== 'IDEARK Premium', f);
    assert.match(h, /noindex/, f);
    assert.doesNotMatch(h.match(/<section class="idk-cierre"[\s\S]*?<\/section>/)[0], /devol|devuelv|reembols/i, f);
  }
});

test('los borradores y webs de clientes no llevan la oferta de las demos', () => {
  const ficha = JSON.parse(leer('demos/muestras/catalogo-taller/ficha.json'));
  for (const extra of [{ borrador: true }, { demo: false }]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'of-'));
    generarSitio({ ...ficha, ...extra }, dir);
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /idk-|reserva\.js/);
  }
});
