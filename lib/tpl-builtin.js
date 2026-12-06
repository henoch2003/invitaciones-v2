// Plantillas incluidas de fábrica. "data" son los cambios sobre la tarjeta base; lo que no aparece queda como en la base.
// design.* usa los ids del catálogo (videos, fondos, paletas, música).
const T = [
  {
    id: 'tpl-boda-salvia', name: 'Boda clásica · verde salvia', kind: 'boda', thumb: '/assets/tpl/tpl-boda-salvia.jpg',
    desc: 'Rosas, dorado y verde salvia. La tarjeta base.',
    data: {
      design: { videoId: '', bgId: 'bg-rosas-argollas', paletteId: 'pal-salvia', musicId: 'mus-boda-1', skin: 'suave' },
      fonts: { names: 'great-vibes', head: 'marcellus' }, calendar: { style: 'clasico' },
    },
  },
];
module.exports = T.concat(require('./exact').catalogEntries).map((t) => ({ ...t, desc: t.desc || '' }));
