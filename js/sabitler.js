/* ═══════════════════════════════════════════════
   KARE · sabitler.js — Sabit listeler ve seçenekler
   ═══════════════════════════════════════════════ */

const ETKINLIK_TIPLERI = [
  { id: 'dugun',     ad: 'Düğün',           renk: '#8f4539', soft: '#f6ece9' },
  { id: 'nisan',     ad: 'Nişan',           renk: '#6b4f8a', soft: '#f1ecf7' },
  { id: 'kina',      ad: 'Kına',            renk: '#a3641a', soft: '#fbf1e2' },
  { id: 'soz',       ad: 'Söz',             renk: '#37628f', soft: '#eaf0f7' },
  { id: 'disCekim',  ad: 'Dış Çekim',       renk: '#3d7a5c', soft: '#eaf3ee' },
  { id: 'nikah',     ad: 'Nikah',           renk: '#8a6a1f', soft: '#f8f2e0' },
  { id: 'after',     ad: 'After Party',     renk: '#8a4470', soft: '#f7ecf3' },
  { id: 'sunnet',    ad: 'Sünnet',          renk: '#2f6f7d', soft: '#e8f2f4' },
  { id: 'bebek',     ad: 'Hamile / Bebek',  renk: '#a2603f', soft: '#f9efe9' },
  { id: 'dogumGunu', ad: 'Doğum Günü',      renk: '#985069', soft: '#f8edf0' },
  { id: 'vesikalik', ad: 'Vesikalık',       renk: '#6d6a64', soft: '#f1f0ed' },
  { id: 'kurumsal',  ad: 'Kurumsal',        renk: '#4a5568', soft: '#eef0f3' },
  { id: 'diger',     ad: 'Diğer',           renk: '#7a756d', soft: '#f2f1ee' }
];

/* ─────────────────────────────────────────────────────────
   İŞ AKIŞI — Rezervasyondan teslimata
   ÖNEMLİ: id'ler geriye dönük uyumluluk için korunmuştur.
   Mevcut kayıtlardaki eski aşama değerleri çalışmaya devam eder;
   yalnızca görünen adlar ve sıra güncellenmiştir.
   ───────────────────────────────────────────────────────── */
const ASAMALAR = [
  { id: 'yeni',         ad: 'Yeni Talep',        kisa: 'Yeni',      grup: 'satis' },
  { id: 'gorusuldu',    ad: 'Görüşüldü',         kisa: 'Görüşme',   grup: 'satis' },
  { id: 'teklif',       ad: 'Teklif Verildi',    kisa: 'Teklif',    grup: 'satis' },
  { id: 'kapora',       ad: 'Kapora Alındı',     kisa: 'Kapora',    grup: 'satis' },
  { id: 'sozlesme',     ad: 'Kesinleşti',        kisa: 'Kesin',     grup: 'satis' },
  { id: 'cekim',        ad: 'Çekim Yapıldı',     kisa: 'Çekim',     grup: 'uretim' },
  { id: 'secimLink',    ad: 'Fotoğraf Seçimi',   kisa: 'Seçim',     grup: 'uretim' },
  { id: 'secimYapildi', ad: 'Seçim Tamamlandı',  kisa: 'Seçildi',   grup: 'uretim' },
  { id: 'tasarim',      ad: 'Editte',            kisa: 'Edit',      grup: 'uretim' },
  { id: 'albumOnay',    ad: 'Albüm Onayı',       kisa: 'Albüm',     grup: 'uretim' },
  { id: 'matbaa',       ad: 'Matbaada',          kisa: 'Matbaa',    grup: 'uretim' },
  { id: 'matbaaGeldi',  ad: 'Teslim Bekliyor',   kisa: 'Bekliyor',  grup: 'teslim' },
  { id: 'teslim',       ad: 'Tamamlandı',        kisa: 'Tamam',     grup: 'teslim' }
];

/* Aşama grubuna göre rozet rengi */
const ASAMA_RENK = {
  satis:  'rozet-mavi',
  uretim: 'rozet-sari',
  teslim: 'rozet-yesil'
};

/* Paket içine eklenebilecek hizmetler (öneri listesi) */
const HIZMETLER = [
  'Fotoğraf çekimi', 'Video çekimi', 'Drone çekimi', 'Klip',
  'Hikaye filmi', 'Canlı yayın', 'Dış çekim', 'Albüm',
  'Anne-baba mini albümü', 'Kanvas tablo', 'Çerçeve', 'Magnet',
  'USB / dijital arşiv', 'Retouch', 'Teşekkür kartı', 'Diğer'
];

const KAYNAKLAR = [
  'Instagram', 'Tavsiye', 'Salon anlaşması', 'Düğün fuarı',
  'Google', 'Facebook', 'TikTok', 'Eski müşteri', 'Diğer'
];

const ODEME_YONTEMLERI = ['Nakit', 'Havale / EFT', 'Kredi kartı', 'IBAN', 'Diğer'];

const RANDEVU_TIPLERI = [
  'Tanışma görüşmesi', 'Deneme çekimi', 'Fotoğraf seçimi',
  'Albüm onayı', 'Teslimat', 'Salon keşfi', 'Diğer'
];

const EKIP_ROLLERI = ['Fotoğrafçı', 'Kameraman', 'Drone operatörü', 'Asistan', 'Işıkçı', 'Diğer'];

const GIDER_TURLERI = ['Ekip ödemesi', 'Matbaa / albüm', 'Ulaşım', 'Yemek', 'Ekipman', 'Reklam', 'Diğer'];

const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
               'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const AYLAR_KISA = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
const GUNLER = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const GUNLER_KISA = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']; // takvim Pazartesi başlar

/* WhatsApp hazır mesaj şablonları — {ad} {tarih} {tutar} {salon} yer tutucuları */
const MESAJ_SABLONLARI = [
  {
    id: 'hatirlatma',
    ad: 'Çekim hatırlatması',
    metin: 'Merhaba {ad}, {tarih} tarihindeki çekiminiz için hatırlatmadır. {salon} adresinde olacağız. Görüşmek üzere!'
  },
  {
    id: 'odeme',
    ad: 'Ödeme hatırlatması',
    metin: 'Merhaba {ad}, kalan {tutar} tutarındaki ödemenizi hatırlatmak istedim. İyi günler dilerim.'
  },
  {
    id: 'secim',
    ad: 'Fotoğraf seçimi',
    metin: 'Merhaba {ad}, fotoğraflarınız hazır! Seçim yapabilmeniz için galerinizi gönderiyorum. Kolay gelsin.'
  },
  {
    id: 'teslim',
    ad: 'Teslimat bildirimi',
    metin: 'Merhaba {ad}, albümünüz ve tüm çekim arşiviniz hazır. Teslimat için uygun olduğunuz bir zaman söyleyebilir misiniz?'
  },
  {
    id: 'tesekkur',
    ad: 'Teşekkür',
    metin: 'Merhaba {ad}, bizi tercih ettiğiniz için çok teşekkür ederiz. Mutluluklar dileriz!'
  }
];

/* Yardımcı erişim */
const etkinlikTipi = id => ETKINLIK_TIPLERI.find(t => t.id === id) || ETKINLIK_TIPLERI.at(-1);
const asamaIndex   = id => ASAMALAR.findIndex(a => a.id === id);
const asamaAd      = id => (ASAMALAR.find(a => a.id === id) || {}).ad || '—';
const asamaKisa    = id => (ASAMALAR.find(a => a.id === id) || {}).kisa || '—';
const asamaSinif   = id => ASAMA_RENK[(ASAMALAR.find(a => a.id === id) || {}).grup] || '';
/** Bilinmeyen/eski aşama değerlerini güvenli bir varsayılana çevirir */
const asamaGuvenli = id => (ASAMALAR.some(a => a.id === id) ? id : 'teklif');
