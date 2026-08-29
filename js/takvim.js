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

  gorunum: 'ay',   // ay | hafta | liste

  ciz() {
    this.hazirla();
    const kok = $('#g-takvim');
    const bugunAyda = new Date().getFullYear() === this.yil && new Date().getMonth() === this.ay;

    const ust = `
      <div class="takvim-bas">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="takvim-ay">${AYLAR[this.ay]} ${this.yil}</div>
          <div class="segment">
            <button data-g="ay"    class="${this.gorunum === 'ay' ? 'aktif' : ''}">Ay</button>
            <button data-g="hafta" class="${this.gorunum === 'hafta' ? 'aktif' : ''}">Hafta</button>
            <button data-g="liste" class="${this.gorunum === 'liste' ? 'aktif' : ''}">Liste</button>
          </div>
        </div>
        <div class="takvim-nav">
          ${!bugunAyda ? `<button id="tkBugun" style="width:auto;padding:0 12px;font-size:13px;font-weight:500">Bugün</button>` : ''}
          <button id="tkGeri" aria-label="Önceki ay">${ikon('geri','ikon-s')}</button>
          <button id="tkIleri" aria-label="Sonraki ay">${ikon('ileri','ikon-s')}</button>
          <button class="btn btn-hayalet btn-s" id="tkKontrol" style="margin-left:8px">
            ${ikon('ara','ikon-s')} Tarih müsait mi?</button>
        </div>
      </div>`;

    let govde = '';
    if (this.gorunum === 'ay')         govde = this.ayHtml();
    else if (this.gorunum === 'hafta') govde = this.haftaHtml();
    else                               govde = this.listeHtml();

    kok.innerHTML = `
      <div class="sayfa">
        ${ust}
        <div class="iki-sutun">
          <div>${govde}</div>
          <div id="tkGunDetay">${this.gorunum === 'liste' ? '' : this.gunDetayHtml(this.secili)}</div>
        </div>
      </div>
      <button class="fab" id="tkFab" aria-label="Ekle">${ikon('arti')}</button>`;

    this.olaylar(kok);
  },

  /* ── Ay görünümü ── */
  ayHtml() {
    const ilkGun = new Date(this.yil, this.ay, 1);
    const gunSayisi = new Date(this.yil, this.ay + 1, 0).getDate();
    const bosluk = (ilkGun.getDay() + 6) % 7;
    const oncekiAyGun = new Date(this.yil, this.ay, 0).getDate();

    let hucreler = '';
    for (let i = bosluk - 1; i >= 0; i--) hucreler += `<div class="tk-hucre disay">${oncekiAyGun - i}</div>`;

    for (let g = 1; g <= gunSayisi; g++) {
      const iso = `${this.yil}-${String(this.ay + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
      const et = Hesap.gununEtkinlikleri(iso);
      const rn = Hesap.gununRandevulari(iso);
      const kapali = Veri.gunKapali(iso);
      const haftaSonu = [0, 6].includes(new Date(this.yil, this.ay, g).getDay());

      const noktalar = et.slice(0, 3).map(e =>
        `<span class="tk-nokta" style="background:${etkinlikTipi(e.tip).renk}"></span>`).join('')
        || (rn.length ? `<span class="tk-nokta" style="background:var(--metin-3)"></span>` : '')
        || (kapali ? `<span class="tk-nokta" style="background:var(--metin-3)"></span>` : '');

      const etiketler = et.slice(0, 2).map(e => {
        const t = etkinlikTipi(e.tip);
        const m = Veri.al('musteriler', e.musteriId);
        return `<span class="tk-etiket" style="background:${t.soft};color:${t.renk}">${kacis(m ? Hesap.adKisa(m) : t.ad)}</span>`;
      }).join('');

      const sinif = ['tk-hucre',
        iso === bugunIso() ? 'bugun' : '',
        iso === this.secili ? 'secili' : '',
        haftaSonu ? 'hafta-sonu' : '',
        kapali ? 'kapali-gun' : '',
        (!kapali && Veri.gunKisitli(iso)) ? 'kismi-gun' : ''].filter(Boolean).join(' ');

      hucreler += `<button class="${sinif}" data-gun="${iso}" aria-label="${g} ${AYLAR[this.ay]}">
        <span ${kapali ? 'style="text-decoration:line-through;opacity:.65"' : ''}>${g}</span>
        <span class="tk-noktalar">${noktalar}${et.length > 3 ? '<span class="tk-fazla">+</span>' : ''}</span>
        ${etiketler}
      </button>`;
    }

    const kalan = (7 - ((bosluk + gunSayisi) % 7)) % 7;
    for (let i = 1; i <= kalan; i++) hucreler += `<div class="tk-hucre disay">${i}</div>`;

    return `<div class="takvim-kart">
      <div class="takvim-gunler">${GUNLER_KISA.map(g => `<span>${g}</span>`).join('')}</div>
      <div class="takvim-izgara">${hucreler}</div>
    </div>`;
  },

  /* ── Hafta görünümü ── */
  haftaHtml() {
    const secili = tarihCoz(this.secili) || new Date();
    const pazartesi = new Date(secili);
    pazartesi.setDate(secili.getDate() - ((secili.getDay() + 6) % 7));

    const gunler = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(pazartesi);
      d.setDate(pazartesi.getDate() + i);
      return isoTarih(d);
    });

    return `<div class="hafta-izgara">
      ${gunler.map((iso, i) => {
        const d = tarihCoz(iso);
        const et = Hesap.gununEtkinlikleri(iso);
        const rn = Hesap.gununRandevulari(iso);
        const kapali = Veri.gunKapali(iso);
        return `<div class="hafta-gun ${iso === bugunIso() ? 'bugun' : ''}" data-gun="${iso}">
          <div class="hafta-gun-bas">${GUNLER_KISA[i]}</div>
          <div class="hafta-gun-no">${d.getDate()}</div>
          ${kapali ? '<div class="mini sonuk-2" style="margin-bottom:4px">Kapalı</div>' : ''}
          ${et.map(e => {
            const t = etkinlikTipi(e.tip);
            const m = Veri.al('musteriler', e.musteriId);
            return `<button class="hafta-oge" data-etkinlik="${e.id}"
              style="background:${t.soft};color:${t.renk};border-color:${t.renk}">
              ${e.saat ? `<b>${kacis(saatYaz(e.saat))}</b> ` : ''}${kacis(m ? Hesap.adKisa(m) : t.ad)}</button>`;
          }).join('')}
          ${rn.map(r => `<button class="hafta-oge" data-randevu="${r.id}"
              style="background:var(--yuzey-2);color:var(--metin-2);border-color:var(--cizgi-kuvvet)">
              ${r.saat ? `<b>${kacis(saatYaz(r.saat))}</b> ` : ''}${kacis(kirp(r.tip || 'Randevu', 14))}</button>`).join('')}
        </div>`;
      }).join('')}
    </div>`;
  },

  /* ── Liste görünümü ── */
  listeHtml() {
    const ayBaslangic = `${this.yil}-${String(this.ay + 1).padStart(2, '0')}`;
    const et = Hesap.tumEtkinlikler().filter(e => String(e.tarih).startsWith(ayBaslangic));
    const rn = Veri.liste('randevular', r => String(r.tarih).startsWith(ayBaslangic));

    const hepsi = [
      ...et.map(e => ({ ...e, _t: 'etkinlik' })),
      ...rn.map(r => ({ ...r, _t: 'randevu' }))
    ].sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)) ||
                     String(a.saat || '').localeCompare(String(b.saat || '')));

    if (!hepsi.length) {
      return Arayuz.bosDurum({
        ikon: 'takvim', bas: 'Bu ayda kayıt yok',
        alt: `${AYLAR[this.ay]} ${this.yil} için planlanmış çekim veya randevu bulunmuyor.`,
        btnMetin: 'Çekim ekle', btnId: 'listeEkle'
      });
    }

    const gruplar = {};
    hepsi.forEach(x => { (gruplar[x.tarih] = gruplar[x.tarih] || []).push(x); });

    return Object.entries(gruplar).map(([tarih, liste]) => {
      const d = tarihCoz(tarih);
      return `<div class="bolum"><div class="bolum-bas">
          ${d.getDate()} ${AYLAR[d.getMonth()]} · ${GUNLER[d.getDay()]}</div>
          <span class="mini sonuk-2">${gunMetni(tarih)}</span></div>
        <div class="liste">
          ${liste.map(x => {
            if (x._t === 'etkinlik') {
              const t = etkinlikTipi(x.tip);
              const m = Veri.al('musteriler', x.musteriId);
              return `<button class="satir" data-etkinlik="${x.id}">
                <div class="avatar avatar-s" style="background:${t.soft};color:${t.renk}">${ikon('kamera','ikon-s')}</div>
                <div class="satir-ic">
                  <div class="satir-bas">${kacis(m ? Hesap.ad(m) : '—')}</div>
                  <div class="satir-alt">${kacis(t.ad)}${x.saat ? ' · ' + kacis(saatYaz(x.saat)) : ''}${x.salonAd ? ' · ' + kacis(x.salonAd) : ''}</div>
                </div>${ikon('ileri','ikon-s satir-ok')}</button>`;
            }
            const m = x.musteriId ? Veri.al('musteriler', x.musteriId) : null;
            return `<button class="satir" data-randevu="${x.id}">
              <div class="avatar avatar-s">${ikon('saat','ikon-s')}</div>
              <div class="satir-ic">
                <div class="satir-bas">${kacis(x.tip || 'Randevu')}</div>
                <div class="satir-alt">${x.saat ? kacis(saatYaz(x.saat)) + ' · ' : ''}${kacis(m ? Hesap.ad(m) : (x.yer || ''))}</div>
              </div>${ikon('ileri','ikon-s satir-ok')}</button>`;
          }).join('')}
        </div>`;
    }).join('');
  },

  gunDetayHtml(iso) {
    if (!iso) return '';
    const et = Hesap.gununEtkinlikleri(iso);
    const rn = Hesap.gununRandevulari(iso);
    const d = tarihCoz(iso);
    const gunAdi = d ? GUNLER[d.getDay()] : '';
    const kapali = Veri.gunKapali(iso);

    let icerik = '';

    const araliklar = Veri.kapaliAraliklar(iso);
    const k = (Veri.d.kapaliGunler || {})[iso] || {};

    if (kapali) {
      icerik += `<div class="uyari uyari-sari" style="margin-bottom:8px">${ikon('kilit','ikon-s')}
        <div><b>Gün tamamen kapalı</b>${k.sebep ? ' — ' + kacis(k.sebep) : ''}<br>
        <span style="opacity:.85">Sitede “dolu” görünür, ziyaretçi bu günü seçemez.</span></div></div>`;
    } else if (araliklar.length) {
      icerik += `<div class="uyari uyari-mavi" style="margin-bottom:8px">${ikon('saat','ikon-s')}
        <div><b>${kacis(saatYaz(araliklar[0].bas))} – ${kacis(saatYaz(araliklar[0].bit))} arası kapalı</b>${k.sebep ? ' — ' + kacis(k.sebep) : ''}<br>
        <span style="opacity:.85">Gün sitede açık; ziyaretçi bu saatler dışında talep gönderebilir.</span></div></div>`;
    }

    if (!et.length && !rn.length) {
      if (!kapali) icerik += `<div class="uyari uyari-yesil">${ikon('tik','ikon-s')}
        <div>Bu tarih <b>tamamen müsait</b></div></div>`;
    } else {
      if (et.length > 1) {
        icerik += `<div class="uyari uyari-kirmizi" style="margin-bottom:8px">${ikon('uyari','ikon-s')}
          <div><b>Çakışma!</b> Aynı güne ${et.length} çekim düşüyor.</div></div>`;
      }
      icerik += `<div class="liste">
        ${et.map(e => {
          const m = Veri.al('musteriler', e.musteriId);
          const t = etkinlikTipi(e.tip);
          return `<button class="satir" data-etkinlik="${e.id}">
            <div class="avatar avatar-s" style="background:${t.soft};color:${t.renk}">${ikon('kamera','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(m ? Hesap.ad(m) : 'Silinmiş müşteri')}</div>
              <div class="satir-alt">${kacis(t.ad)}${e.saat ? ' · ' + kacis(saatYaz(e.saat)) : ''}${e.salonAd ? ' · ' + kacis(e.salonAd) : ''}</div>
            </div>${ikon('ileri','ikon-s satir-ok')}</button>`;
        }).join('')}
        ${rn.map(r => {
          const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
          return `<button class="satir" data-randevu="${r.id}">
            <div class="avatar avatar-s">${ikon('saat','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(r.tip || 'Randevu')}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''}</div>
              <div class="satir-alt">${m ? kacis(Hesap.ad(m)) : (r.yer ? kacis(r.yer) : 'Randevu')}</div>
            </div>${ikon('ileri','ikon-s satir-ok')}</button>`;
        }).join('')}
      </div>`;
    }

    const kisitli = Veri.gunKisitli(iso);
    const kapatBtn = et.length ? '' :
      (kisitli
        ? `<div class="btn-satir" style="margin-top:10px">
             <button class="btn btn-hayalet btn-s" id="tkGunDuzenle">${ikon('kalem','ikon-s')} Kısıtı düzenle</button>
             <button class="btn btn-hayalet btn-s" id="tkGunAc">${ikon('tik','ikon-s')} Kaldır</button>
           </div>`
        : `<button class="btn btn-hayalet btn-s btn-tam" id="tkGunKapat" style="margin-top:10px">
             ${ikon('kilit','ikon-s')} Bu günü / saati kapat</button>`);

    return `<div class="bolum"><div class="bolum-bas">${d ? d.getDate() : ''} ${AYLAR[d ? d.getMonth() : 0]} · ${gunAdi}</div>
        <button class="bolum-eylem" id="tkGunEkle">+ Ekle</button></div>
      ${icerik}${kapatBtn}`;
  },

  olaylar(kok) {
    const bagla = (s, fn) => { const e = $(s, kok); if (e) e.addEventListener('click', fn); };

    $$('.segment button[data-g]', kok).forEach(b => b.addEventListener('click', () => {
      this.gorunum = b.dataset.g; titret(); this.ciz();
    }));

    const adim = this.gorunum === 'hafta' ? 7 : 0;
    bagla('#tkGeri',  () => this.kaydir(-1));
    bagla('#tkIleri', () => this.kaydir(1));
    bagla('#tkBugun', () => this.bugunuGoster());
    bagla('#tkKontrol', () => this.musaitlikKontrol());
    bagla('#tkFab', () => this.ekleMenusu(this.secili));
    bagla('#listeEkle', () => this.ekleMenusu(this.secili));

    $$('[data-gun]', kok).forEach(b => b.addEventListener('click', e => {
      if (e.target.closest('[data-etkinlik],[data-randevu]')) return;
      this.secili = b.dataset.gun;
      titret(8);
      this.ciz();
    }));

    this.gunOlaylari(kok);
  },

  kaydir(yon) {
    if (this.gorunum === 'hafta') {
      const d = tarihCoz(this.secili) || new Date();
      d.setDate(d.getDate() + yon * 7);
      this.secili = isoTarih(d);
      this.yil = d.getFullYear();
      this.ay = d.getMonth();
      this.ciz();
    } else {
      this.ayKaydir(yon);
    }
  },

  gunOlaylari(kok) {
    $$('[data-etkinlik]', kok).forEach(b =>
      b.addEventListener('click', e => { e.stopPropagation(); Etkinlik.detayAc(b.dataset.etkinlik); }));
    $$('[data-randevu]', kok).forEach(b =>
      b.addEventListener('click', e => { e.stopPropagation(); this.randevuFormu(Veri.al('randevular', b.dataset.randevu)); }));

    const ek = $('#tkGunEkle', kok);
    if (ek) ek.addEventListener('click', () => this.ekleMenusu(this.secili));

    const kapat = $('#tkGunKapat', kok);
    if (kapat) kapat.addEventListener('click', () => this.gunuKapat(this.secili));
    const duzenle = $('#tkGunDuzenle', kok);
    if (duzenle) duzenle.addEventListener('click', () => this.gunuKapat(this.secili));
    const gac = $('#tkGunAc', kok);
    if (gac) gac.addEventListener('click', () => {
      Veri.gunAc(this.secili);
      Arayuz.bildir(`${tarihKisa(this.secili)} tekrar müsait`, 'basari');
      this.ciz();
    });
  },

  /** Günü tamamen ya da belirli saat aralığında kapat */
  gunuKapat(iso) {
    if (!iso) return;
    const mevcut = (Veri.d.kapaliGunler || {})[iso] || {};
    const tamGunMu = mevcut.tarih ? mevcut.tamGun !== false : true;

    const c = Arayuz.form({
      baslik: mevcut.tarih ? 'Kısıtı düzenle' : 'Gün / saat kapat',
      kaydetMetin: 'Kaydet',
      degerler: {
        kapsam: tamGunMu ? 'tam' : 'saat',
        bas: mevcut.bas || '09:00',
        bit: mevcut.bit || '18:00',
        sebep: mevcut.sebep || ''
      },
      alanlar: [
        { ad: '_b', tip: 'ozel', html: `<p class="kucuk sonuk" style="line-height:1.6">
            <b>${tarihYaz(iso)}</b> için kısıt tanımlıyorsunuz. Sebep yalnızca size görünür.</p>` },
        { ad: 'kapsam', etiket: 'Ne kadarı kapansın?', tip: 'secim', bosSecenek: false,
          secenekler: [['tam', 'Tüm gün kapansın'], ['saat', 'Sadece belirli saat aralığı']] },
        { ad: 'bas', etiket: 'Başlangıç saati', tip: 'saat', yarim: true },
        { ad: 'bit', etiket: 'Bitiş saati', tip: 'saat', yarim: true },
        { ad: 'sebep', etiket: 'Sebep (isteğe bağlı)', tip: 'metin',
          placeholder: 'Örn. tatil, aile işi, başka çekim' }
      ],
      onKaydet: (v) => {
        const tamGun = v.kapsam !== 'saat';
        if (!tamGun) {
          if (!v.bas || !v.bit) { Arayuz.bildir('Başlangıç ve bitiş saati gerekli', 'hata'); return false; }
          if (v.bas >= v.bit)   { Arayuz.bildir('Bitiş saati başlangıçtan sonra olmalı', 'hata'); return false; }
        }
        Veri.gunKapat(iso, { sebep: v.sebep || '', tamGun, bas: tamGun ? '' : v.bas, bit: tamGun ? '' : v.bit });
        Arayuz.bildir(tamGun
          ? `${tarihKisa(iso)} tamamen kapatıldı`
          : `${tarihKisa(iso)} · ${saatYaz(v.bas)}–${saatYaz(v.bit)} kapatıldı`, 'basari');
        this.ciz();
      }
    });

    // Kapsam "tüm gün" ise saat alanlarını gizle
    const kapsamEl = $('#f_kapsam', c.kutu);
    const guncelle = () => {
      const saatlik = kapsamEl.value === 'saat';
      ['bas', 'bit'].forEach(ad => {
        const alan = $(`#f_${ad}`, c.kutu);
        if (alan) alan.closest('.alan').style.display = saatlik ? '' : 'none';
      });
    };
    kapsamEl.addEventListener('change', guncelle);
    guncelle();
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
        { ad: 'yer',   etiket: 'Yer', tip: 'metin', placeholder: 'Örn. kafe, ofis, çiftin evi' },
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
