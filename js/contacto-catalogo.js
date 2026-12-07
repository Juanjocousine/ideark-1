const servicios = new Map([
  ['web-basica', 'Web básica'],
  ['web-medida', 'Web a medida'],
  ['automatizacion', 'Chatbot y automatizaciones'],
  ['ia', 'Inteligencia artificial'],
  ['software', 'Apps y software'],
  ['crecimiento', 'Crecimiento'],
  ['saas', 'Cloud y SaaS'],
]);

const servicio = servicios.get(new URLSearchParams(location.search).get('servicio'));
const formulario = document.querySelector('#solicitud');
if (servicio && formulario) {
  formulario.elements.plan.value = servicio;
  formulario.elements.origen.value = '/catalogo';
}
