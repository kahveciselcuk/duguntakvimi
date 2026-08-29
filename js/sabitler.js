/* ═══════════════════════════════════════════════
   KARE · sabitler.js — Sabit listeler ve seçenekler
   ═══════════════════════════════════════════════ */

const ETKINLIK_TIPLERI = [
  { id: 'dugun',     ad: 'Düğün',           renk: '#d9b673' },
  { id: 'nisan',     ad: 'Nişan',           renk: '#a98bd9' },
  { id: 'kina',      ad: 'Kına',            renk: '#e5705f' },
  { id: 'soz',       ad: 'Söz',             renk: '#6aa6dd' },
  { id: 'disCekim',  ad: 'Dış Çekim',       renk: '#5fbf8c' },
  { id: 'nikah',     ad: 'Nikah',           renk: '#e8b93f' },
  { id: 'after',     ad: 'After Party',     renk: '#c77dd6' },
  { id: 'sunnet',    ad: 'Sünnet',          renk: '#56ccf2' },
  { id: 'bebek',     ad: 'Hamile / Bebek',  renk: '#f2994a' },
  { id: 'dogumGunu', ad: 'Doğum Günü',      renk: '#ef9ab5' },
  { id: 'vesikalik', ad: 'Vesikalık',       renk: '#9b9b9b' },
  { id: 'kurumsal',  ad: 'Kurumsal',        renk: '#828a99' },
  { id: 'diger',     ad: 'Diğer',           renk: '#7a7a86' }
];

/* Teklif → teslimat iş akışı */
const ASAMALAR = [
  { id: 'teklif',       ad: 'Teklif verildi' },
  { id: 'sozlesme',     ad: 'Sözleşme imzalandı' },
  { id: 'kapora',       ad: 'Kapora alındı' },
  { id: 'cekim',        ad: 'Çekim yapıldı' },
  { id: 'secimLink',    ad: 'Seçim linki gönderildi' },
  { id: 'secimYapildi', ad: 'Müşteri seçim yaptı' },
  { id: 'tasarim',      ad: 'Retouch / tasarım' },
  { id: 'albumOnay',    ad: 'Albüm onaylandı' },
  { id: 'matbaa',       ad: 'Matbaaya gitti' },
  { id: 'matbaaGeldi',  ad: 'Matbaadan geldi' },
  { id: 'teslim',       ad: 'Teslim edildi' }
];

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
