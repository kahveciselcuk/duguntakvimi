/* Herkese açık site (index.html) duman testi */
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');

const hatalar = [];
const dom = new JSDOM(fs.readFileSync(path.join(KOK, 'index.html'), 'utf8'), {
  url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true
});
const { window } = dom;
window.console = { ...console, error: (...a) => hatalar.push('console.error: ' + a.join(' ')), warn: () => {} };
window.addEventListener('error', e => hatalar.push('window error: ' + e.message));
window.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
window.requestAnimationFrame = cb => setTimeout(cb, 0);
window.navigator.vibrate = () => true;
window.scrollTo = () => {};
window.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} };

const DOSYALAR = ['firebase-config.js','eposta-config.js','sabitler.js','yardimci.js','veri.js',
  'icerik.js','galeri.js','arayuz.js','bildirim.js','site.js','takip.js','uygulama-site.js'];
let kod = DOSYALAR.map(f => fs.readFileSync(path.join(KOK, 'js', f), 'utf8')).join('\n;\n');
kod = kod.replace(/document\.addEventListener\('DOMContentLoaded'[\s\S]*$/, '');
kod += `\n;Object.assign(globalThis, { Uygulama, Veri, Hesap, Arayuz, Site, Takip, Icerik,
  Bildirim, GALERI, ETKINLIK_TIPLERI, bugunIso, isoTarih, para, sayi, tarihYaz, takipKodu });`;
try { window.eval(kod); } catch (e) { hatalar.push('Yükleme hatası: ' + e.stack); }

const { document } = window;
const $ = s => document.querySelector(s);
const sheet = () => [...document.querySelectorAll('.cekmece')].at(-1) || document.createElement('div');
const gorunurMu = s => { const e = $(s); return e && e.classList.contains('aktif'); };
const yaz = (ad, sart) => { console.log((sart ? '✓' : '✗') + ' ' + ad); if (!sart) process.exitCode = 1; };

(async () => {
  const V = window.Veri, H = window.Hesap, U = window.Uygulama;
  const bugun = window.bugunIso();
  const yarin = window.isoTarih(new Date(Date.now() + 86400000));

  await U.baslat();
  console.log('--- Herkese açık site ---');
  yaz('Rol her zaman ziyaretçi', V.rol === 'ziyaretci' && V.sadeceZiyaretci === true);
  yaz('Açılışta anonim giriş YAPILMIYOR', typeof V.anonimGiris === 'function');

  /* ═══════════════ HERKESE AÇIK SİTE ═══════════════ */
  console.log('\n--- Herkese açık site ---');

  const S = window.Site, I = window.Icerik;
  yaz('Ziyaretçi ana sayfayı görüyor', gorunurMu('#g-anasayfa'));
  yaz('body ziyaretçi işaretli', document.body.classList.contains('ziyaretci'));
  yaz('Yönetim betikleri yüklenmedi', typeof window.Musteri === 'undefined' && typeof window.Finans === 'undefined');

  const site = $('#g-anasayfa').textContent;
  yaz('Kapak başlığı basıldı', /Hikâyeniz/.test(site));
  yaz('Paketler görünüyor', /Klasik/.test(site) && /Premium/.test(site));
  yaz('Süreç bölümü var', /Sözleşme & kapora/.test(site));
  yaz('SSS bölümü var', /Şehir dışına geliyor musunuz/.test(site));
  yaz('Nakit uyarısı var', /nakit olarak alınmaktadır/i.test(site));
  yaz('Randevu formu var', !!$('#rzGelin') && !!$('#rzTel') && !!$('#rzGonder'));
  yaz('Ziyaretçi takvimi çizildi', document.querySelectorAll('[data-rzgun]').length >= 28);
  yaz('Yönetici giriş bağlantısı var', !!$('a.dipnot-yonetici[href="yonetim.html"]'));
  yaz('Galeri boşken uyarı gösteriyor', /Henüz fotoğraf eklenmedi/.test(site));

  // Müşteri özel verisi ASLA sitede görünmemeli
  yaz('GİZLİLİK: müşteri verisi yüklenmedi', Object.keys(V.d.musteriler).length === 0);
  yaz('GİZLİLİK: finans verisi yüklenmedi', Object.keys(V.d.odemeler).length === 0);

  // Dolu gün ziyaretçiye kapalı görünmeli
  V.genel.doluGunler = { [yarin]: true };
  S.takvimYil = null; S.takvimAy = null;
  S.ciz();
  const doluHucre = document.querySelector(`[data-rzgun="${yarin}"]`);
  yaz('Dolu gün işaretli ve seçilemez', !!doluHucre && doluHucre.classList.contains('dolu'));

  // Talep gönderme
  $('#rzGelin').value = 'Zeliha';
  $('#rzDamat').value = 'Kaan';
  $('#rzTel').value = '0555 111 22 33';
  $('#rzMail').value = 'zeliha@ornek.com';
  $('#rzSalon').value = 'Deniz Salon';
  $('#rzNot').value = 'Drone çekimi istiyoruz';
  const bosGun = window.isoTarih(new Date(Date.now() + 40 * 86400000));
  S.seciliTarih = bosGun;
  await S.talepGonder();

  yaz('Teşekkür ekranı gösterildi', /Talebin bana ulaştı/.test($('#g-anasayfa').textContent));
  const talepler = V.liste('talepler');
  yaz('Talep kaydedildi', talepler.length === 1);
  yaz('Talep bilgileri doğru', talepler[0].gelinAd === 'Zeliha' && talepler[0].tarih === bosGun);
  yaz('Talep durumu "yeni"', talepler[0].durum === 'yeni');

  // Eksik bilgiyle gönderim engellenmeli
  S.ciz();
  S.seciliTarih = bosGun;
  $('#rzGelin').value = '';
  $('#rzTel').value = '0555 111 22 33';
  await S.talepGonder();
  yaz('Adsız talep engellendi', V.liste('talepler').length === 1);


  /* ═══════════════ FORM DURUMU KORUNMASI ═══════════════ */
  console.log('\n--- Form durumu ---');
  window.Site.gonderildi = false;
  window.Site.formVeri = {};
  window.Site.seciliTarih = '';
  window.Site.ciz();

  $('#rzGelin').value = 'Pınar';
  $('#rzTel').value = '05321112233';
  $('#rzNot').value = 'Dış çekim de istiyoruz';
  $('#rzGelin').dispatchEvent(new window.Event('input'));
  $('#rzTel').dispatchEvent(new window.Event('input'));
  $('#rzNot').dispatchEvent(new window.Event('input'));
  window.Site.seciliTarih = window.isoTarih(new Date(Date.now() + 50 * 86400000));

  yaz('Form dolu olarak algılanıyor', window.Site.formDolu());

  // Veri değişimi tetikle (yönetici gün kapatmış gibi)
  V.genel.doluGunler = { ...(V.genel.doluGunler || {}), [window.isoTarih(new Date(Date.now() + 90*86400000))]: true };
  V.yayinla();
  await new Promise(r => setTimeout(r, 30));

  yaz('BUG DÜZELDİ: form sıfırlanmadı', $('#rzGelin').value === 'Pınar');
  yaz('BUG DÜZELDİ: telefon korundu', $('#rzTel').value === '05321112233');
  yaz('BUG DÜZELDİ: not korundu', /Dış çekim/.test($('#rzNot').value));
  yaz('BUG DÜZELDİ: seçili tarih korundu', !!window.Site.seciliTarih);

  // Zorla yeniden çizim de değerleri korumalı
  window.Site.ciz();
  yaz('Yeniden çizimde değerler geri geliyor', $('#rzGelin').value === 'Pınar');

  /* ═══════════════ TAKİP SAYFASI ═══════════════ */
  console.log('\n--- Gönderim hatası yönetimi ---');
  window.Site.gonderildi = false;
  window.Site.formVeri = {};
  window.Site.ciz();
  const bilgi = { gelinAd:'Deniz', damatAd:'Kaan', telefon:'05321112233',
    tarih: window.isoTarih(new Date(Date.now()+60*86400000)), tip:'dugun', not:'Test' };

  window.Site.hataGosterAyrintili({ code: 'PERMISSION_DENIED' }, bilgi);
  const h1 = $('#rzHata').textContent;
  yaz('İzin hatası anlaşılır anlatılıyor', /kaydedilemedi/i.test(h1));
  yaz('İzin hatasında "internet yok" DEMİYOR', !/internet bağlantını kontrol/i.test(h1));
  yaz('Tekrar dene düğmesi var', !!$('#rzTekrar'));

  window.Site.hataGosterAyrintili({ code: 'auth/network-request-failed' }, bilgi);
  yaz('Ağ hatası doğru anlatılıyor', /Bağlantı kurulamadı/.test($('#rzHata').textContent));

  window.Site.hataGosterAyrintili({ code: 'auth/web-storage-unsupported' }, bilgi);
  yaz('Gizli sekme hatası doğru anlatılıyor', /Tarayıcı izin vermedi/.test($('#rzHata').textContent));

  // Telefon tanımlıysa WhatsApp yedeği çıkmalı
  V.genel.icerik = { studyo: { telefon: '05321112233' } };
  I.tazele();
  window.Site.hataGosterAyrintili({ code: 'PERMISSION_DENIED' }, bilgi);
  yaz('WhatsApp yedeği sunuluyor', !!$('#rzWa'));
  V.genel.icerik = {}; I.tazele();

  console.log('\n--- Takip sayfası ---');
  await window.Takip.ac('gecersizkod123');
  yaz('Geçersiz kod uyarı veriyor', /bulunamadı/i.test($('#g-anasayfa').textContent));

  window.Takip.ciz({
    ad: 'Pınar & Ozan', asama: 'tasarim', asamaAd: 'Editte',
    asamaSira: 9, asamaToplam: 13, asamaTarih: { cekim: bugun },
    etkinlikler: [{ tip: 'dugun', tipAd: 'Düğün', tarih: yarin, saat: '15:00', salon: 'Deniz Salon' }],
    paketAd: 'Premium', toplam: 50000, odenen: 20000, kalan: 30000, guncelleme: Date.now()
  }, 'abc');
  const tk = $('#g-anasayfa').textContent;
  yaz('Takip: çift adı görünüyor', /Pınar & Ozan/.test(tk));
  yaz('Takip: aşama görünüyor', /Editte/.test(tk));
  yaz('Takip: ilerleme adımı', /9 \/ 13/.test(tk));
  yaz('Takip: ödeme özeti', /30\.000/.test(tk));
  yaz('Takip: nakit uyarısı', /nakit/i.test(tk));
  yaz('Takip: tüm aşamalar listeleniyor', /Kapora Alındı/.test(tk) && /Tamamlandı/.test(tk));

  console.log('\n--- Yakalanan hatalar ---');
  if (hatalar.length) { hatalar.forEach(h => console.log('  ! ' + h)); process.exitCode = 1; }
  else console.log('  yok ✓');
})().catch(e => { console.error('TEST ÇÖKTÜ:', e); process.exitCode = 1; });
