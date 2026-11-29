// Archivos (fotos, música, videos) en Vercel Blob. Si Blob no está conectado, estas funciones no hacen nada.
function lib() { return require('@vercel/blob'); }
const ready = () => !!process.env.BLOB_READ_WRITE_TOKEN;

async function delUrls(urls) {
  const list = (urls || []).filter((u) => typeof u === 'string' && /^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(u));
  if (!list.length || !ready()) return;
  try { await lib().del(list); } catch (e) { console.error('blob del', e.message); }
}

async function delPrefix(prefix) {
  if (!ready()) return 0;
  let n = 0, cursor;
  try {
    do {
      const r = await lib().list({ prefix, cursor, limit: 500 });
      const urls = r.blobs.map((b) => b.url);
      if (urls.length) { await lib().del(urls); n += urls.length; }
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
  } catch (e) { console.error('blob delPrefix', e.message); }
  return n;
}

module.exports = { ready, delUrls, delPrefix };
