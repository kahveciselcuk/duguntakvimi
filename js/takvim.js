/* ═══════════════════════════════════════════════════════════
   KARE · takvim.js — Aylık takvim, müsaitlik, randevular
   ═══════════════════════════════════════════════════════════ */

const Takvim = {
  yil: null,
  ay: null,          // 0–11
  secili: null,      // 'YYYY-MM-DD'

  hazirla() {
    if (this.yil === null) {
      const d = new Date();
      this.yil = d.getFullYear();
      this.ay = d.getMonth();
      this.secili = bugunIso();
    }
  },

  ayKaydir(f) {
    this.hazirla();
    const d = new Date(this.yil, this.ay + f, 1);
    this.yil = d.getFullYear();
    this.ay = d.getMonth();
    this.ciz();
  },

  bugunuGoster() {
    const d = new Date();
    this.yil = d.getFullYear();
    this.ay = d.getMonth();
    this.secili = bugunIso();
    this.ciz();
  },

  /* ═══════════ GÖRÜNÜM ═══════════ */

  ciz() {
    this.hazirla();
    const kok = $('#g-takvim');

    const ilkGun = new Date(this.yil, this.ay, 1);
    const gunSayisi = new Date(this.yil, this.ay + 1, 0).getDate();
    // Pazartesi = 0 olacak şekilde kaydır
    const bosluk = (ilkGun.getDay() + 6) % 7;
    const oncekiAyGun = new Date(this.yil, this.ay, 0).getDate();

    let hucreler = '';

    // Önceki ayın son günleri
    for (let i = bosluk - 1; i >= 0; i--) {
      hucreler += `<div class="tk-hucre disay">${oncekiAyGun - i}</div>`;
    }

    // Bu ay
    for (let g = 1; g <= gunSayisi; g++) {
      const iso = `${this.yil}-${String(this.ay + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
      const et = Hesap.gununEtkinlikleri(iso);
      const rn = Hesap.gununRandevulari(iso);
      const haftaSonu = [0, 6].includes(new Date(this.yil, this.ay, g).getDay());

      const noktalar = [
        ...et.slice(0, 3).map(e => `<span class="tk-nokta" style="background:${etkinlikTipi(e.tip).renk}"></span>`),
        ...(et.length ? [] : rn.slice(0, 2).map(() => `<span class="tk-nokta" style="background:var(--metin-3)"></span>`))
      ].join('');

      const kapali = Veri.gunKapali(iso);
      const sinif = [
        'tk-hucre',
        iso === bugunIso() ? 'bugun' : '',
        iso === this.secili ? 'secili' : '',
        haftaSonu ? 'hafta-sonu' : ''
      ].filter(Boolean).join(' ');

      const kapaliIsaret = kapali
        ? `<span class="tk-nokta" style="background:var(--metin-3)"></span>` : '';

      hucreler += `<button class="${sinif}" data-gun="${iso}"
          ${kapali ? 'style="background:var(--yuzey-3);opacity:.7"' : ''}>
        <span ${kapali ? 'style="text-decoration:line-through"' : ''}>${g}</span>
        <span class="tk-noktalar">${noktalar || kapaliIsaret}${et.length > 3 ? '<span class="tk-fazla">+</span>' : ''}</span>
      </button>`;
    }

    // Sonraki ay dolgusu
    const kalan = (7 - ((bosluk + gunSayisi) % 7)) % 7;
    for (let i = 1; i <= kalan; i++) hucreler += `<div class="tk-hucre disay">${i}</div>`;

    const bugunAyda = new Date().getFullYear() === this.yil && new Date().getMonth() === this.ay;

    kok.innerHTML = `
      <div class="sayfa">
        <div class="takvim-bas">
          <div class="takvim-ay">${AYLAR[this.ay]} ${this.yil}</div>
          <div class="takvim-nav">
            ${!bugunAyda ? `<button id="tkBugun" style="width:auto;padding:0 12px;font-size:13px;font-weight:500;border-radius:16px">Bugün</button>` : ''}
            <button id="tkGeri" aria-label="Önceki ay">${ikon('geri','ikon-s')}</button>
            <button id="tkIleri" aria-label="Sonraki ay">${ikon('ileri','ikon-s')}</button>
          </div>
        </div>

        <div class="takvim-gunler">${GUNLER_KISA.map(g => `<span>${g}</span>`).join('')}</div>
        <div class="takvim-izgara">${hucreler}</div>

        <button class="btn btn-hayalet btn-tam btn-s" id="tkKontrol" style="margin-top:16px">
          ${ikon('ara','ikon-s')} Tarih müsait mi? — hızlı kontrol
        </button>

        <div id="tkGunDetay">${this.gunDetayHtml(this.secili)}</div>
      </div>
      <button class="fab" id="tkFab" aria-label="Ekle">${ikon('arti')}</button>`;

    this.olaylar(kok);
  },

  gunDetayHtml(iso) {
    if (!iso) return '';
    const et = Hesap.gununEtkinlikleri(iso);
    const rn = Hesap.gununRandevulari(iso);
    const d = tarihCoz(iso);
    const gunAdi = d ? GUNLER[d.getDay()] : '';

    let icerik = '';
    const kapali = Veri.gunKapali(iso);

    if (kapali) {
      const k = Veri.d.kapaliGunler[iso] || {};
      icerik = `<div class="uyari uyari-sari" style="margin-top:4px">${ikon('kilit','ikon-s')}
        <div><b>Bu günü kapattın</b>${k.sebep ? ' — ' + kacis(k.sebep) : ''}<br>
        <span style="opacity:.85">Sitede "dolu" görünüyor, müşteri bu günü seçemiyor.</span></div></div>`;
    }

    if (!et.length && !rn.length) {
      if (!kapali) {
        icerik += `<div class="uyari uyari-yesil" style="margin-top:4px">${ikon('tik','ikon-s')}
          <div>Bu tarih <b>tamamen müsait</b></div></div>`;
      }
    } else {
      if (et.length > 1) {
        icerik += `<div class="uyari uyari-kirmizi" style="margin-bottom:10px">${ikon('uyari','ikon-s')}
          <div><b>Çakışma!</b> Aynı güne ${et.length} çekim düşüyor.</div></div>`;
      }
      icerik += `<div class="liste">
        ${et.map(e => {
          const m = Veri.al('musteriler', e.musteriId);
          const t = etkinlikTipi(e.tip);
          return `<button class="satir" data-etkinlik="${e.id}">
            <div class="avatar" style="background:${t.renk}22;color:${t.renk};width:36px;height:36px;border-radius:11px">${ikon('kamera','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(m ? Hesap.ad(m) : 'Silinmiş müşteri')}</div>
              <div class="satir-alt">${kacis(t.ad)}${e.saat ? ' · ' + kacis(saatYaz(e.saat)) : ''}${e.salonAd ? ' · ' + kacis(e.salonAd) : ''}</div>
            </div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`;
        }).join('')}
        ${rn.map(r => {
          const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
          return `<button class="satir" data-randevu="${r.id}">
            <div class="avatar" style="background:var(--yuzey-2);color:var(--metin-2);width:36px;height:36px;border-radius:11px">${ikon('saat','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(r.tip || 'Randevu')}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''}</div>
              <div class="satir-alt">${m ? kacis(Hesap.ad(m)) : (r.yer ? kacis(r.yer) : 'Randevu')}</div>
            </div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`;
        }).join('')}
      </div>`;
    }

    const kapatBtn = et.length
      ? ''
      : `<button class="btn btn-hayalet btn-s btn-tam" id="tkGunKapat" style="margin-top:10px">
           ${ikon(kapali ? 'tik' : 'kilit','ikon-s')} ${kapali ? 'Günü tekrar aç' : 'Bu günü kapat'}</button>`;

    return `${Arayuz.bolum(`${d ? d.getDate() : ''} ${AYLAR[d ? d.getMonth() : 0]} ${gunAdi}`,
      `<button class="bolum-eylem" id="tkGunEkle">+ Ekle</button>`)}${icerik}${kapatBtn}`;
  },

  olaylar(kok) {
    const bagla = (s, fn) => { const e = $(s, kok); if (e) e.addEventListener('click', fn); };

    bagla('#tkGeri',  () => this.ayKaydir(-1));
    bagla('#tkIleri', () => this.ayKaydir(1));
    bagla('#tkBugun', () => this.bugunuGoster());
    bagla('#tkKontrol', () => this.musaitlikKontrol());
    bagla('#tkFab', () => this.ekleMenusu(this.secili));
    bagla('#tkGunEkle', () => this.ekleMenusu(this.secili));

    $$('.tk-hucre[data-gun]', kok).forEach(b => b.addEventListener('click', () => {
      this.secili = b.dataset.gun;
      titret(8);
      $$('.tk-hucre', kok).forEach(x => x.classList.remove('secili'));
      b.classList.add('secili');
      $('#tkGunDetay', kok).innerHTML = this.gunDetayHtml(this.secili);
      this.gunOlaylari(kok);
    }));

    this.gunOlaylari(kok);
  },

  gunOlaylari(kok) {
    $$('#tkGunDetay [data-etkinlik]', kok).forEach(b =>
      b.addEventListener('click', () => Etkinlik.detayAc(b.dataset.etkinlik)));
    $$('#tkGunDetay [data-randevu]', kok).forEach(b =>
      b.addEventListener('click', () => this.randevuFormu(Veri.al('randevular', b.dataset.randevu))));
    const ek = $('#tkGunEkle', kok);
    if (ek) ek.addEventListener('click', () => this.ekleMenusu(this.secili));

    const kapat = $('#tkGunKapat', kok);
    if (kapat) kapat.addEventListener('click', () => this.gunuKapatAc(this.secili));
  },

  /** Günü ziyaretçilere kapat / tekrar aç */
  gunuKapatAc(iso) {
    if (!iso) return;
    if (Veri.gunKapali(iso)) {
      Veri.gunAc(iso);
      Arayuz.bildir(`${tarihKisa(iso)} tekrar müsait`, 'basari');
      this.ciz();
      return;
    }
    Arayuz.form({
      baslik: 'Günü kapat',
      kaydetMetin: 'Kapat',
      degerler: { sebep: '' },
      alanlar: [
        { ad: '_b', tip: 'ozel',
          html: `<p class="kucuk sonuk" style="line-height:1.55">
            <b>${tarihYaz(iso)}</b> sitede <b>dolu</b> görünecek ve ziyaretçiler bu günü seçemeyecek.
            Sebep sadece sana görünür.</p>` },
        { ad: 'sebep', etiket: 'Sebep (isteğe bağlı)', tip: 'metin',
          placeholder: 'Örn. tatil, özel gün, başka iş' }
      ],
      onKaydet: (v) => {
        Veri.gunKapat(iso, v.sebep || '');
        Arayuz.bildir(`${tarihKisa(iso)} kapatıldı`, 'basari');
        this.ciz();
      }
    });
  },

  ekleMenusu(iso) {
    Arayuz.eylemler(iso ? tarihYaz(iso) : 'Yeni kayıt', [
      { ad: 'Çekim / organizasyon ekle', ikon: 'kamera', fn: () => Etkinlik.formAc({ tarih: iso, tip: 'dugun' }, null, () => this.ciz()) },
      { ad: 'Randevu ekle', ikon: 'saat', fn: () => this.randevuFormu(null, { tarih: iso }) }
    ]);
  },

  /* ═══════════ MÜSAİTLİK HIZLI KONTROL ═══════════ */

  musaitlikKontrol() {
    const html = `
      <p class="kucuk sonuk" style="margin-bottom:14px;line-height:1.5">
        Müşteri telefonda tarih soruyorsa buraya yaz — o gün dolu mu, hemen gör.</p>
      <div class="alan tam">
        <label class="alan-etiket" for="mkTarih">Tarih</label>
        <input class="girdi" type="date" id="mkTarih" value="${kacis(this.secili || bugunIso())}">
      </div>
      <div id="mkSonuc" style="margin-top:16px"></div>
      <div style="height:10px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Tarih müsait mi?', govde: html, solMetin: 'Kapat' });
    const inp = $('#mkTarih', c.kutu);
    const sonuc = $('#mkSonuc', c.kutu);

    const kontrol = () => {
      const iso = inp.value;
      if (!iso) { sonuc.innerHTML = ''; return; }
      const d = Hesap.tarihDurumu(iso);
      const dt = tarihCoz(iso);
      const gunAdi = dt ? GUNLER[dt.getDay()] : '';

      if (d.musait) {
        sonuc.innerHTML = `
          <div class="uyari uyari-yesil">${ikon('tik','ikon-s')}
            <div><b>${tarihYaz(iso)} ${gunAdi}</b><br>Bu tarih müsait — çekim kaydı yok.</div></div>
          ${d.randevular.length ? `<div class="uyari uyari-mavi" style="margin-top:8px">${ikon('saat','ikon-s')}
            <div>Sadece ${d.randevular.length} randevu var: ${kacis(d.randevular.map(r => r.tip).join(', '))}</div></div>` : ''}
          <button class="btn btn-ana btn-tam" id="mkEkle" style="margin-top:14px">
            ${ikon('arti','ikon-s')} Bu tarihe çekim ekle</button>`;
      } else {
        sonuc.innerHTML = `
          <div class="uyari uyari-kirmizi">${ikon('uyari','ikon-s')}
            <div><b>${tarihYaz(iso)} ${gunAdi}</b><br>DOLU — ${d.etkinlikler.length} çekim kayıtlı.</div></div>
          <div class="liste" style="margin-top:10px">
            ${d.etkinlikler.map(e => {
              const m = Veri.al('musteriler', e.musteriId);
              const t = etkinlikTipi(e.tip);
              return `<button class="satir" data-mkEt="${e.id}">
                <span class="nokta" style="background:${t.renk}"></span>
                <div class="satir-ic">
                  <div class="satir-bas">${kacis(m ? Hesap.ad(m) : '—')}</div>
                  <div class="satir-alt">${kacis(t.ad)}${e.saat ? ' · ' + kacis(saatYaz(e.saat)) : ''}${e.salonAd ? ' · ' + kacis(e.salonAd) : ''}</div>
                </div>
                ${ikon('ileri','ikon-s satir-ok')}
              </button>`;
            }).join('')}
          </div>`;
      }

      const ekle = $('#mkEkle', c.kutu);
      if (ekle) ekle.addEventListener('click', () => {
        c.kapat();
        setTimeout(() => Etkinlik.formAc({ tarih: iso, tip: 'dugun' }, null, () => this.ciz()), 200);
      });
      $$('[data-mkEt]', c.kutu).forEach(b => b.addEventListener('click', () => {
        c.kapat();
        setTimeout(() => Etkinlik.detayAc(b.getAttribute('data-mkEt')), 200);
      }));
    };

    inp.addEventListener('change', kontrol);
    inp.addEventListener('input', kontrol);
    kontrol();
  },

  /* ═══════════ RANDEVU FORMU ═══════════ */

  randevuFormu(r = null, on = {}) {
    const yeni = !r;
    const musteriler = Veri.liste('musteriler')
      .sort((a, b) => trSirala(Hesap.ad(a), Hesap.ad(b)))
      .map(m => [m.id, Hesap.ad(m)]);

    const _c = Arayuz.form({
      baslik: yeni ? 'Yeni Randevu' : 'Randevuyu Düzenle',
      kaydetMetin: yeni ? 'Ekle' : 'Kaydet',
      degerler: r || { tarih: on.tarih || bugunIso(), musteriId: on.musteriId || '', tip: 'Tanışma görüşmesi' },
      alanlar: [
        { ad: 'tip',   etiket: 'Randevu türü', tip: 'secim', secenekler: RANDEVU_TIPLERI, bosSecenek: false, zorunlu: true },
        { ad: 'tarih', etiket: 'Tarih', tip: 'tarih', yarim: true, zorunlu: true },
        { ad: 'saat',  etiket: 'Saat', tip: 'saat', yarim: true },
        { ad: 'musteriId', etiket: 'Müşteri (isteğe bağlı)', tip: 'secim', secenekler: musteriler, bosMetin: 'Müşteri seçilmedi' },
        { ad: 'yer',   etiket: 'Yer', tip: 'metin', placeholder: 'Örn. Stüdyo' },
        { ad: 'not',   etiket: 'Not', tip: 'alan' }
      ],
      sil: r ? () => {} : null,
      silMetin: 'Randevuyu sil',
      onKaydet: (v) => {
        Veri.yaz('randevular', { ...(r || {}), ...v });
        Arayuz.bildir(yeni ? 'Randevu eklendi' : 'Kaydedildi', 'basari');
        Uygulama.tazele();
      }
    });

    const silBtn = $('#formSil', _c.kutu);
    if (silBtn && r) silBtn.addEventListener('click', async () => {
      const onay = await Arayuz.onay({ baslik: 'Randevuyu sil', metin: `${r.tip} · ${tarihYaz(r.tarih)} randevusu silinsin mi?`, onayMetin: 'Sil', tehlike: true });
      if (!onay) return;
      Veri.sil('randevular', r.id);
      Arayuz.ustCekmeceyiKapat(); Arayuz.ustCekmeceyiKapat();
      Arayuz.bildir('Randevu silindi'); Uygulama.tazele();
    });
  }
};
