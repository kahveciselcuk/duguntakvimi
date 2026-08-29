/* ═══════════════════════════════════════════════════════════
   KARE · finans.js — Ödeme, taksit, gider ve raporlar
   ═══════════════════════════════════════════════════════════ */

const Finans = {
  sekme: 'ozet',           // ozet | alacak | hareket
  ay: null,                // 'YYYY-MM'

  aktifAy() {
    if (!this.ay) {
      const d = new Date();
      this.ay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }
    return this.ay;
  },

  ayKaydir(fark) {
    const [y, a] = this.aktifAy().split('-').map(Number);
    const d = new Date(y, a - 1 + fark, 1);
    this.ay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.ciz();
  },

  ayAdi(ay) {
    const [y, a] = String(ay).split('-').map(Number);
    return `${AYLAR[a - 1]} ${y}`;
  },

  /* ═══════════ GÖRÜNÜM ═══════════ */

  ciz() {
    const kok = $('#g-finans');
    const segment = `
      <div class="segment" style="margin-bottom:18px">
        <button data-s="ozet"    class="${this.sekme === 'ozet' ? 'aktif' : ''}">Özet</button>
        <button data-s="alacak"  class="${this.sekme === 'alacak' ? 'aktif' : ''}">Alacaklar</button>
        <button data-s="hareket" class="${this.sekme === 'hareket' ? 'aktif' : ''}">Hareketler</button>
      </div>`;

    let govde = '';
    if (this.sekme === 'ozet')        govde = this.ozetHtml();
    else if (this.sekme === 'alacak') govde = this.alacakHtml();
    else                              govde = this.hareketHtml();

    kok.innerHTML = `<div class="sayfa">${segment}${govde}</div>
      <button class="fab" id="finansFab" aria-label="Kayıt ekle">${ikon('arti')}</button>`;

    $$('.segment button', kok).forEach(b => b.addEventListener('click', () => {
      this.sekme = b.dataset.s; titret(); this.ciz();
    }));

    $('#finansFab', kok).addEventListener('click', () => {
      Arayuz.eylemler('Ne eklemek istiyorsun?', [
        { ad: 'Ödeme al',      ikon: 'kasa',  fn: () => this.odemeFormu() },
        { ad: 'Taksit planla', ikon: 'saat',  fn: () => this.taksitFormu() },
        { ad: 'Gider ekle',    ikon: 'cop',   fn: () => this.giderFormu() }
      ]);
    });

    this.olaylar(kok);
  },

  olaylar(kok) {
    const geri = $('#ayGeri', kok), ileri = $('#ayIleri', kok);
    if (geri)  geri.addEventListener('click', () => this.ayKaydir(-1));
    if (ileri) ileri.addEventListener('click', () => this.ayKaydir(1));

    $$('[data-musteri]', kok).forEach(b => b.addEventListener('click', () =>
      Uygulama.git('detay', { id: b.dataset.musteri })));

    $$('[data-odeme]', kok).forEach(b => b.addEventListener('click', () =>
      this.odemeFormu(Veri.al('odemeler', b.dataset.odeme))));

    $$('[data-gider]', kok).forEach(b => b.addEventListener('click', () =>
      this.giderFormu(Veri.al('giderler', b.dataset.gider))));

    $$('[data-taksitOde]', kok).forEach(b => b.addEventListener('click', () =>
      this.taksitOde(b.getAttribute('data-taksitOde'))));
  },

  /* --- Özet sekmesi --- */
  ozetHtml() {
    const ay = this.aktifAy();
    const o = Hesap.ayOzeti(ay);
    const g = Hesap.genel();
    const buYil = String(ay).slice(0, 4);

    // Yıllık aylık dağılım
    const yilAylar = Array.from({ length: 12 }, (_, i) => {
      const key = `${buYil}-${String(i + 1).padStart(2, '0')}`;
      return { i, key, ...Hesap.ayOzeti(key) };
    });
    const enYuksek = Math.max(1, ...yilAylar.map(a => a.tahsilat));

    const gecikenHepsi = Veri.liste('taksitler', t => !t.odendi && t.tarih && t.tarih < bugunIso());
    const gecikenTutar = gecikenHepsi.reduce((s, t) => s + sayi(t.tutar), 0);

    return `
      <div class="takvim-bas" style="padding-bottom:12px">
        <div class="takvim-ay" style="font-size:19px">${this.ayAdi(ay)}</div>
        <div class="takvim-nav">
          <button id="ayGeri" aria-label="Önceki ay">${ikon('geri','ikon-s')}</button>
          <button id="ayIleri" aria-label="Sonraki ay">${ikon('ileri','ikon-s')}</button>
        </div>
      </div>

      <div class="stat-izgara">
        ${Arayuz.stat('Tahsilat', `<span class="r-yesil">${para(o.tahsilat)}</span>`, `${o.cekimSayisi} çekim`)}
        ${Arayuz.stat('Gider', `<span class="r-kirmizi">${para(o.gider)}</span>`)}
        ${Arayuz.stat('Net', `<span class="${o.net >= 0 ? 'r-yesil' : 'r-kirmizi'}">${para(o.net)}</span>`, 'Bu ay')}
        ${Arayuz.stat('Toplam alacak', `<span class="${g.alacak > 0 ? 'r-sari' : ''}">${para(g.alacak)}</span>`, 'Tüm müşteriler')}
      </div>

      ${gecikenTutar ? `<div class="uyari uyari-kirmizi" style="margin-top:14px">${ikon('uyari','ikon-s')}
        <div><b>${gecikenHepsi.length} taksit gecikmiş</b> — toplam ${para(gecikenTutar)}</div></div>` : ''}

      ${Arayuz.bolum(buYil + ' yılı tahsilat')}
      <div class="kart">
        <div style="display:flex;align-items:flex-end;gap:5px;height:110px">
          ${yilAylar.map(a => {
            const h = Math.max(3, Math.round((a.tahsilat / enYuksek) * 100));
            const aktif = a.key === ay;
            return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end">
              <div style="width:100%;height:${h}%;border-radius:4px;background:${aktif ? 'var(--vurgu)' : 'var(--yuzey-3)'};transition:height 300ms" title="${para(a.tahsilat)}"></div>
              <span style="font-size:9px;color:var(--metin-3)">${AYLAR_KISA[a.i][0]}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="toplam-satir ana" style="margin-top:12px">
          <span>${buYil} toplam</span>
          <span class="deger">${para(yilAylar.reduce((t, a) => t + a.tahsilat, 0))}</span>
        </div>
      </div>

      ${Arayuz.bolum('Genel durum')}
      <div class="liste">
        <div class="satir"><div class="satir-ic"><div class="satir-bas">Aktif müşteri</div></div>
          <div class="satir-sag kalin rakam">${g.musteriSayisi}</div></div>
        <div class="satir"><div class="satir-ic"><div class="satir-bas">Toplam sözleşme</div></div>
          <div class="satir-sag kalin rakam">${para(g.sozlesme)}</div></div>
        <div class="satir"><div class="satir-ic"><div class="satir-bas">Tahsil edilen</div></div>
          <div class="satir-sag kalin rakam r-yesil">${para(g.odenen)}</div></div>
        <div class="satir"><div class="satir-ic"><div class="satir-bas">Kalan alacak</div></div>
          <div class="satir-sag kalin rakam ${g.alacak > 0 ? 'r-kirmizi' : ''}">${para(g.alacak)}</div></div>
      </div>

      ${this.kaynakHtml()}`;
  },

  kaynakHtml() {
    const dag = Hesap.kaynakDagilimi();
    if (!dag.length) return '';
    const toplam = dag.reduce((t, [, n]) => t + n, 0);
    return `${Arayuz.bolum('Müşteriler nereden geliyor')}
      <div class="kart">
        ${dag.map(([k, n]) => {
          const yuzde = Math.round((n / toplam) * 100);
          return `<div style="margin-bottom:11px">
            <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:5px">
              <span>${kacis(k)}</span><span class="sonuk rakam">${n} · %${yuzde}</span></div>
            <div class="ilerleme" style="height:5px"><div class="ilerleme-dolu" style="width:${yuzde}%"></div></div>
          </div>`;
        }).join('')}
      </div>`;
  },

  /* --- Alacaklar sekmesi --- */
  alacakHtml() {
    const liste = Hesap.alacaklar();
    if (!liste.length) {
      return Arayuz.bosDurum({ ikon: 'tik', bas: 'Alacak yok', alt: 'Tüm müşterilerin ödemesi tamamlanmış görünüyor.' });
    }
    const toplam = liste.reduce((t, x) => t + x.kalan, 0);

    return `
      <div class="kart" style="margin-bottom:14px;background:var(--vurgu-soft);border-color:transparent">
        <div class="stat-etiket">Toplam alacak</div>
        <div class="stat-deger r-vurgu">${para(toplam)}</div>
        <div class="stat-alt">${liste.length} müşteriden</div>
      </div>
      <div class="liste">
        ${liste.map(({ m, kalan }) => {
          const geciken = Hesap.gecikenTaksitler(m.id);
          const et = Hesap.yakinEtkinlik(m.id);
          return `<button class="satir" data-musteri="${m.id}">
            <div class="avatar">${kacis(Hesap.harfler(m))}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(Hesap.ad(m))}</div>
              <div class="satir-alt">
                ${geciken.length ? `<span class="r-kirmizi">${geciken.length} taksit gecikti</span>`
                  : et ? `${etkinlikTipi(et.tip).ad} · ${tarihKisa(et.tarih)}` : 'Çekim tarihi yok'}
              </div>
            </div>
            <div class="satir-sag">
              <div class="kucuk kalin r-kirmizi rakam">${para(kalan)}</div>
              <div class="mini sonuk-2">/ ${para(Hesap.paketToplam(m), false)}</div>
            </div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`;
        }).join('')}
      </div>`;
  },

  /* --- Hareketler sekmesi --- */
  hareketHtml() {
    const od = Veri.liste('odemeler').map(o => ({ ...o, _tur: 'odeme' }));
    const gd = Veri.liste('giderler').map(g => ({ ...g, _tur: 'gider' }));
    const hepsi = [...od, ...gd].sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));

    if (!hepsi.length) {
      return Arayuz.bosDurum({
        ikon: 'kasa', bas: 'Henüz hareket yok',
        alt: 'Aldığın ödemeleri ve yaptığın giderleri buraya kaydet, aylık kâr otomatik hesaplansın.'
      });
    }

    // Aya göre grupla
    const gruplar = {};
    hepsi.forEach(h => {
      const k = String(h.tarih).slice(0, 7);
      (gruplar[k] = gruplar[k] || []).push(h);
    });

    return Object.entries(gruplar).map(([ay, kayitlar]) => {
      const gelir = kayitlar.filter(k => k._tur === 'odeme').reduce((t, k) => t + sayi(k.tutar), 0);
      const gider = kayitlar.filter(k => k._tur === 'gider').reduce((t, k) => t + sayi(k.tutar), 0);
      return `
        <div class="bolum"><div class="etiket">${this.ayAdi(ay)}</div>
          <div class="mini"><span class="r-yesil">+${para(gelir, false)}</span> · <span class="r-kirmizi">−${para(gider, false)}</span></div>
        </div>
        <div class="liste">
          ${kayitlar.map(h => {
            const m = h.musteriId ? Veri.al('musteriler', h.musteriId) : null;
            const gelirMi = h._tur === 'odeme';
            return `<button class="satir" data-${gelirMi ? 'odeme' : 'gider'}="${h.id}">
              <div class="avatar" style="background:${gelirMi ? 'var(--yesil-soft)' : 'var(--kirmizi-soft)'};color:${gelirMi ? 'var(--yesil)' : 'var(--kirmizi)'};width:34px;height:34px;border-radius:10px">
                ${ikon(gelirMi ? 'kasa' : 'cop','ikon-s')}
              </div>
              <div class="satir-ic">
                <div class="satir-bas">${kacis(h.aciklama || (gelirMi ? (h.tur === 'kapora' ? 'Kapora' : 'Ödeme') : (h.tur || 'Gider')))}</div>
                <div class="satir-alt">${tarihKisa(h.tarih)}${m ? ' · ' + kacis(Hesap.adKisa(m)) : ''}${h.yontem ? ' · ' + kacis(h.yontem) : ''}</div>
              </div>
              <div class="satir-sag">
                <div class="kucuk kalin rakam ${gelirMi ? 'r-yesil' : 'r-kirmizi'}">${gelirMi ? '+' : '−'}${para(h.tutar)}</div>
              </div>
            </button>`;
          }).join('')}
        </div>`;
    }).join('');
  },

  /* ═══════════ FORMLAR ═══════════ */

  musteriSecenekleri() {
    return Veri.liste('musteriler')
      .sort((a, b) => trSirala(Hesap.ad(a), Hesap.ad(b)))
      .map(m => [m.id, Hesap.ad(m)]);
  },

  odemeFormu(o = null, musteriId = null) {
    const yeni = !o;
    const mid = musteriId || (o && o.musteriId);
    const m = mid ? Veri.al('musteriler', mid) : null;
    const kalan = mid ? Hesap.kalan(mid) : 0;

    const alanlar = [];
    if (!mid) {
      const sec = this.musteriSecenekleri();
      if (!sec.length) { Arayuz.bildir('Önce bir müşteri ekleyin', 'hata'); return; }
      alanlar.push({ ad: 'musteriId', etiket: 'Müşteri', tip: 'secim', zorunlu: true, secenekler: sec, bosMetin: 'Müşteri seçin' });
    }
    alanlar.push(
      { ad: 'tutar',    etiket: 'Tutar', tip: 'para', zorunlu: true, yarim: true,
        ipucu: mid && kalan > 0 ? `Kalan: ${para(kalan)}` : '' },
      { ad: 'tarih',    etiket: 'Tarih', tip: 'tarih', yarim: true, varsayilan: bugunIso() },
      { ad: 'tur',      etiket: 'Ödeme türü', tip: 'secim', yarim: true, bosSecenek: false,
        secenekler: [['odeme', 'Ara ödeme'], ['kapora', 'Kapora']], varsayilan: 'odeme' },
      { ad: 'yontem',   etiket: 'Yöntem', tip: 'secim', yarim: true, secenekler: ODEME_YONTEMLERI, varsayilan: 'Nakit', bosSecenek: false },
      { ad: 'aciklama', etiket: 'Açıklama', tip: 'metin', placeholder: 'Örn. 2. taksit' }
    );

    const _c = Arayuz.form({
      baslik: yeni ? 'Ödeme Al' : 'Ödemeyi Düzenle',
      kaydetMetin: yeni ? 'Kaydet' : 'Güncelle',
      degerler: o || { tarih: bugunIso(), tur: 'odeme', yontem: 'Nakit' },
      alanlar,
      sil: o ? () => {} : null,
      silMetin: 'Ödemeyi sil',
      onKaydet: (v) => {
        const kayit = { ...(o || {}), ...v, musteriId: mid || v.musteriId, tutar: sayi(v.tutar) };
        if (kayit.tutar <= 0) { Arayuz.bildir('Tutar sıfırdan büyük olmalı', 'hata'); return false; }
        Veri.yaz('odemeler', kayit);

        // Kapora alındıysa iş akışını ilerlet
        const mus = Veri.al('musteriler', kayit.musteriId);
        if (mus && kayit.tur === 'kapora' && asamaIndex(mus.asama) < asamaIndex('kapora')) {
          Veri.yaz('musteriler', {
            ...mus, asama: 'kapora',
            asamaTarih: { ...(mus.asamaTarih || {}), kapora: kayit.tarih || bugunIso() }
          });
        }
        Arayuz.bildir(`${para(kayit.tutar)} tahsil edildi`, 'basari');
        Uygulama.tazele();
      }
    });

    const silBtn = $('#formSil', _c.kutu);
    if (silBtn && o) silBtn.addEventListener('click', async () => {
      const onay = await Arayuz.onay({ baslik: 'Ödemeyi sil', metin: `${para(o.tutar)} tutarındaki ödeme silinsin mi?`, onayMetin: 'Sil', tehlike: true });
      if (!onay) return;
      Veri.sil('odemeler', o.id);
      Arayuz.ustCekmeceyiKapat(); Arayuz.ustCekmeceyiKapat();
      Arayuz.bildir('Ödeme silindi'); Uygulama.tazele();
    });
  },

  taksitFormu(t = null, musteriId = null) {
    const yeni = !t;
    const mid = musteriId || (t && t.musteriId);

    const alanlar = [];
    if (!mid) {
      const sec = this.musteriSecenekleri();
      if (!sec.length) { Arayuz.bildir('Önce bir müşteri ekleyin', 'hata'); return; }
      alanlar.push({ ad: 'musteriId', etiket: 'Müşteri', tip: 'secim', zorunlu: true, secenekler: sec, bosMetin: 'Müşteri seçin' });
    }
    alanlar.push(
      { ad: 'tutar',    etiket: 'Tutar', tip: 'para', zorunlu: true, yarim: true },
      { ad: 'tarih',    etiket: 'Vade tarihi', tip: 'tarih', zorunlu: true, yarim: true },
      { ad: 'aciklama', etiket: 'Açıklama', tip: 'metin', placeholder: 'Örn. Çekimden önce ödenecek' }
    );

    const _c = Arayuz.form({
      baslik: yeni ? 'Taksit Planla' : 'Taksiti Düzenle',
      kaydetMetin: yeni ? 'Planla' : 'Kaydet',
      degerler: t || { tarih: '' },
      alanlar,
      ekstra: t && !t.odendi ? `<button class="btn btn-ana btn-tam" id="taksitTahsil" style="margin-top:20px">${ikon('tik','ikon-s')} Bu taksiti tahsil ettim</button>` : '',
      sil: t ? () => {} : null,
      silMetin: 'Taksiti sil',
      onKaydet: (v) => {
        Veri.yaz('taksitler', { ...(t || {}), ...v, musteriId: mid || v.musteriId, tutar: sayi(v.tutar), odendi: (t && t.odendi) || false });
        Arayuz.bildir('Taksit kaydedildi', 'basari');
        Uygulama.tazele();
      }
    });

    const tahsil = $('#taksitTahsil', _c.kutu);
    if (tahsil && t) tahsil.addEventListener('click', () => {
      Arayuz.ustCekmeceyiKapat();
      setTimeout(() => this.taksitOde(t.id), 220);
    });

    const silBtn = $('#formSil', _c.kutu);
    if (silBtn && t) silBtn.addEventListener('click', async () => {
      const onay = await Arayuz.onay({ baslik: 'Taksiti sil', metin: 'Planlanan taksit kaydı silinsin mi?', onayMetin: 'Sil', tehlike: true });
      if (!onay) return;
      Veri.sil('taksitler', t.id);
      Arayuz.ustCekmeceyiKapat(); Arayuz.ustCekmeceyiKapat();
      Arayuz.bildir('Taksit silindi'); Uygulama.tazele();
    });
  },

  /** Planlanan taksiti gerçek ödemeye çevirir */
  taksitOde(taksitId) {
    const t = Veri.al('taksitler', taksitId);
    if (!t) return;
    const _c = Arayuz.form({
      baslik: 'Taksiti tahsil et',
      kaydetMetin: 'Tahsil et',
      degerler: { tutar: t.tutar, tarih: bugunIso(), yontem: 'Nakit' },
      alanlar: [
        { ad: 'tutar',  etiket: 'Alınan tutar', tip: 'para', zorunlu: true, yarim: true },
        { ad: 'tarih',  etiket: 'Tarih', tip: 'tarih', yarim: true },
        { ad: 'yontem', etiket: 'Yöntem', tip: 'secim', secenekler: ODEME_YONTEMLERI, bosSecenek: false }
      ],
      onKaydet: (v) => {
        Veri.yaz('odemeler', {
          musteriId: t.musteriId, tutar: sayi(v.tutar), tarih: v.tarih || bugunIso(),
          yontem: v.yontem, tur: 'odeme', aciklama: t.aciklama || 'Taksit ödemesi'
        });
        Veri.yaz('taksitler', { ...t, odendi: true, odemeTarihi: v.tarih || bugunIso() });
        Arayuz.bildir('Taksit tahsil edildi', 'basari');
        Uygulama.tazele();
      }
    });
  },

  giderFormu(g = null, musteriId = null) {
    const yeni = !g;
    const mid = musteriId || (g && g.musteriId);
    const sec = this.musteriSecenekleri();

    const alanlar = [
      { ad: 'tur',      etiket: 'Gider türü', tip: 'secim', secenekler: GIDER_TURLERI, bosSecenek: false, varsayilan: 'Matbaa / albüm' },
      { ad: 'tutar',    etiket: 'Tutar', tip: 'para', zorunlu: true, yarim: true },
      { ad: 'tarih',    etiket: 'Tarih', tip: 'tarih', yarim: true, varsayilan: bugunIso() },
      { ad: 'aciklama', etiket: 'Açıklama', tip: 'metin', placeholder: 'Örn. 40 sayfa albüm baskısı' }
    ];
    if (!mid && sec.length) {
      alanlar.push({ ad: 'musteriId', etiket: 'Müşteriye bağla (isteğe bağlı)', tip: 'secim', secenekler: sec, bosMetin: 'Genel gider' });
    }

    const _c = Arayuz.form({
      baslik: yeni ? 'Gider Ekle' : 'Gideri Düzenle',
      kaydetMetin: yeni ? 'Ekle' : 'Kaydet',
      degerler: g || { tarih: bugunIso() },
      alanlar,
      sil: g ? () => {} : null,
      silMetin: 'Gideri sil',
      onKaydet: (v) => {
        Veri.yaz('giderler', { ...(g || {}), ...v, musteriId: mid || v.musteriId || '', tutar: sayi(v.tutar) });
        Arayuz.bildir('Gider kaydedildi', 'basari');
        Uygulama.tazele();
      }
    });

    const silBtn = $('#formSil', _c.kutu);
    if (silBtn && g) silBtn.addEventListener('click', async () => {
      const onay = await Arayuz.onay({ baslik: 'Gideri sil', metin: `${para(g.tutar)} tutarındaki gider silinsin mi?`, onayMetin: 'Sil', tehlike: true });
      if (!onay) return;
      Veri.sil('giderler', g.id);
      Arayuz.ustCekmeceyiKapat(); Arayuz.ustCekmeceyiKapat();
      Arayuz.bildir('Gider silindi'); Uygulama.tazele();
    });
  }
};
