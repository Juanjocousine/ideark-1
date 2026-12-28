// Descarga los envíos de los formularios directamente de Netlify (solo lectura), para no tener
// que exportarlos a mano desde el panel. No cambia nada en Netlify ni en la web.
// Necesita dos variables de entorno, que nunca se guardan en el repositorio:
//   NETLIFY_AUTH_TOKEN  token personal de Netlify (Usuario → Applications → Personal access tokens)
//   NETLIFY_SITE_ID     id del sitio de ideark.es (Site configuration → Site details → Site ID)
const API = "https://api.netlify.com/api/v1";
export const FORMULARIOS = ["contacto-ideark", "chatbot"];
const POR_PAGINA = 100;
const MAX_PAGINAS = 50; // 5.000 envíos por formulario: de sobra, y un fallo de la API no deja un bucle sin fin

const ID = /^[\w-]{6,64}$/;

async function pedir(ruta, { token, fetch }) {
  const r = await fetch(`${API}${ruta}`, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "ideark-alta (solo lectura)" } });
  if (r.status === 401 || r.status === 403) throw new Error("Netlify rechaza el token (401/403): revisa NETLIFY_AUTH_TOKEN");
  if (r.status === 404) throw new Error("Netlify no encuentra el sitio o el formulario (404): revisa NETLIFY_SITE_ID");
  if (r.status === 429) throw new Error("Netlify pide esperar (429): vuelve a lanzarlo en un minuto");
  if (!r.ok) throw new Error(`Netlify respondió ${r.status}`);
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error("respuesta inesperada de Netlify (no es una lista)");
  return j;
}

/**
 * Devuelve los envíos verificados (Netlify deja fuera el spam) de los formularios pedidos, con
 * `id`, `form_name`, `created_at` y `data`, listos para `procesar()`. `.formulariosSinEncontrar`
 * dice qué formularios no existen en el sitio.
 */
export async function descargarEnvios({ token, siteId, formularios = FORMULARIOS, fetch = globalThis.fetch } = {}) {
  if (!token || typeof token !== "string") throw new Error("falta NETLIFY_AUTH_TOKEN");
  if (!siteId || !ID.test(String(siteId))) throw new Error("falta NETLIFY_SITE_ID o no es válido");
  const formas = await pedir(`/sites/${encodeURIComponent(siteId)}/forms`, { token, fetch });
  const envios = [];
  envios.formulariosSinEncontrar = [];
  for (const nombre of formularios) {
    const f = formas.find((x) => x && x.name === nombre);
    if (!f || !ID.test(String(f.id))) { envios.formulariosSinEncontrar.push(nombre); continue; }
    for (let pagina = 1; pagina <= MAX_PAGINAS; pagina++) {
      const lote = await pedir(`/forms/${encodeURIComponent(f.id)}/submissions?per_page=${POR_PAGINA}&page=${pagina}`, { token, fetch });
      for (const s of lote) if (s && typeof s === "object") envios.push({ id: s.id, form_name: nombre, created_at: s.created_at, data: s.data });
      if (lote.length < POR_PAGINA) break;
      if (pagina === MAX_PAGINAS) throw new Error(`más de ${MAX_PAGINAS * POR_PAGINA} envíos en «${nombre}»: exporta a mano y usa el archivo`);
    }
  }
  return envios;
}
