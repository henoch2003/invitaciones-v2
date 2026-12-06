// Archivo .vcf para el botón "Guardar contacto".
const v = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

function vcard(d, url) {
  const all = [...(d.quick || [])];
  (d.sections || []).forEach((s) => all.push(...(s.items || [])));
  const uniq = (list) => [...new Set(list.filter(Boolean))];
  const tels = uniq(all.map((i) => (i.type === 'phone' ? i.tel : i.type === 'whatsapp' && i.phone ? '+' + i.phone : '')));
  const mails = uniq(all.map((i) => (i.type === 'email' ? i.email : '')));
  return [
    'BEGIN:VCARD', 'VERSION:3.0',
    'N:;' + v(d.name) + ';;;', 'FN:' + v(d.name),
    d.role ? 'TITLE:' + v(d.role) : '',
    ...tels.map((t) => 'TEL;TYPE=CELL:' + v(t)),
    ...mails.map((m) => 'EMAIL;TYPE=INTERNET:' + v(m)),
    'URL:' + url,
    d.bio ? 'NOTE:' + v(d.bio) : '',
    'END:VCARD',
  ].filter(Boolean).join('\r\n') + '\r\n';
}
module.exports = vcard;
