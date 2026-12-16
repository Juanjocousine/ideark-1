export const SECTORES = {
  taller: {
    actividad: "Talleres mecánicos",
    composicion: "banda",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#121418", tx: "#f4f6f8", mu: "#b7bdc7", ac: "#f0b429", card: "#1c212b", ln: "#343b48", acx: "#1a1408" },
    servicios: [
      ["Revisión", "Aceite, filtros y los puntos del libro de mantenimiento. Se enseña la pieza antes de cambiarla.", "desde 89 €"],
      ["Frenos", "Pastillas, discos y líquido. El precio exacto depende del modelo y se escribe antes.", "a consultar"],
      ["Pre-ITV", "Luces, frenos, emisiones y holguras. No se promete el resultado de la estación.", "desde 45 €"],
      ["Diagnosis", "Lectura de averías y explicación en claro. El aviso no es la reparación.", "desde 35 €"]
    ],
    noHace: "No se venden coches ni se promete pasar la ITV.",
    proceso: ["Se mira el coche y se dice qué es urgente.", "El presupuesto sale por escrito antes de desmontar.", "Si aparece otra cosa, se llama antes de seguir."],
    preguntas: [
      ["¿El precio de la web es el de la reparación?", "No. Los importes de esta página son ejemplos del oficio. El tuyo se cierra al ver el coche."],
      ["¿Hace falta cita?", "Para una revisión, sí. Para un coche que no arranca, se dice la hora de llegada."],
      ["¿Trabajáis todas las marcas?", "La diagnosis cubre las marcas habituales. Si un caso no entra, se dice antes."]
    ],
    trabajos: ["Cambio de pastillas en un turismo.", "Revisión de aceite antes de un viaje.", "Lectura de un testigo de motor."],
    avisos: "Para pedir hora hace falta la matrícula, el pueblo y qué hace el coche. Sin eso no se calcula el precio."
  },
  peluqueria: {
    actividad: "Peluquerías y estética",
    composicion: "revista",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#f7f1ea", tx: "#241c18", mu: "#6d5c52", ac: "#8d3d4b", card: "#fffaf6", ln: "#e4d5c8", acx: "#fffaf6" },
    servicios: [
      ["Corte", "Se mira el pelo y se acuerda el largo antes de empezar.", "desde 22 €"],
      ["Color", "Prueba de mecha cuando el tono cambia de familia. El tiempo se dice al reservar.", "desde 45 €"],
      ["Peinado", "Recogido para un día concreto. Se pide con antelación.", "desde 30 €"],
      ["Cejas", "Arreglo breve, al final de otro servicio o solo.", "desde 8 €"]
    ],
    noHace: "No hay tratamientos médicos ni promesas de un resultado de revista.",
    proceso: ["Se elige el servicio y el día.", "Se confirma por teléfono si falta algo.", "El precio de ejemplo se sustituye por el de la carta real."],
    preguntas: [
      ["¿Puedo ir sin cita?", "El corte con hueco se dice en el aviso del día. El color va con cita."],
      ["¿El precio incluye el lavado?", "En el corte de ejemplo, sí. En el color, el matiz puede cambiar el importe."],
      ["¿Atendéis bodas?", "El peinado se reserva. No se bloquea el salón entero en este plan."]
    ],
    trabajos: ["Corte y secado de media melena.", "Color de raíz.", "Recogido de invitada."],
    avisos: "Para reservar: nombre, servicio y una franja del día. El número de esta ficha es ficticio."
  },
  restaurante: {
    actividad: "Restaurantes",
    composicion: "carta",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#1a120e", tx: "#f6efe6", mu: "#cbbba8", ac: "#e07a3d", card: "#261910", ln: "#4a3424", acx: "#1a120e" },
    servicios: [
      ["Menú del día", "Primero, segundo y postre. Cambia entre semana y se escribe por la mañana.", "14,50 €"],
      ["Arroces", "Para comer en el local, con encargo. No es un servicio a domicilio.", "desde 16 €"],
      ["Carta de noche", "Raciones y platos para compartir. La cocina cierra a la hora publicada.", "a consultar"],
      ["Grupo", "Más de ocho personas se avisa el día antes. No se guarda mesa sin un nombre."]
    ],
    noHace: "No hay entrega a domicilio ni reserva de habitaciones.",
    proceso: ["Se mira la carta del día.", "La mesa se pide con nombre y hora.", "El alérgeno se dice en el local, no se inventa aquí."],
    preguntas: [
      ["¿Hay que reservar el menú?", "Entre semana, no siempre. El viernes y el sábado, sí."],
      ["¿El precio lleva bebida?", "El menú de ejemplo no incluye bebida ni postre de la carta."],
      ["¿Se puede encargar un arroz?", "Sí, con un día de antelación y para comer en la casa."]
    ],
    trabajos: ["Menú de martes.", "Arroz para seis, en el local.", "Cena de carta."],
    avisos: "Reserva: día, hora, personas y un teléfono. Las intolerancias se comentan al llegar, con el personal."
  },
  reformas: {
    actividad: "Instalaciones y reformas",
    composicion: "fases",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#16120f", tx: "#f4efe8", mu: "#c3b5a6", ac: "#e39a4a", card: "#241c16", ln: "#3d3228", acx: "#1a120c" },
    servicios: [
      ["Baño", "Sanitarios, plato y alicatado de la zona mojada. Se visita antes de cerrar.", "desde 1.800 €"],
      ["Cocina", "Muebles, encimera y tomas. El electrodoméstico lo pone quien encarga, si no se pacta.", "a consultar"],
      ["Avería", "Fuga o cuadro. Se dice la hora y si hay desplazamiento.", "salida 40 €"],
      ["Pequeña obra", "Un tabique, una puerta o un solado. Lo que no cabe se presupuesta aparte.", "a consultar"]
    ],
    noHace: "No se firma una obra mayor ni un proyecto de arquitecto dentro de una web Start.",
    proceso: ["Visita y fotos de lo que hay.", "Presupuesto cerrado de lo escrito, no de lo imaginado.", "Si sale un imprevisto, se para y se habla."],
    preguntas: [
      ["¿El precio del baño es cerrado?", "El de ejemplo no. El cerrado sale después de ver la obra."],
      ["¿Quitáis los escombros?", "En el baño de ejemplo, sí. En una avería, no hace falta."],
      ["¿Hay que pedir licencia?", "Si el ayuntamiento la pide, se dice antes de empezar. Esta web no la tramita."]
    ],
    trabajos: ["Cambio de bañera por plato.", "Avería de una llave de paso.", "Solado de una cocina pequeña."],
    avisos: "Hace falta pueblo, fotos y si la vivienda está habitada. Sin visita no hay precio cerrado."
  },
  clinica: {
    actividad: "Clínicas y consultas",
    composicion: "consulta",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f4f7f8", tx: "#16303a", mu: "#4e6670", ac: "#1f7a8c", card: "#ffffff", ln: "#d5e2e6", acx: "#ffffff" },
    servicios: [
      ["Primera visita", "Se escucha el motivo y se dice si el caso entra en la consulta.", "desde 40 €"],
      ["Revisión", "Control de un tratamiento ya empezado. No es una urgencia.", "desde 30 €"],
      ["Higiene", "Limpieza en consulta dental de ejemplo. El tiempo se reserva.", "desde 45 €"],
      ["Urgencia de dolor", "Hueco del mismo día si la agenda lo permite. No es una guardia de 24 horas.", "a consultar"]
    ],
    noHace: "No se diagnostica por la web ni se promete un resultado clínico.",
    proceso: ["Se pide la visita con el motivo, en pocas palabras.", "La consulta confirma hora y preparación.", "El precio sanitario lo da la clínica, no esta página."],
    preguntas: [
      ["¿Puedo enviar radiografías?", "En la web real, por el medio que diga la clínica. Aquí no se envía nada."],
      ["¿Atendéis seguros?", "Solo si la ficha del cliente lo dice. En esta demostración, no consta."],
      ["¿Es una urgencia hospitalaria?", "No. Un dolor fuerte o un accidente va a urgencias, no a este formulario."]
    ],
    trabajos: ["Primera visita de valoración.", "Revisión de un tratamiento.", "Higiene con cita."],
    avisos: "No escribas datos de salud en el formulario de ejemplo. En la web real, el texto legal lo revisa un profesional."
  },
  veterinaria: {
    actividad: "Veterinarios",
    composicion: "especie",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f3f6f1", tx: "#1d2a22", mu: "#5c6b60", ac: "#3f7d4e", card: "#ffffff", ln: "#d5e0d4", acx: "#ffffff" },
    servicios: [
      ["Consulta", "Perro, gato u otro animal de compañía. Se dice la especie al pedir hora.", "desde 28 €"],
      ["Vacuna", "Según la pauta del animal. La cartilla se trae a la visita.", "a consultar"],
      ["Peluquería canina", "Baño y corte si el centro lo ofrece en la ficha. Aquí es un ejemplo.", "desde 20 €"],
      ["Urgencia", "Se llama antes de ir. No hay hospitalización de 24 horas en este ejemplo.", "a consultar"]
    ],
    noHace: "No se atiende ganado ni se vende medicación por internet.",
    proceso: ["Llamada con la especie y el motivo.", "Hora en consulta.", "Si no es un caso de esta clínica, se dice."],
    preguntas: [
      ["¿Hace falta bozal?", "Si el animal se pone nervioso, sí. Se avisa al reservar."],
      ["¿Vacunáis sin cita?", "No en este ejemplo. La vacuna va con hueco."],
      ["¿Hay hospital de noche?", "No. La urgencia de esta ficha es de horario publicado."]
    ],
    trabajos: ["Consulta de un perro.", "Vacuna de recuerdo de un gato.", "Baño de raza mediana."],
    avisos: "Especie, edad aproximada y si come. No hace falta el nombre real del tutor en esta demo."
  },
  electricista: {
    actividad: "Electricistas",
    composicion: "aviso",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#0e1a33", tx: "#f5f7fb", mu: "#c5d0e4", ac: "#ffd15c", card: "#162544", ln: "#2c4068", acx: "#1a1408" },
    servicios: [
      ["Avería", "Cuadro que salta, enchufe quemado o luz que se va. Se corta corriente si hace falta.", "salida 40 €"],
      ["Punto de luz", "Un mecanismo o una lámpara ya comprada. El boletín, si toca, se dice aparte.", "a consultar"],
      ["Cuadro", "Sustitución cuando el actual no cumple. Se mira antes de pedir material.", "a consultar"],
      ["Local", "Una revisión de un bajo comercial pequeño. El proyecto grande no entra aquí.", "a consultar"]
    ],
    noHace: "No se hace alta de contrato con la comercializadora ni un proyecto industrial.",
    proceso: ["Se describe qué ha pasado, sin tocar el cuadro si huele a quemado.", "Se da hora o salida.", "El material se dice antes de comprarlo."],
    preguntas: [
      ["¿Venís hoy?", "Si hay hueco en la zona de la ficha. No es una guardia infinita."],
      ["¿La salida se descuenta?", "En el ejemplo, se descuenta si se acepta el arreglo."],
      ["¿Firmáis boletines?", "Solo si el instalador de la ficha está habilitado. Esta demo no lo acredita."]
    ],
    trabajos: ["Magnetotérmico que no rearma.", "Cambio de un enchufe.", "Punto de luz en un dormitorio."],
    avisos: "Si hay olor a quemado o chispas, no esperes a la web: corta corriente y llama. El formulario no es una emergencia."
  },
  fontanero: {
    actividad: "Fontaneros",
    composicion: "doble",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f3f7fb", tx: "#102033", mu: "#516278", ac: "#1d6ea8", card: "#ffffff", ln: "#d3e0ec", acx: "#ffffff" },
    servicios: [
      ["Fuga", "Llave, sifón o latiguillo. Se dice si hay que cerrar el general.", "salida 40 €"],
      ["Desatasco", "Un aparato o una bajante corta. La máquina grande se presupuesta.", "desde 70 €"],
      ["Calentador", "Puesta en marcha o cambio de un equipo ya elegido.", "a consultar"],
      ["Grifería", "Cambio de un grifo que ya está en la casa.", "desde 35 €"]
    ],
    noHace: "No se hace una reforma de baño completa dentro de una salida de avería.",
    proceso: ["Avería: pueblo, si el agua sigue abierta y un teléfono.", "Trabajo con cita: fotos y una franja.", "El precio cerrado sale al verlo, salvo la salida."],
    preguntas: [
      ["¿Cerráis el agua?", "Sí, si la fuga no se contiene con la llave del aparato."],
      ["¿Dejáis el piso seco?", "Se recoge el agua de la zona trabajada. Un daño anterior no se tapa."],
      ["¿Instaláis ósmosis?", "Solo si está en los servicios de la ficha. En el ejemplo, no."]
    ],
    trabajos: ["Sifón de un fregadero.", "Desatasco de un baño.", "Cambio de un grifo de lavabo."],
    avisos: "Cierra la llave de paso si el agua corre. Luego escribe el pueblo y qué aparato es."
  },
  jardinero: {
    actividad: "Jardineros",
    composicion: "estaciones",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#f6f4ee", tx: "#243024", mu: "#5e6a58", ac: "#3f6b45", card: "#ffffff", ln: "#ddd6c6", acx: "#ffffff" },
    servicios: [
      ["Corte de césped", "Una visita o una ruta mensual. El recorte de seto se dice aparte si es alto.", "desde 25 €"],
      ["Poda", "Arbustos y frutales pequeños. El árbol de riesgo no entra sin un acuerdo escrito.", "a consultar"],
      ["Riego", "Revisión de goteo y aspersión. La avería de la toma la ve un fontanero si hace falta.", "a consultar"],
      ["Plantación", "Temporada de otoño o primavera. La planta se elige antes de ir.", "a consultar"]
    ],
    noHace: "No se talan árboles de gran porte ni se hacen piscinas.",
    proceso: ["Se visita o se piden fotos del jardín.", "Se acuerda la frecuencia.", "Lo que crece de más se anota, no se regala fuera de la ruta."],
    preguntas: [
      ["¿Venís cada semana?", "Solo si se contrata la ruta. Una visita suelta no se convierte en abono."],
      ["¿Traéis el contenedor?", "Los restos de un corte normal, sí. Un vaciado de parcela, no."],
      ["¿Trabajáis en agosto?", "La ruta de ejemplo se pausa si el cliente lo pide por escrito."]
    ],
    trabajos: ["Corte de un jardín pequeño.", "Poda de un seto de entrada.", "Plantación de aromáticas."],
    avisos: "Hace falta el pueblo, si hay perro y si el agua de riego funciona."
  },
  inmobiliaria: {
    actividad: "Inmobiliarias",
    composicion: "vitrina",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f7f5f2", tx: "#1c1a17", mu: "#5e584f", ac: "#9a6b3f", card: "#ffffff", ln: "#e6e0d6", acx: "#ffffff" },
    servicios: [
      ["Venta", "Piso o casa con encargo. El precio lo pone quien vende, no esta plantilla.", "a consultar"],
      ["Alquiler de larga", "Contrato y visita. La fianza se explica en la visita, no aquí.", "a consultar"],
      ["Valoración", "Una visita y un rango. No es una tasación oficial.", "sin coste de ejemplo"],
      ["Local", "Bajo comercial en el pueblo de la ficha.", "a consultar"]
    ],
    noHace: "No hay inmuebles reales en esta demostración ni captación de datos de terceros.",
    proceso: ["Se publica solo lo que el propietario ha autorizado.", "La visita va con cita.", "Esta demo no enseña direcciones reales."],
    preguntas: [
      ["¿Los pisos de la web existen?", "No. Son fichas de ejemplo para ver cómo se ordenaría una cartera."],
      ["¿Cobráis al comprador?", "En el ejemplo, el encargo es de quien vende. Se escribe en el presupuesto real."],
      ["¿Publicáis sin exclusividad?", "Si el encargo lo dice. Aquí no hay un encargo."]
    ],
    trabajos: ["Ficha de un piso de tres dormitorios, inventada.", "Valoración de un ático, inventada.", "Local en planta baja, inventado."],
    avisos: "No envíes una referencia catastral real a este formulario. Es una demostración."
  },
  vacacional: {
    actividad: "Alquiler vacacional",
    composicion: "casa",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#f8f3ea", tx: "#2a241c", mu: "#6e6256", ac: "#2f6f73", card: "#fffdf8", ln: "#eadfce", acx: "#ffffff" },
    servicios: [
      ["Estancia corta", "Fines de semana y semanas. El calendario real no está conectado.", "desde 90 €/noche"],
      ["Llegada", "Caja de llaves o encuentro, según se escriba en la ficha.", "incluido en el ejemplo"],
      ["Ropa de cama", "Para los ocupantes declarados. Una cuna se pide antes.", "incluida en el ejemplo"],
      ["Limpieza final", "Va en el precio de ejemplo. No se suma al marcharse."]
    ],
    noHace: "No hay reserva real, ni pago, ni disponibilidad de un alojamiento existente.",
    proceso: ["Se eligen fechas de ejemplo.", "El anfitrión ficticio confirma por el medio de la ficha.", "La fianza y las normas se leen antes de pagar, en la web real."],
    preguntas: [
      ["¿Está libre en agosto?", "No se puede saber. Esta casa no existe."],
      ["¿Se admiten perros?", "Solo si la ficha lo dice. En el ejemplo, no."],
      ["¿A cuántos minutos está la playa?", "Lo que ponga la ficha. No se inventa un tiempo de coche."]
    ],
    trabajos: ["Semana de ejemplo para cuatro.", "Fin de semana de ejemplo.", "Estancia con cuna, pedida antes."],
    avisos: "Fechas, número de personas y un teléfono de ejemplo. No se cobra nada."
  },
  abogados: {
    actividad: "Abogados",
    composicion: "norma",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#f4f1ea", tx: "#1a1a1a", mu: "#5c584e", ac: "#1a1a1a", card: "#fbf9f4", ln: "#ddd6c8", acx: "#f4f1ea" },
    servicios: [
      ["Consulta", "Una hora para ver si el asunto entra en el despacho.", "desde 60 €"],
      ["Familia", "Orientación inicial. El procedimiento se presupuesta aparte.", "a consultar"],
      ["Contratos", "Revisión de un contrato breve. Un pacto largo va por horas.", "a consultar"],
      ["Reclamación", "Se lee la documentación antes de decir si se acepta.", "a consultar"]
    ],
    noHace: "No se da consejo por el formulario ni se promete el resultado de un juicio.",
    proceso: ["Se describe el asunto sin datos sensibles de terceros.", "El despacho dice si lo acepta.", "Los honorarios se escriben antes de empezar."],
    preguntas: [
      ["¿La primera consulta obliga a contratar?", "No. Sirve para ver si el despacho lleva ese asunto."],
      ["¿Publicáis casos ganados?", "No en esta web. Un resultado pasado no es una promesa."],
      ["¿Hay guardia?", "No. El horario es el de la ficha."]
    ],
    trabajos: ["Lectura de un contrato de arrendamiento de ejemplo.", "Consulta de una reclamación de cantidad.", "Orientación familiar inicial."],
    avisos: "No escribas nombres de otras personas ni documentos. Este formulario no llega a un juzgado ni a un despacho real."
  },
  fisioterapia: {
    actividad: "Fisioterapia",
    composicion: "visita",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f3f6f5", tx: "#1c2b28", mu: "#5a6d68", ac: "#2a7a6d", card: "#ffffff", ln: "#d5e3df", acx: "#ffffff" },
    servicios: [
      ["Valoración", "Se mira el motivo y se propone un plan de visitas, sin prometer el alta.", "desde 35 €"],
      ["Sesión", "Trabajo manual y ejercicio. La duración se dice al reservar.", "desde 32 €"],
      ["Deporte", "Una molestia de entrenamiento, no una urgencia hospitalaria.", "desde 35 €"],
      ["Domicilio", "Solo en los pueblos de la ficha y si se ha escrito así.", "desplazamiento aparte"]
    ],
    noHace: "No se diagnostica una lesión por mensaje ni se vende un número de sesiones cerrado como cura.",
    proceso: ["Motivo en una frase.", "Primera visita más larga.", "Las siguientes se acuerdan, no se cobran por adelantado en esta demo."],
    preguntas: [
      ["¿Necesito volante?", "En el ejemplo, no. Si un seguro lo pide, lo dice el paciente."],
      ["¿Duele?", "Puede molestar. Se para si hace falta. No hay una promesa de alivio."],
      ["¿Cuántas sesiones?", "Las que se acuerden tras la valoración. Esta página no pone un número mágico."]
    ],
    trabajos: ["Valoración de una espalda.", "Sesión de una molestia de hombro.", "Pauta de ejercicio para casa."],
    avisos: "No detalles un historial clínico. Con el motivo y el pueblo basta para este ejemplo."
  },
  panaderia: {
    actividad: "Panaderías",
    composicion: "horno",
    fuente: "Georgia, 'Times New Roman', serif",
    paleta: { bg: "#f8f1e6", tx: "#2b2118", mu: "#6f5b48", ac: "#a65324", card: "#fffaf3", ln: "#eadcc8", acx: "#fffaf3" },
    servicios: [
      ["Pan del día", "Hogaza y barra. Se acaba cuando se acaba.", "desde 1,20 €"],
      ["Encargo", "Coca o pastel para el día siguiente. Se pide antes de mediodía.", "a consultar"],
      ["Desayuno", "Café y pieza, para tomar en el local si hay sitio.", "desde 2,50 €"],
      ["Fiesta", "Bandeja para un grupo. No es un catering fuera del pueblo de ejemplo.", "a consultar"]
    ],
    noHace: "No hay reparto a domicilio ni carta de restaurante.",
    proceso: ["El pan sale por la mañana.", "El encargo se anota con nombre y hora de recogida.", "Lo que no está en el mostrador no se promete."],
    preguntas: [
      ["¿Guardáis pan por la tarde?", "En el ejemplo, no. El encargo sí se aparta con un nombre."],
      ["¿Hay pan sin gluten?", "Solo si la ficha lo dice. En esta, no, para no prometer un obrador que no existe."],
      ["¿Se puede encargar el domingo?", "Si el horario abre el sábado por la mañana, el encargo del domingo se cierra ahí."]
    ],
    trabajos: ["Hogaza del día.", "Coca de ejemplo para ocho.", "Bandeja de dulces para una merienda."],
    avisos: "Nombre, qué pieza y hora de recogida. El mostrador real no existe."
  },
  autoescuela: {
    actividad: "Autoescuelas",
    composicion: "curso",
    fuente: '"Segoe UI", sans-serif',
    paleta: { bg: "#f4f6f8", tx: "#172033", mu: "#556278", ac: "#2457c5", card: "#ffffff", ln: "#d8e0ea", acx: "#ffffff" },
    servicios: [
      ["Teórico", "Clases del permiso B en el local de ejemplo. El temario oficial no se copia aquí.", "a consultar"],
      ["Prácticas", "Clase de 45 minutos en zona urbana. El profesor y el coche son ficticios.", "desde 25 €"],
      ["Intensivo", "Un calendario corto si hay hueco. No adelanta la fecha del examen.", "a consultar"],
      ["Gestionar tasas", "Se explica cuáles paga el alumno a la administración. Esta web no las cobra."]
    ],
    noHace: "No se promete aprobar ni se reserva plaza de examen.",
    proceso: ["Se explica el permiso y los papeles.", "Se acuerdan las clases.", "El examen lo convoca la administración, no la autoescuela de ejemplo."],
    preguntas: [
      ["¿Cuántas prácticas necesito?", "Las que hagan falta para ir seguro. No hay un número que garantice el apto."],
      ["¿El precio incluye tasas?", "No. Las tasas se pagan aparte, a quien corresponda."],
      ["¿Hay coche adaptado?", "Solo si la ficha lo dice. En el ejemplo, no consta."]
    ],
    trabajos: ["Clase teórica de ejemplo.", "Práctica en poblado.", "Repaso antes de un examen, sin fecha real."],
    avisos: "Edad, permiso que te interesa y pueblo. No envíes el DNI. Aquí no hay matrícula real."
  }
};

export function sectorDe(id) {
  const s = SECTORES[id];
  if (!s) throw new Error("Sector desconocido: " + id);
  return s;
}
