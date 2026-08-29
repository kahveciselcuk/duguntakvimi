/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · icerik.js
   Herkese açık sitenin metinleri ve ayarları.
   Panelden düzenlenebilir; burada varsayılanlar durur.
   ═══════════════════════════════════════════════════════════ */

const VARSAYILAN_ICERIK = {

  studyo: {
    ad:        'Selçuk Kahveci',
    unvan:     'Düğün Fotoğrafçısı',
    slogan:    'Bir günün değil, bir ömrün hikâyesi',
    telefon:   '05424566976',
    email:     'kahveciselcuk@gmail.com',
    instagram: '@selcukkahveci_',
    sehir:     'Samsun',
    adres:     ''
  },

  kapak: {
    baslik:     'Hikâyeniz\nkarelerde\nyaşasın',
    altBaslik:  'Düğün, nişan, kına ve dış çekim — doğal, samimi ve zamansız fotoğraflar.',
    butonMetin: 'Randevu Al',
    ikinciButon:'Çalışmalarımı gör'
  },

  hakkimda: {
    baslik: 'Merhaba',
    metin:  'Samsun ve çevresinde düğün fotoğrafçılığı yapıyorum. Poz verdirmek yerine anı beklemeyi, kurmak yerine yakalamayı seviyorum.\n\nDüğün günü sizin gününüz — benim işim geri planda kalıp, yıllar sonra baktığınızda "işte tam da böyleydi" dedirtecek kareleri toplamak.\n\nHer çift farklıdır. Çekimden önce mutlaka tanışır, ne istediğinizi uzun uzun konuşuruz.',
    foto:   ''
  },

  surec: [
    { baslik: 'Tanışma',        metin: 'Bir kahve içer, hayalinizdeki günü konuşuruz. Tarih müsaitse yerini ayırırım.' },
    { baslik: 'Sözleşme & kapora', metin: 'Paket ve tarih netleşince sözleşmeyi imzalar, kaporayı alırım. Tarihiniz artık sizindir.' },
    { baslik: 'Çekim günü',     metin: 'Gelin hazırlığından son dansa kadar yanınızdayım. Siz gününüzü yaşayın, gerisi bende.' },
    { baslik: 'Seçim',          metin: 'Çekimden sonra tüm kareleri size gönderirim. Albüme girecekleri birlikte seçeriz.' },
    { baslik: 'Teslimat',       metin: 'Seçilen kareler tek tek düzenlenir, albüm basılır. Tüm arşivinizle birlikte teslim edilir.' }
  ],

  paketler: [
    {
      ad: 'Temel',
      fiyat: '',
      aciklama: 'Sade bir gün için',
      ozellikler: ['Düğün günü fotoğraf çekimi', 'Sınırsız kare', 'Renk düzenlemesi', 'Dijital arşiv (USB)'],
      vurgu: false
    },
    {
      ad: 'Klasik',
      fiyat: '',
      aciklama: 'En çok tercih edilen',
      ozellikler: ['Dış çekim (save the date)', 'Düğün günü fotoğraf çekimi', 'Kına çekimi', '30×30 cm, 40 sayfa albüm', 'Kanvas tablo', 'Dijital arşiv (USB)'],
      vurgu: true
    },
    {
      ad: 'Premium',
      fiyat: '',
      aciklama: 'Her şey dahil',
      ozellikler: ['Dış çekim (save the date)', 'Nişan + kına + düğün', 'Video çekimi ve klip', 'Drone çekimi', '35×35 cm, 60 sayfa albüm', 'Anne-baba mini albümleri', 'Kanvas tablo', 'Dijital arşiv (USB)'],
      vurgu: false
    }
  ],

  videolar: [],   // { baslik, id }  — id: YouTube video kimliği

  sss: [
    { soru: 'Çekimden kaç fotoğraf teslim ediyorsunuz?',
      cevap: 'Gün boyu çekilen tüm kareleri renk ve ışık düzenlemesinden geçirip teslim ediyorum. Bir düğünde bu genellikle 800–1500 fotoğraf arasında oluyor.' },
    { soru: 'Şehir dışına geliyor musunuz?',
      cevap: 'Evet. Şehir dışı çekimlerde ulaşım ve konaklama ayrıca hesaplanır, görüşmede netleştiririz.' },
    { soru: 'Fotoğraflar ne kadar sürede teslim edilir?',
      cevap: 'Seçim yaptıktan sonra dijital arşiv 2–3 hafta, albüm ise matbaa süreciyle birlikte 4–6 hafta içinde hazır oluyor.' },
    { soru: 'Tarihimi nasıl kesinleştirebilirim?',
      cevap: 'Siteden randevu talebi oluşturun. Ben tarihi onayladıktan sonra sözleşme ve kapora ile tarihiniz kesinleşir.' },
    { soru: 'Ödemeyi nasıl yapıyoruz?',
      cevap: 'Ödemeler nakit olarak alınmaktadır. Kapora ve kalan tutar için görüşmede birlikte bir plan yaparız.' }
  ],

  randevu: {
    baslik:    'Randevu Talebi',
    aciklama:  'Formu doldurun, tarihinizin müsait olup olmadığını kontrol edip en kısa sürede size dönüş yapayım.',
    uyari:     'Ödemeler nakit olarak alınmaktadır.',
    tesekkur:  'Talebiniz bana ulaştı. En kısa sürede sizi arayacağım.'
  },

  iletisim: {
    baslik: 'İletişim',
    metin:  'Aklınıza takılan her şey için çekinmeden yazın ya da arayın.'
  }
};

/* ═══════════════════════════════════════════════
   İçerik yöneticisi
   Firebase'deki "genel/icerik" düğümünü varsayılanların
   üzerine bindirir. Panelden düzenlenir, herkes okuyabilir.
   ═══════════════════════════════════════════════ */
const Icerik = {
  _veri: null,

  /** Derin birleştirme: kaydedilmiş içerik varsayılanın üstüne biner */
  birlestir(varsayilan, gelen) {
    if (gelen === null || gelen === undefined) return varsayilan;
    if (Array.isArray(varsayilan)) return Array.isArray(gelen) ? gelen : varsayilan;
    if (typeof varsayilan !== 'object') return gelen;
    const sonuc = { ...varsayilan };
    Object.keys(gelen).forEach(k => {
      sonuc[k] = (k in varsayilan) ? this.birlestir(varsayilan[k], gelen[k]) : gelen[k];
    });
    return sonuc;
  },

  al() {
    if (!this._veri) this._veri = this.birlestir(VARSAYILAN_ICERIK, Veri.genel.icerik || {});
    return this._veri;
  },

  tazele() { this._veri = null; },

  kaydet(yeni) {
    Veri.genelYaz('icerik', yeni);
    this._veri = null;
  }
};
