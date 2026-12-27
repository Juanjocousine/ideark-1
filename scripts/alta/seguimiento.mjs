// Seguimiento de presupuestos: qué hay que hacer hoy con cada solicitud, sin llevarlo de cabeza.
//
//   node scripts/alta/seguimiento.mjs [CARPETA] [--hoy AAAA-MM-DD]
//        Agenda del día: presupuestos por enviar (y los que pasan de las 24 h prometidas), los que hay
//        que revisar antes de contestar, recordatorios que tocan (a los 3 y a los 10 días del envío, con el texto listo),
//        presupuestos que caducan y lo que suma lo que está en juego.
//   node scripts/alta/seguimiento.mjs marcar ID enviado|recordado|aceptado|rechazado [--fecha AAAA-MM-DD] [CARPETA]
//        Apunta lo que se ha hecho a mano (por defecto con la fecha de hoy).
//   node scripts/alta/seguimiento.mjs marcar ID aceptado|importe --importe N   (alta acordada, sin IVA)
//   node scripts/alta/seguimiento.mjs marcar ID terminado|publicado
//        Cobro (cobros.mjs): al aceptar se prepara el anticipo (50 %); «terminado» = web lista, toca el pago
//        final (50 % antes de publicar); «publicado» cierra el alta. Con precio «desde» hace falta --importe.
//   node scripts/alta/seguimiento.mjs cobro ID [CARPETA]
//        Texto de la petición de pago que toca, con referencia IDK-… e IBAN/Bizum del entorno.
//   node scripts/alta/seguimiento.mjs conciliar EXTRACTO.txt [CARPETA] [--aplicar] [--hoy AAAA-MM-DD]
//        Líneas copiadas del banco → qué pagos cuadran; con --aplicar los apunta.
//
// Lee las solicitudes que deja cli.mjs en CARPETA (por defecto interno/altas/, fuera de git y de la web)
// y guarda el estado en CARPETA/seguimiento.json. No envía nada: los textos se copian y se mandan a mano.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aplicar, conciliar, datosPago, euros, fijarImporte, informeConciliacion, leerEuros, nuevoCobro, textoPago, tramoPendiente } from "./cobros.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const ARCHIVO = "seguimiento.json";
// Plazos en días naturales. La web promete presupuesto en 24 h.
export const PLAZOS = { respuesta: 1, primerRecordatorio: 3, segundoRecordatorio: 10, validez: 30, avisoCaducidad: 3 };
export const ESTADOS = ["pendiente", "enviado", "aceptado", "rechazado"];
const ACCIONES = ["enviado", "recordado", "aceptado", "rechazado", "importe", "terminado", "publicado"];
const DIA = /^\d{4}-\d{2}-\d{2}$/;

const dias = (desde, hasta) => Math.round((Date.parse(hasta + "T12:00:00Z") - Date.parse(desde + "T12:00:00Z")) / 86400000);
function sumarDias(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function fechaValida(f, que = "fecha") {
  if (!DIA.test(String(f)) || Number.isNaN(Date.parse(f + "T12:00:00Z")) || new Date(f + "T12:00:00Z").toISOString().slice(0, 10) !== f) throw new Error(`${que} no válida: «${f}» (usa AAAA-MM-DD)`);
  return f;
}
const dinero = (n) => n.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 0 }) + " €";

/** Solicitudes preparadas por cli.mjs (los .json con id y presupuesto). Un .json roto no para la agenda. */
export function leerAltas(carpeta) {
  const altas = [];
  altas.rotos = [];
  if (!fs.existsSync(carpeta)) return altas;
  for (const f of fs.readdirSync(carpeta).sort()) {
    if (!f.endsWith(".json") || f === ARCHIVO || f.startsWith(".")) continue;
    try {
      const j = JSON.parse(fs.readFileSync(path.join(carpeta, f), "utf8"));
      if (j && typeof j.id === "string" && j.presupuesto) altas.push(j);
    } catch { altas.rotos.push(f); }
  }
  return altas;
}

export function leerEstado(carpeta) {
  const f = path.join(carpeta, ARCHIVO);
  if (!fs.existsSync(f)) return {};
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error(`${ARCHIVO} no tiene el formato esperado`);
  return j;
}

export function guardarEstado(carpeta, estado) {
  const tmp = path.join(carpeta, `.${ARCHIVO}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(estado, null, 2) + "\n");
  fs.renameSync(tmp, path.join(carpeta, ARCHIVO));
}

/** Fecha de la solicitud: la del id (alta-…-AAAAMMDD[-N]). */
export function fechaSolicitud(alta) {
  const m = alta.id.match(/-(\d{4})(\d{2})(\d{2})(?:-\d+)?$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
}

/** Apunta una acción hecha a mano. Devuelve el registro actualizado. No envía nada. */
export function marcar(carpeta, id, accion, fecha, op = {}) {
  if (!ACCIONES.includes(accion)) throw new Error(`acción no válida: «${accion}» (usa ${ACCIONES.join(", ")})`);
  fechaValida(fecha);
  const alta = leerAltas(carpeta).find((a) => a.id === id);
  if (!alta) throw new Error(`no hay ninguna solicitud con id «${id}» en ${carpeta}`);
  const estado = leerEstado(carpeta);
  const r = { estado: "pendiente", recordatorios: [], ...(estado[id] || {}) };
  const solicitud = fechaSolicitud(alta);
  if (solicitud && fecha < solicitud) throw new Error(`la fecha ${fecha} es anterior a la solicitud (${solicitud})`);
  let importe;
  if (op.importe != null) {
    importe = leerEuros(op.importe);
    if (importe == null) throw new Error(`importe no válido: «${op.importe}» (en euros sin IVA, por ejemplo 899 o 1.490,50)`);
    if (accion !== "aceptado" && accion !== "importe") throw new Error("--importe solo vale con aceptado o importe");
  }
  const usadas = new Set(Object.entries(estado).filter(([k]) => k !== id).map(([, v]) => v?.cobro?.referencia).filter(Boolean));
  if (["importe", "terminado", "publicado"].includes(accion)) {
    if (r.estado !== "aceptado") throw new Error(`«${id}» no está aceptado (está ${r.estado})`);
    if (r.cerrado && fecha < r.cerrado) throw new Error(`la fecha ${fecha} es anterior a la aceptación (${r.cerrado})`);
    if (accion === "importe") {
      if (importe == null) throw new Error("falta --importe N (alta acordada, sin IVA)");
      r.cobro = fijarImporte(r.cobro || nuevoCobro(alta, null, usadas), importe);
    } else if (accion === "terminado") {
      if (r.terminado) throw new Error(`«${id}» ya consta terminado (${r.terminado})`);
      r.terminado = fecha;
    } else {
      if (r.publicado) throw new Error(`«${id}» ya consta publicado (${r.publicado})`);
      if (!r.cobro?.pagos?.final) throw new Error(`«${id}» no tiene apuntado el pago final: se publica después de cobrarlo`);
      r.publicado = fecha;
    }
    estado[id] = r;
    guardarEstado(carpeta, estado);
    return r;
  }
  if (accion === "enviado") {
    if (r.estado !== "pendiente") throw new Error(`«${id}» ya está ${r.estado}`);
    r.estado = "enviado"; r.enviado = fecha; r.caduca = sumarDias(fecha, PLAZOS.validez);
  } else if (accion === "recordado") {
    if (r.estado !== "enviado") throw new Error(`solo se recuerda un presupuesto enviado y sin respuesta («${id}» está ${r.estado})`);
    if (fecha < r.enviado) throw new Error(`la fecha ${fecha} es anterior al envío (${r.enviado})`);
    if (r.recordatorios.includes(fecha)) throw new Error(`ya consta un recordatorio a «${id}» el ${fecha}`);
    r.recordatorios = [...r.recordatorios, fecha].sort();
  } else {
    if (r.estado === "aceptado" || r.estado === "rechazado") throw new Error(`«${id}» ya está ${r.estado}`);
    if (r.enviado && fecha < r.enviado) throw new Error(`la fecha ${fecha} es anterior al envío (${r.enviado})`);
    r.estado = accion; r.cerrado = fecha;
    if (accion === "aceptado") {
      r.cobro = nuevoCobro(alta, importe, usadas);
      if (!r.cobro.acordado && alta.importes?.alta === 0 && importe == null) r.cobro.sinPrecio = true;
    }
  }
  estado[id] = r;
  guardarEstado(carpeta, estado);
  return r;
}

function saludo(alta) {
  const primera = String(alta.presupuesto.texto || "").split("\n")[0];
  return /^Hola[,:]/.test(primera) ? primera : "Hola:";
}

/** Texto del recordatorio, listo para copiar. n = 1 (primero) o 2 (último). */
export function textoRecordatorio(alta, r, n) {
  const asunto = `Re: ${alta.presupuesto.asunto}`;
  const fechaEs = (f) => f.split("-").reverse().join("/");
  const cuerpo = n === 1
    ? [saludo(alta), "", `Te escribimos por el presupuesto que te enviamos el ${fechaEs(r.enviado)}. ¿Has podido mirarlo?`, "",
      ...(alta.faltan?.length ? [`Para cerrarlo solo nos falta: ${alta.faltan.join(", ")}.`, ""] : []),
      "Si tienes cualquier duda o quieres cambiar algo, contesta a este mensaje y lo ajustamos.", "", `El presupuesto sigue siendo válido hasta el ${fechaEs(r.caduca)}.`]
    : [saludo(alta), "", "No queremos molestarte más con el presupuesto de tu web. Este es nuestro último mensaje sobre él.", "",
      `Sigue siendo válido hasta el ${fechaEs(r.caduca)}. Si más adelante te interesa, contesta a este mensaje y lo retomamos.`];
  return `${asunto}\n\n${cuerpo.join("\n")}`;
}

/** Lo que vale una solicitud si sale: alta + un año de cuota (sin IVA). 0 si no tiene precio. */
export const valor = (alta) => (alta.importes?.alta || 0) + 12 * (alta.importes?.mes || 0);

/** Agenda del día: listas de tareas a partir de las solicitudes y su estado. */
export function agenda(altas, estado, hoy) {
  fechaValida(hoy, "fecha de hoy");
  const a = { enviar: [], revisar: [], recordar: [], caducan: [], caducados: [], aceptados: [], cobrar: [], trabajar: [], publicar: [], abiertos: 0, enJuego: 0, ganado: 0, cobrado: 0, porCobrar: 0, huerfanos: [] };
  const ids = new Set(altas.map((x) => x.id));
  for (const id of Object.keys(estado)) if (!ids.has(id)) a.huerfanos.push(id);
  for (const alta of altas) {
    const r = { estado: "pendiente", recordatorios: [], ...(estado[alta.id] || {}) };
    const solicitud = fechaSolicitud(alta) || hoy;
    if (r.estado === "pendiente") {
      const espera = dias(solicitud, hoy);
      const fila = { id: alta.id, plan: alta.plan, espera, atrasado: espera >= PLAZOS.respuesta, archivo: `${alta.id}.txt` };
      // El texto del presupuesto ya pide lo que falta, así que se envía igual; solo se para si hay
      // avisos (privacidad, plan no reconocido…) o si no hay a quién contestar
      const sinContacto = (alta.faltan || []).includes("un teléfono o un correo");
      const avisos = [...(alta.avisos || []), ...(sinContacto ? ["Sin teléfono ni correo: no hay a quién enviar el presupuesto"] : [])];
      if (avisos.length) a.revisar.push({ ...fila, avisos });
      else a.enviar.push({ ...fila, faltan: alta.faltan || [] });
      a.abiertos++; a.enJuego += valor(alta);
    } else if (r.estado === "enviado") {
      a.abiertos++; a.enJuego += valor(alta);
      const desde = dias(r.enviado, hoy);
      const quedan = dias(hoy, r.caduca);
      if (quedan < 0) { a.caducados.push({ id: alta.id, caduco: r.caduca }); continue; }
      const hechos = r.recordatorios.length;
      const ultimo = hechos ? r.recordatorios[hechos - 1] : r.enviado;
      // Primero a los 3 días del envío; el segundo y último a los 10, y nunca dos el mismo día ni dos seguidos
      if (hechos === 0 && desde >= PLAZOS.primerRecordatorio) a.recordar.push({ id: alta.id, n: 1, desde, texto: textoRecordatorio(alta, r, 1) });
      else if (hechos === 1 && desde >= PLAZOS.segundoRecordatorio && dias(ultimo, hoy) >= PLAZOS.primerRecordatorio) a.recordar.push({ id: alta.id, n: 2, desde, texto: textoRecordatorio(alta, r, 2) });
      if (quedan <= PLAZOS.avisoCaducidad) a.caducan.push({ id: alta.id, caduca: r.caduca, quedan });
    } else if (r.estado === "aceptado") {
      a.ganado += valor(alta);
      if (dias(r.cerrado, hoy) <= 7) a.aceptados.push({ id: alta.id, plan: alta.plan, importes: alta.importes, ficha: !!alta.ficha });
      const c = r.cobro;
      for (const t of ["anticipo", "final"]) if (c?.pagos?.[t]) a.cobrado += c.pagos[t].importe;
      if (c?.acordado) a.porCobrar += c.total - (c.pagos.anticipo?.importe || 0) - (c.pagos.final?.importe || 0);
      const tramo = tramoPendiente(r);
      if (!c?.acordado) a.cobrar.push({ id: alta.id, sinImporte: true });
      else if (tramo) a.cobrar.push({ id: alta.id, tramo, importe: c[tramo], referencia: c.referencia, desde: dias(tramo === "anticipo" ? r.cerrado : r.terminado, hoy) });
      else if (!r.terminado) a.trabajar.push({ id: alta.id, plan: alta.plan, pagado: c.pagos.anticipo.fecha, ficha: !!alta.ficha });
      else if (!r.publicado) a.publicar.push({ id: alta.id, pagado: c.pagos.final.fecha });
    }
  }
  a.enviar.sort((x, y) => y.espera - x.espera);
  return a;
}

export function informeAgenda(a, hoy) {
  const l = [`AGENDA ${hoy.split("-").reverse().join("/")} · presupuestos de IDEARK Web`, ""];
  const bloque = (titulo, filas, fn) => { if (!filas.length) return; l.push(`${titulo} (${filas.length})`); for (const f of filas) l.push(...fn(f)); l.push(""); };
  bloque("ENVIAR PRESUPUESTO", a.enviar, (f) => [`- ${f.id} · ${f.plan}${f.atrasado ? ` · ATRASADO: ${f.espera} ${f.espera === 1 ? "día" : "días"} esperando (la web promete 24 h)` : ""}`, `    texto: ${f.archivo}${f.faltan.length ? ` · el texto ya pide: ${f.faltan.join(", ")}` : ""}`, `    después: marcar ${f.id} enviado`]);
  bloque("REVISAR A MANO ANTES DE CONTESTAR", a.revisar, (f) => [`- ${f.id} · ${f.plan}${f.atrasado ? ` · ${f.espera} ${f.espera === 1 ? "día" : "días"} esperando` : ""}`, ...f.avisos.map((x) => `    ${x}`)]);
  bloque("RECORDAR (texto listo para copiar)", a.recordar, (f) => [`- ${f.id} · ${f.n === 1 ? "primer" : "último"} recordatorio · enviado hace ${f.desde} días`, ...f.texto.split("\n").map((x) => `    | ${x}`), `    después: marcar ${f.id} recordado`]);
  bloque("CADUCAN PRONTO", a.caducan, (f) => [`- ${f.id} · ${f.quedan === 0 ? "caduca hoy" : `caduca en ${f.quedan} ${f.quedan === 1 ? "día" : "días"}`} (${f.caduca})`]);
  bloque("CADUCADOS SIN RESPUESTA", a.caducados, (f) => [`- ${f.id} · caducó el ${f.caduco}: marcar rechazado o enviar uno nuevo`]);
  bloque("ACEPTADOS ESTA SEMANA", a.aceptados, (f) => [`- ${f.id} · ${f.plan}${f.importes?.alta ? ` · alta ${dinero(f.importes.alta)}${f.importes.mes ? ` + ${dinero(f.importes.mes)}/mes` : ""} sin IVA` : ""}`, `    siguiente: condiciones para firmar y pedir el anticipo (ver COBRAR)${f.ficha ? " · web de prueba (cli.mjs --borradores)" : ""}`]);
  bloque("COBRAR (50 % al aceptar, 50 % antes de publicar)", a.cobrar, (f) => f.sinImporte
    ? [`- ${f.id} · falta el importe acordado: marcar ${f.id} importe --importe N (sin IVA)`]
    : [`- ${f.id} · ${f.tramo === "anticipo" ? "anticipo" : "pago final"} ${euros(f.importe)} · ${f.referencia}${f.desde >= 3 ? ` · pedido hace ${f.desde} días o más: ¿ha llegado?` : ""}`, `    texto: seguimiento.mjs cobro ${f.id} · al llegar: seguimiento.mjs conciliar EXTRACTO.txt --aplicar`]);
  bloque("EMPEZAR O SEGUIR LA WEB (anticipo cobrado)", a.trabajar, (f) => [`- ${f.id} · ${f.plan} · anticipo cobrado el ${f.pagado}${f.ficha ? " · web de prueba: cli.mjs --borradores" : ""}`, `    cuando esté lista: marcar ${f.id} terminado (toca pedir el pago final)`]);
  bloque("PUBLICAR (pago final cobrado)", a.publicar, (f) => [`- ${f.id} · pago final cobrado el ${f.pagado}`, `    después: marcar ${f.id} publicado`]);
  if (a.huerfanos.length) { l.push(`AVISO: ${ARCHIVO} tiene estado de solicitudes que ya no están en la carpeta: ${a.huerfanos.join(", ")}`, ""); }
  const nada = !a.enviar.length && !a.revisar.length && !a.recordar.length && !a.caducan.length && !a.caducados.length && !a.cobrar.length && !a.trabajar.length && !a.publicar.length;
  if (nada) l.push("Nada que hacer hoy con los presupuestos.", "");
  l.push(`En juego: ${a.abiertos} ${a.abiertos === 1 ? "solicitud abierta" : "solicitudes abiertas"} · ${dinero(a.enJuego)} (alta + 1 año de cuota, sin IVA, precios «desde»). Ganado: ${dinero(a.ganado)}.`);
  if (a.cobrado || a.porCobrar) l.push(`Cobrado: ${euros(a.cobrado)} · por cobrar de altas aceptadas: ${euros(a.porCobrar)} (IVA incluido).`);
  l.push("Este programa no envía nada: copia los textos, mándalos tú y apúntalo con «marcar».");
  return l.join("\n");
}

const USO = "Uso: node scripts/alta/seguimiento.mjs [CARPETA] [--hoy AAAA-MM-DD]\n     node scripts/alta/seguimiento.mjs marcar ID enviado|recordado|aceptado|rechazado|importe|terminado|publicado [--importe N] [--fecha AAAA-MM-DD] [CARPETA]\n     node scripts/alta/seguimiento.mjs cobro ID [CARPETA]\n     node scripts/alta/seguimiento.mjs conciliar EXTRACTO.txt [CARPETA] [--aplicar] [--hoy AAAA-MM-DD]";

/** Texto de la petición de pago que toca ahora para una solicitud. */
export function pedirCobro(carpeta, id, pago = datosPago()) {
  const alta = leerAltas(carpeta).find((x) => x.id === id);
  if (!alta) throw new Error(`no hay ninguna solicitud con id «${id}» en ${carpeta}`);
  const r = leerEstado(carpeta)[id];
  if (r?.estado !== "aceptado") throw new Error(`«${id}» no está aceptado: el cobro se pide después de aceptar`);
  if (!r.cobro?.acordado) throw new Error(`falta el importe acordado: marcar ${id} importe --importe N (sin IVA)`);
  const tramo = tramoPendiente(r);
  if (!tramo) throw new Error(r.cobro.pagos.final ? "los dos pagos ya constan" : `el anticipo ya consta; el pago final se pide cuando la web esté lista (marcar ${id} terminado)`);
  const t = textoPago(alta, r, tramo, pago);
  if (t.problemas) throw new Error(`no se puede preparar el texto: ${t.problemas.join("; ")}`);
  return t;
}

/** Concilia un extracto con los cobros de la carpeta; con aplicar, apunta lo que cuadra. */
export function conciliarCarpeta(carpeta, texto, { aplicar: apuntar = false, hoy }) {
  const altas = leerAltas(carpeta);
  const estado = leerEstado(carpeta);
  const lineas = conciliar(texto, altas, estado);
  if (apuntar && lineas.some((l) => l.estado === "cuadra")) guardarEstado(carpeta, aplicar(lineas, estado, hoy));
  return lineas;
}

function opcion(args, nombre) {
  const i = args.indexOf(nombre);
  if (i < 0) return undefined;
  const v = args[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`falta ${nombre === "--importe" ? "el importe" : "la fecha"} tras ${nombre}`);
  args.splice(i, 2);
  return v;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help")) { console.log(USO); process.exit(0); }
  // Fecha de hoy en Madrid, no en UTC: a las 00:30 de Madrid ya es el día siguiente
  const hoyMadrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  try {
    const defecto = path.join(root, "interno", "altas");
    if (args[0] === "marcar") {
      const fecha = opcion(args, "--fecha") || hoyMadrid;
      const importe = opcion(args, "--importe");
      const [, id, accion, carpeta] = args;
      if (!id || !accion) { console.error(USO); process.exit(1); }
      const r = marcar(carpeta || defecto, id, accion, fecha, { importe });
      console.log(`${id}: ${r.estado}${r.enviado ? ` · enviado ${r.enviado} · válido hasta ${r.caduca}` : ""}${r.recordatorios.length ? ` · ${r.recordatorios.length} recordatorio(s)` : ""}`);
      if (r.cobro) console.log(r.cobro.acordado ? `cobro ${r.cobro.referencia}: total ${euros(r.cobro.total)} con IVA · anticipo ${euros(r.cobro.anticipo)} · final ${euros(r.cobro.final)}` : `cobro ${r.cobro.referencia}: falta el importe acordado (marcar ${id} importe --importe N)`);
    } else if (args[0] === "cobro") {
      const [, id, carpeta] = args;
      if (!id) { console.error(USO); process.exit(1); }
      console.log(pedirCobro(carpeta || defecto, id).texto);
      console.log("\nEste programa no envía nada: copia el texto y mándalo tú.");
    } else if (args[0] === "conciliar") {
      const hoy = opcion(args, "--hoy") || hoyMadrid;
      const apuntar = args.includes("--aplicar");
      const [, archivo, carpeta] = args.filter((x) => x !== "--aplicar");
      if (!archivo) { console.error(USO); process.exit(1); }
      const lineas = conciliarCarpeta(carpeta || defecto, fs.readFileSync(archivo, "utf8"), { aplicar: apuntar, hoy });
      console.log(informeConciliacion(lineas, apuntar));
    } else {
      const hoy = opcion(args, "--hoy") || hoyMadrid;
      const carpeta = args[0] || path.join(root, "interno", "altas");
      const altas = leerAltas(carpeta);
      console.log(informeAgenda(agenda(altas, leerEstado(carpeta), hoy), hoy));
      if (altas.rotos.length) console.log(`AVISO: no se han podido leer ${altas.rotos.join(", ")}`);
    }
  } catch (err) {
    console.error(`No se ha podido completar: ${err.message}`);
    process.exit(2);
  }
}
