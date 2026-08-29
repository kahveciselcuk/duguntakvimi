/* ═══════════════════════════════════════════════
   KARE · sw.js — Çevrimdışı çalışma (service worker)
   Sürüm numarasını değiştirince tarayıcı yeni
   dosyaları indirir. Güncelleme yaptıysan artır.
   ═══════════════════════════════════════════════ */

const SURUM = 'dt-v10';

const DOSYALAR = [
  './',
  './index.html',
  './yonetim.html',
  './manifest.json',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/site.css',
  './js/firebase-config.js',
  './js/eposta-config.js',
  './js/sabitler.js',
  './js/yardimci.js',
  './js/veri.js',
  './js/icerik.js',
  './js/galeri.js',
  './js/arayuz.js',
  './js/bildirim.js',
  './js/belge.js',
  './js/takip.js',
  './js/uygulama-site.js',
  './js/musteri.js',
  './js/etkinlik.js',
  './js/finans.js',
  './js/takvim.js',
  './js/talepler.js',
  './js/raporlar.js',
  './js/isler.js',
  './js/arama.js',
  './js/site.js',
  './js/panel.js',
  './js/ayarlar.js',
  './js/uygulama.js',
  './assets/icon.svg',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SURUM)
      .then(c => c.addAll(DOSYALAR))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('Önbellek hatası:', err))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Firebase ve dış istekler önbelleğe alınmaz — her zaman ağdan
  if (e.request.method !== 'GET' ||
      url.origin !== location.origin ||
      url.hostname.includes('firebase') ||
      url.hostname.includes('googleapis')) {
    return;
  }

  // Önce ağ, olmazsa önbellek (uygulama güncel kalsın)
  e.respondWith(
    fetch(e.request)
      .then(yanit => {
        const kopya = yanit.clone();
        caches.open(SURUM).then(c => c.put(e.request, kopya)).catch(() => {});
        return yanit;
      })
      .catch(() => caches.match(e.request).then(y => y || caches.match('./index.html')))
  );
});
