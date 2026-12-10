import { createHash } from "node:crypto";
import { clasificarCambio, codigoCliente } from "./demo-comun.mjs";

const planes = new Set(["start", "business", "premium", "soluciones"]);

export function almacenVacio() {
  return { version: 1, clientes: {} };
}

function mesDe(ahora) {
  const fecha = new Date(ahora);
  return fecha.getUTCFullYear() + "-" + String(fecha.getUTCMonth() + 1).padStart(2, "0");
}

function clave(codigo, texto, ahora) {
  const dia = new Date(ahora).toISOString().slice(0, 10);
  return createHash("sha256").update(codigo + "|" + dia + "|" + texto.trim().toLowerCase()).digest("hex").slice(0, 16);
}

function asegurar(almacen, codigo, plan, mes) {
  if (!almacen.clientes[codigo]) almacen.clientes[codigo] = { plan: plan, periodos: {} };
  const cliente = almacen.clientes[codigo];
  cliente.plan = plan;
  if (!cliente.periodos[mes]) cliente.periodos[mes] = { usados: 0, minutos: 0, solicitudes: [] };
  return cliente.periodos[mes];
}

function respuesta(periodo, clase, extra) {
  const restantes = Math.max(0, clase.cupo - periodo.usados);
  return Object.assign({
    recibido: true,
    cupoMensual: clase.cupo,
    usados: periodo.usados,
    restantes: restantes,
    minutosMes: periodo.minutos,
    excesivo: periodo.minutos >= 60,
    historial: periodo.solicitudes.length
  }, extra);
}

export function registrar(almacen, entrada, ahora = Date.now()) {
  const codigo = String(entrada && entrada.codigo || "").trim();
  if (!codigoCliente(codigo)) return { ok: false, status: 400, mensaje: "El código tiene la forma IDEARK-0000." };
  const plan = entrada && entrada.plan;
  if (!planes.has(plan)) return { ok: false, status: 400, mensaje: "Elige el plan contratado." };
  const texto = String(entrada.cambio || "").trim();
  const clase = clasificarCambio(texto, plan);
  const mes = mesDe(ahora);
  const periodo = asegurar(almacen, codigo, plan, mes);
  const id = clave(codigo, texto, ahora);
  const previa = periodo.solicitudes.find(function (item) { return item.id === id; });
  if (previa) {
    return Object.assign({ ok: true, status: 200 }, respuesta(periodo, clase, {
      duplicada: true,
      estado: previa.estado,
      referencia: previa.referencia,
      dentro: previa.estado === "incluido",
      mensaje: "Esta solicitud ya estaba registrada hoy y no consume otro cambio. Referencia " + previa.referencia + "."
    }));
  }
  let estado = "presupuesto";
  let minutos = 0;
  if (clase.dentro && periodo.usados < clase.cupo) {
    estado = "incluido";
    minutos = Number.isFinite(Number(entrada.minutos)) ? Math.min(180, Math.max(1, Math.round(Number(entrada.minutos)))) : 15;
    periodo.usados += 1;
    periodo.minutos += minutos;
  } else if (clase.dentro) {
    estado = "sin-cupo";
  }
  if (estado !== "incluido" && Number.isFinite(Number(entrada.minutos))) {
    minutos = Math.min(180, Math.max(0, Math.round(Number(entrada.minutos))));
    periodo.minutos += minutos;
  }
  const referencia = "CAM-" + ahora.toString(36).toUpperCase();
  periodo.solicitudes.push({ id: id, referencia: referencia, estado: estado, minutos: minutos, en: ahora, texto: texto.slice(0, 500) });
  const mensajes = {
    incluido: "Entra en el cupo. Quedan " + Math.max(0, clase.cupo - periodo.usados) + " este mes.",
    "sin-cupo": "El cupo de este mes ya está usado. Se prepara presupuesto y no se descuenta otra vez.",
    presupuesto: clase.motivo
  };
  return Object.assign({ ok: true, status: 202 }, respuesta(periodo, clase, {
    duplicada: false,
    estado: estado,
    referencia: referencia,
    dentro: estado === "incluido",
    mensaje: mensajes[estado] + " Referencia " + referencia + "."
  }));
}

export function consultar(almacen, codigo, ahora = Date.now()) {
  const limpio = String(codigo || "").trim();
  if (!codigoCliente(limpio)) return { ok: false, status: 400, mensaje: "El código tiene la forma IDEARK-0000." };
  const cliente = almacen.clientes[limpio];
  const mes = mesDe(ahora);
  const periodo = cliente && cliente.periodos[mes];
  const plan = cliente ? cliente.plan : "";
  const clase = clasificarCambio("Cambiar horario", plan || "start");
  const usados = periodo ? periodo.usados : 0;
  const minutos = periodo ? periodo.minutos : 0;
  return {
    ok: true,
    status: 200,
    codigo: limpio,
    plan: plan,
    mes: mes,
    cupoMensual: plan ? clase.cupo : 0,
    usados: usados,
    restantes: plan ? Math.max(0, clase.cupo - usados) : 0,
    minutosMes: minutos,
    excesivo: minutos >= 60,
    solicitudes: periodo ? periodo.solicitudes.map(function (item) {
      return { referencia: item.referencia, estado: item.estado, minutos: item.minutos };
    }) : []
  };
}
