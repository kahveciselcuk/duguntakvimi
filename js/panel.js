/* ═══════════════════════════════════════════════════════════
   KARE · panel.js — Ana ekran / gösterge paneli
   ═══════════════════════════════════════════════════════════ */

const Panel = {

  selam() {
    const s = new Date().getHours();
    if (s < 6)  return 'İyi geceler';
    if (s < 12) return 'Günaydın';
    if (s < 18) return 'İyi günler';
    return 'İyi akşamlar';
  },

  ciz() {
    const kok = $('#g-panel');
    const b = bugunIso();
    const bugunEt = Hesap.gununEtkinlikleri(b);
    const bugunRn = Hesap.gununRandevulari(b);
    const yaklasanEt = Hesap.yaklasanEtkinlikler(45).filter(e => e.tarih > b).slice(0, 6);
    const yaklasanRn = Hesap.yaklasanRandevular(14).filter(r => r.tarih > b).slice(0, 4);
    const geciken = Veri.liste('taksitler', t => !t.odendi && t.tarih && t.tarih < b);
    const cakismalar = Hesap.cakismalar();
    const takilan = Hesap.takilanIsler(30);
    const alacaklar = Hesap.alacaklar();
    const ayOzet = Hesap.ayOzeti(b.slice(0, 7));
    const genel = Hesap.genel();
    const toplamKayit = Veri.liste('musteriler').length;

    if (!toplamKayit && !Hesap.talepler().length) {
      kok.innerHTML = `<div class="sayfa">
        ${Arayuz.bosDurum({
          ikon: 'kamera',
          bas: 'Hoş geldin',
          alt: 'Müşterilerini, çekim tarihlerini, kaporayı ve teslimatı tek yerden takip et. İlk müşterini ekleyerek başlayalım.',
          btnMetin: 'İlk müşteriyi ekle', btnId: 'panelIlk'
        })}
      </div>`;
      $('#panelIlk', kok).addEventListener('click', () => Musteri.formAc());
      return;
    }

    /* --- Uyarılar --- */
    let uyarilar = '';
    const yeniTalep = Hesap.yeniTalepler();
    if (yeniTalep.length) {
      uyarilar += `<button class="uyari uyari-yesil" id="uTalep" style="width:100%;text-align:left;margin-bottom:8px">
        ${ikon('takvim','ikon-s')}<div><b>${yeniTalep.length} yeni randevu talebi</b> — siteden geldi, dokun ve incele.</div></button>`;
    }
    if (geciken.length) {
      const t = geciken.reduce((s, x) => s + sayi(x.tutar), 0);
      uyarilar += `<button class="uyari uyari-kirmizi" id="uGeciken" style="width:100%;text-align:left;margin-bottom:8px">
        ${ikon('uyari','ikon-s')}<div><b>${geciken.length} ödeme gecikmiş</b> — toplam ${para(t)}. Dokun, listeyi gör.</div></button>`;
    }
    cakismalar.slice(0, 2).forEach(c => {
      const isimler = c.etkinlikler.map(e => Hesap.adKisa(Veri.al('musteriler', e.musteriId))).join(' + ');
      uyarilar += `<button class="uyari uyari-sari" data-cakisma="${c.tarih}" style="width:100%;text-align:left;margin-bottom:8px">
        ${ikon('uyari','ikon-s')}<div><b>Çakışma: ${tarihKisa(c.tarih)}</b> — ${kacis(isimler)}</div></button>`;
    });
    if (takilan.length) {
      uyarilar += `<button class="uyari uyari-mavi" id="uTakilan" style="width:100%;text-align:left;margin-bottom:8px">
        ${ikon('akis','ikon-s')}<div><b>${takilan.length} iş takılmış</b> — ${kacis(Hesap.adKisa(takilan[0].m))} ${takilan[0].gun} gündür "${kacis(asamaAd(takilan[0].m.asama))}" aşamasında.</div></button>`;
    }

    /* --- Bugün --- */
    let bugunHtml = '';
    if (bugunEt.length || bugunRn.length) {
      bugunHtml = Arayuz.bolum('Bugün') + `<div class="liste">
        ${bugunEt.map(e => {
          const m = Veri.al('musteriler', e.musteriId);
          const t = etkinlikTipi(e.tip);
          return `<button class="satir" data-etkinlik="${e.id}">
            <div class="avatar" style="background:${t.renk}22;color:${t.renk}">${ikon('kamera','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(m ? Hesap.ad(m) : '—')}</div>
              <div class="satir-alt">${kacis(t.ad)}${e.saat ? ' · ' + kacis(saatYaz(e.saat)) : ''}${e.salonAd ? ' · ' + kacis(e.salonAd) : ''}</div>
            </div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`;
        }).join('')}
        ${bugunRn.map(r => {
          const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
          return `<button class="satir" data-randevu="${r.id}">
            <div class="avatar" style="background:var(--yuzey-2);color:var(--metin-2)">${ikon('saat','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(r.tip)}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''}</div>
              <div class="satir-alt">${m ? kacis(Hesap.ad(m)) : kacis(r.yer || '')}</div>
            </div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`;
        }).join('')}
      </div>`;
    }

    /* --- Yaklaşan çekimler --- */
    const yaklasanHtml = yaklasanEt.length ? Arayuz.bolum('Yaklaşan çekimler',
      '<button class="bolum-eylem" id="pTakvim">Takvim</button>') + `<div class="liste">
      ${yaklasanEt.map(e => {
        const m = Veri.al('musteriler', e.musteriId);
        const t = etkinlikTipi(e.tip);
        const d = tarihCoz(e.tarih);
        const f = gunFarki(e.tarih);
        return `<button class="satir" data-etkinlik="${e.id}">
          <div class="tarih-blok">
            <div class="gun">${d ? d.getDate() : '–'}</div>
            <div class="ay">${d ? AYLAR_KISA[d.getMonth()] : ''}</div>
          </div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(m ? Hesap.ad(m) : '—')}</div>
            <div class="satir-alt"><span class="nokta" style="background:${t.renk}"></span>${kacis(t.ad)}${e.salonAd ? ' · ' + kacis(kirp(e.salonAd, 22)) : ''}</div>
          </div>
          <div class="satir-sag"><div class="mini sonuk-2">${f} gün</div></div>
        </button>`;
      }).join('')}
    </div>` : Arayuz.bolum('Yaklaşan çekimler') +
      '<div class="kart ortala kucuk sonuk" style="padding:20px">Önümüzdeki 45 günde çekim yok</div>';

    /* --- Yaklaşan randevular --- */
    const randevuHtml = yaklasanRn.length ? Arayuz.bolum('Yaklaşan randevular') + `<div class="liste">
      ${yaklasanRn.map(r => {
        const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
        return `<button class="satir" data-randevu="${r.id}">
          ${ikon('saat')}
          <div class="satir-ic">
            <div class="satir-bas">${kacis(r.tip)}${m ? ' — ' + kacis(Hesap.adKisa(m)) : ''}</div>
            <div class="satir-alt">${tarihKisa(r.tarih)}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''} · ${gunMetni(r.tarih)}</div>
          </div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>`;
      }).join('')}
    </div>` : '';

    /* --- Sayfa --- */
    kok.innerHTML = `
      <div class="sayfa">
        <div style="margin:2px 0 18px">
          <div class="kucuk sonuk">${this.selam()}</div>
          <h2 class="baslik-xl serif" style="margin-top:2px">${tarihYaz(b)}</h2>
          <div class="mini sonuk-2" style="margin-top:3px">${GUNLER[new Date().getDay()]}</div>
        </div>

        ${uyarilar}
        ${Talepler.panelHtml()}

        <div class="stat-izgara">
          ${Arayuz.stat('Bu ay çekim', ayOzet.cekimSayisi, ayOzet.cekimSayisi ? 'kayıtlı' : 'planlanmadı')}
          ${Arayuz.stat('Bu ay tahsilat', `<span class="r-yesil kucuk-deger">${para(ayOzet.tahsilat)}</span>`)}
          ${Arayuz.stat('Toplam alacak', `<span class="${genel.alacak > 0 ? 'r-kirmizi' : 'r-yesil'} kucuk-deger">${para(genel.alacak)}</span>`, alacaklar.length ? `${alacaklar.length} müşteri` : 'temiz')}
          ${Arayuz.stat('Aktif müşteri', genel.musteriSayisi)}
        </div>

        ${bugunHtml}
        ${yaklasanHtml}
        ${randevuHtml}

        ${Arayuz.bolum('Hızlı işlem')}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button class="btn btn-hayalet" id="hMusteri">${ikon('users','ikon-s')} Müşteri</button>
          <button class="btn btn-hayalet" id="hCekim">${ikon('kamera','ikon-s')} Çekim</button>
          <button class="btn btn-hayalet" id="hOdeme">${ikon('kasa','ikon-s')} Ödeme al</button>
          <button class="btn btn-hayalet" id="hMusait">${ikon('takvim','ikon-s')} Müsait mi?</button>
          <button class="btn btn-hayalet" id="hSite" style="grid-column:1 / -1">${ikon('kamera','ikon-s')} Siteyi ziyaretçi gözüyle gör</button>
        </div>
      </div>`;

    this.olaylar(kok);
  },

  olaylar(kok) {
    const bagla = (s, fn) => { const e = $(s, kok); if (e) e.addEventListener('click', fn); };

    bagla('#hMusteri', () => Musteri.formAc());
    bagla('#hCekim',   () => Etkinlik.formAc());
    bagla('#hOdeme',   () => Finans.odemeFormu());
    bagla('#hMusait',  () => { Uygulama.git('takvim'); setTimeout(() => Takvim.musaitlikKontrol(), 260); });
    bagla('#pTakvim',  () => Uygulama.git('takvim'));
    bagla('#hSite',    () => Uygulama.siteOnizle());

    bagla('#uTalep',      () => Talepler.listeAc('yeni'));
    bagla('#tumTalepler', () => Talepler.listeAc('yeni'));
    bagla('#dahaTalep',   () => Talepler.listeAc('yeni'));
    $$('[data-talep]', kok).forEach(b =>
      b.addEventListener('click', () => Talepler.detayAc(b.dataset.talep)));

    bagla('#uGeciken', () => { Finans.sekme = 'alacak'; Uygulama.git('finans'); });
    bagla('#uTakilan', () => { Musteri.filtre = 'surecte'; Uygulama.git('musteriler'); });

    $$('[data-cakisma]', kok).forEach(b => b.addEventListener('click', () => {
      const iso = b.dataset.cakisma;
      const d = tarihCoz(iso);
      Takvim.yil = d.getFullYear(); Takvim.ay = d.getMonth(); Takvim.secili = iso;
      Uygulama.git('takvim');
    }));

    $$('[data-etkinlik]', kok).forEach(b =>
      b.addEventListener('click', () => Etkinlik.detayAc(b.dataset.etkinlik)));
    $$('[data-randevu]', kok).forEach(b =>
      b.addEventListener('click', () => Takvim.randevuFormu(Veri.al('randevular', b.dataset.randevu))));
  }
};
