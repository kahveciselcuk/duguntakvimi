/* ═══════════════════════════════════════════════════════════
   KARE · etkinlik.js — Çekim / organizasyon kayıtları
   ═══════════════════════════════════════════════════════════ */

const Etkinlik = {

  /* ═══════════ FORM ═══════════ */

  formAc(e = null, musteriId = null, onTamam = null) {
    // e sadece ön-doldurma için gelmiş olabilir (id yoksa yeni kayıt)
    const mevcut = e && e.id ? e : null;
    const yeni = !mevcut;
    const mid = musteriId || (e && e.musteriId);

    // Müşteri seçimi gerekiyorsa (takvimden ekleme)
    const musteriler = Veri.liste('musteriler')
      .filter(m => !m.arsiv)
      .sort((a, b) => trSirala(Hesap.ad(a), Hesap.ad(b)));

    const alanlar = [];

    if (!mid) {
      if (!musteriler.length) {
        Arayuz.bildir('Önce bir müşteri ekleyin', 'hata');
        return;
      }
      alanlar.push({
        ad: 'musteriId', etiket: 'Müşteri', tip: 'secim', zorunlu: true,
        secenekler: musteriler.map(m => [m.id, Hesap.ad(m)]),
        bosMetin: 'Müşteri seçin'
      });
    }

    alanlar.push(
      { ad: 'tip',   etiket: 'Etkinlik türü', tip: 'secim', zorunlu: true,
        secenekler: ETKINLIK_TIPLERI.map(t => [t.id, t.ad]), bosSecenek: false, varsayilan: 'dugun' },
      { ad: 'tarih', etiket: 'Tarih', tip: 'tarih', yarim: true, zorunlu: true },
      { ad: 'saat',  etiket: 'Başlangıç saati', tip: 'saat', yarim: true },

      { ad: '_b1', tip: 'baslik', etiket: 'Mekan' },
      { ad: 'salonAd',    etiket: 'Salon / mekan adı', tip: 'metin', placeholder: 'Örn. Grand Balo Salonu' },
      { ad: 'salonAdres', etiket: 'Salon adresi', tip: 'alan', placeholder: 'Haritada açmak için adres girin' },

      { ad: '_b2', tip: 'baslik', etiket: 'Gün planı' },
      { ad: 'gelinHazirlikYer',  etiket: 'Gelin hazırlık (kuaför)', tip: 'metin', placeholder: 'Kuaför adı' },
      { ad: 'gelinHazirlikSaat', etiket: 'Saat', tip: 'saat', yarim: true },
      { ad: 'damatHazirlikSaat', etiket: 'Damat hazırlık saati', tip: 'saat', yarim: true },
      { ad: 'damatHazirlikYer',  etiket: 'Damat hazırlık yeri', tip: 'metin' },
      { ad: 'gelinAlmaSaat',     etiket: 'Gelin alma saati', tip: 'saat', yarim: true },
      { ad: 'nikahSaat',         etiket: 'Nikah saati', tip: 'saat', yarim: true },
      { ad: 'nikahYer',          etiket: 'Nikah yeri', tip: 'metin' },
      { ad: 'misafir',           etiket: 'Tahmini misafir sayısı', tip: 'sayi', yarim: true },

      { ad: '_b3', tip: 'baslik', etiket: 'Not' },
      { ad: 'not', etiket: 'Çekim notu', tip: 'alan',
        placeholder: 'Özel istekler, çekilecek kareler, dikkat edilecekler…' }
    );

    const c = Arayuz.form({
      baslik: yeni ? 'Yeni Çekim' : 'Çekimi Düzenle',
      kaydetMetin: yeni ? 'Ekle' : 'Kaydet',
      degerler: e || { tip: 'dugun', tarih: '' },
      alanlar,
      sil: mevcut ? () => {} : null,
      silMetin: 'Çekimi sil',
      onKaydet: (v) => {
        const kayit = { ...(mevcut || {}), ...v };
        ['_b1', '_b2', '_b3'].forEach(k => delete kayit[k]);
        kayit.musteriId = mid || v.musteriId;
        if (mevcut) { kayit.ekip = mevcut.ekip || []; kayit.akis = mevcut.akis || []; }

        // Çakışma kontrolü
        const cakisan = Hesap.gununEtkinlikleri(kayit.tarih)
          .filter(x => x.id !== kayit.id && x.musteriId !== kayit.musteriId);
        const id = Veri.yaz('etkinlikler', kayit);

        if (cakisan.length) {
          const digerler = cakisan.map(x => Hesap.adKisa(Veri.al('musteriler', x.musteriId))).join(', ');
          Arayuz.bildir(`Dikkat: aynı gün ${digerler} çekimi de var`, 'hata', 4200);
        } else {
          Arayuz.bildir(yeni ? 'Çekim eklendi' : 'Kaydedildi', 'basari');
        }
        if (onTamam) onTamam(id);
        else if (kayit.musteriId) Musteri.detayCiz(kayit.musteriId);
      }
    });

    // Tarih seçilince müsaitlik uyarısı göster
    const tarihEl = $('#f_tarih', c.kutu);
    if (tarihEl) {
      const uyariEl = document.createElement('div');
      uyariEl.style.marginTop = '6px';
      tarihEl.parentElement.appendChild(uyariEl);
      const kontrol = () => {
        const d = Hesap.tarihDurumu(tarihEl.value);
        const baskalari = d.etkinlikler.filter(x => !mevcut || x.id !== mevcut.id);
        if (!tarihEl.value) { uyariEl.innerHTML = ''; return; }
        if (baskalari.length) {
          const isimler = baskalari.map(x => Hesap.adKisa(Veri.al('musteriler', x.musteriId))).join(', ');
          uyariEl.innerHTML = `<div class="uyari uyari-kirmizi">${ikon('uyari','ikon-s')}<div>Bu tarih <b>dolu</b> — ${kacis(isimler)}</div></div>`;
        } else {
          uyariEl.innerHTML = `<div class="uyari uyari-yesil">${ikon('tik','ikon-s')}<div>Bu tarih müsait</div></div>`;
        }
      };
      tarihEl.addEventListener('change', kontrol);
      if (tarihEl.value) kontrol();
    }

    const silBtn = $('#formSil', c.kutu);
    if (silBtn && mevcut) {
      silBtn.addEventListener('click', async () => {
        const onay = await Arayuz.onay({
          baslik: 'Çekimi sil',
          metin: `${etkinlikTipi(mevcut.tip).ad} · ${tarihYaz(mevcut.tarih)} kaydı silinsin mi?`,
          onayMetin: 'Sil', tehlike: true
        });
        if (!onay) return;
        Veri.sil('etkinlikler', mevcut.id);
        Arayuz.ustCekmeceyiKapat();
        Arayuz.ustCekmeceyiKapat();
        Arayuz.bildir('Çekim silindi');
        Uygulama.tazele();
      });
    }
  },

  /* ═══════════ DETAY ÇEKMECESİ ═══════════ */

  detayAc(id) {
    const e = Veri.al('etkinlikler', id);
    if (!e) return;
    const m = Veri.al('musteriler', e.musteriId);
    const t = etkinlikTipi(e.tip);

    const satir = (ik, et, dg, eylem) => dg ? `
      <div class="bilgi-satir">${ikon(ik)}
        <div class="bilgi-ic"><div class="bilgi-et">${kacis(et)}</div><div class="bilgi-dg">${kacis(dg)}</div></div>
        ${eylem || ''}</div>` : '';

    const ekip = e.ekip || [];
    const akis = (e.akis || []).slice().sort((a, b) => String(a.saat).localeCompare(String(b.saat)));

    // Otomatik gün planı: girilen saatlerden
    const otoAkis = [
      e.gelinHazirlikSaat && { saat: e.gelinHazirlikSaat, metin: `Gelin hazırlık${e.gelinHazirlikYer ? ' — ' + e.gelinHazirlikYer : ''}` },
      e.damatHazirlikSaat && { saat: e.damatHazirlikSaat, metin: `Damat hazırlık${e.damatHazirlikYer ? ' — ' + e.damatHazirlikYer : ''}` },
      e.gelinAlmaSaat && { saat: e.gelinAlmaSaat, metin: 'Gelin alma' },
      e.nikahSaat && { saat: e.nikahSaat, metin: `Nikah${e.nikahYer ? ' — ' + e.nikahYer : ''}` },
      e.saat && { saat: e.saat, metin: `${t.ad}${e.salonAd ? ' — ' + e.salonAd : ''}` }
    ].filter(Boolean);

    const tumAkis = [...otoAkis, ...akis].sort((a, b) => String(a.saat).localeCompare(String(b.saat)));

    const govde = `
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:4px">
        <div class="avatar" style="background:${t.renk}22;color:${t.renk}">${ikon('kamera')}</div>
        <div style="flex:1;min-width:0">
          <div class="baslik-m">${kacis(t.ad)}</div>
          <div class="kucuk sonuk">${tarihYaz(e.tarih)} · ${gunMetni(e.tarih)}</div>
        </div>
      </div>

      ${m ? `<button class="btn btn-hayalet btn-s btn-tam" id="etMusteri" style="margin:12px 0">
              ${ikon('users','ikon-s')} ${kacis(Hesap.ad(m))}</button>` : ''}

      ${tumAkis.length ? `
        <div class="etiket" style="margin:18px 0 8px">Gün planı</div>
        <div class="kart"><div class="gun-akis">
          ${tumAkis.map(a => `<div class="gun-akis-satir">
            <span class="gun-akis-saat">${kacis(saatYaz(a.saat))}</span>
            <span class="gun-akis-metin">${kacis(a.metin)}</span></div>`).join('')}
        </div></div>` : ''}

      <div class="etiket" style="margin:18px 0 8px">Bilgiler</div>
      <div class="liste">
        ${satir('konum', 'Salon', e.salonAd,
          e.salonAdres ? `<button class="bilgi-eylem" id="etHarita">${ikon('konum','ikon-s')}</button>` : '')}
        ${satir('konum', 'Salon adresi', e.salonAdres,
          `<button class="bilgi-eylem" id="etHarita2">${ikon('konum','ikon-s')}</button>`)}
        ${satir('users', 'Misafir sayısı', e.misafir ? `${e.misafir} kişi` : '')}
        ${satir('akis', 'Not', e.not)}
      </div>

      <div class="bolum"><div class="etiket">Ekip</div>
        <button class="bolum-eylem" id="ekipEkle">+ Kişi ekle</button></div>
      ${ekip.length ? `<div class="liste">${ekip.map((k, i) => `
        <div class="satir">
          <div class="avatar" style="width:34px;height:34px;border-radius:10px;font-size:12px">${kacis(basHarf(k.ad))}</div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(k.ad)}</div>
            <div class="satir-alt">${kacis(k.rol || '')}</div>
          </div>
          <div class="satir-sag">${sayi(k.hakedis) ? `<div class="kucuk rakam sonuk">${para(k.hakedis)}</div>` : ''}</div>
          <button class="bilgi-eylem" data-ekipSil="${i}" style="background:transparent;color:var(--metin-3)">${ikon('cop','ikon-s')}</button>
        </div>`).join('')}</div>`
        : '<div class="kart ortala kucuk sonuk" style="padding:16px">Ekip atanmadı</div>'}

      <div class="btn-satir" style="margin-top:20px">
        <button class="btn btn-hayalet" id="etDuzenle">${ikon('kalem','ikon-s')} Düzenle</button>
        <button class="btn btn-hayalet" id="etAkisEkle">${ikon('saat','ikon-s')} Plana satır</button>
      </div>
      <div style="height:8px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Çekim Detayı', govde, solMetin: 'Kapat' });

    const bagla = (s, fn) => { const el = $(s, c.kutu); if (el) el.addEventListener('click', fn); };
    bagla('#etMusteri', () => { c.kapat(); Uygulama.git('detay', { id: e.musteriId }); });
    bagla('#etHarita',  () => ac.harita(e.salonAdres || e.salonAd));
    bagla('#etHarita2', () => ac.harita(e.salonAdres));
    bagla('#etDuzenle', () => { c.kapat(); setTimeout(() => this.formAc(e), 200); });
    bagla('#ekipEkle',  () => this.ekipFormu(e, () => { c.kapat(); setTimeout(() => this.detayAc(id), 200); }));
    bagla('#etAkisEkle',() => this.akisFormu(e, () => { c.kapat(); setTimeout(() => this.detayAc(id), 200); }));

    $$('[data-ekipSil]', c.kutu).forEach(b => b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-ekipSil'));
      const yeniEkip = (e.ekip || []).filter((_, j) => j !== i);
      Veri.yaz('etkinlikler', { ...e, ekip: yeniEkip });
      c.kapat();
      setTimeout(() => this.detayAc(id), 200);
    }));
  },

  /* ═══════════ EKİP ═══════════ */

  ekipFormu(e, onTamam) {
    Arayuz.form({
      baslik: 'Ekibe kişi ekle',
      kaydetMetin: 'Ekle',
      alanlar: [
        { ad: 'ad',      etiket: 'Ad soyad', tip: 'metin', zorunlu: true, placeholder: 'Örn. Emre Kaya' },
        { ad: 'rol',     etiket: 'Görev', tip: 'secim', secenekler: EKIP_ROLLERI, varsayilan: 'Fotoğrafçı', bosSecenek: false },
        { ad: 'hakedis', etiket: 'Hakediş (gider olarak sayılır)', tip: 'para', placeholder: '0' }
      ],
      onKaydet: (v) => {
        const ekip = [...(e.ekip || []), { ad: v.ad, rol: v.rol, hakedis: sayi(v.hakedis) }];
        Veri.yaz('etkinlikler', { ...e, ekip });
        Arayuz.bildir('Ekibe eklendi', 'basari');
        if (onTamam) onTamam();
      }
    });
  },

  /* ═══════════ GÜN PLANI SATIRI ═══════════ */

  akisFormu(e, onTamam) {
    Arayuz.form({
      baslik: 'Gün planına satır ekle',
      kaydetMetin: 'Ekle',
      alanlar: [
        { ad: 'saat',  etiket: 'Saat', tip: 'saat', zorunlu: true, yarim: true },
        { ad: 'metin', etiket: 'Ne olacak?', tip: 'metin', zorunlu: true, placeholder: 'Örn. Dış çekim — sahil' }
      ],
      onKaydet: (v) => {
        const akis = [...(e.akis || []), { saat: v.saat, metin: v.metin }];
        Veri.yaz('etkinlikler', { ...e, akis });
        Arayuz.bildir('Plana eklendi', 'basari');
        if (onTamam) onTamam();
      }
    });
  }
};
