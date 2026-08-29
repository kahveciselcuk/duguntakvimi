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
      <div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap">
        <div class="segment">
          <button data-s="ozet"    class="${this.sekme === 'ozet' ? 'aktif' : ''}">Özet</button>
          <button data-s="alacak"  class="${this.sekme === 'alacak' ? 'aktif' : ''}">Alacaklar</button>
          <button data-s="hareket" class="${this.sekme === 'hareket' ? 'aktif' : ''}">Hareketler</button>
        </div>
        <div class="btn-satir sadece-genis" style="flex:none">
          <button class="btn btn-hayalet btn-s" id="fnGider">${ikon('cop','ikon-s')} Gider</button>
          <button class="btn btn-hayalet btn-s" id="fnTaksit">${ikon('saat','ikon-s')} Taksit</button>
          <button class="btn btn-ana btn-s" id="fnOdeme">${ikon('arti','ikon-s')} Ödeme Al</button>
        </div>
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

    const fo = $('#fnOdeme', kok);  if (fo) fo.addEventListener('click', () => this.odemeFormu());
    const ft = $('#fnTaksit', kok); if (ft) ft.addEventListener('click', () => this.taksitFormu());
    const fg = $('#fnGider', kok);  if (fg) fg.addEventListener('click', () => this.giderFormu());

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

    const gec = $('#fnGeciken', kok);
    if (gec) gec.addEventListener('click', () => { this.sekme = 'alacak'; this.ciz(); });
  },

  /* --- Özet sekmesi --- */
  ozetHtml() {
    const ay = this.aktifAy();
    const o = Hesap.ayOzeti(ay);
    const g = Hesap.genel();
    const buYil = String(ay).slice(0, 4);

    // Önceki ay karşılaştırması
    const [y, a] = ay.split('-').map(Number);
    const oncekiD = new Date(y, a - 2, 1);
    const onceki = Hesap.ayOzeti(`${oncekiD.getFullYear()}-${String(oncekiD.getMonth() + 1).padStart(2, '0')}`);

    const fark = (yeniD, eski) => {
      if (!eski) return '';
      const f = Math.round(((yeniD - eski) / eski) * 100);
      if (!isFinite(f)) return '';
      return `<div class="kpi-alt"><span class="kpi-fark ${f >= 0 ? 'artis' : 'azalis'}">
        <span class="ok">${f >= 0 ? '▲' : '▼'}</span>%${Math.abs(f)}</span><span>geçen aya göre</span></div>`;
    };

    const yilAylar = Array.from({ length: 12 }, (_, i) => {
      const key = `${buYil}-${String(i + 1).padStart(2, '0')}`;
      return { i, key, ...Hesap.ayOzeti(key) };
    });
    const enYuksek = Math.max(1, ...yilAylar.map(x => x.tahsilat));

    const geciken = Veri.liste('taksitler', t => !t.odendi && t.tarih && t.tarih < bugunIso());
    const gecikenTutar = geciken.reduce((s2, t) => s2 + sayi(t.tutar), 0);

    return `
      <div class="takvim-bas">
        <div class="takvim-ay">${this.ayAdi(ay)}</div>
        <div class="takvim-nav">
          <button id="ayGeri" aria-label="Önceki ay">${ikon('geri','ikon-s')}</button>
          <button id="ayIleri" aria-label="Sonraki ay">${ikon('ileri','ikon-s')}</button>
        </div>
      </div>

      <div class="kpi-izgara kpi-izgara-5">
        <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon yesil">${ikon('kasa','ikon-s')}</span>
          <span class="kpi-etiket">Bu Ay Ciro</span></div>
          <div class="kpi-deger orta rakam r-yesil">${para(o.tahsilat)}</div>${fark(o.tahsilat, onceki.tahsilat)}</div>

        <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon vurgu">${ikon('tik','ikon-s')}</span>
          <span class="kpi-etiket">Tahsil Edilen</span></div>
          <div class="kpi-deger orta rakam">${para(g.odenen)}</div>
          <div class="kpi-alt"><span>Tüm zamanlar</span></div></div>

        <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon ${g.alacak > 0 ? 'sari' : 'yesil'}">${ikon('saat','ikon-s')}</span>
          <span class="kpi-etiket">Bekleyen Ödeme</span></div>
          <div class="kpi-deger orta rakam ${g.alacak > 0 ? 'r-sari' : 'r-yesil'}">${para(g.alacak)}</div>
          <div class="kpi-alt"><span>${Hesap.alacaklar().length} müşteriden</span></div></div>

        <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon kirmizi">${ikon('cop','ikon-s')}</span>
          <span class="kpi-etiket">Gider</span></div>
          <div class="kpi-deger orta rakam r-kirmizi">${para(o.gider)}</div>${fark(o.gider, onceki.gider)}</div>

        <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon mavi">${ikon('grafik','ikon-s')}</span>
          <span class="kpi-etiket">Net Kazanç</span></div>
          <div class="kpi-deger orta rakam ${o.net >= 0 ? '' : 'r-kirmizi'}">${para(o.net)}</div>
          <div class="kpi-alt"><span>${o.cekimSayisi} çekim</span></div></div>
      </div>

      ${gecikenTutar ? `<button class="uyari uyari-kirmizi" id="fnGeciken" style="width:100%;margin-top:14px">
        ${ikon('uyari','ikon-s')}<div><b>${geciken.length} taksit gecikmiş</b> — toplam ${para(gecikenTutar)}. Alacaklar sekmesine geç.</div></button>` : ''}

      <div class="iki-sutun" style="margin-top:18px">
        <div>
          <div class="bolum"><div class="bolum-bas">${buYil} yılı aylık tahsilat</div></div>
          <div class="kart">
            <div class="grafik">
              ${yilAylar.map(x => `
                <div class="grafik-sutun" title="${AYLAR[x.i]}: ${para(x.tahsilat)}">
                  <div class="grafik-cubuk ${x.key === ay ? 'aktif' : ''}"
                       style="height:${Math.max(3, (x.tahsilat / enYuksek) * 100)}%"></div>
                  <span class="grafik-etiket">${AYLAR_KISA[x.i][0]}</span>
                </div>`).join('')}
            </div>
            <div class="toplam-satir ana">
              <span>${buYil} toplam</span>
              <span class="deger rakam">${para(yilAylar.reduce((t, x) => t + x.tahsilat, 0))}</span>
            </div>
          </div>
        </div>

        <div>
          <div class="bolum"><div class="bolum-bas">Genel durum</div></div>
          <div class="liste">
            <div class="satir" style="min-height:48px"><div class="satir-ic">
              <div class="satir-bas" style="font-size:13.5px">Aktif müşteri</div></div>
              <div class="satir-sag kalin rakam">${g.musteriSayisi}</div></div>
            <div class="satir" style="min-height:48px"><div class="satir-ic">
              <div class="satir-bas" style="font-size:13.5px">Toplam sözleşme</div></div>
              <div class="satir-sag kalin rakam">${para(g.sozlesme)}</div></div>
            <div class="satir" style="min-height:48px"><div class="satir-ic">
              <div class="satir-bas" style="font-size:13.5px">Tahsil edilen</div></div>
              <div class="satir-sag kalin rakam r-yesil">${para(g.odenen)}</div></div>
            <div class="satir" style="min-height:48px"><div class="satir-ic">
              <div class="satir-bas" style="font-size:13.5px">Kalan alacak</div></div>
              <div class="satir-sag kalin rakam ${g.alacak > 0 ? 'r-kirmizi' : ''}">${para(g.alacak)}</div></div>
          </div>
          ${this.kaynakHtml()}
        </div>
      </div>`;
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
