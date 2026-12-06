// Registro de plantillas. Para agregar una nueva: crea lib/templates/<id>.js (mismo formato que nfc-minero.js) y agrégala aquí.
const LIST = [require('./nfc-minero')];

const get = (id) => LIST.find((t) => t.meta.id === id) || LIST[0];
const has = (id) => LIST.some((t) => t.meta.id === id);
const ids = () => LIST.map((t) => t.meta.id);
// Lo que el panel necesita saber de cada plantilla (sin el css ni el render)
const info = () => LIST.map((t) => ({ id: t.meta.id, name: t.meta.name, desc: t.meta.desc, sections: t.meta.sections, presets: Object.keys(t.presets || {}) }));

module.exports = { LIST, get, has, ids, info };
