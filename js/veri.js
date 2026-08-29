/* ═══════════════════════════════════════════════════════════
   KARE · veri.js — Veri katmanı
   Firebase Realtime Database + yerel (localStorage) yedek
   ═══════════════════════════════════════════════════════════ */

/* Yöneticiye özel (giriş gerektiren) koleksiyonlar */
const KOLEKSIYONLAR = ['musteriler', 'etkinlikler', 'odemeler', 'taksitler',
                       'giderler', 'randevular', 'talepler', 'kapaliGunler'];

const Veri = {
  mod: 'yerel',            // 'yerel' | 'bulut'
  durum: 'yerel',          // 'yerel' | 'baglaniyor' | 'cevrimici' | 'hata'
  rol: 'ziyaretci',        // 'ziyaretci' | 'yonetici'
  sadeceZiyaretci: false,  // index.html (tanıtım sitesi) true yapar
  hazir: false,
  db: null,
  kullanici: null,

  /* Yöneticiye özel veriler */
  d: {
    musteriler:   {},
    etkinlikler:  {},
    odemeler:     {},
    taksitler:    {},
    giderler:     {},
    randevular:   {},
    talepler:     {},
    kapaliGunler: {}
  },

  /* Herkese açık veriler: site içeriği, dolu günler ve dolu saatler */
  genel: {
    icerik: {},
    doluGunler: {},
    doluSaatler: {}
  },

  _dinleyiciler: [],

  /* ---------- Abonelik ---------- */
  dinle(fn) { this._dinleyiciler.push(fn); return () => this.dinlemeyiBirak(fn); },
  dinlemeyiBirak(fn) { this._dinleyiciler = this._dinleyiciler.filter(f => f !== fn); },
  yayinla() { this._dinleyiciler.forEach(f => { try { f(); } catch (e) { console.error(e); } }); },

  yoneticiMi() { return this.rol === 'yonetici'; },

  /* ---------- Başlatma ---------- */
  bulutAyarliMi() {
    return typeof FIREBASE_AYAR !== 'undefined'
        && !!FIREBASE_AYAR.databaseURL
        && !!FIREBASE_AYAR.apiKey
        && typeof firebase !== 'undefined';
  },

  async baslat() {
    this.yereldenYukle();

    if (!this.bulutAyarliMi()) {
      // Bulut yok: tek kullanıcılı yerel mod
      this.mod = 'yerel';
      this.durum = 'yerel';
      this.rol = this.sadeceZiyaretci ? 'ziyaretci' : 'yonetici';
      this.hazir = true;
      this.yayinla();
      return;
    }

    this.mod = 'bulut';
    this.durum = 'baglaniyor';
    this.yayinla();

    try {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_AYAR);
      this.db = firebase.database();

      // Oturum durumunu bekle
      const k = await new Promise(coz => {
        const birak = firebase.auth().onAuthStateChanged(u => { birak(); coz(u); });
      });

      this.kullanici = k;
      this.rol = (!this.sadeceZiyaretci && k && !k.isAnonymous) ? 'yonetici' : 'ziyaretci';

      // Oturum sonradan değişirse (giriş / çıkış) sayfayı tazele
      if (!this.sadeceZiyaretci) {
        firebase.auth().onAuthStateChanged(u => {
          const yeniRol = (u && !u.isAnonymous) ? 'yonetici' : 'ziyaretci';
          if (yeniRol !== this.rol) location.reload();
        });
      }

      await this.genelDinle();

      if (this.yoneticiMi()) {
        await this.bulutuBagla();
      } else {
        /* Ziyaretçi için burada oturum AÇILMAZ.
           Siteyi gezen herkese hesap oluşmasın diye anonim giriş
           yalnızca randevu formu gönderilirken yapılır. */
        this.durum = 'cevrimici';
        this.hazir = true;
        this.yayinla();
      }
    } catch (e) {
      console.error('Firebase bağlantı hatası:', e);
      this.mod = 'yerel';
      this.durum = 'hata';
      this.rol = 'ziyaretci';
      this.hazir = true;
      this.yayinla();
    }
  },

  /** Anonim oturum açar — YALNIZCA randevu gönderilirken çağrılır.
      Siteyi gezip çıkan ziyaretçiler için hesap oluşmaz.
      Gizli sekme / depolama kısıtlı cihazlarda LOCAL kalıcılık
      başarısız olabildiği için SESSION ve NONE de denenir. */
  async anonimGiris() {
    if (!this.bulutAyarliMi()) return null;
    const auth = firebase.auth();
    if (auth.currentUser) return auth.currentUser;

    // Oturum kalıcı tutulmaz — tek seferlik yazma için yeterli
    const P = firebase.auth.Auth.Persistence;
    for (const kalicilik of [P.NONE, P.SESSION, P.LOCAL]) {
      try {
        try { await auth.setPersistence(kalicilik); } catch (e) { /* bazı tarayıcılar reddeder */ }
        const s = await auth.signInAnonymously();
        this.authHatasi = null;
        return s.user;
      } catch (e) {
        this.authHatasi = e;
        console.warn('Anonim giriş başarısız (' + kalicilik + '):', e.code || e.message || e);
      }
    }
    return null;
  },

  /** Herkese açık düğümler — her biri ayrı ayrı dinlenir.
      "genel" kökü topluca okunamaz; böylece takip kayıtları listelenemez. */
  genelDinle() {
    const dallar = ['icerik', 'doluGunler', 'doluSaatler'];
    return Promise.all(dallar.map(dal => new Promise(coz => {
      let ilk = true;
      this.db.ref(`${VERI_KOK}/genel/${dal}`).on('value', anlik => {
        this.genel[dal] = anlik.val() || {};
        if (dal === 'icerik' && typeof Icerik !== 'undefined') Icerik.tazele();
        this.yayinla();
        if (ilk) { ilk = false; coz(); }
      }, hata => {
        console.warn(`Genel/${dal} okunamadı:`, hata.code || hata);
        if (ilk) { ilk = false; coz(); }
      });
    })));
  },

  /** Tek bir takip kaydını okur (müşteriye gönderilen link için) */
  async takipOku(kod) {
    if (!this.bulutAyarliMi()) {
      // Bulut yoksa yerel kayıtlardan üret
      const m = Veri.liste('musteriler').find(x => x.takipKodu === kod);
      return m ? Hesap.takipOzeti(m) : null;
    }
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_AYAR);
    const anlik = await firebase.database().ref(`${VERI_KOK}/genel/takip/${kod}`).once('value');
    return anlik.val();
  },

  /** Müşterinin herkese açık takip özetini günceller */
  takipYaz(m) {
    if (!this.yoneticiMi() || !m || !m.takipKodu) return;
    const ozet = Hesap.takipOzeti(m);
    this.genel.takip = this.genel.takip || {};
    this.genel.takip[m.takipKodu] = ozet;
    if (this.mod === 'bulut' && this.db) {
      this.db.ref(`${VERI_KOK}/genel/takip/${m.takipKodu}`).set(ozet)
        .catch(e => console.error('Takip yazma hatası:', e));
    }
  },

  takipSil(kod) {
    if (!kod) return;
    if (this.genel.takip) delete this.genel.takip[kod];
    if (this.mod === 'bulut' && this.db && this.yoneticiMi()) {
      this.db.ref(`${VERI_KOK}/genel/takip/${kod}`).remove().catch(() => {});
    }
  },

  /** Herkese açık düğüme yazar (yalnızca yönetici) */
  genelYaz(anahtar, deger) {
    this.genel[anahtar] = deger;
    this.yayinla();
    if (this.mod === 'bulut' && this.db && this.yoneticiMi()) {
      this.db.ref(`${VERI_KOK}/genel/${anahtar}`).set(deger)
        .catch(e => console.error('Genel yazma hatası:', e));
    }
  },

  /** Bir koleksiyon kümesindeki toplam kayıt sayısı */
  kayitSayisi(kaynak) {
    return KOLEKSIYONLAR.reduce((t, k) => t + Object.keys((kaynak || {})[k] || {}).length, 0);
  },

  async bulutuBagla() {
    const kok = this.db.ref(VERI_KOK);

    // Bağlantı durumu takibi
    this.db.ref('.info/connected').on('value', s => {
      const bagli = s.val() === true;
      if (this.mod === 'bulut') {
        this.durum = bagli ? 'cevrimici' : 'yerel';
        this.yayinla();
      }
    });

    /* İlk bağlantı: bulut boş ama cihazda kayıt varsa, yerel veriyi
       silmek yerine buluta taşı. (Buluta geçmeden önce girilen
       kayıtların kaybolmasını önler.) */
    const yerelAdet = this.kayitSayisi(this.d);
    if (yerelAdet > 0) {
      try {
        const ilkBakis = await kok.once('value');
        if (this.kayitSayisi(ilkBakis.val() || {}) === 0) {
          const tasinacak = {};
          KOLEKSIYONLAR.forEach(k => { if (Object.keys(this.d[k] || {}).length) tasinacak[k] = this.d[k]; });
          await kok.update(tasinacak);
          if (typeof Arayuz !== 'undefined') {
            Arayuz.bildir(`${yerelAdet} kayıt buluta taşındı`, 'basari', 4000);
          }
        }
      } catch (e) {
        console.warn('Yerel veri buluta taşınamadı:', e);
      }
    }

    // İlk yükleme + canlı senkron
    await new Promise((coz, red) => {
      let ilk = true;
      kok.on('value', anlik => {
        const v = anlik.val() || {};
        KOLEKSIYONLAR.forEach(k => { this.d[k] = v[k] || {}; });
        this.yerelYedekle();
        this.hazir = true;
        this.yayinla();
        if (ilk) {
          ilk = false;
          this.doluGunleriGuncelle();
          coz();
        }
      }, hata => {
        console.error('Veri okuma hatası:', hata);
        this.durum = 'hata';
        this.yayinla();
        if (ilk) { ilk = false; red(hata); }
      });
    });
  },

  /* ---------- Dolu gün aynası ----------
     Çekimler + elle kapatılan günler, herkese açık düğüme yazılır.
     Ziyaretçi sadece "dolu" bilgisini görür; kimin olduğunu göremez. */
  /** Tam gün dolu olanlar: çekim yapılan günler + tam gün kapatılanlar */
  doluGunleriHesapla() {
    const g = {};
    Object.values(this.d.etkinlikler || {}).forEach(e => { if (e.tarih) g[e.tarih] = true; });
    Object.values(this.d.kapaliGunler || {}).forEach(k => {
      if (k.tarih && k.tamGun !== false) g[k.tarih] = true;
    });
    return g;
  },

  /** Kısmi doluluk: { '2026-09-12': [{bas:'14:00', bit:'20:00'}] } */
  doluSaatleriHesapla() {
    const s = {};
    Object.values(this.d.kapaliGunler || {}).forEach(k => {
      if (!k.tarih || k.tamGun !== false) return;
      (s[k.tarih] = s[k.tarih] || []).push({ bas: k.bas || '', bit: k.bit || '' });
    });
    return s;
  },

  doluGunleriGuncelle() {
    if (!this.yoneticiMi()) return;

    const yeniG = this.doluGunleriHesapla();
    const eskiG = this.genel.doluGunler || {};
    const gunAyni = Object.keys(yeniG).length === Object.keys(eskiG).length
                 && Object.keys(yeniG).every(k => eskiG[k]);
    if (!gunAyni) this.genelYaz('doluGunler', yeniG);

    const yeniS = this.doluSaatleriHesapla();
    const eskiS = this.genel.doluSaatler || {};
    if (JSON.stringify(yeniS) !== JSON.stringify(eskiS)) this.genelYaz('doluSaatler', yeniS);
  },

  /** Gün tamamen kapalı mı? */
  gunKapali(iso) {
    const k = (this.d.kapaliGunler || {})[iso];
    return !!k && k.tamGun !== false;
  },

  /** Gündeki kapalı saat aralıkları (tam gün kapalıysa boş döner) */
  kapaliAraliklar(iso) {
    const k = (this.d.kapaliGunler || {})[iso];
    if (!k || k.tamGun !== false) return [];
    return [{ bas: k.bas || '', bit: k.bit || '', sebep: k.sebep || '' }];
  },

  /** Gün üzerinde herhangi bir kısıt var mı? */
  gunKisitli(iso) { return !!(this.d.kapaliGunler || {})[iso]; },

  gunKapat(iso, { sebep = '', tamGun = true, bas = '', bit = '' } = {}) {
    this.yaz('kapaliGunler', { id: iso, tarih: iso, sebep, tamGun, bas, bit });
    this.doluGunleriGuncelle();
  },

  gunAc(iso) {
    this.sil('kapaliGunler', iso);
    this.doluGunleriGuncelle();
  },

  /** Ziyaretçinin gönderdiği randevu talebi (giriş gerektirmez) */
  async talepGonder(talep) {
    const id = yeniId();
    const kayit = {
      ...talep,
      id,
      durum: 'yeni',
      olusturma: Date.now(),
      olusturmaTarihi: bugunIso()
    };
    Object.keys(kayit).forEach(k => { if (kayit[k] === undefined || kayit[k] === '') delete kayit[k]; });

    if (this.mod === 'bulut' && this.db) {
      // Oturum düşmüş olabilir — yazmadan hemen önce tekrar dene
      if (!firebase.auth().currentUser) {
        const k = await this.anonimGiris();
        if (!k) {
          const hata = new Error('Anonim oturum açılamadı');
          hata.code = (this.authHatasi && this.authHatasi.code) || 'auth/anonim-basarisiz';
          throw hata;
        }
      }
      await this.db.ref(`${VERI_KOK}/talepler/${id}`).set(kayit);

      // Anonim oturumu hemen kapat — tarayıcıda iz bırakmasın
      const k2 = firebase.auth().currentUser;
      if (k2 && k2.isAnonymous) {
        try { await firebase.auth().signOut(); } catch (e) { /* önemsiz */ }
      }
    } else {
      this.d.talepler[id] = kayit;
      this.yerelYedekle();
    }
    this.yayinla();
    return id;
  },

  async girisYap(eposta, sifre) {
    if (!this.bulutAyarliMi()) throw new Error('Firebase ayarlanmamış');
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_AYAR);
    // Anonim oturum varsa önce kapat
    const mevcut = firebase.auth().currentUser;
    if (mevcut && mevcut.isAnonymous) { try { await firebase.auth().signOut(); } catch (e) {} }
    const s = await firebase.auth().signInWithEmailAndPassword(eposta, sifre);
    this.kullanici = s.user;
    this.rol = 'yonetici';
    return s.user;
  },

  async cikisYap() {
    if (typeof firebase !== 'undefined' && firebase.apps.length) {
      await firebase.auth().signOut();
    }
    location.reload();
  },

  /* ---------- Yerel depolama ---------- */
  yereldenYukle() {
    try {
      const ham = localStorage.getItem('kare.veri');
      if (ham) {
        const v = JSON.parse(ham);
        KOLEKSIYONLAR.forEach(k => { this.d[k] = v[k] || {}; });
      }
    } catch (e) { console.warn('Yerel veri okunamadı:', e); }
  },

  yerelYedekle() {
    try {
      localStorage.setItem('kare.veri', JSON.stringify(this.d));
    } catch (e) { console.warn('Yerel kayıt başarısız:', e); }
  },

  /* ---------- CRUD ---------- */

  /** Kayıt ekler veya günceller. id yoksa üretir. Kaydın id'sini döndürür. */
  yaz(kol, nesne) {
    const id = nesne.id || yeniId();
    const kayit = { ...nesne, id, guncelleme: Date.now() };
    if (!kayit.olusturma) kayit.olusturma = Date.now();

    // undefined değerler Firebase'i hata verdirir — temizle
    Object.keys(kayit).forEach(k => { if (kayit[k] === undefined) delete kayit[k]; });

    this.d[kol][id] = kayit;
    this.yerelYedekle();
    this.yayinla();

    if (this.mod === 'bulut' && this.db) {
      this.db.ref(`${VERI_KOK}/${kol}/${id}`).set(kayit)
        .catch(e => { console.error('Yazma hatası:', e); Arayuz.bildir('Buluta yazılamadı', 'hata'); });
    }
    if (kol === 'etkinlikler' || kol === 'kapaliGunler') this.doluGunleriGuncelle();
    if (kol === 'musteriler' && kayit.takipKodu) this.takipYaz(kayit);
    return id;
  },

  sil(kol, id) {
    delete this.d[kol][id];
    this.yerelYedekle();
    this.yayinla();
    if (this.mod === 'bulut' && this.db) {
      this.db.ref(`${VERI_KOK}/${kol}/${id}`).remove()
        .catch(e => console.error('Silme hatası:', e));
    }
    if (kol === 'etkinlikler' || kol === 'kapaliGunler') this.doluGunleriGuncelle();
  },

  /** Müşteriyi ve ona bağlı tüm kayıtları siler */
  musteriSil(mid) {
    const m = this.al('musteriler', mid);
    if (m && m.takipKodu) this.takipSil(m.takipKodu);
    ['etkinlikler', 'odemeler', 'taksitler', 'giderler', 'randevular'].forEach(kol => {
      Object.values(this.d[kol])
        .filter(x => x.musteriId === mid)
        .forEach(x => this.sil(kol, x.id));
    });
    this.sil('musteriler', mid);
  },

  al(kol, id) { return this.d[kol][id] || null; },

  liste(kol, filtre) {
    const a = Object.values(this.d[kol] || {});
    return filtre ? a.filter(filtre) : a;
  },

  /* ---------- Toplu içe/dışa aktarma ---------- */
  disaAktar() {
    return JSON.stringify({
      surum: 1,
      tarih: new Date().toISOString(),
      veri: this.d
    }, null, 2);
  },

  async iceAktar(json, birlestir = true) {
    const p = JSON.parse(json);
    const gelen = p.veri || p;
    KOLEKSIYONLAR.forEach(kol => {
      if (!gelen[kol]) return;
      if (!birlestir) this.d[kol] = {};
      Object.values(gelen[kol]).forEach(kayit => {
        if (kayit && kayit.id) this.d[kol][kayit.id] = kayit;
      });
    });
    this.yerelYedekle();
    this.yayinla();
    if (this.mod === 'bulut' && this.db) {
      await this.db.ref(VERI_KOK).update(this.d);
    }
  },

  async hepsiniSil() {
    KOLEKSIYONLAR.forEach(k => { this.d[k] = {}; });
    this.yerelYedekle();
    this.yayinla();
    if (this.mod === 'bulut' && this.db) await this.db.ref(VERI_KOK).remove();
  }
};

/* ═══════════════════════════════════════════════
   Hesaplamalar — türetilmiş veriler
   ═══════════════════════════════════════════════ */
const Hesap = {

  /** Müşterinin görünen adı: "Ayşe & Mehmet Yılmaz" */
  ad(m) {
    if (!m) return '—';
    const g = [m.gelinAd, m.gelinSoyad].filter(Boolean).join(' ').trim();
    const dm = [m.damatAd, m.damatSoyad].filter(Boolean).join(' ').trim();
    if (g && dm) {
      // Soyadlar aynıysa tekrar etme
      if (m.gelinSoyad && m.gelinSoyad === m.damatSoyad) {
        return `${m.gelinAd} & ${m.damatAd} ${m.damatSoyad}`;
      }
      return `${g} & ${dm}`;
    }
    return g || dm || 'İsimsiz kayıt';
  },

  adKisa(m) {
    if (!m) return '—';
    const a = [m.gelinAd, m.damatAd].filter(Boolean);
    return a.length ? a.join(' & ') : this.ad(m);
  },

  harfler(m) {
    if (!m) return '?';
    if (m.gelinAd && m.damatAd) {
      return (m.gelinAd[0] + m.damatAd[0]).toLocaleUpperCase('tr');
    }
    return basHarf(m.gelinAd || m.damatAd, m.gelinSoyad || m.damatSoyad);
  },

  /** Sözleşme toplamı = kalemler − indirim */
  paketToplam(m) {
    if (!m || !m.paket) return 0;
    const kalemler = m.paket.kalemler || [];
    const brut = kalemler.reduce((t, k) => t + (sayi(k.adet) || 1) * sayi(k.fiyat), 0);
    return Math.max(0, brut - sayi(m.paket.indirim));
  },

  odemeler(mid)  { return Veri.liste('odemeler',  o => o.musteriId === mid); },
  taksitler(mid) { return Veri.liste('taksitler', t => t.musteriId === mid); },
  giderler(mid)  { return Veri.liste('giderler',  g => g.musteriId === mid); },
  etkinlikler(mid) {
    return Veri.liste('etkinlikler', e => e.musteriId === mid)
      .sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
  },
  randevular(mid) {
    return Veri.liste('randevular', r => r.musteriId === mid)
      .sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
  },

  odenen(mid) { return this.odemeler(mid).reduce((t, o) => t + sayi(o.tutar), 0); },

  gider(mid) {
    let t = this.giderler(mid).reduce((s, g) => s + sayi(g.tutar), 0);
    // Etkinliklere atanmış ekip hakedişleri de gider sayılır
    this.etkinlikler(mid).forEach(e => {
      (e.ekip || []).forEach(k => { t += sayi(k.hakedis); });
    });
    return t;
  },

  kalan(mid) {
    const m = Veri.al('musteriler', mid);
    return this.paketToplam(m) - this.odenen(mid);
  },

  kar(mid) { return this.paketToplam(Veri.al('musteriler', mid)) - this.gider(mid); },

  /** Vadesi geçmiş ve henüz ödenmemiş taksitler */
  gecikenTaksitler(mid) {
    const b = bugunIso();
    return this.taksitler(mid).filter(t => !t.odendi && t.tarih && t.tarih < b);
  },

  /** Müşterinin en yakın gelecek etkinliği (yoksa en son geçmiş) */
  yakinEtkinlik(mid) {
    const hepsi = this.etkinlikler(mid);
    const b = bugunIso();
    return hepsi.find(e => e.tarih >= b) || hepsi.at(-1) || null;
  },

  /** İş akışı ilerlemesi 0–1 */
  ilerleme(m) {
    const i = asamaIndex(m && m.asama);
    if (i < 0) return 0;
    return (i + 1) / ASAMALAR.length;
  },

  /* ---------- Global listeler ---------- */

  /** Tüm etkinlikler, tarih sıralı */
  tumEtkinlikler() {
    return Veri.liste('etkinlikler')
      .sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)) ||
                      String(a.saat || '').localeCompare(String(b.saat || '')));
  },

  /** Belirli gündeki etkinlikler */
  gununEtkinlikleri(iso) {
    return this.tumEtkinlikler().filter(e => e.tarih === iso);
  },

  gununRandevulari(iso) {
    return Veri.liste('randevular', r => r.tarih === iso)
      .sort((a, b) => String(a.saat || '').localeCompare(String(b.saat || '')));
  },

  /** Önümüzdeki N gün içindeki çekimler */
  yaklasanEtkinlikler(gun = 30) {
    const b = bugunIso();
    const son = isoTarih(new Date(Date.now() + gun * 86400000));
    return this.tumEtkinlikler().filter(e => e.tarih >= b && e.tarih <= son);
  },

  yaklasanRandevular(gun = 14) {
    const b = bugunIso();
    const son = isoTarih(new Date(Date.now() + gun * 86400000));
    return Veri.liste('randevular', r => r.tarih >= b && r.tarih <= son)
      .sort((a, b2) => String(a.tarih).localeCompare(String(b2.tarih)) ||
                       String(a.saat || '').localeCompare(String(b2.saat || '')));
  },

  /** Aynı güne birden fazla etkinlik → çakışma */
  cakismalar() {
    const gruplar = {};
    this.tumEtkinlikler().filter(e => e.tarih >= bugunIso()).forEach(e => {
      (gruplar[e.tarih] = gruplar[e.tarih] || []).push(e);
    });
    return Object.entries(gruplar)
      .filter(([, l]) => l.length > 1)
      .map(([tarih, l]) => ({ tarih, etkinlikler: l }));
  },

  /** Tarih müsait mi? */
  tarihDurumu(iso) {
    const et = this.gununEtkinlikleri(iso);
    const rn = this.gununRandevulari(iso);
    return { musait: et.length === 0, etkinlikler: et, randevular: rn };
  },

  /** Borcu olan müşteriler, en yüksekten */
  alacaklar() {
    return Veri.liste('musteriler')
      .filter(m => !m.arsiv)
      .map(m => ({ m, kalan: this.kalan(m.id) }))
      .filter(x => x.kalan > 0.5)
      .sort((a, b) => b.kalan - a.kalan);
  },

  /** Çekimi yapılmış ama takılı kalmış işler */
  takilanIsler(gunEsigi = 30) {
    const b = new Date(); b.setHours(0, 0, 0, 0);
    const sonAsama = ASAMALAR.at(-1).id;
    return Veri.liste('musteriler').filter(m => {
      if (m.arsiv || m.asama === sonAsama) return false;
      const i = asamaIndex(m.asama);
      if (i < asamaIndex('cekim')) return false;      // henüz çekim olmamış
      const t = (m.asamaTarih || {})[m.asama];
      if (!t) return false;
      return Math.round((b - tarihCoz(t)) / 86400000) >= gunEsigi;
    }).map(m => ({
      m,
      gun: Math.round((b - tarihCoz((m.asamaTarih || {})[m.asama])) / 86400000)
    })).sort((a, b2) => b2.gun - a.gun);
  },

  /** Belirli ay için özet: YYYY-MM */
  ayOzeti(ay) {
    const et = this.tumEtkinlikler().filter(e => String(e.tarih).startsWith(ay));
    const od = Veri.liste('odemeler', o => String(o.tarih).startsWith(ay));
    const gd = Veri.liste('giderler', g => String(g.tarih).startsWith(ay));
    const tahsilat = od.reduce((t, o) => t + sayi(o.tutar), 0);
    const gider = gd.reduce((t, g) => t + sayi(g.tutar), 0);
    // O ay yapılan çekimlerin ekip hakedişleri
    const ekipGider = et.reduce((t, e) => t + (e.ekip || []).reduce((s, k) => s + sayi(k.hakedis), 0), 0);
    return {
      ay,
      cekimSayisi: et.length,
      tahsilat,
      gider: gider + ekipGider,
      net: tahsilat - gider - ekipGider,
      etkinlikler: et
    };
  },

  /** Kaynak dağılımı: müşteriler nereden geliyor */
  kaynakDagilimi() {
    const say = {};
    Veri.liste('musteriler').forEach(m => {
      const k = m.kaynak || 'Belirtilmemiş';
      say[k] = (say[k] || 0) + 1;
    });
    return Object.entries(say).sort((a, b) => b[1] - a[1]);
  },

  /* ---------- Müşteri takip sayfası ---------- */

  /** Müşteriye gönderilen linkte gösterilecek özet.
      Yalnızca o çiftin kendi bilgileri; başka müşteri verisi içermez. */
  takipOzeti(m) {
    if (!m) return null;
    const etkinlikler = this.etkinlikler(m.id).map(e => ({
      tip: e.tip || 'dugun',
      tipAd: etkinlikTipi(e.tip).ad,
      tarih: e.tarih || '',
      saat: e.saat || '',
      salon: e.salonAd || ''
    }));
    const toplam = this.paketToplam(m);
    const odenen = this.odenen(m.id);
    const asama = asamaGuvenli(m.asama);

    return {
      ad: this.ad(m),
      asama,
      asamaAd: asamaAd(asama),
      asamaSira: asamaIndex(asama) + 1,
      asamaToplam: ASAMALAR.length,
      asamaTarih: m.asamaTarih || {},
      etkinlikler,
      paketAd: (m.paket && m.paket.ad) || '',
      toplam, odenen, kalan: Math.max(0, toplam - odenen),
      guncelleme: Date.now()
    };
  },

  /* ---------- Randevu talepleri ---------- */

  talepler(durum) {
    let l = Veri.liste('talepler');
    if (durum) l = l.filter(t => (t.durum || 'yeni') === durum);
    return l.sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  },

  yeniTalepler() { return this.talepler('yeni'); },

  /** Bir gün ziyaretçiye dolu görünüyor mu? */
  gunDolu(iso) {
    if (Veri.yoneticiMi()) {
      return this.gununEtkinlikleri(iso).length > 0 || Veri.gunKapali(iso);
    }
    return !!(Veri.genel.doluGunler || {})[iso];
  },

  /** Genel toplamlar */
  genel() {
    const musteriler = Veri.liste('musteriler').filter(m => !m.arsiv);
    let sozlesme = 0, odenen = 0;
    musteriler.forEach(m => {
      sozlesme += this.paketToplam(m);
      odenen += this.odenen(m.id);
    });
    return {
      musteriSayisi: musteriler.length,
      sozlesme,
      odenen,
      alacak: sozlesme - odenen
    };
  }
};
