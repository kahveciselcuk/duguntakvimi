/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · uygulama.js
   Başlatma, gezinme, uygulama kabuğu, kilit ekranı
   ═══════════════════════════════════════════════════════════ */

const Uygulama = {
  aktif: 'panel',
  gecmis: [],
  parametre: {},
  pinGirdi: '',
  mmenuAcik: false,

  GORUNUMLER: {
    anasayfa:   { el: '#g-anasayfa',   tab: '',           baslik: 'Ana Sayfa' },
    panel:      { el: '#g-panel',      tab: 'panel',      baslik: 'Genel Bakış' },
    takvim:     { el: '#g-takvim',     tab: 'takvim',     baslik: 'Takvim' },
    musteriler: { el: '#g-musteriler', tab: 'musteriler', baslik: 'Müşteriler' },
    detay:      { el: '#g-detay',      tab: 'musteriler', baslik: 'Müşteri' },
    isler:      { el: '#g-isler',      tab: 'isler',      baslik: 'İşler' },
    finans:     { el: '#g-finans',     tab: 'finans',     baslik: 'Finans' },
    raporlar:   { el: '#g-raporlar',   tab: 'raporlar',   baslik: 'Raporlar' },
    ayarlar:    { el: '#g-ayarlar',    tab: 'ayarlar',    baslik: 'Ayarlar' }
  },

  /* ═══════════ BAŞLATMA ═══════════ */

  async baslat() {
    const a = Ayarlar.oku();
    Ayarlar.temaUygula(a.tema);

    // Gezinme düğmeleri (kenar çubuğu + alt menü + mobil menü)
    document.addEventListener('click', e => {
      const bag = e.target.closest('[data-git],[data-eylem]');
      if (!bag) return;
      if (bag.closest('.gorunum') || bag.closest('.cekmece')) return;  // sayfa içi butonlar kendi işini yapar
      if (bag.dataset.git) { titret(); this.git(bag.dataset.git); this.mmenuKapat(); }
      else this.eylem(bag.dataset.eylem);
    });

    window.addEventListener('scroll', () => {
      $('#ubar').classList.toggle('kaydirildi', window.scrollY > 4);
    }, { passive: true });

    window.addEventListener('popstate', () => {
      if (Arayuz.ustCekmeceyiKapat()) return;
      if (this.mmenuAcik) { this.mmenuKapat(); return; }
      this.geri();
    });

    Veri.dinle(() => this.tazele());

    await Veri.baslat();

    if (Veri.yoneticiMi()) {
      if (a.pinAcik && a.pin) this.kilitAc();
      else this.uygulamayiGoster();
    } else {
      this.siteyiGoster();
    }
  },

  /** Yönetici arayüzü */
  uygulamayiGoster() {
    document.body.classList.remove('ziyaretci');
    $('#kilit').classList.add('gizli');
    $('#ubar').classList.remove('gizli');
    $('#tabbar').classList.remove('gizli');
    $('#uygulama').classList.remove('gizli');
    const don = $('#siteDon');
    if (don) don.remove();
    this.git('panel');
    this.kisayolIsle();
  },

  /** Herkese açık tanıtım sayfası */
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

  /** Ana ekran kısayolları: ?ekle=musteri gibi */
  kisayolIsle() {
    let p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    const ekle = p.get('ekle'), ekran = p.get('ekran');
    if (!ekle && !ekran) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    if (!Veri.yoneticiMi()) return;
    setTimeout(() => {
      if (ekle === 'musteri')      Musteri.formAc();
      else if (ekle === 'odeme')   Finans.odemeFormu();
      else if (ekle === 'cekim')   Etkinlik.formAc();
      else if (ekran === 'musaitlik') { this.git('takvim'); setTimeout(() => Takvim.musaitlikKontrol(), 250); }
      else if (ekran === 'takvim') this.git('takvim');
      else if (ekran === 'finans') this.git('finans');
    }, 420);
  },

  /* ═══════════ GEZİNME ═══════════ */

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
    this.aktif = (onceki && onceki.ad) || 'panel';
    this.parametre = (onceki && onceki.parametre) || {};
    this.ciz();
  },

  eylem(ad) {
    switch (ad) {
      case 'mmenu':    this.mmenuAc(); break;
      case 'talepler': Talepler.listeAc('yeni'); this.mmenuKapat(); break;
      case 'onizle':   this.siteOnizle(); this.mmenuKapat(); break;
      case 'arama':    Arama.cekmeceAc(); break;
      case 'cikis':    this.cikisYap(); break;
    }
  },

  async cikisYap() {
    const onay = await Arayuz.onay({
      baslik: 'Çıkış yap',
      metin: 'Oturumu kapatmak istediğinize emin misiniz? Verileriniz bulutta güvende kalır.',
      onayMetin: 'Çıkış yap'
    });
    if (onay) Veri.cikisYap();
  },

  ciz() {
    const g = this.GORUNUMLER[this.aktif];

    Object.values(this.GORUNUMLER).forEach(v => $(v.el).classList.remove('aktif'));
    $(g.el).classList.add('aktif');

    $$('#tabbar .tab').forEach(b => b.classList.toggle('aktif', b.dataset.git === g.tab));
    $$('.yan-bag').forEach(b => b.classList.toggle('aktif', b.dataset.git === g.tab));
    $$('.mmenu .yan-bag').forEach(b => b.classList.toggle('aktif', b.dataset.git === g.tab));

    switch (this.aktif) {
      case 'anasayfa':   Site.ciz(); break;
      case 'panel':      Panel.ciz(); break;
      case 'musteriler': Musteri.listeCiz(); break;
      case 'detay':      Musteri.detayCiz(this.parametre.id); break;
      case 'isler':      Isler.ciz(); break;
      case 'takvim':     Takvim.ciz(); break;
      case 'finans':     Finans.ciz(); break;
      case 'raporlar':   Raporlar.ciz(); break;
      case 'ayarlar':    Ayarlar.ciz(); break;
    }

    if (this.aktif !== 'anasayfa') {
      this.ubarCiz();
      this.rozetleriCiz();
      this.yanKullaniciCiz();
    }
  },

  /** Çekmece kapalıyken aktif görünümü yeniler */
  tazele() {
    if (!Veri.hazir) return;
    if (Arayuz._yigin.length) return;
    if (Arama.acik) return;
    const kilit = $('#kilit');
    if (kilit && !kilit.classList.contains('gizli')) return;
    this.ciz();
  },

  /* ═══════════ ÜST BAR ═══════════ */

  ubarCiz() {
    const g = this.GORUNUMLER[this.aktif];
    const yeniTalep = Hesap.yeniTalepler().length;
    const genis = window.matchMedia('(min-width: 1024px)').matches;

    // Sol: mobilde geri veya menü
    let sol = '';
    if (this.aktif === 'detay') {
      sol = `<button class="ubar-btn" id="ubarGeri" aria-label="Geri">${ikon('geri')}</button>`;
    } else if (!genis) {
      sol = `<button class="ubar-btn" data-eylem="mmenu" aria-label="Menü">${ikon('menu')}</button>`;
    }

    // Orta: masaüstünde global arama, mobilde başlık
    let baslik = g.baslik;
    if (this.aktif === 'detay') {
      const m = Veri.al('musteriler', this.parametre.id);
      baslik = m ? Hesap.adKisa(m) : 'Müşteri';
    }

    const orta = genis && this.aktif !== 'detay'
      ? `<div class="genel-arama">
           <div class="arama-sarma">
             ${ikon('ara','ikon-ara')}
             <input class="arama" id="genelArama" type="search" autocomplete="off"
                    placeholder="Müşteri, telefon veya etkinlik ara…" aria-label="Genel arama">
             <span class="kisayol-ipucu">⌘K</span>
           </div>
         </div>`
      : `<h1 class="ubar-baslik">${kacis(baslik)}</h1>`;

    // Sağ
    let sag = '';
    if (!genis) {
      sag += `<button class="ubar-btn" data-eylem="arama" aria-label="Ara">${ikon('ara')}</button>`;
    }
    if (yeniTalep) {
      sag += `<button class="ubar-btn vurgulu" data-eylem="talepler" aria-label="${yeniTalep} yeni talep" style="position:relative">
                ${ikon('not')}<span class="tab-rozet" style="top:3px;left:21px;border-color:var(--zemin)">${yeniTalep}</span></button>`;
    }
    if (this.aktif === 'detay') {
      sag += `<button class="ubar-btn" id="ubarMenu" aria-label="Müşteri işlemleri">${ikon('akis')}</button>`;
    } else if (genis) {
      sag += `<button class="btn btn-hayalet btn-s" id="ubarYeniIs">${ikon('kamera','ikon-s')} Yeni İş</button>
              <button class="btn btn-ana btn-s" id="ubarYeniMusteri">${ikon('arti','ikon-s')} Yeni Müşteri</button>`;
    }

    $('#ubarSol').innerHTML = sol;
    $('#ubarOrta').innerHTML = orta;
    $('#ubarSag').innerHTML = sag;

    const geri = $('#ubarGeri');
    if (geri) geri.addEventListener('click', () => this.geri());

    const menu = $('#ubarMenu');
    if (menu) menu.addEventListener('click', () => {
      const m = Veri.al('musteriler', this.parametre.id);
      if (m) this.musteriMenusu(m);
    });

    const yi = $('#ubarYeniIs');
    if (yi) yi.addEventListener('click', () => Etkinlik.formAc());
    const ym = $('#ubarYeniMusteri');
    if (ym) ym.addEventListener('click', () => Musteri.formAc());

    if ($('#genelArama')) Arama.kur();
  },

  rozetleriCiz() {
    const n = Veri.yoneticiMi() ? Hesap.yeniTalepler().length : 0;

    // Alt menü rozeti
    const panelTab = $('#tabbar .tab[data-git="panel"]');
    if (panelTab) {
      const eski = $('.tab-rozet', panelTab);
      if (eski) eski.remove();
      if (n) {
        const r = document.createElement('span');
        r.className = 'tab-rozet';
        r.textContent = n > 9 ? '9+' : n;
        panelTab.appendChild(r);
      }
    }

    // Kenar çubuğu sayacı
    $$('[data-eylem="talepler"]').forEach(bag => {
      const eski = $('.yan-sayi', bag);
      if (eski) eski.remove();
      if (n && bag.classList.contains('yan-bag')) {
        const s = document.createElement('span');
        s.className = 'yan-sayi';
        s.textContent = n;
        bag.appendChild(s);
      }
    });
  },

  yanKullaniciCiz() {
    const kutu = $('#yanKullanici');
    if (!kutu) return;
    const eposta = Veri.kullanici ? (Veri.kullanici.email || '') : '';
    const durum = { cevrimici: 'Buluta bağlı', yerel: 'Çevrimdışı', baglaniyor: 'Bağlanıyor', hata: 'Bağlantı hatası' }[Veri.durum] || '';
    const sinif = Veri.durum === 'cevrimici' ? 'cevrimici' : Veri.durum === 'hata' ? 'hata' : 'yerel';
    kutu.innerHTML = eposta ? `
      <div class="yan-kullanici" style="cursor:default">
        <span class="avatar avatar-s">${kacis(basHarf(eposta.split('@')[0]))}</span>
        <span style="flex:1;min-width:0">
          <span class="yan-kullanici-ad" style="display:block">${kacis(eposta)}</span>
          <span class="senk ${sinif}" style="font-size:10.5px"><span class="nokta"></span>${kacis(durum)}</span>
        </span>
      </div>` : '';
  },

  /* ═══════════ MOBİL MENÜ ═══════════ */

  mmenuAc() {
    if (this.mmenuAcik) return;
    this.mmenuAcik = true;
    const yeniTalep = Hesap.yeniTalepler().length;

    const perde = document.createElement('div');
    perde.className = 'mmenu-perde';
    perde.id = 'mmenuPerde';

    const menu = document.createElement('div');
    menu.className = 'mmenu';
    menu.id = 'mmenu';
    menu.innerHTML = `
      <div class="yan-marka">
        <div class="yan-logo">${ikon('kamera')}</div>
        <div style="min-width:0">
          <div class="yan-marka-ad">Düğün Takvimi</div>
          <div class="yan-marka-alt">İŞ YÖNETİM SİSTEMİ</div>
        </div>
      </div>
      <nav class="yan-menu">
        <button class="yan-bag" data-git="panel">${ikon('panel')}<span>Genel Bakış</span></button>
        <button class="yan-bag" data-git="takvim">${ikon('takvim')}<span>Takvim</span></button>
        <button class="yan-bag" data-git="musteriler">${ikon('users')}<span>Müşteriler</span></button>
        <button class="yan-bag" data-git="isler">${ikon('is')}<span>İşler</span></button>
        <button class="yan-bag" data-git="finans">${ikon('kasa')}<span>Finans</span></button>
        <button class="yan-bag" data-git="raporlar">${ikon('grafik')}<span>Raporlar</span></button>
        <div class="yan-grup-bas">Web Sitesi</div>
        <button class="yan-bag" data-eylem="talepler">${ikon('not')}<span>Randevu Talepleri</span>
          ${yeniTalep ? `<span class="yan-sayi">${yeniTalep}</span>` : ''}</button>
        <button class="yan-bag" data-eylem="onizle">${ikon('kamera')}<span>Siteyi Görüntüle</span></button>
      </nav>
      <div class="yan-alt">
        <button class="yan-bag" data-git="ayarlar">${ikon('ayar')}<span>Ayarlar</span></button>
        <button class="yan-bag" data-eylem="cikis">${ikon('cikis')}<span>Çıkış</span></button>
      </div>`;

    document.body.appendChild(perde);
    document.body.appendChild(menu);
    requestAnimationFrame(() => { perde.classList.add('gorunur'); menu.classList.add('gorunur'); });

    perde.addEventListener('click', () => this.mmenuKapat());
    $$('.yan-bag', menu).forEach(b => b.classList.toggle('aktif',
      b.dataset.git === this.GORUNUMLER[this.aktif].tab));
  },

  mmenuKapat() {
    if (!this.mmenuAcik) return;
    this.mmenuAcik = false;
    const p = $('#mmenuPerde'), m = $('#mmenu');
    if (p) { p.classList.remove('gorunur'); setTimeout(() => p.remove(), 260); }
    if (m) { m.classList.remove('gorunur'); setTimeout(() => m.remove(), 260); }
  },

  /* ═══════════ SİTE ÖNİZLEME ═══════════ */

  siteOnizle() {
    document.body.classList.add('ziyaretci');
    $('#ubar').classList.add('gizli');
    $('#tabbar').classList.add('gizli');
    this.aktif = 'anasayfa';
    this.ciz();
    window.scrollTo(0, 0);

    if ($('#siteDon')) return;
    const don = document.createElement('button');
    don.className = 'btn btn-ana';
    don.id = 'siteDon';
    don.style.cssText = 'position:fixed;top:calc(14px + env(safe-area-inset-top));right:14px;z-index:60;box-shadow:var(--golge-3)';
    don.innerHTML = `${ikon('geri','ikon-s')} Panele dön`;
    don.addEventListener('click', () => { don.remove(); this.uygulamayiGoster(); });
    document.body.appendChild(don);
  },

  /* ═══════════ MÜŞTERİ MENÜSÜ ═══════════ */

  musteriMenusu(m) {
    Arayuz.eylemler(Hesap.ad(m), [
      { ad: 'Bilgileri düzenle', ikon: 'kalem',  fn: () => Musteri.formAc(m) },
      { ad: 'Çekim ekle',        ikon: 'kamera', fn: () => Etkinlik.formAc(null, m.id) },
      { ad: 'Ödeme al',          ikon: 'kasa',   fn: () => Finans.odemeFormu(null, m.id) },
      { ad: 'Randevu ekle',      ikon: 'saat',   fn: () => Takvim.randevuFormu(null, { musteriId: m.id }) },
      { ad: 'WhatsApp mesajı',   ikon: 'wa',     fn: () => Musteri.mesajSec(m) },
      { ad: m.arsiv ? 'Arşivden çıkar' : 'Arşive taşı', ikon: 'akis', fn: () => {
          Veri.yaz('musteriler', { ...m, arsiv: !m.arsiv });
          Arayuz.bildir(m.arsiv ? 'Arşivden çıkarıldı' : 'Arşive taşındı', 'basari');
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
    $('#pinHata').textContent = '';

    const tuslar = $('#pinTuslar');
    tuslar.innerHTML = [1,2,3,4,5,6,7,8,9].map(n =>
        `<button class="tus" data-n="${n}" aria-label="${n}">${n}</button>`).join('')
      + `<span class="tus bos"></span>`
      + `<button class="tus" data-n="0" aria-label="0">0</button>`
      + `<button class="tus islev" data-sil="1" aria-label="Sil">Sil</button>`;

    $$('.tus[data-n]', tuslar).forEach(b => b.addEventListener('click', () => this.pinBasamak(b.dataset.n)));
    $('.tus[data-sil]', tuslar).addEventListener('click', () => {
      this.pinGirdi = this.pinGirdi.slice(0, -1);
      this.pinNoktalariCiz();
    });

    const gir = $('#pinGiris');
    gir.disabled = true;
    gir.addEventListener('click', () => this.pinKontrol());

    this._pinKlavye = e => {
      if (/^\d$/.test(e.key)) this.pinBasamak(e.key);
      else if (e.key === 'Backspace') { this.pinGirdi = this.pinGirdi.slice(0, -1); this.pinNoktalariCiz(); }
      else if (e.key === 'Enter' && this.pinGirdi.length === 4) this.pinKontrol();
    };
    document.addEventListener('keydown', this._pinKlavye);
  },

  pinBasamak(n) {
    if (this.pinGirdi.length >= 4) return;
    this.pinGirdi += n;
    titret(8);
    this.pinNoktalariCiz();
    if (this.pinGirdi.length === 4) setTimeout(() => this.pinKontrol(), 160);
  },

  pinNoktalariCiz() {
    $('#pinNoktalar').innerHTML = [0,1,2,3].map(i =>
      `<span class="pin-nokta ${i < this.pinGirdi.length ? 'dolu' : ''} ${i === this.pinGirdi.length ? 'etkin' : ''}"></span>`).join('');
    const gir = $('#pinGiris');
    if (gir) gir.disabled = this.pinGirdi.length !== 4;
  },

  pinKontrol() {
    if (this.pinGirdi.length !== 4) return;
    const a = Ayarlar.oku();
    const gir = $('#pinGiris');

    if (this.pinGirdi === a.pin) {
      gir.classList.add('yukleniyor-btn');
      $('#pinHata').innerHTML = '<span class="r-yesil">Giriş yapılıyor…</span>';
      document.removeEventListener('keydown', this._pinKlavye);
      setTimeout(() => {
        gir.classList.remove('yukleniyor-btn');
        gir.disabled = true;
        this.uygulamayiGoster();
      }, 380);
    } else {
      $('#pinHata').textContent = 'PIN kodu hatalı. Tekrar deneyin.';
      const kart = $('#kilitKart');
      kart.classList.add('sarsil');
      titret(60);
      setTimeout(() => kart.classList.remove('sarsil'), 420);
      this.pinGirdi = '';
      this.pinNoktalariCiz();
    }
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
        <div id="ygHata" class="mini r-kirmizi ortala" style="min-height:18px;margin:8px 0" role="alert"></div>
        <button class="btn btn-ana btn-tam btn-l" id="ygGir">Giriş Yap</button>
      </div>
      <div style="height:14px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Yönetici Girişi', govde, solMetin: 'Kapat' });

    const gir = async () => {
      const e = $('#ygMail', c.kutu).value.trim();
      const p = $('#ygSifre', c.kutu).value;
      const hata = $('#ygHata', c.kutu);
      const btn = $('#ygGir', c.kutu);

      if (!e || !p) { hata.textContent = 'E-posta ve şifre gerekli'; return; }
      btn.classList.add('yukleniyor-btn');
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
        btn.classList.remove('yukleniyor-btn');
      }
    };

    $('#ygGir', c.kutu).addEventListener('click', gir);
    $('#ygSifre', c.kutu).addEventListener('keydown', e => { if (e.key === 'Enter') gir(); });
    setTimeout(() => { const m = $('#ygMail', c.kutu); if (m) m.focus(); }, 340);
  }
};

/* ═══════════ ÇALIŞTIR ═══════════ */
document.addEventListener('DOMContentLoaded', () => {
  Uygulama.baslat().catch(e => {
    console.error('Başlatma hatası:', e);
    Arayuz.bildir('Uygulama başlatılamadı — konsolu kontrol edin', 'hata', 6000);
  });
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
