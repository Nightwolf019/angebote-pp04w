const LAGER = 'prospekte-seite-v1', SEITE = new URL('./', self.location).href;
async function holen() {
  const antwort = await fetch(SEITE, { cache: 'no-store' });
  if (!antwort.ok) throw new Error('HTTP ' + antwort.status);
  await antwort.clone().arrayBuffer();  // nur vollstaendig geladene Seiten gelten
  try { await (await caches.open(LAGER)).put(SEITE, antwort.clone()); } catch (e) {}  // Speicher voll: neue Seite trotzdem zeigen
  return antwort;
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(holen()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.mode !== 'navigate' || (url !== SEITE && url !== SEITE + 'index.html')) return;
  const netz = holen();
  e.waitUntil(netz.catch(() => {}));  // kommt die neue Seite spaeter an, gilt sie beim naechsten Start
  e.respondWith((async () => {
    const kopie = await caches.open(LAGER).then(l => l.match(SEITE)).catch(() => null);
    if (!kopie) return netz;
    const warten = new Promise(r => setTimeout(() => r(kopie), 4000));
    return Promise.race([netz.catch(() => kopie), warten]);
  })());
});
