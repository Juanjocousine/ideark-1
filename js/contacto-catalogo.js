const servicios = new Map([
  ['web-basica', 'Web básica'],
  ['web-medida', 'Web a medida'],
  ['automatizacion', 'Chatbot y automatizaciones'],
  ['ia', 'Inteligencia artificial'],
  ['software', 'Apps y software'],
  ['crecimiento', 'Crecimiento'],
  ['saas', 'Cloud y SaaS'],
]);

const parametros = new URLSearchParams(location.search);
const servicio = servicios.get(parametros.get('servicio'));
const formulario = document.querySelector('#solicitud');
if (servicio && formulario) {
  formulario.elements.plan.value = servicio;
  formulario.elements.origen.value = parametros.get('desde') === 'portada' ? '/' : '/catalogo';
  if (parametros.get('solicitud') === 'demo') {
    formulario.elements.solicitud.value = 'demo';
    const titulo = document.querySelector('#contacto-titulo');
    if (titulo) titulo.textContent = 'Pide tu demo gratuita';
  }
}
