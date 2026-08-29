/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · panel.js
   Genel Bakış — işletmenin anlık durumu
   ═══════════════════════════════════════════════════════════ */

const Panel = {

  selam() {
    const s = new Date().getHours();
    if (s < 5)  return 'İyi geceler';
    if (s < 12) return 'Günaydın';
    if (s < 18) return 'İyi günler';
    return 'İyi akşamlar';
  },

  /** Önceki aya göre yüzde değişim */
  farkHtml(yeni, eski, ek = 'geçen aya göre') {
    if (!eski) return `<div class="kpi-alt"><span>${kacis(ek)} veri yok</span></div>`;
    const f = Math.round(((yeni - eski) / eski) * 100);
    if (!isFinite(f)) return '';
    const artis = f >= 0;
    return `<div class="kpi-alt">
      <span class="kpi-fark ${artis ? 'artis' : 'azalis'}"><span class="ok">${artis ? '▲' : '▼'}</span>%${Math.abs(f)}</span>
      <span>${kacis(ek)}</span></div>`;
  },

  ciz() {
    const kok = $('#g-panel');
    const b = bugunIso();
    const buAy = b.slice(0, 7);
    const oncekiAy = (() => {
      const d = new Date();
      d.setDate(1); d.setMonth(d.getMonth() - 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    })();

    const bugunEt   = Hesap.gununEtkinlikleri(b);
    const bugunRn   = Hesap.gununRandevulari(b);
    const yaklasan  = Hesap.yaklasanEtkinlikler(60).filter(e => e.tarih > b);
    const yaklasanRn= Hesap.yaklasanRandevular(14).filter(r => r.tarih > b).slice(0, 4);
    const geciken   = Veri.liste('taksitler', t => !t.odendi && t.tarih && t.tarih < b);
    const cakismalar= Hesap.cakismalar();
    const takilan   = Hesap.takilanIsler(30);
    const yeniTalep = Hesap.yeniTalepler();
    const ayOzet    = Hesap.ayOzeti(buAy);
    const oncekiOzet= Hesap.ayOzeti(oncekiAy);
    const genel     = Hesap.genel();
    const toplamKayit = Veri.liste('musteriler').length;

    /* ── Hiç kayıt yoksa ── */
    if (!toplamKayit && !Veri.liste('talepler').length) {
      kok.innerHTML = `<div class="sayfa">
        <div style="max-width:520px;margin:40px auto">
          ${Arayuz.bosDurum({
            ikon: 'kamera',
            bas: 'Düğün Takvimi’ne hoş geldiniz',
            alt: 'Müşterilerinizi, çekim takviminizi, kaporaları ve teslimat sürecini tek yerden yönetin. İlk müşterinizi ekleyerek başlayın.',
            btnMetin: 'İlk müşteriyi ekle', btnId: 'panelIlk'
          })}
          <div class="uc-sutun" style="margin-top:8px">
            ${[['users','Müşteri ekleyin','Gelin ve damat bilgileri, iletişim, kaynak takibi'],
               ['takvim','Çekim planlayın','Tarih, salon, hazırlık saatleri, ekip ataması'],
               ['kasa','Finansı takip edin','Kapora, taksit, tahsilat ve net kazanç']]
              .map(([ik, bas, alt]) => `<div class="kart">
                <span class="kpi-ikon vurgu" style="margin-bottom:10px">${ikon(ik,'ikon-s')}</span>
                <div class="kalin" style="font-size:14px">${bas}</div>
                <div class="mini sonuk" style="margin-top:4px;line-height:1.5">${alt}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
      const ilk = $('#panelIlk', kok);
      if (ilk) ilk.addEventListener('click', () => Musteri.formAc());
      return;
    }

    /* ── Uyarılar ── */
    let uyarilar = '';
    if (yeniTalep.length) {
      uyarilar += `<button class="uyari uyari-yesil" id="uTalep" style="width:100%">
        ${ikon('not','ikon-s')}<div><b>${yeniTalep.length} yeni randevu talebi</b> — web sitenizden geldi, incelemek için dokunun.</div></button>`;
    }
    if (geciken.length) {
      const t = geciken.reduce((s, x) => s + sayi(x.tutar), 0);
      uyarilar += `<button class="uyari uyari-kirmizi" id="uGeciken" style="width:100%">
        ${ikon('uyari','ikon-s')}<div><b>${geciken.length} ödeme gecikmiş</b> — toplam ${para(t)}.</div></button>`;
    }
    cakismalar.slice(0, 2).forEach(c => {
      const isimler = c.etkinlikler.map(e => Hesap.adKisa(Veri.al('musteriler', e.musteriId))).join(' + ');
      uyarilar += `<button class="uyari uyari-sari" data-cakisma="${c.tarih}" style="width:100%">
        ${ikon('uyari','ikon-s')}<div><b>Çakışma · ${tarihKisa(c.tarih)}</b> — ${kacis(isimler)}</div></button>`;
    });
    if (takilan.length) {
      uyarilar += `<button class="uyari uyari-mavi" id="uTakilan" style="width:100%">
        ${ikon('akis','ikon-s')}<div><b>${takilan.length} iş takılmış</b> — ${kacis(Hesap.adKisa(takilan[0].m))} ${takilan[0].gun} gündür “${kacis(asamaAd(takilan[0].m.asama))}” aşamasında.</div></button>`;
    }
    if (uyarilar) uyarilar = `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px">${uyarilar}</div>`;

    /* ── Sayfa ── */
    kok.innerHTML = `
      <div class="sayfa">
        <div style="margin:2px 0 20px">
          <h2 class="baslik-xl">${this.selam()} 👋</h2>
          <p class="sonuk" style="margin-top:5px;font-size:14.5px">
            ${tarihYaz(b)} · ${GUNLER[new Date().getDay()]} — bugün işlerinizde neler olduğuna bakalım.</p>
        </div>

        ${uyarilar}

        <div class="kpi-izgara">
          <button class="kpi kpi-tiklanir" data-git="takvim" style="text-align:left">
            <div class="kpi-ust"><span class="kpi-ikon vurgu">${ikon('kamera','ikon-s')}</span>
              <span class="kpi-etiket">Bugünkü Çekimler</span></div>
            <div class="kpi-deger rakam">${bugunEt.length}</div>
            <div class="kpi-alt"><span>${bugunRn.length ? bugunRn.length + ' randevu daha' : 'Ek randevu yok'}</span></div>
          </button>

          <button class="kpi kpi-tiklanir" data-git="isler" style="text-align:left">
            <div class="kpi-ust"><span class="kpi-ikon mavi">${ikon('is','ikon-s')}</span>
              <span class="kpi-etiket">Yaklaşan İşler</span></div>
            <div class="kpi-deger rakam">${yaklasan.length}</div>
            <div class="kpi-alt"><span>Önümüzdeki 60 gün</span></div>
          </button>

          <button class="kpi kpi-tiklanir" data-git="finans" style="text-align:left">
            <div class="kpi-ust"><span class="kpi-ikon yesil">${ikon('kasa','ikon-s')}</span>
              <span class="kpi-etiket">Bu Ay Ciro</span></div>
            <div class="kpi-deger orta rakam">${para(ayOzet.tahsilat)}</div>
            ${this.farkHtml(ayOzet.tahsilat, oncekiOzet.tahsilat)}
          </button>

          <button class="kpi kpi-tiklanir" data-finans="alacak" style="text-align:left">
            <div class="kpi-ust"><span class="kpi-ikon ${genel.alacak > 0 ? 'sari' : 'yesil'}">${ikon('saat','ikon-s')}</span>
              <span class="kpi-etiket">Bekleyen Ödeme</span></div>
            <div class="kpi-deger orta rakam ${genel.alacak > 0 ? 'r-sari' : 'r-yesil'}">${para(genel.alacak)}</div>
            <div class="kpi-alt"><span>${Hesap.alacaklar().length} müşteriden</span></div>
          </button>
        </div>

        <div class="iki-sutun" style="margin-top:20px">
          <div>
            ${this.bugunHtml(bugunEt, bugunRn)}
            ${this.yaklasanHtml(yaklasan.slice(0, 6))}
          </div>
          <div>
            ${Talepler.panelHtml()}
            ${this.randevuHtml(yaklasanRn)}
            ${this.hizliHtml()}
          </div>
        </div>
      </div>`;

    this.olaylar(kok);
  },

  /* ═══════════ BUGÜN ═══════════ */

  bugunHtml(etkinlikler, randevular) {
    const bas = `<div class="bolum"><div class="bolum-bas">Bugün</div>
      <button class="bolum-eylem" data-git="takvim">Takvimi aç</button></div>`;

    if (!etkinlikler.length && !randevular.length) {
      return bas + `<div class="kart kart-bos ortala" style="padding:30px 20px">
        <div class="kucuk sonuk" style="margin-bottom:4px">Bugün planlanmış çekim yok.</div>
        <div class="mini sonuk-2">Keyfini çıkarın.</div></div>`;
    }

    return bas + `<div style="display:flex;flex-direction:column;gap:10px">
      ${etkinlikler.map(e => this.bugunKart(e)).join('')}
      ${randevular.map(r => {
        const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
        return `<div class="kart" style="padding:13px 14px">
          <div style="display:flex;align-items:center;gap:12px">
            <div class="avatar avatar-s">${ikon('saat','ikon-s')}</div>
            <div style="flex:1;min-width:0">
              <div class="kalin" style="font-size:14px">${kacis(r.tip || 'Randevu')}</div>
              <div class="mini sonuk">${r.saat ? saatYaz(r.saat) + ' · ' : ''}${kacis(m ? Hesap.ad(m) : (r.yer || ''))}</div>
            </div>
            <button class="btn btn-xs btn-hayalet" data-randevu="${r.id}">Detay</button>
          </div></div>`;
      }).join('')}
    </div>`;
  },

  bugunKart(e) {
    const m = Veri.al('musteriler', e.musteriId);
    const tip = etkinlikTipi(e.tip);
    const kalan = m ? Hesap.kalan(m.id) : 0;
    const toplam = m ? Hesap.paketToplam(m) : 0;
    const tel = m ? (m.gelinTel || m.damatTel) : '';
    const paket = m && m.paket && m.paket.ad ? m.paket.ad : '';

    return `<div class="kart" style="padding:0;overflow:hidden">
      <div style="display:flex;gap:12px;padding:15px 15px 13px;border-left:3px solid ${tip.renk}">
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px">
            ${e.saat ? `<span class="rakam kalin" style="font-size:19px;letter-spacing:-.02em">${kacis(saatYaz(e.saat))}</span>` : ''}
            <span class="rozet" style="background:${tip.soft};color:${tip.renk}">${kacis(tip.ad)}</span>
            ${toplam > 0 ? (kalan > 0.5
              ? `<span class="rozet rozet-kirmizi">${para(kalan)} kalan</span>`
              : `<span class="rozet rozet-yesil">${ikon('tik','ikon-s')} Ödendi</span>`) : ''}
          </div>
          <div class="baslik-m" style="margin-bottom:3px">${kacis(m ? Hesap.ad(m) : 'Silinmiş müşteri')}</div>
          <div class="kucuk sonuk" style="display:flex;flex-wrap:wrap;gap:4px 12px">
            ${e.salonAd ? `<span>${ikon('konum','ikon-s')} ${kacis(e.salonAd)}</span>` : ''}
            ${paket ? `<span>${ikon('kasa','ikon-s')} ${kacis(paket)}</span>` : ''}
          </div>
        </div>
      </div>
      <div style="display:flex;gap:1px;background:var(--cizgi);border-top:1px solid var(--cizgi)">
        ${tel ? `<button class="btn btn-hayalet" style="flex:1;border:0;border-radius:0;height:44px;box-shadow:none" data-ara="${kacis(tel)}">${ikon('tel','ikon-s')} Ara</button>` : ''}
        ${tel ? `<button class="btn btn-hayalet" style="flex:1;border:0;border-radius:0;height:44px;box-shadow:none" data-wa="${m.id}">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
        ${(e.salonAdres || e.salonAd) ? `<button class="btn btn-hayalet" style="flex:1;border:0;border-radius:0;height:44px;box-shadow:none" data-harita="${kacis(e.salonAdres || e.salonAd)}">${ikon('konum','ikon-s')} Konum</button>` : ''}
        <button class="btn btn-hayalet" style="flex:1;border:0;border-radius:0;height:44px;box-shadow:none" data-etkinlik="${e.id}">${ikon('ileri','ikon-s')} Detay</button>
      </div>
    </div>`;
  },

  /* ═══════════ YAKLAŞAN ÇEKİMLER ═══════════ */

  yaklasanHtml(liste) {
    const bas = `<div class="bolum"><div class="bolum-bas">Yaklaşan Çekimler</div>
      <button class="bolum-eylem" data-git="isler">Tümü</button></div>`;

    if (!liste.length) {
      return bas + `<div class="kart kart-bos ortala" style="padding:28px 20px">
        <div class="kucuk sonuk">Yaklaşan çekim bulunmuyor.</div>
        <button class="btn btn-hayalet btn-s" id="ykEkle" style="margin-top:14px">
          ${ikon('arti','ikon-s')} Çekim ekle</button></div>`;
    }

    return bas + `<div class="liste">${liste.map(e => {
      const m = Veri.al('musteriler', e.musteriId);
      const tip = etkinlikTipi(e.tip);
      const d = tarihCoz(e.tarih);
      const f = gunFarki(e.tarih);
      return `<button class="satir" data-etkinlik="${e.id}">
        <div class="tarih-blok">
          <div class="gun">${d ? d.getDate() : '–'}</div>
          <div class="ay">${d ? AYLAR_KISA[d.getMonth()] : ''}</div>
        </div>
        <div class="satir-ic">
          <div class="satir-bas" style="text-transform:uppercase;letter-spacing:.01em;font-size:14px">${kacis(m ? Hesap.adKisa(m) : '—')}</div>
          <div class="satir-alt">
            <span class="nokta" style="background:${tip.renk}"></span>${kacis(tip.ad)}
            ${e.salonAd ? ' · ' + kacis(kirp(e.salonAd, 20)) : ''}
          </div>
        </div>
        <div class="satir-sag">
          <div class="kucuk kalin rakam">${f} gün</div>
          <div class="mini sonuk-2">kaldı</div>
        </div>
      </button>`;
    }).join('')}</div>`;
  },

  /* ═══════════ RANDEVULAR ═══════════ */

  randevuHtml(liste) {
    if (!liste.length) return '';
    return `<div class="bolum"><div class="bolum-bas">Yaklaşan Randevular</div></div>
      <div class="liste">${liste.map(r => {
        const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
        return `<button class="satir" data-randevu="${r.id}" style="min-height:52px">
          ${ikon('saat')}
          <div class="satir-ic">
            <div class="satir-bas" style="font-size:13.5px">${kacis(r.tip)}${m ? ' — ' + kacis(Hesap.adKisa(m)) : ''}</div>
            <div class="satir-alt">${tarihKisa(r.tarih)}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''} · ${gunMetni(r.tarih)}</div>
          </div>
          ${ikon('ileri','ikon-s satir-ok')}
        </button>`;
      }).join('')}</div>`;
  },

  /* ═══════════ HIZLI İŞLEM ═══════════ */

  hizliHtml() {
    const eylemler = [
      ['hMusteri', 'users',  'Yeni Müşteri'],
      ['hCekim',   'kamera', 'Yeni İş'],
      ['hOdeme',   'kasa',   'Ödeme Al'],
      ['hMusait',  'takvim', 'Tarih Müsait mi?']
    ];
    return `<div class="bolum"><div class="bolum-bas">Hızlı İşlem</div></div>
      <div class="liste">
        ${eylemler.map(([id, ik, ad]) => `
          <button class="satir" id="${id}" style="min-height:50px">
            <span class="kpi-ikon vurgu">${ikon(ik,'ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">${ad}</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>`).join('')}
      </div>`;
  },

  /* ═══════════ OLAYLAR ═══════════ */

  olaylar(kok) {
    const bagla = (s, fn) => { const e = $(s, kok); if (e) e.addEventListener('click', fn); };

    bagla('#hMusteri', () => Musteri.formAc());
    bagla('#hCekim',   () => Etkinlik.formAc());
    bagla('#hOdeme',   () => Finans.odemeFormu());
    bagla('#hMusait',  () => { Uygulama.git('takvim'); setTimeout(() => Takvim.musaitlikKontrol(), 260); });
    bagla('#ykEkle',   () => Etkinlik.formAc());

    bagla('#uTalep',      () => Talepler.listeAc('yeni'));
    bagla('#tumTalepler', () => Talepler.listeAc('yeni'));
    bagla('#dahaTalep',   () => Talepler.listeAc('yeni'));
    bagla('#uGeciken', () => { Finans.sekme = 'alacak'; Uygulama.git('finans'); });
    bagla('#uTakilan', () => { Isler.filtre = 'uretim'; Uygulama.git('isler'); });

    $$('[data-git]', kok).forEach(b => b.addEventListener('click', () => Uygulama.git(b.dataset.git)));
    $$('[data-finans]', kok).forEach(b => b.addEventListener('click', () => {
      Finans.sekme = b.dataset.finans; Uygulama.git('finans');
    }));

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
    $$('[data-talep]', kok).forEach(b =>
      b.addEventListener('click', () => Talepler.detayAc(b.dataset.talep)));

    $$('[data-ara]', kok).forEach(b => b.addEventListener('click', () => ac.tel(b.dataset.ara)));
    $$('[data-harita]', kok).forEach(b => b.addEventListener('click', () => ac.harita(b.dataset.harita)));
    $$('[data-wa]', kok).forEach(b => b.addEventListener('click', () => {
      const m = Veri.al('musteriler', b.dataset.wa);
      if (m) Musteri.mesajSec(m);
    }));
  }
};
