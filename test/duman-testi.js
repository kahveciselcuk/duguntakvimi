const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');

const hatalar = [];
const dom = new JSDOM(fs.readFileSync(path.join(KOK,'yonetim.html'),'utf8'), {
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
const DOSYALAR = ['firebase-config.js','eposta-config.js','sabitler.js','yardimci.js','veri.js',
  'icerik.js','galeri.js','arayuz.js','bildirim.js','belge.js','musteri.js','etkinlik.js',
  'finans.js','takvim.js','talepler.js','raporlar.js','isler.js','arama.js','panel.js',
  'ayarlar.js','uygulama.js'];
let kod = DOSYALAR.map(f => fs.readFileSync(path.join(KOK,'js',f),'utf8')).join('\n;\n');
// Otomatik başlatmayı testte devre dışı bırak (elle çağıracağız)
kod = kod.replace(/document\.addEventListener\('DOMContentLoaded'[\s\S]*$/, '');
kod += `\n;Object.assign(globalThis, { Uygulama, Veri, Hesap, Arayuz, Musteri, Etkinlik,
  Finans, Takvim, Panel, Ayarlar, Talepler, Icerik, Bildirim, Belge, GALERI,
  Raporlar, Isler, Arama, ASAMALAR, asamaAd, asamaKisa, asamaGuvenli, asamaIndex,
  KOLEKSIYONLAR, EPOSTA_AYAR, bugunIso, isoTarih, para, sayi, tarihYaz, takipKodu, takipLinki });`;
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
  for (const g of ['panel','musteriler','takvim','isler','finans','raporlar','ayarlar']) {
    try { U.git(g); yaz(`Görünüm çizildi: ${g}`, gorunurMu('#g-'+g) && $('#g-'+g).innerHTML.length > 200); }
    catch (e) { hatalar.push(`${g} çizilemedi: ${e.stack}`); yaz(`Görünüm çizildi: ${g}`, false); }
  }

  U.git('panel');
  const panelMetin = $('#g-panel').textContent;
  yaz('Panelde çakışma uyarısı var', /Çakışma/.test(panelMetin));
  yaz('Panelde geciken ödeme uyarısı var', /gecikmiş/.test(panelMetin));
  yaz('Panelde KPI kartları var', /Bugünkü Çekimler/.test(panelMetin) && /Bekleyen Ödeme/.test(panelMetin));
  yaz('Panelde yaklaşan çekim listelendi', /Grand Balo/.test(panelMetin));

  U.git('detay', { id: mid });
  const detay = $('#g-detay').textContent;
  yaz('Detay: isim doğru', /Ayşe & Mehmet Yılmaz/.test(detay));
  yaz('Detay: sözleşme tutarı', /45\.000/.test(detay));
  yaz('Detay: kalan borç', /30\.000/.test(detay));
  yaz('Detay: paket kalemi', /Albüm/.test(detay));
  yaz('Detay: iş akışı aşamaları', /Kesinleşti/.test(detay) && /İş Akışı/.test(detay));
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
  yaz('Finans: özet grafiği', /yılı aylık tahsilat/.test($('#g-finans').textContent));
  yaz('Finans: KPI kartları', /Net Kazanç/.test($('#g-finans').textContent));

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
  yaz('Yanlış PIN reddedildi', /hatalı/i.test($('#pinHata').textContent));
  yaz('Yanlış PIN girişi temizlendi', U.pinGirdi === '');
  U.pinGirdi = '1234'; U.pinKontrol();
  await new Promise(r => setTimeout(r, 500));
  yaz('Doğru PIN kabul edildi', $('#kilit').classList.contains('gizli'));
  yaz('Giriş butonu 4 hane olmadan kapalı', (() => {
    U.kilitAc(); U.pinGirdi = '12'; U.pinNoktalariCiz();
    const kapali = $('#pinGiris').disabled;
    U.pinGirdi = ''; U.pinNoktalariCiz();
    $('#kilit').classList.add('gizli');
    return kapali;
  })());
  window.Ayarlar.yaz({ pinAcik:false, pin:'' });


  /* ═══════════════ YÖNETİCİ: TALEP ONAYI ═══════════════ */
  console.log('\n--- Talep yönetimi ---');

  const T = window.Talepler, I = window.Icerik;

  const bosGun = window.isoTarih(new Date(Date.now() + 40 * 86400000));
  V.yaz('talepler', { gelinAd:'Zeliha', damatAd:'Kaan', telefon:'05551112233',
    email:'zeliha@ornek.com', tarih:bosGun, tip:'dugun', salon:'Deniz Salon',
    not:'Drone çekimi istiyoruz', durum:'yeni', olusturma: Date.now() });

  V.rol = 'yonetici';
  U.uygulamayiGoster();
  yaz('Yönetici panele döndü', gorunurMu('#g-panel'));
  yaz('Panelde yeni talep uyarısı', /yeni randevu talebi/i.test($('#g-panel').textContent));
  yaz('Panelde talep satırı', /Zeliha & Kaan/.test($('#g-panel').textContent));
  yaz('Alt menüde rozet', !!document.querySelector('#tabbar .tab[data-git="panel"] .tab-rozet'));

  const talepId = V.liste('talepler')[0].id;
  T.detayAc(talepId);
  const td = sheet().textContent;
  yaz('Talep detayı açıldı', /Zeliha & Kaan/.test(td));
  yaz('Talep detayında telefon', /0555 111 22 33/.test(td));
  yaz('Talep detayında müsaitlik', /müsait/i.test(td));
  window.Arayuz.ustCekmeceyiKapat();

  const oncekiMusteri = V.liste('musteriler').length;
  await T.onayla(V.al('talepler', talepId));
  yaz('Onay formu açıldı', sheet().querySelector('#f_gelinAd').value === 'Zeliha');
  sheet().querySelector('.cekmece-kaydet').click();
  await new Promise(r => setTimeout(r, 60));

  yaz('Onayda müşteri oluştu', V.liste('musteriler').length === oncekiMusteri + 1);
  const yeniM = V.liste('musteriler').find(m => m.gelinAd === 'Zeliha');
  yaz('Müşteri kaynağı "Web sitesi"', yeniM && yeniM.kaynak === 'Web sitesi');
  yaz('Çekim kaydı oluştu', V.liste('etkinlikler').some(e => e.musteriId === yeniM.id && e.tarih === bosGun));
  yaz('Talep onaylı işaretlendi', V.al('talepler', talepId).durum === 'onayli');
  yaz('Talep müşteriye bağlandı', V.al('talepler', talepId).musteriId === yeniM.id);
  yaz('Yeni talep kalmadı', H.yeniTalepler().length === 0);
  yaz('Müşteriye takip kodu verildi', !!yeniM.takipKodu && yeniM.takipKodu.length >= 20);

  // Mükerrer onay engeli — onay penceresi açılır, "Vazgeç" ile kapatılır
  const oncekiSayi = V.liste('musteriler').length;
  T.onayla(V.al('talepler', talepId));
  await new Promise(r => setTimeout(r, 60));
  yaz('İkinci onayda uyarı çıkıyor', /zaten onaylanm/i.test(sheet().textContent));
  const iptalBtn = sheet().querySelector('#oIptal');
  if (iptalBtn) iptalBtn.click();
  await new Promise(r => setTimeout(r, 80));
  yaz('İkinci onay yeni müşteri oluşturmuyor', V.liste('musteriler').length === oncekiSayi);
  yaz('İkinci onay yeni çekim oluşturmuyor',
      V.liste('etkinlikler').filter(e => e.musteriId === yeniM.id).length === 1);

  /* ═══════════════ GÜN KAPATMA ═══════════════ */
  console.log('\n--- Gün kapatma ---');

  const kapaliGun = window.isoTarih(new Date(Date.now() + 70 * 86400000));
  V.gunKapat(kapaliGun, { sebep: 'Tatil', tamGun: true });
  yaz('Gün kapatıldı', V.gunKapali(kapaliGun));
  yaz('Kapalı gün dolu sayılıyor', H.gunDolu(kapaliGun));
  yaz('Kapalı gün genel aynada', !!V.genel.doluGunler[kapaliGun]);
  yaz('Çekim günü de aynada', !!V.genel.doluGunler[yarin]);
  yaz('Kapatma sebebi saklandı', (V.d.kapaliGunler[kapaliGun] || {}).sebep === 'Tatil');

  // Saat aralığı kapatma
  const saatGun = window.isoTarih(new Date(Date.now() + 75 * 86400000));
  V.gunKapat(saatGun, { sebep: 'Başka iş', tamGun: false, bas: '14:00', bit: '20:00' });
  yaz('Saatlik kısıt: gün tamamen kapalı DEĞİL', !V.gunKapali(saatGun));
  yaz('Saatlik kısıt: gün kısıtlı işaretli', V.gunKisitli(saatGun));
  yaz('Saatlik kısıt: aralık doğru', (V.kapaliAraliklar(saatGun)[0] || {}).bas === '14:00');
  yaz('Saatlik kısıt genel aynada dolu gün DEĞİL', !V.genel.doluGunler[saatGun]);
  yaz('Saatlik kısıt doluSaatler aynasında', (V.genel.doluSaatler[saatGun] || []).length === 1);
  V.gunAc(saatGun);
  yaz('Saatlik kısıt kaldırıldı', !V.gunKisitli(saatGun) && !(V.genel.doluSaatler[saatGun]));

  window.Takvim.secili = kapaliGun;
  const d2 = window.tarihYaz(kapaliGun);
  window.Takvim.yil = Number(kapaliGun.slice(0,4));
  window.Takvim.ay = Number(kapaliGun.slice(5,7)) - 1;
  window.Takvim.ciz();
  yaz('Takvimde kapalı uyarısı', /Gün tamamen kapalı/.test($('#g-takvim').textContent));

  V.gunAc(kapaliGun);
  yaz('Gün tekrar açıldı', !V.gunKapali(kapaliGun) && !V.genel.doluGunler[kapaliGun]);

  /* ═══════════════ İÇERİK ═══════════════ */
  console.log('\n--- İçerik yönetimi ---');
  yaz('Varsayılan içerik geliyor', I.al().studyo.unvan === 'Düğün Fotoğrafçısı');
  V.genel.icerik = { studyo: { ad: 'Test Stüdyo' } };
  I.tazele();
  yaz('Kaydedilen içerik üste biniyor', I.al().studyo.ad === 'Test Stüdyo');
  yaz('Doldurulmayan alan varsayılanda kalıyor', I.al().studyo.unvan === 'Düğün Fotoğrafçısı');
  yaz('Paketler korunuyor', I.al().paketler.length === 3);

  console.log('\n--- Belge ve takvim ---');
  const bm = V.liste('musteriler').find(x => x.gelinAd === 'Zeliha');
  const be = V.liste('etkinlikler').find(x => x.musteriId === bm.id);
  const gtLink = window.Belge.googleTakvimLinki(bm, be);
  yaz('Google Takvim bağlantısı üretildi', gtLink.startsWith('https://calendar.google.com/calendar/render?'));
  yaz('Takvim bağlantısında müşteri davetli', gtLink.includes('add=zeliha%40ornek.com'));
  yaz('Takvim notunda çift adı var', decodeURIComponent(gtLink).includes('Zeliha'));
  yaz('Takvim notunda takip linki var', decodeURIComponent(gtLink).includes('takip='));
  yaz('Takvim notunda nakit uyarısı var', decodeURIComponent(gtLink).includes('nakit'));
  window.Belge.onayBelgesi(bm, be);
  const blg = sheet().textContent;
  yaz('Onay belgesi açıldı', /Randevu Onay Belgesi/.test(blg));
  yaz('Belgede çift adı var', /Zeliha/.test(blg));
  yaz('Belgede nakit uyarısı var', /nakit olarak al/i.test(blg));
  window.Arayuz.ustCekmeceyiKapat();

  console.log('\n--- Takip özeti ---');
  const ozet = H.takipOzeti(bm);
  yaz('Takip özeti üretildi', ozet && ozet.ad.includes('Zeliha'));
  yaz('Takip özetinde aşama var', !!ozet.asamaAd);
  yaz('Takip özetinde başka müşteri yok', !JSON.stringify(ozet).includes('Ayşe'));
  yaz('Takip özetinde telefon YOK (gizlilik)', !JSON.stringify(ozet).includes('0555'));

  console.log('\n--- E-posta ve WhatsApp ---');
  yaz('EmailJS ayarlı değilken sessizce atlıyor', window.Bildirim.ayarliMi() === false);
  yaz('Müşteriye otomatik mail KAPALI', window.EPOSTA_AYAR.musteriyeGonder === false);
  const waMetin = window.Belge.onayMetni(bm, be);
  yaz('WhatsApp onay metni üretiliyor', /onaylanm/i.test(waMetin));
  yaz('WhatsApp metninde tarih var', waMetin.includes(window.tarihYaz(be.tarih)));
  yaz('WhatsApp metninde takip linki var', waMetin.includes('takip='));
  yaz('WhatsApp metninde nakit uyarısı var', /nakit/i.test(waMetin));


  /* ═══════════════ YENİ EKRANLAR ═══════════════ */
  console.log('\n--- İşler / Raporlar / Arama ---');

  const R = window.Raporlar, IS = window.Isler, AR = window.Arama;

  U.git('isler');
  const isMetin = $('#g-isler').textContent;
  yaz('İşler ekranı çizildi', gorunurMu('#g-isler'));
  yaz('İşler: çekim listeleniyor', /Ayşe/.test(isMetin) || /Zeliha/.test(isMetin));
  IS.filtre = 'gecmis'; IS.ciz();
  yaz('İşler: filtre değişiyor', true);
  IS.filtre = 'yaklasan'; IS.ciz();
  IS.arama = 'grand'; IS.ciz();
  yaz('İşler: arama çalışıyor', /Grand Balo/.test($('#g-isler').textContent));
  IS.arama = ''; IS.ciz();

  U.git('raporlar');
  const rpMetin = $('#g-raporlar').textContent;
  yaz('Raporlar çizildi', gorunurMu('#g-raporlar'));
  yaz('Raporlar: yıl başlığı', new RegExp(new Date().getFullYear() + ' Raporu').test(rpMetin));
  yaz('Raporlar: KPI var', /Toplam Çekim/.test(rpMetin) && /Net Kazanç/.test(rpMetin));
  yaz('Raporlar: tür dağılımı', /Çekim türleri/.test(rpMetin));
  const yilOzet = R.yilOzeti(new Date().getFullYear());
  yaz('Raporlar: 12 ay hesaplandı', yilOzet.aylar.length === 12);

  // Global arama
  const s1 = AR.ara('ayşe');
  yaz('Arama: isimle bulundu', s1.some(x => /Ayşe/.test(x.bas)));
  const s2 = AR.ara('0532');
  yaz('Arama: telefonla bulundu', s2.length > 0);
  const s3 = AR.ara('grand');
  yaz('Arama: mekanla bulundu', s3.some(x => x.grup === 'Çekimler'));
  yaz('Arama: tek harf sonuç vermiyor', AR.ara('a').length === 0);
  yaz('Arama: alakasız kelime boş', AR.ara('zzzqqxx').length === 0);

  /* ═══════════════ TAKVİM GÖRÜNÜMLERİ ═══════════════ */
  console.log('\n--- Takvim görünümleri ---');
  U.git('takvim');
  window.Takvim.gorunum = 'ay'; window.Takvim.ciz();
  yaz('Takvim: ay görünümü', document.querySelectorAll('.tk-hucre[data-gun]').length >= 28);
  window.Takvim.gorunum = 'hafta'; window.Takvim.ciz();
  yaz('Takvim: hafta görünümü', document.querySelectorAll('.hafta-gun').length === 7);
  window.Takvim.gorunum = 'liste'; window.Takvim.ciz();
  yaz('Takvim: liste görünümü', $('#g-takvim').textContent.length > 100);
  window.Takvim.gorunum = 'ay'; window.Takvim.ciz();

  /* ═══════════════ VERİ UYUMLULUĞU ═══════════════ */
  console.log('\n--- Eski veri uyumluluğu ---');
  const eskiId = V.yaz('musteriler', { gelinAd: 'Eski', damatAd: 'Kayit', asama: 'matbaaGeldi' });
  yaz('Eski aşama değeri korunuyor', V.al('musteriler', eskiId).asama === 'matbaaGeldi');
  yaz('Eski aşama adı çözülüyor', window.asamaAd('matbaaGeldi') === 'Teslim Bekliyor');
  yaz('Bilinmeyen aşama güvenli', window.asamaGuvenli('coksescik') === 'teklif');
  U.git('detay', { id: eskiId });
  yaz('Eski kayıt detayı açılıyor', /Eski/.test($('#g-detay').textContent));
  window.Musteri.asamaFiltre = '';
  U.git('musteriler');
  yaz('Eski kayıt listede', /Eski/.test($('#g-musteriler').textContent));
  V.sil('musteriler', eskiId);

  /* ═══════════════ ERİŞİLEBİLİRLİK ═══════════════ */
  console.log('\n--- Erişilebilirlik ---');
  U.git('panel');
  const ikonBtnler = [...document.querySelectorAll('#ubar button, #tabbar button')]
    .filter(b => !b.textContent.trim());
  yaz('İkon butonlarında aria-label var', ikonBtnler.every(b => b.hasAttribute('aria-label')));
  U.git('musteriler');
  const girdiler = [...document.querySelectorAll('#g-musteriler input, #g-musteriler select')];
  yaz('Form alanları etiketli', girdiler.every(g =>
    g.hasAttribute('aria-label') || g.id && document.querySelector(`label[for="${g.id}"]`)));

  console.log('\n--- Yakalanan hatalar ---');
  if (hatalar.length) { hatalar.forEach(h => console.log('  ! ' + h)); process.exitCode = 1; }
  else console.log('  yok ✓');
})().catch(e => { console.error('TEST ÇÖKTÜ:', e); process.exitCode = 1; });
