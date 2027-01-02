// Bloques que llevan de una demo al plan de Ideark. Los precios salen de PLANES.
import { PLANES, esc } from "./comun.mjs";

export const PAGINA = { "IDEARK Start": "/plan-web", "IDEARK Business": "/plan-pro", "IDEARK Premium": "/plan-premium" };
const RESERVA = { "IDEARK Start": "start", "IDEARK Business": "business" };
export const eur = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " €";
export const alta = (plan) => (plan === "IDEARK Premium" ? "desde " : "") + eur(PLANES[plan].alta);
export const precio = (plan) => `${alta(plan)} + ${eur(PLANES[plan].mes)}/mes`;
export const pedir = (plan, oficio) => `/contacto?plan=${encodeURIComponent(plan)}&oficio=${encodeURIComponent(oficio)}`;
// Oculto hasta que /js/reserva.js confirma que el pago está encendido
export const reservar = (plan, clase) => RESERVA[plan] ? `<a class="${clase}" href="/pagar?plan=${RESERVA[plan]}" data-reservar hidden>Reservar ahora · ${eur(PLANES[plan].alta / 2)} + IVA</a>` : "";

export const CSS_OFERTA = `
.idk-bar{background:#0b0f19;color:#e8edf5;font:500 14px/1.4 system-ui,sans-serif;padding:10px 16px;display:flex;gap:8px 14px;justify-content:center;align-items:center;flex-wrap:wrap;text-align:center;position:relative;z-index:50}
.idk-bar b{color:#fff}
.idk-bar a,.idk-cierre a.idk-b{display:inline-block;background:#00e5ff;color:#06121a;text-decoration:none;border-radius:99px;padding:8px 16px;font-weight:700;border:1px solid #00e5ff;line-height:1.3}
.idk-bar a.idk-2,.idk-cierre a.idk-2{background:transparent;color:#e8edf5;border-color:#56647c}
.idk-acc.con-pago a.idk-ver{background:transparent;color:#e8edf5;border-color:#56647c}
.idk-cierre{background:#0b0f19;color:#c9d2df;font:400 16px/1.55 system-ui,sans-serif;padding:56px 20px 96px;text-align:center}
.idk-cierre *{box-sizing:border-box}
.idk-cierre .idk-in{max-width:640px;margin:0 auto}
.idk-cierre h2{color:#fff;font:800 clamp(1.5rem,3.4vw,2.1rem)/1.2 system-ui,sans-serif;letter-spacing:-.01em;text-transform:none;margin:0 0 12px}
.idk-cierre p{margin:0 0 12px;color:#c9d2df;font-size:1rem}
.idk-cierre .idk-precio{color:#00e5ff;font-size:1.6rem;font-weight:800;margin:18px 0 6px}
.idk-cierre .idk-nota{font-size:.88rem;color:#a3afc0}
.idk-acc{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:22px 0 16px}
.idk-cierre a.idk-b{padding:14px 24px;font-size:1rem}
.idk-cierre a{color:#00e5ff}
.idk-bar [hidden],.idk-cierre [hidden]{display:none!important}
.idk-aviso{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);width:min(440px,calc(100% - 24px));background:#0b0f19;color:#fff;padding:14px 18px;border-radius:12px;font:500 15px/1.45 system-ui,sans-serif;z-index:70;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.idk-aviso a{color:#00e5ff;font-weight:700}
body.c-doble main>section:first-child{display:flex;flex-direction:column-reverse;gap:28px}
@media(max-width:800px){body.c-curso .fila{grid-template-columns:1fr;gap:4px}}
@media(max-width:600px){.idk-bar{font-size:13px;padding:10px 12px}.idk-acc a.idk-b{width:100%}}`;

export const barra = (nombre, plan, oficio, etiqueta = "Plan") =>
  `<div class="idk-bar"><span>Demo de Ideark: ${esc(nombre)} es un negocio ficticio.</span><span>${etiqueta} <b>${plan} · ${precio(plan)} + IVA</b></span><a href="${PAGINA[plan]}">Ver el plan</a><a class="idk-2" href="${pedir(plan, oficio)}">Pedir presupuesto</a></div>`;

export function cierre(plan, oficio, { intro, volver = "/demos/muestras/", textoVolver = "Ver más ejemplos" } = {}) {
  const p = PLANES[plan];
  const cambios = p.cambios === 1 ? "un cambio menor" : `${p.cambios} cambios menores`;
  return `<section class="idk-cierre" aria-label="Contratar con Ideark"><div class="idk-in"><h2>¿Quieres una web para tu negocio?</h2><p>${intro || `Esta demo tiene las ${p.paginas} páginas de ${plan}. La tuya llevará tu nombre, tus servicios y tus fotos.`}</p><p class="idk-precio">${plan}: ${precio(plan)}</p><p>Hasta ${p.paginas} páginas, alojamiento y ${cambios} al mes. También ${eur(p.ano)} al año.</p><div class="idk-acc">${reservar(plan, "idk-b")}<a class="idk-b idk-ver" href="${PAGINA[plan]}">Ver ${plan}</a><a class="idk-b idk-2" href="${pedir(plan, oficio)}">Pedir presupuesto</a></div><p class="idk-nota">Precios sin IVA. El alta se paga 50 % al contratar y 50 % antes de publicar. Dominio aparte. Sin permanencia.</p><p><a href="${volver}">${textoVolver}</a></p></div></section>`;
}
export const SCRIPT_RESERVA = (plan) => (RESERVA[plan] ? `<script src="/js/reserva.js" defer></script>` : "");
