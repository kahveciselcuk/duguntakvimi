/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · talepler.js
   Yönetici tarafı: siteden gelen randevu taleplerini
   görüntüleme, onaylama ve reddetme
   ═══════════════════════════════════════════════════════════ */

const Talepler = {

  DURUMLAR: {
    yeni:   { ad: 'Yeni',        sinif: 'rozet-sari' },
    onayli: { ad: 'Onaylandı',   sinif: 'rozet-yesil' },
    red:    { ad: 'Reddedildi',  sinif: 'rozet-kirmizi' }
  },

  /* ═══════════ PANELDEKİ ÖZET ═══════════ */

  panelHtml() {
    const yeni = Hesap.yeniTalepler();
    if (!yeni.length) return '';

    return Arayuz.bolum(`Yeni randevu talepleri`,
      `<button class="bolum-eylem" id="tumTalepler">Tümü</button>`) +
      `<div class="liste">${yeni.slice(0, 5).map(t => this.satirHtml(t)).join('')}</div>` +
      (yeni.length > 5
        ? `<button class="btn btn-hayalet btn-s btn-tam" id="dahaTalep" style="margin-top:10px">
             ${yeni.length - 5} talep daha</button>` : '');
  },

  satirHtml(t) {
    const tip = etkinlikTipi(t.tip);
    const cift = [t.gelinAd, t.damatAd].filter(Boolean).join(' & ') || 'İsimsiz';
    const dolu = Hesap.gununEtkinlikleri(t.tarih).length > 0;
    return `<button class="satir" data-talep="${t.id}">
      <div class="avatar" style="background:var(--sari-soft);color:var(--sari)">${ikon('takvim','ikon-s')}</div>
      <div class="satir-ic">
        <div class="satir-bas">${kacis(cift)}</div>
        <div class="satir-alt">
          <span class="nokta" style="background:${tip.renk}"></span>
          ${kacis(tip.ad)} · ${tarihKisa(t.tarih)}
          ${dolu ? '<span class="r-kirmizi">· o gün dolu</span>' : ''}
        </div>
      </div>
      <div class="satir-sag">
        <div class="mini sonuk-2">${this.zamanMetni(t.olusturma)}</div>
      </div>
      ${ikon('ileri','ikon-s satir-ok')}
    </button>`;
  },

  zamanMetni(zaman) {
    if (!zaman) return '';
    const dk = Math.round((Date.now() - zaman) / 60000);
    if (dk < 1)   return 'az önce';
    if (dk < 60)  return `${dk} dk`;
    const sa = Math.round(dk / 60);
    if (sa < 24)  return `${sa} sa`;
    return `${Math.round(sa / 24)} gün`;
  },

  /* ═══════════ TÜM TALEPLER LİSTESİ ═══════════ */

  listeAc(durum = 'yeni') {
    const ciz = (d) => {
      const liste = Hesap.talepler(d);
      const sayilar = {
        yeni:   Hesap.talepler('yeni').length,
        onayli: Hesap.talepler('onayli').length,
        red:    Hesap.talepler('red').length
      };
      return `
        <div class="segment" style="margin-bottom:16px">
          ${Object.entries(this.DURUMLAR).map(([k, v]) =>
            `<button data-d="${k}" class="${d === k ? 'aktif' : ''}">${v.ad}${sayilar[k] ? ` (${sayilar[k]})` : ''}</button>`).join('')}
        </div>
        ${liste.length
          ? `<div class="liste">${liste.map(t => this.satirHtml(t)).join('')}</div>`
          : `<div class="kart ortala kucuk sonuk" style="padding:32px 16px">
               ${d === 'yeni' ? 'Bekleyen talep yok' : 'Bu listede kayıt yok'}</div>`}
        <div style="height:10px"></div>`;
    };

    const c = Arayuz.cekmece({ baslik: 'Randevu Talepleri', govde: ciz(durum), solMetin: 'Kapat' });

    const bagla = () => {
      $$('.segment button', c.kutu).forEach(b => b.addEventListener('click', () => {
        $('.cekmece-govde', c.kutu).innerHTML = ciz(b.dataset.d);
        bagla();
      }));
      $$('[data-talep]', c.kutu).forEach(b => b.addEventListener('click', () => {
        c.kapat();
        setTimeout(() => this.detayAc(b.dataset.talep), 200);
      }));
    };
    bagla();
  },

  /* ═══════════ TALEP DETAYI ═══════════ */

  detayAc(id) {
    const t = Veri.al('talepler', id);
    if (!t) { Arayuz.bildir('Talep bulunamadı', 'hata'); return; }

    const tip = etkinlikTipi(t.tip);
    const cift = [t.gelinAd, t.damatAd].filter(Boolean).join(' & ') || 'İsimsiz';
    const durum = this.DURUMLAR[t.durum || 'yeni'];
    const ayniGun = Hesap.gununEtkinlikleri(t.tarih);
    const kapali = Veri.gunKapali(t.tarih);

    const satir = (ik, et, dg, eylem) => dg ? `
      <div class="bilgi-satir">${ikon(ik)}
        <div class="bilgi-ic"><div class="bilgi-et">${kacis(et)}</div><div class="bilgi-dg">${kacis(dg)}</div></div>
        ${eylem || ''}</div>` : '';

    let uyari = '';
    if (ayniGun.length) {
      const isimler = ayniGun.map(e => Hesap.adKisa(Veri.al('musteriler', e.musteriId))).join(', ');
      uyari = `<div class="uyari uyari-kirmizi" style="margin:14px 0">${ikon('uyari','ikon-s')}
        <div><b>Bu tarih dolu</b> — ${kacis(isimler)}</div></div>`;
    } else if (kapali) {
      uyari = `<div class="uyari uyari-sari" style="margin:14px 0">${ikon('uyari','ikon-s')}
        <div><b>Bu günü sen kapatmışsın</b>${(Veri.d.kapaliGunler[t.tarih] || {}).sebep ? ' — ' + kacis(Veri.d.kapaliGunler[t.tarih].sebep) : ''}</div></div>`;
    } else {
      uyari = `<div class="uyari uyari-yesil" style="margin:14px 0">${ikon('tik','ikon-s')}
        <div>Bu tarih müsait</div></div>`;
    }

    const govde = `
      <div style="display:flex;gap:13px;align-items:center">
        <div class="avatar avatar-l">${kacis(basHarf(t.gelinAd, t.damatAd))}</div>
        <div style="flex:1;min-width:0">
          <div class="baslik-l serif">${kacis(cift)}</div>
          <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
            <span class="rozet ${durum.sinif}">${durum.ad}</span>
            <span class="rozet">${this.zamanMetni(t.olusturma)} önce geldi</span>
          </div>
        </div>
      </div>

      <div class="btn-satir" style="margin:16px 0 4px">
        ${t.telefon ? `<button class="btn btn-hayalet btn-s" id="tlAra">${ikon('tel','ikon-s')} Ara</button>` : ''}
        ${t.telefon ? `<button class="btn btn-hayalet btn-s" id="tlWa">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
      </div>

      ${uyari}

      <div class="liste">
        ${satir('takvim','İstenen tarih', `${tarihYaz(t.tarih)} · ${GUNLER[tarihCoz(t.tarih) ? tarihCoz(t.tarih).getDay() : 0]}`)}
        ${satir('kamera','Organizasyon', tip.ad)}
        ${satir('tel',  'Telefon', telYaz(t.telefon), t.telefon ? `<button class="bilgi-eylem" id="tlAra2">${ikon('tel','ikon-s')}</button>` : '')}
        ${satir('mail', 'E-posta', t.email, t.email ? `<button class="bilgi-eylem" id="tlMail">${ikon('mail','ikon-s')}</button>` : '')}
        ${satir('kasa', 'İlgilendiği paket', t.paket)}
        ${satir('konum','Salon / mekan', t.salon)}
        ${satir('akis', 'Notu', t.not)}
      </div>

      ${(t.durum || 'yeni') === 'yeni' ? `
        <div style="margin-top:22px">
          <button class="btn btn-ana btn-tam" id="tlOnayla" style="height:50px">
            ${ikon('tik','ikon-s')} Onayla ve müşteriye çevir</button>
          <p class="mini sonuk-2 ortala" style="margin:10px 0 16px;line-height:1.5">
            Onaylayınca müşteri kartı ve çekim kaydı otomatik oluşur, tarih takvimde dolu görünür.</p>
          <button class="btn btn-hayalet btn-tam btn-s" id="tlReddet">Reddet</button>
        </div>`
        : `<div style="margin-top:22px">
            ${t.musteriId ? `<button class="btn btn-hayalet btn-tam" id="tlMusteri">
              ${ikon('users','ikon-s')} Müşteri kartını aç</button>` : ''}
            <button class="btn btn-hayalet btn-tam btn-s" id="tlGeriAl" style="margin-top:8px">Yeniye geri al</button>
          </div>`}

      <button class="btn btn-tehlike btn-tam btn-s" id="tlSil" style="margin-top:18px">
        ${ikon('cop','ikon-s')} Talebi sil</button>
      <div style="height:10px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Randevu Talebi', govde, solMetin: 'Kapat' });
    const bagla = (s, fn) => { const e = $(s, c.kutu); if (e) e.addEventListener('click', fn); };

    bagla('#tlAra',  () => ac.tel(t.telefon));
    bagla('#tlAra2', () => ac.tel(t.telefon));
    bagla('#tlMail', () => ac.mail(t.email, 'Randevu talebiniz hakkında'));
    bagla('#tlWa',   () => ac.wa(t.telefon,
      `Merhaba ${t.gelinAd || ''}, siteden gönderdiğiniz ${tarihYaz(t.tarih)} tarihli randevu talebiniz için yazıyorum.`));

    bagla('#tlOnayla', () => { c.kapat(); setTimeout(() => this.onayla(t), 220); });

    bagla('#tlReddet', async () => {
      const onay = await Arayuz.onay({
        baslik: 'Talebi reddet',
        metin: `${cift} çiftinin ${tarihYaz(t.tarih)} tarihli talebi reddedilsin mi? Kayıt silinmez, "Reddedildi" listesine taşınır.`,
        onayMetin: 'Reddet', tehlike: true
      });
      if (!onay) return;
      Veri.yaz('talepler', { ...t, durum: 'red', kararTarihi: bugunIso() });
      c.kapat();
      Arayuz.bildir('Talep reddedildi');
      Uygulama.tazele();
    });

    bagla('#tlGeriAl', () => {
      Veri.yaz('talepler', { ...t, durum: 'yeni' });
      c.kapat();
      Arayuz.bildir('Talep yeniye alındı');
      Uygulama.tazele();
    });

    bagla('#tlMusteri', () => { c.kapat(); setTimeout(() => Uygulama.git('detay', { id: t.musteriId }), 200); });

    bagla('#tlSil', async () => {
      const onay = await Arayuz.onay({
        baslik: 'Talebi sil', metin: 'Bu talep kalıcı olarak silinsin mi?',
        onayMetin: 'Sil', tehlike: true
      });
      if (!onay) return;
      Veri.sil('talepler', t.id);
      c.kapat();
      Arayuz.bildir('Talep silindi');
      Uygulama.tazele();
    });
  },

  /** Onaydan sonra: bildirim maili, takvim daveti, onay belgesi */
  onaySonrasi(musteriId, etkinlikId) {
    const m = Veri.al('musteriler', musteriId);
    const e = Veri.al('etkinlikler', etkinlikId);
    if (!m || !e) { Uygulama.git('detay', { id: musteriId }); return; }

    const govde = `
      <div class="uyari uyari-yesil" style="margin-bottom:18px">${ikon('tik','ikon-s')}
        <div><b>${kacis(Hesap.ad(m))}</b> müşteri olarak eklendi ve
        ${tarihYaz(e.tarih)} tarihine çekim kaydı oluşturuldu.</div></div>

      <div class="etiket" style="margin-bottom:10px">Sırada ne yapmak istersiniz?</div>
      <div class="liste">
        <button class="satir" id="osMail">
          <span class="kpi-ikon vurgu">${ikon('mail','ikon-s')}</span>
          <div class="satir-ic"><div class="satir-bas">Onay e-postası gönder</div>
            <div class="satir-alt">${m.email ? kacis(m.email) + ' ve stüdyo adresine' : 'Müşterinin e-postası yok — sadece stüdyoya'}</div></div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>
        <button class="satir" id="osTakvim">
          <span class="kpi-ikon mavi">${ikon('takvim','ikon-s')}</span>
          <div class="satir-ic"><div class="satir-bas">Google Takvim'e ekle</div>
            <div class="satir-alt">${m.email ? 'Müşteri davetli olarak eklenir' : 'Etkinlik olarak eklenir'} · tüm detaylar nota yazılır</div></div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>
        <button class="satir" id="osIcs">
          <span class="kpi-ikon">${ikon('bulut','ikon-s')}</span>
          <div class="satir-ic"><div class="satir-bas">Takvim dosyası indir (.ics)</div>
            <div class="satir-alt">Apple Takvim ve Outlook için</div></div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>
        <button class="satir" id="osBelge">
          <span class="kpi-ikon sari">${ikon('not','ikon-s')}</span>
          <div class="satir-ic"><div class="satir-bas">Onay belgesi (PDF)</div>
            <div class="satir-alt">Yazdır veya WhatsApp'tan gönder</div></div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>
      </div>

      ${m.takipKodu ? `<div class="etiket" style="margin:20px 0 8px">Müşteri takip bağlantısı</div>
        <div class="kart" style="padding:12px 14px">
          <div class="mini sonuk" style="word-break:break-all;line-height:1.5">${kacis(takipLinki(m.takipKodu))}</div>
          <button class="btn btn-hayalet btn-s btn-tam" id="osKopyala" style="margin-top:10px">Bağlantıyı kopyala</button>
        </div>` : ''}

      <button class="btn btn-ana btn-tam" id="osDevam" style="margin-top:20px">Müşteri kartını aç</button>
      <div style="height:10px"></div>`;

    const c = Arayuz.cekmece({ baslik: 'Randevu Onaylandı', govde, solMetin: 'Kapat',
      onKapat: () => Uygulama.git('detay', { id: musteriId }) });

    const bagla = (sec, fn) => { const el = $(sec, c.kutu); if (el) el.addEventListener('click', fn); };

    bagla('#osMail', async (ev) => {
      const btn = $('#osMail', c.kutu);
      if (!Bildirim.ayarliMi()) {
        Arayuz.bildir('E-posta ayarlanmamış — Ayarlar → E-posta bildirimi', 'hata', 5000);
        return;
      }
      btn.style.opacity = '.5'; btn.style.pointerEvents = 'none';
      const sonuc = await Bildirim.onayGonder(m, e);
      btn.style.opacity = ''; btn.style.pointerEvents = '';
      if (sonuc.musteri || sonuc.studyo) {
        const kime = [sonuc.musteri ? 'müşteriye' : '', sonuc.studyo ? 'stüdyoya' : ''].filter(Boolean).join(' ve ');
        Arayuz.bildir(`E-posta ${kime} gönderildi`, 'basari', 3500);
      } else {
        Arayuz.bildir('E-posta gönderilemedi — ayarları kontrol edin', 'hata', 5000);
      }
    });

    bagla('#osTakvim', () => Belge.googleTakvimeEkle(m, e));
    bagla('#osIcs',    () => Belge.icsIndir(m, e));
    bagla('#osBelge',  () => { c.kapat(); setTimeout(() => Belge.onayBelgesi(m, e), 220); });
    bagla('#osKopyala', async () => {
      const ok = await panoyaKopyala(takipLinki(m.takipKodu));
      Arayuz.bildir(ok ? 'Bağlantı kopyalandı' : 'Kopyalanamadı', ok ? 'basari' : 'hata');
    });
    bagla('#osDevam', () => c.kapat());
  },

  /* ═══════════ ONAYLAMA ═══════════ */

  async onayla(t) {
    // Aynı talep ikinci kez onaylanmasın (mükerrer müşteri/çekim oluşmasın)
    if (t.musteriId && Veri.al('musteriler', t.musteriId)) {
      const devam = await Arayuz.onay({
        baslik: 'Bu talep zaten onaylanmış',
        metin: `${Hesap.ad(Veri.al('musteriler', t.musteriId))} için müşteri kaydı mevcut. Kartını açmak ister misiniz?`,
        onayMetin: 'Müşteri kartını aç'
      });
      if (devam) Uygulama.git('detay', { id: t.musteriId });
      return;
    }
    if ((t.durum || 'yeni') !== 'yeni') {
      Arayuz.bildir('Bu talep zaten işlenmiş', 'hata');
      return;
    }

    const cift = [t.gelinAd, t.damatAd].filter(Boolean).join(' & ');

    Arayuz.form({
      baslik: 'Talebi onayla',
      kaydetMetin: 'Onayla',
      degerler: {
        gelinAd: t.gelinAd || '',
        damatAd: t.damatAd || '',
        gelinTel: t.telefon || '',
        email: t.email || '',
        tarih: t.tarih || '',
        saat: t.saatTercihi || '',
        tip: t.tip || 'dugun',
        salonAd: t.salon || '',
        not: t.not || ''
      },
      alanlar: [
        { ad: '_b1', tip: 'baslik', etiket: 'Müşteri' },
        { ad: 'gelinAd',  etiket: 'Gelin adı', tip: 'metin', yarim: true, zorunlu: true },
        { ad: 'damatAd',  etiket: 'Damat adı', tip: 'metin', yarim: true },
        { ad: 'gelinTel', etiket: 'Telefon', tip: 'tel', yarim: true },
        { ad: 'email',    etiket: 'E-posta', tip: 'eposta', yarim: true },

        { ad: '_b2', tip: 'baslik', etiket: 'Çekim' },
        { ad: 'tip',     etiket: 'Organizasyon', tip: 'secim', bosSecenek: false,
          secenekler: ETKINLIK_TIPLERI.map(x => [x.id, x.ad]) },
        { ad: 'tarih',   etiket: 'Tarih', tip: 'tarih', zorunlu: true, yarim: true },
        { ad: 'saat',    etiket: 'Saat', tip: 'saat', yarim: true },
        { ad: 'salonAd', etiket: 'Salon / mekan', tip: 'metin' },
        { ad: 'not',     etiket: 'Not', tip: 'alan' }
      ],
      onKaydet: (v) => {
        // 1) Müşteri kartı — takip kodu ile birlikte
        const musteriId = Veri.yaz('musteriler', {
          gelinAd: v.gelinAd,
          damatAd: v.damatAd,
          gelinTel: v.gelinTel,
          email: v.email,
          kaynak: 'Web sitesi',
          not: v.not,
          asama: 'sozlesme',
          asamaTarih: { teklif: t.olusturmaTarihi || bugunIso(), sozlesme: bugunIso() },
          takipKodu: takipKodu(),
          paket: t.paket ? { ad: t.paket, kalemler: [], indirim: 0 } : undefined
        });

        // 2) Çekim kaydı
        const etkinlikId = Veri.yaz('etkinlikler', {
          musteriId,
          tip: v.tip || 'dugun',
          tarih: v.tarih,
          saat: v.saat || '',
          salonAd: v.salonAd || '',
          not: v.not || ''
        });

        // 3) Talebi işaretle (artık listede "Onaylandı" olarak görünür)
        Veri.yaz('talepler', { ...t, durum: 'onayli', musteriId, kararTarihi: bugunIso() });

        Arayuz.bildir('Onaylandı — müşteri kartı oluşturuldu', 'basari', 3000);
        setTimeout(() => this.onaySonrasi(musteriId, etkinlikId), 340);
      }
    });
  }
};
