/* ═══════════════════════════════════════════════════════════
   KARE · ayarlar.js — Tema, PIN kilidi, yedekleme, bulut
   ═══════════════════════════════════════════════════════════ */

/* Realtime Database güvenlik kuralları — Firebase Console → Rules'a yapıştırılır */
const FIREBASE_KURALLARI = "{\n  \"rules\": {\n    \"duguntakvimi\": {\n      \".read\": \"auth != null && auth.token.firebase.sign_in_provider == 'password'\",\n      \".write\": \"auth != null && auth.token.firebase.sign_in_provider == 'password'\",\n      \"genel\": {\n        \"icerik\": {\n          \".read\": true\n        },\n        \"doluGunler\": {\n          \".read\": true\n        },\n        \"doluSaatler\": {\n          \".read\": true\n        },\n        \"takip\": {\n          \"$takipKodu\": {\n            \".read\": true\n          }\n        }\n      },\n      \"talepler\": {\n        \"$talep\": {\n          \".write\": \"auth != null && (auth != null && auth.token.firebase.sign_in_provider == 'password' || (!data.exists() && newData.exists()))\",\n          \".validate\": \"auth != null && auth.token.firebase.sign_in_provider == 'password' || (newData.hasChildren(['gelinAd','telefon','tarih']) && newData.child('gelinAd').isString() && newData.child('gelinAd').val().length <= 80 && newData.child('telefon').isString() && newData.child('telefon').val().length <= 30 && newData.child('tarih').isString() && newData.child('tarih').val().length == 10 && newData.child('durum').val() == 'yeni' && (!newData.hasChild('damatAd') || newData.child('damatAd').val().length <= 80) && (!newData.hasChild('email') || newData.child('email').val().length <= 120) && (!newData.hasChild('salon') || newData.child('salon').val().length <= 120) && (!newData.hasChild('paket') || newData.child('paket').val().length <= 80) && (!newData.hasChild('saatTercihi') || newData.child('saatTercihi').val().length <= 40) && (!newData.hasChild('not') || newData.child('not').val().length <= 1000))\"\n        }\n      }\n    }\n  }\n}";

const Ayarlar = {
  varsayilan: { tema: 'acik', pin: '', pinAcik: false, studyo: '' },

  oku() {
    try {
      return { ...this.varsayilan, ...JSON.parse(localStorage.getItem('kare.cihaz') || '{}') };
    } catch (e) { return { ...this.varsayilan }; }
  },

  yaz(kismi) {
    const y = { ...this.oku(), ...kismi };
    localStorage.setItem('kare.cihaz', JSON.stringify(y));
    return y;
  },

  temaUygula(tema) {
    document.documentElement.dataset.tema = tema;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', tema === 'koyu' ? '#131315' : '#f8f7f4');
  },

  /* ═══════════ GÖRÜNÜM ═══════════ */

  ciz() {
    const a = this.oku();
    const kok = $('#g-ayarlar');
    const g = Hesap.genel();
    const kayitSayisi = KOLEKSIYONLAR.reduce((t, k) => t + Object.keys(Veri.d[k]).length, 0);

    const durumMetni = {
      cevrimici: 'Buluta bağlı — veriler senkron',
      yerel:     Veri.mod === 'bulut' ? 'Çevrimdışı — bağlanınca senkronlanacak' : 'Sadece bu cihazda saklanıyor',
      baglaniyor:'Bağlanıyor…',
      giris:     'Giriş yapılmadı',
      hata:      'Bağlantı hatası — yerel moda geçildi'
    }[Veri.durum] || '';

    const durumSinif = Veri.durum === 'cevrimici' ? 'cevrimici' : Veri.durum === 'hata' ? 'hata' : 'yerel';

    kok.innerHTML = `
      <div class="sayfa">

        ${Arayuz.bolum('Veri')}
        <div class="kart">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
            <div style="min-width:0">
              <div class="kalin">${Veri.mod === 'bulut' ? 'Firebase' : 'Yerel depolama'}</div>
              <div class="senk ${durumSinif}" style="margin-top:5px"><span class="nokta"></span>${kacis(durumMetni)}</div>
            </div>
            ${ikon('bulut','ikon-l')}
          </div>
          ${Veri.kullanici ? `<div class="mini sonuk-2" style="margin-top:10px">Giriş: ${kacis(Veri.kullanici.email || '')}</div>` : ''}
          ${Veri.mod === 'yerel' ? `<div class="uyari uyari-sari" style="margin-top:12px">${ikon('uyari','ikon-s')}
            <div>Bulut bağlı değil. Telefonu kaybedersen veriler gider — düzenli yedek al.</div></div>` : ''}
        </div>

        <div class="stat-izgara stat-izgara-3" style="margin-top:10px">
          ${Arayuz.stat('Müşteri', g.musteriSayisi)}
          ${Arayuz.stat('Çekim', Object.keys(Veri.d.etkinlikler).length)}
          ${Arayuz.stat('Kayıt', kayitSayisi)}
        </div>

        ${Arayuz.bolum('Görünüm')}
        <div class="kart">
          <div class="alan-etiket" style="margin-bottom:8px">Tema</div>
          <div class="segment">
            <button data-tema="koyu" class="${a.tema === 'koyu' ? 'aktif' : ''}">Koyu</button>
            <button data-tema="acik" class="${a.tema === 'acik' ? 'aktif' : ''}">Açık</button>
          </div>
        </div>

        ${Arayuz.bolum('Güvenlik')}
        <div class="anahtar-satir">
          <div class="anahtar-bilgi">
            <div class="anahtar-bas">PIN kilidi</div>
            <div class="anahtar-alt">Uygulama her açıldığında 4 haneli PIN sorulur</div>
          </div>
          <button class="anahtar ${a.pinAcik ? 'acik' : ''}" id="pinAnahtar" role="switch" aria-checked="${a.pinAcik}"></button>
        </div>
        ${a.pinAcik ? `<button class="btn btn-hayalet btn-tam btn-s" id="pinDegistir" style="margin-top:8px">
          ${ikon('kilit','ikon-s')} PIN'i değiştir</button>` : ''}

        ${Arayuz.bolum('Yedekleme')}
        <div class="liste">
          <button class="satir" id="yedekAl">
            ${ikon('bulut')}
            <div class="satir-ic"><div class="satir-bas">Yedek dosyası indir</div>
              <div class="satir-alt">Tüm veriler tek .json dosyası olarak</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
          <button class="satir" id="csvAl">
            ${ikon('akis')}
            <div class="satir-ic"><div class="satir-bas">Excel (CSV) olarak dışa aktar</div>
              <div class="satir-alt">Müşteri listesi + finans özeti</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
          <button class="satir" id="yedekYukle">
            ${ikon('arti')}
            <div class="satir-ic"><div class="satir-bas">Yedekten geri yükle</div>
              <div class="satir-alt">Daha önce indirdiğin .json dosyasını seç</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
        </div>

        ${Arayuz.bolum('E-posta bildirimi')}
        <div class="kart">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
            <div style="min-width:0">
              <div class="kalin">${Bildirim.ayarliMi() ? 'EmailJS bağlı' : 'Ayarlanmadı'}</div>
              <div class="senk ${Bildirim.ayarliMi() ? 'cevrimici' : 'yerel'}" style="margin-top:5px">
                <span class="nokta"></span>${Bildirim.ayarliMi()
                  ? kacis((EPOSTA_AYAR.studyoEpostasi || '') + ' adresine bildirim gider')
                  : 'Yeni talep bildirimi gelmiyor'}</div>
              <div class="mini sonuk-2" style="margin-top:6px;line-height:1.5">
                Müşteriye otomatik mail ${EPOSTA_AYAR.musteriyeGonder ? 'gönderiliyor' : 'gönderilmiyor'} —
                onayı WhatsApp'tan siz iletiyorsunuz.</div>
            </div>
            ${ikon('mail','ikon-l')}
          </div>
          ${!Bildirim.ayarliMi() ? `<div class="uyari uyari-mavi" style="margin-top:12px">${ikon('uyari','ikon-s')}
            <div>Kurulum için <code>js/eposta-config.js</code> dosyasındaki adımları izleyin (~5 dakika, ücretsiz).</div></div>` : ''}
        </div>

        ${Arayuz.bolum('Bulut')}
        <div class="liste">
          ${!Veri.bulutAyarliMi() ? `
            <button class="satir" id="fbNasil">
              ${ikon('bulut')}
              <div class="satir-ic"><div class="satir-bas">Firebase'i nasıl bağlarım?</div>
                <div class="satir-alt">Adım adım kurulum</div></div>
              ${ikon('ileri','ikon-s satir-ok')}
            </button>` : ''}
          ${Veri.kullanici ? `
            <button class="satir" id="cikis">
              ${ikon('kilit')}
              <div class="satir-ic"><div class="satir-bas">Çıkış yap</div>
                <div class="satir-alt">${kacis(Veri.kullanici.email || '')}</div></div>
            </button>` : ''}
        </div>

        ${Arayuz.bolum('Tehlikeli bölge')}
        <button class="btn btn-tehlike btn-tam" id="hepsiniSil">${ikon('cop','ikon-s')} Tüm verileri sil</button>
        <div class="mini sonuk-2 ortala" style="margin-top:10px">Bu işlem geri alınamaz. Önce yedek al.</div>

        <div class="ortala" style="margin-top:34px;padding-bottom:10px">
          <div class="serif" style="font-size:19px;color:var(--vurgu)">Düğün Takvimi</div>
          <div class="mini sonuk-2" style="margin-top:4px">Fotoğrafçı müşteri takip · sürüm 1.0</div>
        </div>
      </div>`;

    this.olaylar(kok);
  },

  olaylar(kok) {
    const bagla = (s, fn) => { const e = $(s, kok); if (e) e.addEventListener('click', fn); };

    $$('[data-tema]', kok).forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.tema;
      this.yaz({ tema: t });
      this.temaUygula(t);
      titret();
      this.ciz();
    }));

    bagla('#pinAnahtar', () => {
      const a = this.oku();
      if (a.pinAcik) {
        this.yaz({ pinAcik: false, pin: '' });
        Arayuz.bildir('PIN kilidi kapatıldı');
        this.ciz();
      } else {
        this.pinBelirle();
      }
    });
    bagla('#pinDegistir', () => this.pinBelirle());

    bagla('#yedekAl', () => {
      const ad = `kare-yedek-${bugunIso()}.json`;
      dosyaIndir(ad, Veri.disaAktar());
      Arayuz.bildir('Yedek indirildi', 'basari');
    });

    bagla('#csvAl', () => this.csvDisaAktar());
    bagla('#yedekYukle', () => this.yedektenYukle());
    bagla('#fbNasil', () => this.firebaseRehber());
    bagla('#cikis', async () => {
      const onay = await Arayuz.onay({ baslik: 'Çıkış yap', metin: 'Oturumu kapatmak istediğine emin misin?', onayMetin: 'Çıkış yap' });
      if (onay) Veri.cikisYap();
    });

    bagla('#hepsiniSil', async () => {
      const onay = await Arayuz.onay({
        baslik: 'Tüm verileri sil',
        metin: 'Bütün müşteriler, çekimler, ödemeler ve randevular kalıcı olarak silinecek. Bu işlem geri alınamaz.',
        onayMetin: 'Evet, hepsini sil', tehlike: true
      });
      if (!onay) return;
      const ikinci = await Arayuz.onay({
        baslik: 'Emin misin?',
        metin: 'Son uyarı. Yedek almadıysan verilerin tamamen kaybolacak.',
        onayMetin: 'Sil', tehlike: true
      });
      if (!ikinci) return;
      await Veri.hepsiniSil();
      Arayuz.bildir('Tüm veriler silindi');
      Uygulama.git('panel');
    });
  },

  /* ═══════════ PIN ═══════════ */

  pinBelirle() {
    Arayuz.form({
      baslik: 'PIN belirle',
      kaydetMetin: 'Kaydet',
      alanlar: [
        { ad: 'pin1', etiket: '4 haneli PIN', tip: 'sifre', zorunlu: true, placeholder: '••••' },
        { ad: 'pin2', etiket: 'PIN tekrar', tip: 'sifre', zorunlu: true, placeholder: '••••' }
      ],
      onKaydet: (v) => {
        const p = String(v.pin1).trim();
        if (!/^\d{4}$/.test(p)) { Arayuz.bildir('PIN 4 rakam olmalı', 'hata'); return false; }
        if (p !== String(v.pin2).trim()) { Arayuz.bildir('PIN\'ler eşleşmiyor', 'hata'); return false; }
        this.yaz({ pin: p, pinAcik: true });
        Arayuz.bildir('PIN kilidi açıldı', 'basari');
        this.ciz();
      }
    });
  },

  /* ═══════════ CSV ═══════════ */

  csvDisaAktar() {
    const sat = [[
      'Gelin Ad', 'Gelin Soyad', 'Damat Ad', 'Damat Soyad',
      'Gelin Tel', 'Damat Tel', 'E-posta', 'Instagram', 'Kaynak',
      'Aşama', 'Yakın Çekim Türü', 'Yakın Çekim Tarihi', 'Salon',
      'Sözleşme', 'Ödenen', 'Kalan', 'Gider', 'Not'
    ]];

    Veri.liste('musteriler')
      .sort((a, b) => trSirala(Hesap.ad(a), Hesap.ad(b)))
      .forEach(m => {
        const e = Hesap.yakinEtkinlik(m.id);
        sat.push([
          m.gelinAd || '', m.gelinSoyad || '', m.damatAd || '', m.damatSoyad || '',
          telYaz(m.gelinTel), telYaz(m.damatTel), m.email || '', m.instagram || '', m.kaynak || '',
          asamaAd(m.asama),
          e ? etkinlikTipi(e.tip).ad : '', e ? e.tarih : '', e ? (e.salonAd || '') : '',
          Hesap.paketToplam(m), Hesap.odenen(m.id), Hesap.kalan(m.id), Hesap.gider(m.id),
          (m.not || '').replace(/\r?\n/g, ' ')
        ]);
      });

    const csv = sat.map(r => r.map(h => {
      const s = String(h ?? '');
      return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(';')).join('\r\n');

    // Excel'in Türkçe karakterleri doğru okuması için BOM
    dosyaIndir(`kare-musteriler-${bugunIso()}.csv`, '﻿' + csv, 'text/csv');
    Arayuz.bildir('CSV indirildi', 'basari');
  },

  /* ═══════════ GERİ YÜKLEME ═══════════ */

  yedektenYukle() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.addEventListener('change', async () => {
      const dosya = inp.files && inp.files[0];
      if (!dosya) return;
      try {
        const metin = await dosya.text();
        const p = JSON.parse(metin);
        const gelen = p.veri || p;
        const adet = KOLEKSIYONLAR.reduce((t, k) => t + Object.keys(gelen[k] || {}).length, 0);
        if (!adet) { Arayuz.bildir('Dosyada kayıt bulunamadı', 'hata'); return; }

        const onay = await Arayuz.onay({
          baslik: 'Yedeği geri yükle',
          metin: `${adet} kayıt bulundu. Mevcut verilerin üzerine eklenecek (aynı kayıtlar güncellenir). Devam edilsin mi?`,
          onayMetin: 'Geri yükle'
        });
        if (!onay) return;

        await Veri.iceAktar(metin, true);
        Arayuz.bildir(`${adet} kayıt geri yüklendi`, 'basari');
        Uygulama.git('panel');
      } catch (e) {
        console.error(e);
        Arayuz.bildir('Dosya okunamadı — geçerli bir yedek mi?', 'hata');
      }
    });
    inp.click();
  },

  /* ═══════════ FIREBASE REHBERİ ═══════════ */

  firebaseRehber() {
    const adim = (n, bas, aciklama) => `
      <div style="display:flex;gap:12px;margin-bottom:16px">
        <div class="avatar" style="width:26px;height:26px;border-radius:9px;font-size:12px">${n}</div>
        <div style="flex:1"><div class="kalin kucuk">${bas}</div>
          <div class="mini sonuk" style="margin-top:3px;line-height:1.55">${aciklama}</div></div>
      </div>`;

    Arayuz.cekmece({
      baslik: 'Firebase kurulumu',
      solMetin: 'Kapat',
      govde: `
        <p class="kucuk sonuk" style="line-height:1.6;margin-bottom:18px">
          Firebase bağlarsan veriler buluta kaydolur: telefon değişse de kaybolmaz, bilgisayardan da aynı veriye erişirsin. Ücretsiz plan bu iş için fazlasıyla yeter.</p>
        ${adim(1, 'Proje oluştur', 'console.firebase.google.com adresine gir, "Add project" ile yeni proje aç.')}
        ${adim(2, 'Realtime Database aç', 'Sol menüden Build → Realtime Database → "Create Database". Bölge olarak europe-west1 seç, "Start in locked mode" de.')}
        ${adim(3, 'Giriş yöntemi ekle', 'Build → Authentication → Get started → Email/Password\'ü etkinleştir. Users sekmesinden kendine bir kullanıcı oluştur.')}
        ${adim(4, 'Web uygulaması ekle', 'Project Settings (⚙️) → Your apps → Web (&lt;/&gt;) simgesi. Sana apiKey, databaseURL gibi bilgileri verecek.')}
        ${adim(5, 'Bilgileri dosyaya yapıştır', '<code>js/firebase-config.js</code> dosyasını aç, FIREBASE_AYAR içindeki tırnakları doldur ve kaydet.')}
        ${adim(6, 'Kuralları kilitle', 'Realtime Database → Rules sekmesine aşağıdaki kuralı yapıştır ve Publish\'e bas.')}
        <div class="kart" style="font-family:ui-monospace,Menlo,monospace;font-size:10px;line-height:1.5;white-space:pre-wrap;word-break:break-all;max-height:220px;overflow-y:auto">{
  "rules": {
    "duguntakvimi": {
      ".read": "auth != null &amp;&amp; auth.token.firebase.sign_in_provider == 'password'",
      ".write": "auth != null &amp;&amp; auth.token.firebase.sign_in_provider == 'password'",
      "genel": {
        "icerik": {
          ".read": true
        },
        "doluGunler": {
          ".read": true
        },
        "doluSaatler": {
          ".read": true
        },
        "takip": {
          "$takipKodu": {
            ".read": true
          }
        }
      },
      "talepler": {
        "$talep": {
          ".write": "auth != null &amp;&amp; (auth != null &amp;&amp; auth.token.firebase.sign_in_provider == 'password' || (!data.exists() &amp;&amp; newData.exists()))",
          ".validate": "auth != null &amp;&amp; auth.token.firebase.sign_in_provider == 'password' || (newData.hasChildren(['gelinAd','telefon','tarih']) &amp;&amp; newData.child('gelinAd').isString() &amp;&amp; newData.child('gelinAd').val().length &lt;= 80 &amp;&amp; newData.child('telefon').isString() &amp;&amp; newData.child('telefon').val().length &lt;= 30 &amp;&amp; newData.child('tarih').isString() &amp;&amp; newData.child('tarih').val().length == 10 &amp;&amp; newData.child('durum').val() == 'yeni' &amp;&amp; (!newData.hasChild('damatAd') || newData.child('damatAd').val().length &lt;= 80) &amp;&amp; (!newData.hasChild('email') || newData.child('email').val().length &lt;= 120) &amp;&amp; (!newData.hasChild('salon') || newData.child('salon').val().length &lt;= 120) &amp;&amp; (!newData.hasChild('paket') || newData.child('paket').val().length &lt;= 80) &amp;&amp; (!newData.hasChild('saatTercihi') || newData.child('saatTercihi').val().length &lt;= 40) &amp;&amp; (!newData.hasChild('not') || newData.child('not').val().length &lt;= 1000))"
        }
      }
    }
  }
}</div>
        <button class="btn btn-hayalet btn-tam btn-s" id="kuralKopyala" style="margin-top:12px">Kuralı kopyala</button>
        <div class="uyari uyari-mavi" style="margin-top:16px">${ikon('uyari','ikon-s')}
          <div>Bu kural, veriye sadece giriş yapmış kullanıcıların erişmesini sağlar. Kuralları açık bırakırsan herkes verini okuyabilir.</div></div>
        <div style="height:10px"></div>`
    });

    const btn = $('#kuralKopyala');
    if (btn) btn.addEventListener('click', async () => {
      const ok = await panoyaKopyala(FIREBASE_KURALLARI);
      Arayuz.bildir(ok ? 'Kopyalandı' : 'Kopyalanamadı', ok ? 'basari' : 'hata');
    });
  }
};
