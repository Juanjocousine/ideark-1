import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLANES } from '../fabrica/comun.mjs';
import { conIva } from '../../netlify/functions/_lib/pagos.mjs';

const raiz = new URL('../../', import.meta.url);
const kit = fs.readFileSync(new URL('interno/comercial/kit-cierre.md', raiz), 'utf8');
const eur = (c) => (c / 100).toLocaleString('es-ES', { useGrouping: 'always', minimumFractionDigits: c % 100 ? 2 : 0 }) + ' €';
const fila = (n) => kit.split('\n').find((l) => l.startsWith(`| ${n} |`)).split('|').slice(2, 5).map((x) => x.trim().replace('desde ', ''));

test('kit de cierre: las cifras coinciden con las tarifas y con lo que cobra la web', () => {
  const p = Object.values(PLANES).map((x) => ({ ...x, a: x.alta * 100, m: x.mes * 100, y: x.ano * 100 }));
  const igual = (n, f) => assert.deepEqual(fila(n), p.map(f), n);
  igual('Alta sin IVA', (x) => eur(x.a));
  igual('Cada pago del 50 %, sin IVA', (x) => eur(x.a / 2));
  igual('Cada pago del 50 %, con IVA', (x) => eur(conIva(x.a / 2)));
  igual('Cuota mensual sin IVA', (x) => eur(x.m));
  igual('Cuota mensual con IVA', (x) => eur(conIva(x.m)));
  igual('Cuota anual sin IVA', (x) => eur(x.y));
  igual('Cuota anual con IVA', (x) => eur(conIva(x.y)));
  igual('Páginas', (x) => `hasta ${x.paginas}`);
  igual('Rondas de revisión', (x) => String(x.rondas));
  igual('Cambios al mes (15 min)', (x) => String(x.cambios));
  for (const [n, x] of [['Start', p[0]], ['Business', p[1]]]) assert.ok(kit.includes(`| ${n} | ${eur(conIva(x.a / 2) + conIva(x.m))} | ${eur(conIva(x.a / 2) + conIva(x.y))} |`), n);
});

test('kit de cierre: las demos existen y cada decisión marcada está en la lista', () => {
  for (const [d] of kit.matchAll(/\/demos\/[a-z/-]+/g)) assert.ok(fs.existsSync(new URL('.' + d + 'index.html', raiz)), d);
  for (const [, n] of kit.matchAll(/DECIDIR (\d)/g)) assert.match(kit.split('## Decisiones')[1], new RegExp(`^${n}\\. `, 'm'));
});
