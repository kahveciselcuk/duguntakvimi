/* ═══════════════════════════════════════════════════════════
   KARE · uygulama.js — Başlatma, yönlendirme, kilit ekranı
   ═══════════════════════════════════════════════════════════ */

const Uygulama = {
  aktif: 'panel',
  gecmis: [],
  parametre: {},
  pinGirdi: '',

  GORUNUMLER: {
    anasayfa:   { el: '#g-anasayfa',   tab: '',           baslik: 'Ana Sayfa' },
    panel:      { el: '#g-panel',      tab: 'panel',      baslik: 'Panel' },
    musteriler: { el: '#g-musteriler', tab: 'musteriler', baslik: 'Müşteriler' },
    detay:      { el: '#g-detay',      tab: 'musteriler', baslik: 'Müşteri' },
    takvim:     { el: '#g-takvim',     tab: 'takvim',     baslik: 'Takvim' },
    finans:     { el: '#g-finans',     tab: 'finans',     baslik: 'Finans' },
    ayarlar:    { el: '#g-ayarlar',    tab: 'ayarlar',    baslik: 'Ayarlar' }
  },

  /* ═══════════ BAŞLATMA ═══════════ */

  async baslat() {
    const a = Ayarlar.oku();
    Ayarlar.temaUygula(a.tema);

    // Alt menü
    $$('#tabbar .tab').forEach(b => b.addEventListener('click', () => {
      titret();
      this.git(b.dataset.git);
    }));

    // Kaydırınca üst barı belirginleştir
    window.addEventListener('scroll', () => {
      $('#ubar').classList.toggle('kaydirildi', window.scrollY > 6);
    }, { passive: true });

    // Tarayıcı geri tuşu
    window.addEventListener('popstate', () => {
      if (Arayuz.ustCekmeceyiKapat()) return;
      this.geri();
    });

    // Veri değişince aktif görünümü tazele
    Veri.dinle(() => this.tazele());

    await Veri.baslat();

    if (Veri.yoneticiMi()) {
      // Yönetici: PIN kilidi varsa önce onu sor
      if (a.pinAcik && a.pin) this.kilitAc();
      else this.uygulamayiGoster();
    } else {
      // Ziyaretçi: doğrudan tanıtım sayfası
      this.siteyiGoster();
    }
  },

  /** Herkese açık tanıtım sayfası (giriş yok) */
  siteyiGoster() {
    document.body.classList.add('ziyaretci');
    $('#kilit').classList.add('gizli');
    $('#ubar').classList.add('gizli');
    $('#tabbar').classList.add('gizli');
    $('#uygulama').classList.remove('gizli');
    this.aktif = 'anasayfa';
    this.parametre = {};
    this.ciz();
    this.kisayolIsle();
  },

  /** Ana ekran kısayollarından gelen ?ekle=... parametrelerini işler */
  kisayolIsle() {
    let p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    const ekle = p.get('ekle');
    const ekran = p.get('ekran');
    if (!ekle && !ekran) return;

    // Adres çubuğunu temizle ki yenilemede tekrar açılmasın
    try { history.replaceState(null, '', location.pathname); } catch (e) {}

    setTimeout(() => {
      if (ekle === 'musteri')      Musteri.formAc();
      else if (ekle === 'odeme')   Finans.odemeFormu();
      else if (ekle === 'cekim')   Etkinlik.formAc();
      else if (ekran === 'musaitlik') { this.git('takvim'); setTimeout(() => Takvim.musaitlikKontrol(), 250); }
      else if (ekran === 'takvim') this.git('takvim');
      else if (ekran === 'finans') this.git('finans');
    }, 420);
  },

  uygulamayiGoster() {
    document.body.classList.remove('ziyaretci');
    $('#kilit').classList.add('gizli');
    $('#ubar').classList.remove('gizli');
    $('#tabbar').classList.remove('gizli');
    $('#uygulama').classList.remove('gizli');
    this.git('panel');
    this.kisayolIsle();
  },

  /* ═══════════ YÖNLENDİRME ═══════════ */

  git(ad, parametre = {}) {
    if (!this.GORUNUMLER[ad]) return;
    if (this.aktif !== ad || JSON.stringify(parametre) !== JSON.stringify(this.parametre)) {
      this.gecmis.push({ ad: this.aktif, parametre: this.parametre });
      if (this.gecmis.length > 30) this.gecmis.shift();
    }
    this.aktif = ad;
    this.parametre = parametre;
    this.ciz();
    window.scrollTo(0, 0);
    try { history.pushState({ ad, parametre }, ''); } catch (e) {}
  },

  geri() {
    const onceki = this.gecmis.pop();
    if (onceki && onceki.ad) {
      this.aktif = onceki.ad;
      this.parametre = onceki.parametre || {};
    } else {
      this.aktif = 'panel';
      this.parametre = {};
    }
    this.ciz();
  },

  ciz() {
    const g = this.GORUNUMLER[this.aktif];

    // Görünümü göster
    Object.values(this.GORUNUMLER).forEach(v => $(v.el).classList.remove('aktif'));
    $(g.el).classList.add('aktif');

    // Alt menü
    $$('#tabbar .tab').forEach(b => b.classList.toggle('aktif', b.dataset.git === g.tab));
    this.rozetleriCiz();

    // İçerik
    switch (this.aktif) {
      case 'anasayfa':   Site.ciz(); break;
      case 'panel':      Panel.ciz(); break;
      case 'musteriler': Musteri.listeCiz(); break;
      case 'detay':      Musteri.detayCiz(this.parametre.id); break;
      case 'takvim':     Takvim.ciz(); break;
      case 'finans':     Finans.ciz(); break;
      case 'ayarlar':    Ayarlar.ciz(); break;
    }

    if (this.aktif !== 'anasayfa') this.ubarCiz();
  },

  ubarCiz() {
    const senkNoktasi = Veri.mod === 'bulut'
      ? `<span class="senk ${Veri.durum === 'cevrimici' ? 'cevrimici' : Veri.durum === 'hata' ? 'hata' : 'yerel'}"
              style="margin-right:6px"><span class="nokta"></span></span>` : '';

    switch (this.aktif) {
      case 'detay': {
        const m = Veri.al('musteriler', this.parametre.id);
        Arayuz.ubar({
          baslik: m ? Hesap.adKisa(m) : 'Müşteri',
          sol: Arayuz.geriBtn(),
          sag: `<button class="ubar-btn" id="ubarMenu" aria-label="Menü">${ikon('akis')}</button>`
        });
        $('#ubarGeri').addEventListener('click', () => this.geri());
        const menu = $('#ubarMenu');
        if (menu && m) menu.addEventListener('click', () => this.musteriMenusu(m));
        break;
      }
      case 'musteriler':
        Arayuz.ubar({ baslik: 'Müşteriler', sag: '' });
        break;
      case 'takvim':
        Arayuz.ubar({ baslik: 'Takvim', sag: '' });
        break;
      case 'finans':
        Arayuz.ubar({ baslik: 'Finans', sag: '' });
        break;
      case 'ayarlar':
        Arayuz.ubar({ baslik: 'Ayarlar', sag: '' });
        break;
      default: {
        const yeniTalep = Hesap.yeniTalepler().length;
        Arayuz.ubar({
          baslik: 'Düğün Takvimi',
          sol: `<button class="ubar-btn" id="ubarSite" aria-label="Siteyi gör">${ikon('kamera')}</button>`,
          sag: senkNoktasi + (yeniTalep
            ? `<button class="ubar-btn vurgulu" id="ubarTalep" aria-label="Talepler" style="position:relative">
                 ${ikon('takvim')}<span class="tab-rozet" style="top:2px;left:22px">${yeniTalep}</span></button>`
            : '')
        });
        const bSite = $('#ubarSite');
        if (bSite) bSite.addEventListener('click', () => this.siteOnizle());
        const bTalep = $('#ubarTalep');
        if (bTalep) bTalep.addEventListener('click', () => Talepler.listeAc('yeni'));
      }
    }
  },

  /** Veri değiştiğinde aktif görünümü yeniden çizer (çekmece açıkken çizme) */
  tazele() {
    if (!Veri.hazir) return;
    if (Arayuz._yigin.length) return;
    if ($('#kilit') && !$('#kilit').classList.contains('gizli')) return;
    this.ciz();
  },

  /** Alt menüdeki bildirim rozetleri */
  rozetleriCiz() {
    const panelTab = $('#tabbar .tab[data-git="panel"]');
    if (!panelTab) return;
    const eski = $('.tab-rozet', panelTab);
    if (eski) eski.remove();
    const n = Veri.yoneticiMi() ? Hesap.yeniTalepler().length : 0;
    if (n) {
      const r = document.createElement('span');
      r.className = 'tab-rozet';
      r.textContent = n > 9 ? '9+' : n;
      panelTab.appendChild(r);
    }
  },

  /** Yönetici siteyi ziyaretçi gözüyle görsün */
  siteOnizle() {
    document.body.classList.add('ziyaretci');
    $('#ubar').classList.add('gizli');
    $('#tabbar').classList.add('gizli');
    this.aktif = 'anasayfa';
    this.ciz();
    window.scrollTo(0, 0);

    // Panele dönüş butonu
    const don = document.createElement('button');
    don.className = 'btn btn-ana';
    don.id = 'siteDon';
    don.style.cssText = 'position:fixed;top:calc(14px + env(safe-area-inset-top));right:14px;z-index:60;height:40px;padding:0 16px;font-size:13.5px;box-shadow:var(--golge-3)';
    don.innerHTML = `${ikon('geri','ikon-s')} Panele dön`;
    don.addEventListener('click', () => {
      don.remove();
      this.uygulamayiGoster();
    });
    document.body.appendChild(don);
  },

  /* ═══════════ YÖNETİCİ GİRİŞİ ═══════════ */

  yoneticiGirisi() {
    const govde = `
      <div class="giris-kutu">
        <p class="kucuk sonuk ortala" style="margin-bottom:20px;line-height:1.55">
          Bu alan yalnızca stüdyo yöneticisi içindir.</p>
        <div class="alan">
          <label class="alan-etiket" for="ygMail">E-posta</label>
          <input class="girdi" id="ygMail" type="email" inputmode="email" autocomplete="username" placeholder="ornek@mail.com">
        </div>
        <div class="alan">
          <label class="alan-etiket" for="ygSifre">Şifre</label>
          <input class="girdi" id="ygSifre" type="password" autocomplete="current-password" placeholder="••••••••">
        </div>
        <div id="ygHata" class="mini r-kirmizi ortala" style="min-height:18px;margin:8px 0"></div>
        <button class="btn btn-ana btn-tam" id="ygGir">Giriş yap</button>
      </div>
      <div style="height:14px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Yönetici Girişi', govde, solMetin: 'Kapat' });

    const gir = async () => {
      const e = $('#ygMail', c.kutu).value.trim();
      const p = $('#ygSifre', c.kutu).value;
      const hata = $('#ygHata', c.kutu);
      const btn = $('#ygGir', c.kutu);

      if (!e || !p) { hata.textContent = 'E-posta ve şifre gerekli'; return; }
      btn.disabled = true; btn.textContent = 'Giriş yapılıyor…';
      hata.textContent = '';

      try {
        await Veri.girisYap(e, p);
        location.reload();
      } catch (err) {
        console.error(err);
        const mesajlar = {
          'auth/invalid-credential': 'E-posta veya şifre hatalı',
          'auth/wrong-password':     'Şifre hatalı',
          'auth/user-not-found':     'Bu e-posta ile kullanıcı bulunamadı',
          'auth/invalid-email':      'Geçersiz e-posta adresi',
          'auth/too-many-requests':  'Çok fazla deneme — biraz bekleyin',
          'auth/network-request-failed': 'İnternet bağlantısı yok'
        };
        hata.textContent = mesajlar[err.code] || 'Giriş başarısız';
        btn.disabled = false; btn.textContent = 'Giriş yap';
      }
    };

    $('#ygGir', c.kutu).addEventListener('click', gir);
    $('#ygSifre', c.kutu).addEventListener('keydown', e => { if (e.key === 'Enter') gir(); });
  },

  /* ═══════════ MÜŞTERİ MENÜSÜ ═══════════ */

  musteriMenusu(m) {
    Arayuz.eylemler(Hesap.ad(m), [
      { ad: 'Bilgileri düzenle', ikon: 'kalem', fn: () => Musteri.formAc(m) },
      { ad: 'Çekim ekle',        ikon: 'kamera', fn: () => Etkinlik.formAc(null, m.id) },
      { ad: 'Ödeme al',          ikon: 'kasa', fn: () => Finans.odemeFormu(null, m.id) },
      { ad: 'Randevu ekle',      ikon: 'saat', fn: () => Takvim.randevuFormu(null, { musteriId: m.id }) },
      { ad: 'WhatsApp mesajı',   ikon: 'wa', fn: () => Musteri.mesajSec(m) },
      { ad: m.arsiv ? 'Arşivden çıkar' : 'Arşive taşı', ikon: 'akis', fn: () => {
          Veri.yaz('musteriler', { ...m, arsiv: !m.arsiv });
          Arayuz.bildir(m.arsiv ? 'Arşivden çıkarıldı' : 'Arşive taşındı');
          this.ciz();
        } },
      { ad: 'Müşteriyi sil', ikon: 'cop', tehlike: true, fn: async () => {
          const onay = await Arayuz.onay({
            baslik: 'Müşteriyi sil',
            metin: `${Hesap.ad(m)} ve bu müşteriye ait tüm çekim, ödeme ve randevu kayıtları kalıcı olarak silinecek.`,
            onayMetin: 'Kalıcı olarak sil', tehlike: true
          });
          if (!onay) return;
          Veri.musteriSil(m.id);
          Arayuz.bildir('Müşteri silindi');
          this.git('musteriler');
        } }
    ]);
  },

  /* ═══════════ PIN KİLİDİ ═══════════ */

  kilitAc() {
    const kilit = $('#kilit');
    kilit.classList.remove('gizli');
    $('#ubar').classList.add('gizli');
    $('#tabbar').classList.add('gizli');
    $('#uygulama').classList.add('gizli');

    this.pinGirdi = '';
    this.pinNoktalariCiz();

    const tuslar = $('#pinTuslar');
    tuslar.innerHTML = [1,2,3,4,5,6,7,8,9].map(n => `<button class="tus" data-n="${n}">${n}</button>`).join('')
      + `<span class="tus bos"></span>`
      + `<button class="tus" data-n="0">0</button>`
      + `<button class="tus islev" data-sil="1">Sil</button>`;

    $$('.tus[data-n]', tuslar).forEach(b => b.addEventListener('click', () => {
      if (this.pinGirdi.length >= 4) return;
      this.pinGirdi += b.dataset.n;
      titret(8);
      this.pinNoktalariCiz();
      if (this.pinGirdi.length === 4) setTimeout(() => this.pinKontrol(), 130);
    }));

    $('.tus[data-sil]', tuslar).addEventListener('click', () => {
      this.pinGirdi = this.pinGirdi.slice(0, -1);
      this.pinNoktalariCiz();
    });

    // Klavye desteği (masaüstü)
    this._pinKlavye = e => {
      if (/^\d$/.test(e.key) && this.pinGirdi.length < 4) {
        this.pinGirdi += e.key;
        this.pinNoktalariCiz();
        if (this.pinGirdi.length === 4) setTimeout(() => this.pinKontrol(), 130);
      } else if (e.key === 'Backspace') {
        this.pinGirdi = this.pinGirdi.slice(0, -1);
        this.pinNoktalariCiz();
      }
    };
    document.addEventListener('keydown', this._pinKlavye);
  },

  pinNoktalariCiz() {
    $('#pinNoktalar').innerHTML = [0,1,2,3]
      .map(i => `<span class="pin-nokta ${i < this.pinGirdi.length ? 'dolu' : ''}"></span>`).join('');
  },

  pinKontrol() {
    const a = Ayarlar.oku();
    if (this.pinGirdi === a.pin) {
      document.removeEventListener('keydown', this._pinKlavye);
      $('#pinHata').textContent = '';
      this.uygulamayiGoster();
    } else {
      $('#pinHata').textContent = 'Yanlış PIN';
      const ic = $('.kilit-ic');
      ic.classList.add('sarsil');
      titret(60);
      setTimeout(() => ic.classList.remove('sarsil'), 400);
      this.pinGirdi = '';
      this.pinNoktalariCiz();
    }
  },

  /* ═══════════ FIREBASE GİRİŞ EKRANI ═══════════ */

  girisEkrani() {
    const kilit = $('#kilit');
    kilit.classList.remove('gizli');
    $('#ubar').classList.add('gizli');
    $('#tabbar').classList.add('gizli');
    $('#uygulama').classList.add('gizli');

    $('.kilit-alt', kilit).textContent = 'Hesabınla giriş yap';
    $('#pinNoktalar').innerHTML = '';
    $('#pinHata').textContent = '';
    $('#pinTuslar').outerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;text-align:left" id="girisAlan">
        <div class="alan">
          <label class="alan-etiket" for="gEposta">E-posta</label>
          <input class="girdi" id="gEposta" type="email" inputmode="email" autocomplete="username" placeholder="ornek@mail.com">
        </div>
        <div class="alan">
          <label class="alan-etiket" for="gSifre">Şifre</label>
          <input class="girdi" id="gSifre" type="password" autocomplete="current-password" placeholder="••••••••">
        </div>
        <button class="btn btn-ana btn-tam" id="gGir" style="margin-top:6px">Giriş yap</button>
        <button class="btn btn-duz btn-tam btn-s" id="gYerel">Bulutsuz devam et (sadece bu cihaz)</button>
      </div>`;

    const gir = async () => {
      const e = $('#gEposta').value.trim();
      const s = $('#gSifre').value;
      if (!e || !s) { $('#pinHata').textContent = 'E-posta ve şifre gerekli'; return; }
      const btn = $('#gGir');
      btn.disabled = true; btn.textContent = 'Giriş yapılıyor…';
      try {
        await Veri.girisYap(e, s);
        document.location.reload();
      } catch (err) {
        console.error(err);
        const mesajlar = {
          'auth/invalid-credential': 'E-posta veya şifre hatalı',
          'auth/wrong-password':     'Şifre hatalı',
          'auth/user-not-found':     'Bu e-posta ile kullanıcı bulunamadı',
          'auth/invalid-email':      'Geçersiz e-posta adresi',
          'auth/too-many-requests':  'Çok fazla deneme — biraz bekleyin',
          'auth/network-request-failed': 'İnternet bağlantısı yok'
        };
        $('#pinHata').textContent = mesajlar[err.code] || 'Giriş başarısız';
        btn.disabled = false; btn.textContent = 'Giriş yap';
      }
    };

    $('#gGir').addEventListener('click', gir);
    $('#gSifre').addEventListener('keydown', e => { if (e.key === 'Enter') gir(); });
    $('#gYerel').addEventListener('click', () => {
      Veri.mod = 'yerel';
      Veri.durum = 'yerel';
      Veri.yereldenYukle();
      this.uygulamayiGoster();
    });
  }
};

/* ═══════════ ÇALIŞTIR ═══════════ */
document.addEventListener('DOMContentLoaded', () => {
  Uygulama.baslat().catch(e => {
    console.error('Başlatma hatası:', e);
    Arayuz.bildir('Uygulama başlatılamadı — konsolu kontrol edin', 'hata', 6000);
  });
});

/* Service worker (çevrimdışı çalışma) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
