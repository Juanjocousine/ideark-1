export const COSTE_HORA = 35;
export const INFRA_MES = 2;

export const PLANES = {
  "IDEARK Start": { paginas: 4, horas: 4, cambios: 1, rondas: 2, alta: 199, mes: 39, ano: 390, minutos: 15 },
  "IDEARK Business": { paginas: 7, horas: 8, cambios: 2, rondas: 2, alta: 499, mes: 69, ano: 690, minutos: 30 },
  "IDEARK Premium": { paginas: 10, horas: 15, cambios: 3, rondas: 3, alta: 899, mes: 99, ano: 990, minutos: 45 }
};

export const ORDEN_PAGINAS = ["index", "servicios", "contacto", "legal", "municipios", "oficio", "proceso", "preguntas", "trabajos", "avisos"];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export function paginasDe(plan) {
  const n = PLANES[plan]?.paginas;
  if (!n) throw new Error("Plan no reconocido: " + plan);
  return ORDEN_PAGINAS.slice(0, n);
}

export function euros(n) {
  return n.toLocaleString("es-ES") + " €";
}

export function rentabilidad(plan, horasUsadas) {
  const p = PLANES[plan];
  if (!p) throw new Error("Plan no reconocido");
  const horas = Number(horasUsadas) || 0;
  const costeAlta = horas * COSTE_HORA;
  const margenAlta = (p.alta - costeAlta) / p.alta;
  const costeMes = (p.minutos / 60) * COSTE_HORA + INFRA_MES;
  const margenMes = (p.mes - costeMes) / p.mes;
  return {
    alta: p.alta,
    mes: p.mes,
    ano: p.ano,
    horasTope: p.horas,
    horas,
    margenAlta,
    margenMes,
    desviacion: horas > p.horas,
    minutosMes: p.minutos,
    cambios: p.cambios
  };
}

export function textoPresupuesto(ficha) {
  const p = PLANES[ficha.plan];
  const r = rentabilidad(ficha.plan, p.horas);
  return [
    "PRESUPUESTO — borrador interno, no es un contrato validado",
    "Para: " + ficha.nombre + " (" + ficha.sector + ")",
    "Plan: " + ficha.plan,
    "Alta sin IVA: " + euros(p.alta),
    "Mantenimiento sin IVA: " + euros(p.mes) + "/mes o " + euros(p.ano) + " al año",
    "Páginas: " + p.paginas + ". Rondas: " + p.rondas + ". Cambios al mes: " + p.cambios + " de 15 minutos, no acumulables.",
    "Horas tope: " + p.horas + ". Si se pasan, se para y se presupuesta a 60 €/hora.",
    "Pago: 50 % al aceptar y 50 % antes de publicar, por transferencia. La gestoría añade el IVA en la factura.",
    "Dominio a nombre del cliente, pagado por él. El mantenimiento empieza al activar.",
    "Margen del alta si se usan todas las horas: " + (r.margenAlta * 100).toFixed(1) + " %.",
    "No incluye puesto en Google ni asistencia de 24 horas.",
    (ficha.demo || ficha.ficticio)
      ? "Negocio ficticio. No enviar."
      : "Este texto no es el contrato. El borrador contractual sigue pendiente de validación."
  ].join("\n");
}
