import fs from "node:fs";
import path from "node:path";
import { esc, paginasDe } from "./comun.mjs";
import { sectorDe } from "./sectores.mjs";
import { CSS_OFERTA, PAGINA, SCRIPT_RESERVA, barra, cierre } from "./oferta.mjs";

const ETIQUETA = {
  index: "Inicio",
  servicios: "Servicios",
  contacto: "Contacto",
  legal: "Aviso legal",
  municipios: "Zona",
  oficio: "El oficio",
  proceso: "Cómo trabaja",
  preguntas: "Preguntas",
  trabajos: "Trabajos",
  avisos: "Avisos"
};

function serviciosDe(ficha, sector) {
  const lista = ficha.servicios?.length ? ficha.servicios : sector.servicios.map(([nombre, detalle, precio]) => ({ nombre, detalle, precio }));
  return lista.map((s) => ({
    nombre: s.nombre,
    detalle: s.detalle,
    precio: s.precio || "a consultar"
  }));
}

function paletaDe(ficha, sector) {
  const extra = {};
  for (const [k, v] of Object.entries(ficha.colores || {})) {
    if (!/^#[0-9a-fA-F]{3,8}$/.test(v)) throw new Error("Color no permitido");
    extra[k] = v;
  }
  return { ...sector.paleta, ...extra };
}

function tel(telefono) {
  const d = String(telefono || "").replace(/\D/g, "");
  return d ? "+" + (d.startsWith("34") ? d : "34" + d) : "";
}

function iniciales(nombre) {
  return String(nombre).split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "ID";
}

function css(p, fuente) {
  return `:root{--bg:${p.bg};--tx:${p.tx};--mu:${p.mu};--ac:${p.ac};--card:${p.card};--ln:${p.ln};--acx:${p.acx}}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--tx);font-family:${fuente};line-height:1.55}
a{color:inherit}img,svg{max-width:100%;height:auto}.w{width:min(1080px,calc(100% - 32px));margin:0 auto}
.saltar{position:absolute;left:-999px}.saltar:focus{left:12px;top:12px;background:var(--ac);color:var(--acx);padding:8px;z-index:9}
.demo{background:#10141c;color:#e8edf5;font:600 13px/1.4 "Segoe UI",sans-serif;padding:10px 16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;align-items:center}
.demo a{background:#00e5ff;color:#06121a;text-decoration:none;border-radius:99px;padding:4px 10px;font-weight:800}
header{position:sticky;top:0;z-index:4;background:color-mix(in srgb,var(--bg) 92%,transparent);border-bottom:1px solid var(--ln);backdrop-filter:blur(8px)}
.bar{display:flex;align-items:center;justify-content:space-between;min-height:68px;gap:16px}
.logo{display:flex;gap:10px;align-items:center;text-decoration:none;font-weight:800;letter-spacing:-.03em}
nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:flex-end;font-size:.92rem}nav a{text-decoration:none}
.menu{display:none}.btn{display:inline-flex;align-items:center;justify-content:center;background:var(--ac);color:var(--acx);text-decoration:none;padding:12px 18px;border:0;border-radius:999px;font-weight:800;cursor:pointer}
.ceja{font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:.78rem;color:var(--ac)}
h1{font-size:clamp(2.2rem,6vw,4.4rem);line-height:1.02;letter-spacing:-.04em;margin:0 0 14px}
h2{font-size:clamp(1.5rem,3vw,2.2rem);letter-spacing:-.03em;margin:0 0 8px}h3{margin:0 0 6px}
.mu{color:var(--mu)}.precio{color:var(--ac);font-weight:800;white-space:nowrap}
section{padding:64px 0}.card{background:var(--card);border:1px solid var(--ln);border-radius:18px;padding:18px}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.g2{display:grid;grid-template-columns:1.2fr .8fr;gap:22px}.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
form{display:grid;gap:10px}label{font-size:.85rem}input,select,textarea{width:100%;padding:12px;border-radius:12px;border:1px solid var(--ln);background:transparent;color:inherit;font:inherit}
textarea{min-height:90px}.ok{display:none;font-weight:700}.ok.on{display:block}
footer{border-top:1px solid var(--ln);padding:28px 0;color:var(--mu)}
:focus-visible{outline:3px solid var(--ac);outline-offset:2px}
body.c-banda{background:radial-gradient(900px 420px at 0% 0%, rgba(240,180,41,.18), transparent 55%), var(--bg)}
body.c-banda h1{text-transform:uppercase;font-family:"Segoe UI",sans-serif}
body.c-banda .btn,body.c-banda .card{border-radius:6px}
body.c-banda .card{border-left:4px solid var(--ac)}
body.c-revista{background:linear-gradient(#f7f1ea,#f3ebe3)}
body.c-revista h1,body.c-norma h1,body.c-casa h1,body.c-horno h1{font-weight:500}
body.c-revista .card,body.c-norma .card,body.c-norma .btn{border-radius:0}
body.c-revista h1{font-size:clamp(2.8rem,7vw,5.1rem)}
body.c-carta{background:radial-gradient(700px 280px at 50% 0%, rgba(224,122,61,.2), transparent 60%), var(--bg)}
body.c-carta h1{text-align:center}
body.c-fases .card{border-radius:0;background:transparent;border:0;border-top:3px solid var(--ac);padding-top:18px}
body.c-consulta .card,body.c-visita .card{box-shadow:0 16px 40px rgba(16,40,40,.06)}
body.c-aviso .telon{font-size:clamp(2.2rem,7vw,4.4rem);font-weight:900;letter-spacing:-.04em;text-decoration:none;background:var(--ac);color:var(--acx);padding:6px 14px;border-radius:8px}
body.c-doble .mitad:first-child{background:color-mix(in srgb,var(--ac) 12%, var(--card))}
body.c-estaciones .card{min-height:160px}
body.c-vitrina .precio{font-size:1.35rem}
body.c-casa section{padding:84px 0}
body.c-norma header,body.c-norma{background:#f4f1ea}
body.c-norma .btn{background:#1a1a1a;color:#f4f1ea}
body.c-horno{background:linear-gradient(#f8f1e6,#f3e6d4)}
body.c-curso .fila{display:grid;grid-template-columns:140px 1fr auto}
.fila{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--ln)}
.c-carta .fila{border-bottom-style:dotted}
@media(max-width:800px){.bar>nav{display:none}.menu{display:block}.menu nav{display:flex;flex-direction:column;align-items:flex-start;padding:8px 0 12px}summary{cursor:pointer;font-weight:700}.g3,.g2,.g4,.c-curso .fila{grid-template-columns:1fr}}`;
}

function demoBar(ficha) {
  // Primera versión para un cliente real (scripts/alta/borrador.mjs): no es una demo ni su web final
  if (ficha.borrador) return `<div class="demo">Borrador de Ideark para revisar con ${esc(ficha.nombre)}. Los textos y precios son de muestra del oficio: aún no es su web.</div>`;
  if (ficha.demo === false) return "";
  return barra(ficha.nombre, ficha.plan, ficha.sector);
}
const esDemo = (ficha) => !ficha.borrador && ficha.demo !== false;

// En una demo, el teléfono de ejemplo no llama a nadie y se cierra con el plan
function scriptDemo(ficha) {
  const enlace = `<a href="${PAGINA[ficha.plan]}">Ver ${ficha.plan}</a>`;
  return `<script>(function(){var a,h,l='${enlace}';document.querySelectorAll('a[href^="tel:"]').forEach(function(t){t.addEventListener("click",function(e){e.preventDefault();if(!a){a=document.createElement("div");a.className="idk-aviso";a.setAttribute("role","status");document.body.appendChild(a);}a.innerHTML="En tu web, este botón llamaría a tu teléfono. "+l;a.hidden=false;clearTimeout(h);h=setTimeout(function(){a.hidden=true;},6000);});});document.querySelectorAll("form").forEach(function(f){f.addEventListener("submit",function(){f.querySelector(".ok").insertAdjacentHTML("beforeend"," "+l);});});})();</script>${SCRIPT_RESERVA(ficha.plan)}`;
}

function cabecera(ficha, sector, actual, paginas) {
  const links = paginas.map((id) => `<a href="${id === "index" ? "./" : id + ".html"}"${id === actual ? ' aria-current="page"' : ""}>${ETIQUETA[id]}</a>`).join("");
  return `${demoBar(ficha)}<header><div class="w bar"><a class="logo" href="./"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="8" fill="${esc(paletaDe(ficha, sector).ac)}"/><text x="18" y="23" text-anchor="middle" font-size="12" font-family="Segoe UI,sans-serif" fill="${esc(paletaDe(ficha, sector).acx)}" font-weight="700">${esc(iniciales(ficha.nombre))}</text></svg>${esc(ficha.nombre)}</a><nav aria-label="Secciones">${links}</nav><details class="menu"><summary>Menú</summary><nav aria-label="Secciones en móvil">${links}</nav></details></div></header>`;
}

function pie(ficha) {
  return `<footer><div class="w"><strong>${esc(ficha.nombre)}</strong> · ${esc((ficha.municipios || []).join(" · "))} · <a href="legal.html">Aviso legal</a><p>${ficha.borrador ? "Borrador sin publicar. Textos y precios de muestra" : "Negocio ficticio. Los precios del oficio son ejemplos"}, + IVA. No se ha enviado ningún dato desde esta web.</p></div></footer>`;
}

function formulario(ficha) {
  return `<form><label>Nombre<input name="nombre" required autocomplete="name"></label><label>Teléfono<input name="telefono" type="tel" required autocomplete="tel"></label><label>Qué necesitas<textarea name="mensaje" required></textarea></label><button class="btn" type="submit">Ver el aviso de ejemplo</button><p class="ok" role="status"></p></form>`;
}

function scriptForm() {
  return `<script>document.querySelectorAll("form").forEach(function(f){f.addEventListener("submit",function(e){e.preventDefault();var o=f.querySelector(".ok");o.textContent="Esto es una demostración. No se ha enviado ningún dato.";o.classList.add("on");});});</script>`;
}

function layout(ficha, sector, actual, paginas, h1, cuerpo) {
  const p = paletaDe(ficha, sector);
  const seo = ficha.seo || {};
  const titulo = seo.titulo || `${ficha.nombre} · ${sector.actividad}`;
  const desc = seo.descripcion || `${ficha.nombre}, ${sector.actividad} en ${(ficha.municipios || []).join(", ")}.${ficha.borrador ? "" : " Negocio ficticio."}`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(actual === "index" ? titulo : ficha.nombre + " · " + ETIQUETA[actual])}</title>
<meta name="description" content="${esc(desc)}"><meta name="robots" content="noindex, nofollow">
<style>${css(p, sector.fuente)}${esDemo(ficha) ? CSS_OFERTA : ""}</style></head><body class="c-${sector.composicion}">
<a class="saltar" href="#contenido">Saltar al contenido</a>
${cabecera(ficha, sector, actual, paginas)}
<main id="contenido">${cuerpo}</main>
${esDemo(ficha) ? cierre(ficha.plan, ficha.sector) : ""}${pie(ficha)}${scriptForm()}${esDemo(ficha) ? scriptDemo(ficha) : ""}</body></html>`;
}

function heroComun(ficha, sector) {
  const pueblo = (ficha.municipios || [])[0] || "tu pueblo";
  return { pueblo, actividad: sector.actividad };
}

function inicio(ficha, sector, servicios) {
  const { pueblo } = heroComun(ficha, sector);
  const intro = {
    banda: [`Tu coche, explicado antes de la factura.`, `${esc(ficha.nombre)} mira el vehículo en ${esc(pueblo)} y escribe el precio antes de desmontar. ${esc(sector.noHace)}`],
    revista: [`El tiempo del corte, dicho antes de sentarte.`, `En ${esc(ficha.nombre)} el servicio se elige con calma. ${esc(pueblo)} y los pueblos de alrededor, con cita.`],
    carta: [`La carta de hoy, y la mesa con tu nombre.`, `${esc(ficha.nombre)} cocina en ${esc(pueblo)}. Lo que no está escrito no se sirve.`],
    fases: [`La obra, por fases y con precio antes de picar.`, `${esc(ficha.nombre)} visita en ${esc(pueblo)} y no empieza lo que no está escrito.`],
    consulta: [`La visita se pide. El diagnóstico, no, por aquí.`, `${esc(ficha.nombre)} atiende en ${esc(pueblo)}. ${esc(sector.noHace)}`],
    especie: [`Primero la especie. Luego la hora.`, `${esc(ficha.nombre)} recibe animales de compañía en ${esc(pueblo)}.`],
    aviso: [`Si salta el cuadro, el teléfono va delante del formulario.`, `${esc(ficha.nombre)} sale en ${esc(pueblo)} cuando hay hueco. ${esc(sector.noHace)}`],
    doble: [`Una fuga no espera. Un grifo nuevo, sí.`, `${esc(ficha.nombre)} separa la avería del trabajo con cita, en ${esc(pueblo)}.`],
    estaciones: [`El jardín cambia de mes. La ruta, también.`, `${esc(ficha.nombre)} corta, poda y planta en ${esc(pueblo)}, dentro de lo escrito.`],
    vitrina: [`Encargos claros. Ningún piso de esta página es real.`, `${esc(ficha.nombre)} ordenaría así una cartera en ${esc(pueblo)}.`],
    casa: [`Una casa para pocos días. Esta, de ejemplo.`, `${esc(ficha.nombre)} enseña cómo se pediría una estancia en ${esc(pueblo)}. No hay calendario real.`],
    norma: [`Primero se lee el asunto. Luego se dice si se acepta.`, `${esc(ficha.nombre)} recibe en ${esc(pueblo)}. ${esc(sector.noHace)}`],
    visita: [`Una sesión tiene principio y no promete el alta.`, `${esc(ficha.nombre)} valora en ${esc(pueblo)} y acuerda las visitas siguientes.`],
    horno: [`El pan sale por la mañana. El encargo, el día antes.`, `${esc(ficha.nombre)} abre en ${esc(pueblo)}. Lo del mostrador no se reserva sin nombre.`],
    curso: [`Las clases se cuentan. El apto, no se promete.`, `${esc(ficha.nombre)} prepara el permiso en ${esc(pueblo)}. El examen lo pone la administración.`]
  }[sector.composicion];
  const cards = servicios.slice(0, 3).map((s) => `<article class="card"><h3>${esc(s.nombre)}</h3><p>${esc(s.detalle)}</p><p class="precio">${esc(s.precio)}</p></article>`).join("");
  const filas = servicios.map((s) => `<div class="fila"><span><strong>${esc(s.nombre)}</strong><br><span class="mu">${esc(s.detalle)}</span></span><span class="precio">${esc(s.precio)}</span></div>`).join("");
  const cuerpo = {
    banda: `<section><div class="w g2"><div><p class="precio">${esc(sector.actividad)} · ${esc(pueblo)}</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><p><a class="btn" href="contacto.html">Pedir hora</a></p></div><aside class="card"><p class="mu">Ejemplo, no es una factura</p><p class="precio" style="font-size:2rem">${esc(servicios[0].precio)}</p><p>${esc(servicios[0].nombre)}. ${esc(servicios[0].detalle)}</p></aside></div></section><section><div class="w"><h2>Qué se hace en el taller</h2><div class="g3">${cards}</div></div></section>`,
    revista: `<section><div class="w" style="max-width:760px"><p class="precio">${esc(ficha.nombre)}</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p></div></section><section><div class="w">${filas}<p><a class="btn" href="contacto.html">Pedir cita</a></p></div></section>`,
    carta: `<section><div class="w" style="text-align:center;max-width:760px"><p class="precio">Carta de ejemplo</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p></div></section><section><div class="w card">${filas}</div></section>`,
    fases: `<section><div class="w"><p class="precio">01 visita · 02 precio · 03 obra</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="g3" style="margin-top:22px">${sector.proceso.map((t, i) => `<article class="card"><p class="precio">0${i + 1}</p><h3>${esc(t)}</h3></article>`).join("")}</div></div></section>`,
    consulta: `<section><div class="w g2"><div><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><a class="btn" href="contacto.html">Pedir visita</a></div><div class="card"><h2>Qué no escribe esta web</h2><p>${esc(sector.noHace)}</p><p class="mu">${esc(sector.avisos)}</p></div></div></section><section><div class="w g3">${cards}</div></section>`,
    especie: `<section><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="g3" style="margin-top:18px">${[["Perro", "Consulta, vacuna y, si consta en la ficha, peluquería. Se avisa si hace falta bozal."], ["Gato", "Consulta y vacuna de recuerdo. La cartilla se trae a la visita."], ["Otro", "Se dice la especie antes de dar hora. No se atiende ganado en este ejemplo."]].map(([a, t]) => `<article class="card"><h3>${a}</h3><p>${t} Consulta de ejemplo: ${esc(servicios[0].precio)}.</p></article>`).join("")}</div></div></section>`,
    aviso: `<section><div class="w"><p class="mu">${esc(sector.actividad)}</p><h1>${intro[0]}</h1><a class="telon" href="tel:${esc(tel(ficha.contacto.telefono))}">${esc(ficha.contacto.telefono)}</a><p class="mu">${intro[1]}</p></div></section><section><div class="w g3">${cards}</div></section>`,
    doble: `<section><div class="w g2"><article class="card mitad"><h2>Avería</h2><p>${esc(servicios[0].detalle)}</p><p class="precio">${esc(servicios[0].precio)}</p></article><article class="card mitad"><h2>Con cita</h2><p>${esc(servicios[2].detalle)}</p><p class="precio">${esc(servicios[2].precio)}</p></article></div><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p></div></section>`,
    estaciones: `<section><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="g4" style="margin-top:18px">${["Primavera", "Verano", "Otoño", "Invierno"].map((est, i) => `<article class="card"><h3>${est}</h3><p>${esc(servicios[i % servicios.length].nombre)}: ${esc(servicios[i % servicios.length].detalle)}</p></article>`).join("")}</div></div></section>`,
    vitrina: `<section><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="g3" style="margin-top:18px">${servicios.slice(0, 3).map((s, i) => `<article class="card"><p class="mu">Ficha de ejemplo 0${i + 1}</p><h3>${esc(s.nombre)}</h3><p>${esc(s.detalle)}</p><p class="precio">${esc(s.precio)}</p></article>`).join("")}</div></div></section>`,
    casa: `<section><div class="w" style="max-width:720px"><p class="precio">${esc(pueblo)}</p><h1>${intro[0]}</h1><p>${intro[1]}</p><p class="mu">${esc(servicios[0].detalle)} Precio de ejemplo: ${esc(servicios[0].precio)}.</p><p><a class="btn" href="contacto.html">Preguntar fechas de ejemplo</a></p></div></section>`,
    norma: `<section><div class="w" style="max-width:760px"><p>Despacho de ejemplo</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><ol>${servicios.map((s) => `<li><strong>${esc(s.nombre)}</strong> — ${esc(s.detalle)} <span class="precio">${esc(s.precio)}</span></li>`).join("")}</ol></div></section>`,
    visita: `<section><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="g3" style="margin-top:18px">${sector.proceso.map((t, i) => `<article class="card"><p class="precio">${i + 1}</p><h3>${esc(t)}</h3></article>`).join("")}</div></div></section>`,
    horno: `<section><div class="w g2"><div><p class="precio">Horno de ejemplo</p><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p></div><aside class="card"><h2>Hoy</h2>${filas}</aside></div></section>`,
    curso: `<section><div class="w"><h1>${intro[0]}</h1><p class="mu">${intro[1]}</p><div class="card" style="margin-top:16px">${servicios.map((s) => `<div class="fila"><strong>${esc(s.nombre)}</strong><span>${esc(s.detalle)}</span><span class="precio">${esc(s.precio)}</span></div>`).join("")}</div></div></section>`
  }[sector.composicion];
  return cuerpo;
}

function pagina(ficha, sector, id, paginas) {
  const servicios = serviciosDe(ficha, sector);
  const pueblos = ficha.municipios || [];
  let h1 = ficha.nombre;
  let cuerpo = "";
  if (id === "index") {
    h1 = ficha.nombre;
    cuerpo = inicio(ficha, sector, servicios);
  } else if (id === "servicios") {
    h1 = "Servicios";
    cuerpo = `<section><div class="w"><h1>Servicios de ${esc(ficha.nombre)}</h1><p class="mu">${esc(sector.noHace)} Precios de ejemplo, + IVA.</p><div class="g2" style="margin-top:18px">${servicios.map((s) => `<article class="card"><h2>${esc(s.nombre)}</h2><p>${esc(s.detalle)}</p><p class="precio">${esc(s.precio)}</p></article>`).join("")}</div></div></section>`;
  } else if (id === "contacto") {
    h1 = "Contacto";
    const t = tel(ficha.contacto?.telefono);
    cuerpo = `<section><div class="w g2"><div><h1>Escribir a ${esc(ficha.nombre)}</h1><p class="mu">${esc(ficha.contacto?.direccion || pueblos[0] || "")}</p><p><a href="tel:${esc(t)}">${esc(ficha.contacto?.telefono || "")}</a></p><p class="mu">${esc(sector.avisos)}</p></div><div class="card">${formulario(ficha)}</div></div></section>`;
  } else if (id === "legal") {
    h1 = "Aviso legal";
    const L = ficha.legal || {};
    if (ficha.borrador) cuerpo = `<section><div class="w" style="max-width:760px"><h1>Aviso legal pendiente</h1><p>Faltan los datos del titular de la web (nombre o razón social, NIF y dirección), que pide Ideark antes de publicar. Esta página no es un texto jurídico validado.</p><p>El formulario de este borrador no envía nada y no se usa para medir visitas.</p></div></section>`;
    else cuerpo = `<section><div class="w" style="max-width:760px"><h1>Aviso legal de ejemplo</h1><p>Titular ficticio: ${esc(L.titular || ficha.nombre)}. Identificador de ejemplo: ${esc(L.nif || "no consta")}. Dirección de ejemplo: ${esc(L.direccion || ficha.contacto?.direccion || "")}.</p><p>Esta página no es un texto jurídico validado. No hay clientes reales ni datos de terceros. El formulario no envía nada y no se usa para medir visitas.</p><p>Los contenidos de marca de este nombre de ejemplo se han escrito para la demostración. La plantilla reutilizable es de Ideark mientras el mantenimiento de una web real estuviera pagado. Eso no se aplica a un negocio que no existe.</p></div></section>`;
  } else if (id === "municipios") {
    h1 = "Zona";
    cuerpo = `<section><div class="w"><h1>Dónde sale ${esc(ficha.nombre)}</h1><div class="g3" style="margin-top:16px">${pueblos.map((m) => `<article class="card"><h2>${esc(m)}</h2><p>El servicio es el mismo: ${esc(servicios[0].nombre)}. ${esc(servicios[0].detalle)}</p></article>`).join("")}</div></div></section>`;
  } else if (id === "oficio") {
    h1 = "El oficio";
    cuerpo = `<section><div class="w" style="max-width:760px"><h1>Cómo es el oficio</h1><p>${esc(sector.actividad)}. ${esc(sector.noHace)}</p><p>${esc(sector.avisos)}</p></div></section>`;
  } else if (id === "proceso") {
    h1 = "Cómo trabaja";
    cuerpo = `<section><div class="w"><h1>De la llamada al trabajo hecho</h1><div class="g3">${sector.proceso.map((t, i) => `<article class="card"><p class="precio">${i + 1}</p><h2>${esc(t)}</h2></article>`).join("")}</div></div></section>`;
  } else if (id === "preguntas") {
    h1 = "Preguntas";
    cuerpo = `<section><div class="w" style="max-width:760px"><h1>Preguntas frecuentes</h1>${sector.preguntas.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join("")}</div></section>`;
  } else if (id === "trabajos") {
    h1 = "Trabajos";
    cuerpo = `<section><div class="w"><h1>Tipos de trabajo</h1><p class="mu">No son encargos reales ni resultados medidos.</p><div class="g3">${sector.trabajos.map((t) => `<article class="card"><h2>${esc(t)}</h2></article>`).join("")}</div></div></section>`;
  } else if (id === "avisos") {
    h1 = "Avisos";
    cuerpo = `<section><div class="w" style="max-width:760px"><h1>Antes de venir</h1><p>${esc(sector.avisos)}</p><p>Teléfono de ejemplo: ${esc(ficha.contacto?.telefono || "")}.</p></div></section>`;
  }
  return layout(ficha, sector, id, paginas, h1, cuerpo);
}

export function generarSitio(ficha, destino) {
  if (!ficha.id || !/^[a-z0-9-]{3,40}$/.test(ficha.id)) throw new Error("id de ficha inválido");
  const sector = sectorDe(ficha.sector);
  const paginas = paginasDe(ficha.plan);
  fs.mkdirSync(destino, { recursive: true });
  for (const id of paginas) {
    const nombre = id === "index" ? "index.html" : id + ".html";
    fs.writeFileSync(path.join(destino, nombre), pagina(ficha, sector, id, paginas), "utf8");
  }
  fs.writeFileSync(path.join(destino, "ficha.json"), JSON.stringify(ficha, null, 2), "utf8");
  return { id: ficha.id, paginas: paginas.length, destino };
}
