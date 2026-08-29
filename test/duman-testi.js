const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');

const hatalar = [];
const dom = new JSDOM(fs.readFileSync(path.join(KOK,'index.html'),'utf8'), {
  url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true
});
const { window } = dom;

// Konsol hatalarını yakala
window.console = { ...console, error: (...a)=>{ hatalar.push('console.error: '+a.join(' ')); }, warn: ()=>{} };
window.addEventListener('error', e => hatalar.push('window error: '+e.message));

// Tarayıcı eksikleri
window.matchMedia = () => ({ matches:false, addEventListener(){}, removeEventListener(){} });
window.requestAnimationFrame = cb => setTimeout(cb, 0);
window.navigator.vibrate = () => true;

window.scrollTo = () => {};

// firebase yok → yerel mod
// Tarayıcıda dosyalar tek global kapsamı paylaşır; eval'de bunu taklit etmek için
// hepsini TEK bir eval içinde birleştiriyoruz.
const DOSYALAR = ['firebase-config.js','sabitler.js','yardimci.js','veri.js','arayuz.js',
  'musteri.js','etkinlik.js','finans.js','takvim.js','panel.js','ayarlar.js','uygulama.js'];
let kod = DOSYALAR.map(f => fs.readFileSync(path.join(KOK,'js',f),'utf8')).join('\n;\n');
// Otomatik başlatmayı testte devre dışı bırak (elle çağıracağız)
kod = kod.replace(/document\.addEventListener\('DOMContentLoaded'[\s\S]*$/, '');
kod += `\n;Object.assign(globalThis, { Uygulama, Veri, Hesap, Arayuz, Musteri, Etkinlik,
  Finans, Takvim, Panel, Ayarlar, KOLEKSIYONLAR, bugunIso, isoTarih, para, sayi });`;
try { window.eval(kod); }
catch (e) { hatalar.push('Yükleme hatası: ' + e.stack); }

const { document } = window;
const $ = s => document.querySelector(s);
const sheet = () => [...document.querySelectorAll('.cekmece')].at(-1) || document.createElement('div');
const gorunurMu = s => { const e=$(s); return e && e.classList.contains('aktif'); };
const yaz = (ad, sart) => { console.log((sart?'✓':'✗')+' '+ad); if(!sart) process.exitCode=1; };

(async () => {
  await window.Uygulama.baslat();

  yaz('Uygulama açıldı, panel görünür', gorunurMu('#g-panel'));
  yaz('Boş durum mesajı çıktı', /hoş geldin/i.test($('#g-panel').textContent));

  // --- Müşteri ekle ---
  const V = window.Veri, H = window.Hesap, U = window.Uygulama;
  const mid = V.yaz('musteriler', {
    gelinAd:'Ayşe', gelinSoyad:'Yılmaz', damatAd:'Mehmet', damatSoyad:'Yılmaz',
    gelinTel:'05321112233', email:'ayse@ornek.com', kaynak:'Instagram',
    instagram:'@ayse', gelinAdres:'Kadıköy', asama:'sozlesme', asamaTarih:{sozlesme:'2026-08-01'},
    not:'Drone çekimi isteniyor',
    paket:{ ad:'Premium', kalemler:[{ad:'Fotoğraf çekimi',adet:1,fiyat:35000},{ad:'Albüm',adet:2,fiyat:6000}], indirim:2000 }
  });
  const bugun = window.bugunIso();
  const yarin = window.isoTarih(new Date(Date.now()+86400000));
  V.yaz('etkinlikler', { musteriId:mid, tip:'dugun', tarih:yarin, saat:'16:00', salonAd:'Grand Balo',
    salonAdres:'İstanbul', gelinHazirlikSaat:'11:00', gelinHazirlikYer:'Studio Kuaför',
    nikahSaat:'15:00', ekip:[{ad:'Emre',rol:'Kameraman',hakedis:4000}] });
  V.yaz('odemeler', { musteriId:mid, tur:'kapora', tutar:15000, tarih:bugun, yontem:'Nakit' });
  V.yaz('taksitler',{ musteriId:mid, tutar:20000, tarih:'2026-01-10', odendi:false });
  V.yaz('randevular',{ musteriId:mid, tip:'Fotoğraf seçimi', tarih:yarin, saat:'12:00' });
  V.yaz('giderler', { musteriId:mid, tur:'Matbaa / albüm', tutar:5000, tarih:bugun });

  // ikinci müşteri — aynı güne çakışma
  const mid2 = V.yaz('musteriler', { gelinAd:'Zeynep', damatAd:'Can', asama:'teklif', gelinTel:'05339998877' });
  V.yaz('etkinlikler', { musteriId:mid2, tip:'kina', tarih:yarin, salonAd:'Kına Evi' });

  // --- Her görünümü çiz ---
  for (const g of ['panel','musteriler','takvim','finans','ayarlar']) {
    try { U.git(g); yaz(`Görünüm çizildi: ${g}`, gorunurMu('#g-'+g) && $('#g-'+g).innerHTML.length > 200); }
    catch (e) { hatalar.push(`${g} çizilemedi: ${e.stack}`); yaz(`Görünüm çizildi: ${g}`, false); }
  }

  U.git('panel');
  const panelMetin = $('#g-panel').textContent;
  yaz('Panelde çakışma uyarısı var', /Çakışma/.test(panelMetin));
  yaz('Panelde geciken ödeme uyarısı var', /gecikmiş/.test(panelMetin));
  yaz('Panelde yaklaşan çekim listelendi', /Grand Balo/.test(panelMetin));

  U.git('detay', { id: mid });
  const detay = $('#g-detay').textContent;
  yaz('Detay: isim doğru', /Ayşe & Mehmet Yılmaz/.test(detay));
  yaz('Detay: sözleşme tutarı', /45\.000/.test(detay));
  yaz('Detay: kalan borç', /30\.000/.test(detay));
  yaz('Detay: paket kalemi', /Albüm/.test(detay));
  yaz('Detay: iş akışı aşamaları', /Sözleşme imzalandı/.test(detay) && /Teslim edildi/.test(detay));
  yaz('Detay: yaklaşan çekim uyarısı', /yarın/i.test(detay));

  U.git('musteriler');
  yaz('Liste: iki müşteri var', /Ayşe/.test($('#g-musteriler').textContent) && /Zeynep/.test($('#g-musteriler').textContent));
  window.Musteri.arama = 'zeynep'; window.Musteri.listeCiz();
  yaz('Arama çalışıyor', !/Ayşe/.test($('#g-musteriler').textContent) && /Zeynep/.test($('#g-musteriler').textContent));
  window.Musteri.arama = '0533'; window.Musteri.listeCiz();
  yaz('Telefonla arama çalışıyor', /Zeynep/.test($('#g-musteriler').textContent));
  window.Musteri.arama=''; window.Musteri.filtre='borclu'; window.Musteri.listeCiz();
  yaz('Borçlu filtresi', /Ayşe/.test($('#g-musteriler').textContent));
  window.Musteri.filtre='hepsi';

  U.git('finans');
  window.Finans.sekme='alacak'; window.Finans.ciz();
  yaz('Finans: alacak listesi', /30\.000/.test($('#g-finans').textContent));
  window.Finans.sekme='hareket'; window.Finans.ciz();
  yaz('Finans: hareketler', /Kapora/.test($('#g-finans').textContent) && /Matbaa/.test($('#g-finans').textContent));
  window.Finans.sekme='ozet'; window.Finans.ciz();
  yaz('Finans: özet grafiği', /yılı tahsilat/.test($('#g-finans').textContent));

  U.git('takvim');
  yaz('Takvim: ay adı basıldı', document.querySelectorAll('.tk-hucre[data-gun]').length >= 28);
  window.Takvim.secili = yarin; window.Takvim.ciz();
  yaz('Takvim: çakışma uyarısı', /Çakışma/.test($('#g-takvim').textContent));

  // --- Çekmeceler / formlar ---
  window.Musteri.formAc();
  yaz('Müşteri formu açıldı', !!sheet().querySelector('#f_gelinAd'));
  window.Arayuz.ustCekmeceyiKapat();

  window.Musteri.formAc(V.al('musteriler', mid));
  const doluAd = sheet().querySelector('#f_gelinAd');
  yaz('Düzenleme formu değerlerle doldu', doluAd && doluAd.value === 'Ayşe');
  yaz('Silme düğmesi var', !!sheet().querySelector('#formSil'));
  window.Arayuz.ustCekmeceyiKapat();

  window.Musteri.paketDuzenle(V.al('musteriler', mid));
  yaz('Paket düzenleyici açıldı', /43\.000|45\.000/.test(sheet().textContent));
  window.Arayuz.ustCekmeceyiKapat();

  window.Finans.odemeFormu(null, mid);
  yaz('Ödeme formu açıldı', !!sheet().querySelector('#f_tutar'));
  window.Arayuz.ustCekmeceyiKapat();

  window.Etkinlik.formAc(null, mid);
  yaz('Çekim formu açıldı', !!sheet().querySelector('#f_salonAd'));
  window.Arayuz.ustCekmeceyiKapat();

  window.Etkinlik.formAc({ tarih: yarin, tip: 'dugun' }, null, ()=>{});
  const cek = sheet();
  yaz('Takvimden ekleme "Yeni Çekim" olmalı', /Yeni Çekim/.test(cek.querySelector('h2').textContent));
  yaz('Dolu tarih uyarısı çıktı', /dolu/i.test(cek.textContent));
  window.Arayuz.ustCekmeceyiKapat();

  window.Takvim.musaitlikKontrol();
  yaz('Müsaitlik kontrolü çalıştı', /DOLU|müsait/i.test(sheet().textContent));
  window.Arayuz.ustCekmeceyiKapat();

  const et = V.liste('etkinlikler').find(e=>e.musteriId===mid);
  window.Etkinlik.detayAc(et.id);
  const cd = sheet().textContent;
  yaz('Çekim detayı: gün planı sıralı', cd.indexOf('11:00') < cd.indexOf('15:00') && cd.indexOf('15:00') < cd.indexOf('16:00'));
  yaz('Çekim detayı: ekip listelendi', /Emre/.test(cd));
  window.Arayuz.ustCekmeceyiKapat();

  window.Uygulama.musteriMenusu(V.al('musteriler', mid));
  yaz('Müşteri menüsü açıldı', sheet().querySelectorAll('.eylem').length === 7);
  window.Arayuz.ustCekmeceyiKapat();

  window.Musteri.mesajSec(V.al('musteriler', mid));
  yaz('WhatsApp şablonları listelendi', sheet().querySelectorAll('.eylem').length === 6);
  window.Arayuz.ustCekmeceyiKapat();

  // Ayarlar
  U.git('ayarlar');
  window.Ayarlar.firebaseRehber();
  yaz('Firebase rehberi açıldı', /Realtime Database/.test(sheet().textContent));
  window.Arayuz.ustCekmeceyiKapat();

  // Geri gitme
  U.git('musteriler'); U.git('detay',{id:mid}); U.geri();
  yaz('Geri tuşu çalışıyor', gorunurMu('#g-musteriler'));

  // PIN kilidi
  window.Ayarlar.yaz({ pinAcik:true, pin:'1234' });
  U.kilitAc();
  yaz('Kilit ekranı açıldı', !$('#kilit').classList.contains('gizli') && document.querySelectorAll('.tus[data-n]').length === 10);
  U.pinGirdi = '9999'; U.pinKontrol();
  yaz('Yanlış PIN reddedildi', /Yanlış/.test($('#pinHata').textContent));
  U.pinGirdi = '1234'; U.pinKontrol();
  yaz('Doğru PIN kabul edildi', $('#kilit').classList.contains('gizli'));
  window.Ayarlar.yaz({ pinAcik:false, pin:'' });

  console.log('\n--- Yakalanan hatalar ---');
  if (hatalar.length) { hatalar.forEach(h => console.log('  ! ' + h)); process.exitCode = 1; }
  else console.log('  yok ✓');
})().catch(e => { console.error('TEST ÇÖKTÜ:', e); process.exitCode = 1; });
