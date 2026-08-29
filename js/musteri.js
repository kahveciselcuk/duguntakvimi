/* ═══════════════════════════════════════════════════════════
   KARE · musteri.js — Müşteri listesi, detay, form, paket
   ═══════════════════════════════════════════════════════════ */

const Musteri = {
  arama: '',
  filtre: 'hepsi',
  aktifId: null,

  FILTRELER: [
    { id: 'hepsi',    ad: 'Tümü' },
    { id: 'borclu',   ad: 'Borçlu' },
    { id: 'yaklasan', ad: 'Yaklaşan çekim' },
    { id: 'surecte',  ad: 'Teslim bekleyen' },
    { id: 'teslim',   ad: 'Teslim edildi' },
    { id: 'arsiv',    ad: 'Arşiv' }
  ],

  /* ═══════════ LİSTE ═══════════ */

  suzulmus() {
    const a = normal(this.arama);
    const b = bugunIso();
    const son = isoTarih(new Date(Date.now() + 60 * 86400000));
    const sonAsama = ASAMALAR.at(-1).id;

    let l = Veri.liste('musteriler');

    // Filtre
    l = l.filter(m => {
      switch (this.filtre) {
        case 'arsiv':    return !!m.arsiv;
        case 'borclu':   return !m.arsiv && Hesap.kalan(m.id) > 0.5;
        case 'teslim':   return !m.arsiv && m.asama === sonAsama;
        case 'surecte':  return !m.arsiv && m.asama !== sonAsama;
        case 'yaklasan': return !m.arsiv && Hesap.etkinlikler(m.id).some(e => e.tarih >= b && e.tarih <= son);
        default:         return !m.arsiv;
      }
    });

    // Arama: isim, telefon, e-posta, salon adı
    if (a) {
      l = l.filter(m => {
        const salonlar = Hesap.etkinlikler(m.id).map(e => e.salonAd).join(' ');
        const havuz = normal([
          m.gelinAd, m.gelinSoyad, m.damatAd, m.damatSoyad,
          m.email, m.instagram, m.not, salonlar,
          telTemiz(m.gelinTel), telTemiz(m.damatTel)
        ].filter(Boolean).join(' '));
        if (havuz.includes(a)) return true;
        // Rakam içeren aramalarda telefon numarasıyla da eşleştir
        const rakamlar = telTemiz(a);
        return rakamlar.length >= 3 && havuz.includes(rakamlar);
      });
    }

    // Sıralama: en yakın çekim önce, çekimi olmayan en sona
    return l.sort((x, y) => {
      const ex = Hesap.yakinEtkinlik(x.id), ey = Hesap.yakinEtkinlik(y.id);
      const tx = ex && ex.tarih >= b ? ex.tarih : '9999';
      const ty = ey && ey.tarih >= b ? ey.tarih : '9999';
      if (tx !== ty) return tx.localeCompare(ty);
      return trSirala(Hesap.ad(x), Hesap.ad(y));
    });
  },

  filtreSayisi(fid) {
    const eski = this.filtre, eskiArama = this.arama;
    this.filtre = fid; this.arama = '';
    const n = this.suzulmus().length;
    this.filtre = eski; this.arama = eskiArama;
    return n;
  },

  satirHtml(m) {
    const et = Hesap.yakinEtkinlik(m.id);
    const kalan = Hesap.kalan(m.id);
    const toplam = Hesap.paketToplam(m);

    let altSol = '';
    if (et) {
      const t = etkinlikTipi(et.tip);
      const gecmis = et.tarih < bugunIso();
      altSol = `<span class="nokta" style="background:${t.renk}"></span>
                <span>${kacis(t.ad)} · ${tarihKisa(et.tarih)}</span>
                ${!gecmis ? `<span class="sonuk-2">· ${gunMetni(et.tarih)}</span>` : ''}`;
    } else {
      altSol = `<span class="sonuk-2">Çekim tarihi girilmemiş</span>`;
    }

    let sag = '';
    if (toplam > 0) {
      sag = kalan > 0.5
        ? `<div class="kucuk kalin r-kirmizi rakam">${para(kalan)}</div><div class="mini sonuk-2">kalan</div>`
        : `<div class="rozet rozet-yesil">${ikon('tik','ikon-s')} Tahsil</div>`;
    }

    return `<button class="satir" data-id="${m.id}">
      <div class="avatar">${kacis(Hesap.harfler(m))}</div>
      <div class="satir-ic">
        <div class="satir-bas">${kacis(Hesap.ad(m))}</div>
        <div class="satir-alt">${altSol}</div>
      </div>
      <div class="satir-sag">${sag}</div>
      ${ikon('ileri','ikon-s satir-ok')}
    </button>`;
  },

  listeCiz() {
    const kok = $('#g-musteriler');
    const liste = this.suzulmus();
    const toplamKayit = Veri.liste('musteriler').length;

    const cipler = this.FILTRELER.map(f => {
      const n = this.filtreSayisi(f.id);
      if (f.id === 'arsiv' && n === 0) return '';
      return `<button class="cip ${this.filtre === f.id ? 'aktif' : ''}" data-f="${f.id}">
                ${kacis(f.ad)}${n ? ` <span class="cip-sayi">${n}</span>` : ''}</button>`;
    }).join('');

    kok.innerHTML = `
      <div class="sayfa">
        <div class="arama-sarma">
          ${ikon('ara','ikon-ara')}
          <input class="arama" id="musteriArama" type="search" placeholder="İsim, telefon, salon ara…"
                 value="${kacis(this.arama)}" autocomplete="off" enterkeyhint="search">
          ${this.arama ? `<button class="arama-temizle" id="aramaTemizle">${ikon('kapat','ikon-s')}</button>` : ''}
        </div>
      </div>
      <div class="cip-satir" style="padding-left:16px;padding-right:16px">${cipler}</div>
      <div class="sayfa" style="padding-top:0">
        ${liste.length
          ? `<div class="liste">${liste.map(m => this.satirHtml(m)).join('')}</div>
             <div class="ortala mini sonuk-2" style="margin-top:14px">${liste.length} kayıt</div>`
          : Arayuz.bosDurum({
              ikon: toplamKayit ? 'ara' : 'users',
              bas: toplamKayit ? 'Sonuç bulunamadı' : 'Henüz müşteri yok',
              alt: toplamKayit ? 'Farklı bir arama veya filtre deneyin.'
                               : 'İlk müşterini ekleyerek başla — çekim tarihi, paket ve kaporayı tek yerde tut.',
              btnMetin: toplamKayit ? '' : 'Müşteri ekle',
              btnId: 'bosEkle'
            })}
      </div>
      <button class="fab" id="musteriFab" aria-label="Müşteri ekle">${ikon('arti')}</button>`;

    // Olaylar
    const ar = $('#musteriArama', kok);
    ar.addEventListener('input', geciktir(e => {
      this.arama = e.target.value;
      const kaydir = window.scrollY;
      this.listeCiz();
      const yeni = $('#musteriArama');
      yeni.focus();
      yeni.setSelectionRange(yeni.value.length, yeni.value.length);
      window.scrollTo(0, kaydir);
    }, 250));

    const tm = $('#aramaTemizle', kok);
    if (tm) tm.addEventListener('click', () => { this.arama = ''; this.listeCiz(); });

    $$('.cip', kok).forEach(b => b.addEventListener('click', () => {
      this.filtre = b.dataset.f; titret(); this.listeCiz();
    }));

    $$('.satir[data-id]', kok).forEach(b => b.addEventListener('click', () => {
      Uygulama.git('detay', { id: b.dataset.id });
    }));

    $('#musteriFab', kok).addEventListener('click', () => this.formAc());
    const be = $('#bosEkle', kok);
    if (be) be.addEventListener('click', () => this.formAc());
  },

  /* ═══════════ MÜŞTERİ FORMU ═══════════ */

  formAc(m = null) {
    const yeni = !m;
    const c = Arayuz.form({
      baslik: yeni ? 'Yeni Müşteri' : 'Müşteriyi Düzenle',
      kaydetMetin: yeni ? 'Ekle' : 'Kaydet',
      degerler: m || { asama: 'teklif' },
      alanlar: [
        { ad: '_b1', tip: 'baslik', etiket: 'Gelin' },
        { ad: 'gelinAd',    etiket: 'Adı',     tip: 'metin', yarim: true, zorunlu: !m, placeholder: 'Ayşe' },
        { ad: 'gelinSoyad', etiket: 'Soyadı',  tip: 'metin', yarim: true, placeholder: 'Yılmaz' },
        { ad: 'gelinTel',   etiket: 'Telefon', tip: 'tel',   yarim: true, placeholder: '0532 000 00 00' },
        { ad: 'gelinDogum', etiket: 'Doğum tarihi', tip: 'tarih', yarim: true },

        { ad: '_b2', tip: 'baslik', etiket: 'Damat' },
        { ad: 'damatAd',    etiket: 'Adı',     tip: 'metin', yarim: true, placeholder: 'Mehmet' },
        { ad: 'damatSoyad', etiket: 'Soyadı',  tip: 'metin', yarim: true, placeholder: 'Yılmaz' },
        { ad: 'damatTel',   etiket: 'Telefon', tip: 'tel',   yarim: true, placeholder: '0533 000 00 00' },
        { ad: 'damatDogum', etiket: 'Doğum tarihi', tip: 'tarih', yarim: true },

        { ad: '_b3', tip: 'baslik', etiket: 'İletişim' },
        { ad: 'email',      etiket: 'E-posta',   tip: 'eposta', placeholder: 'ornek@mail.com' },
        { ad: 'instagram',  etiket: 'Instagram', tip: 'metin',  placeholder: '@kullaniciadi' },
        { ad: 'gelinAdres', etiket: 'Gelin evi adresi', tip: 'alan', placeholder: 'Gelin alma için' },
        { ad: 'damatAdres', etiket: 'Damat evi adresi', tip: 'alan' },

        { ad: '_b4', tip: 'baslik', etiket: 'Kaynak & not' },
        { ad: 'kaynak',   etiket: 'Nereden buldu?', tip: 'secim', secenekler: KAYNAKLAR, yarim: true },
        { ad: 'referans', etiket: 'Referans veren', tip: 'metin', yarim: true, placeholder: 'Kim tavsiye etti?' },
        { ad: 'not',      etiket: 'Notlar', tip: 'alan', placeholder: 'Tercihler, özel istekler, hatırlanması gerekenler…' }
      ],
      sil: m ? () => {} : null,
      silMetin: 'Müşteriyi sil',
      onKaydet: (v) => {
        const kayit = { ...(m || {}), ...v };
        delete kayit._b1; delete kayit._b2; delete kayit._b3; delete kayit._b4;

        if (!kayit.gelinAd && !kayit.damatAd) {
          Arayuz.bildir('En az bir isim gir', 'hata');
          return false;
        }
        if (!kayit.asama) {
          kayit.asama = 'teklif';
          kayit.asamaTarih = { teklif: bugunIso() };
        }
        const id = Veri.yaz('musteriler', kayit);
        Arayuz.bildir(yeni ? 'Müşteri eklendi' : 'Kaydedildi', 'basari');
        if (yeni) setTimeout(() => Uygulama.git('detay', { id }), 260);
        else this.detayCiz(id);
      }
    });

    // Silme düğmesi
    const silBtn = $('#formSil', c.kutu);
    if (silBtn && m) {
      silBtn.addEventListener('click', async () => {
        const onay = await Arayuz.onay({
          baslik: 'Müşteriyi sil',
          metin: `${Hesap.ad(m)} ve bu müşteriye ait tüm çekim, ödeme ve randevu kayıtları kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
          onayMetin: 'Kalıcı olarak sil',
          tehlike: true
        });
        if (!onay) return;
        Veri.musteriSil(m.id);
        Arayuz.ustCekmeceyiKapat();
        Arayuz.ustCekmeceyiKapat();
        Arayuz.bildir('Müşteri silindi');
        Uygulama.git('musteriler');
      });
    }
  },

  /* ═══════════ DETAY ═══════════ */

  detayCiz(id) {
    const m = Veri.al('musteriler', id);
    const kok = $('#g-detay');
    if (!m) {
      kok.innerHTML = Arayuz.bosDurum({ bas: 'Kayıt bulunamadı', alt: 'Bu müşteri silinmiş olabilir.' });
      return;
    }
    this.aktifId = id;

    const toplam  = Hesap.paketToplam(m);
    const odenen  = Hesap.odenen(id);
    const kalan   = toplam - odenen;
    const gider   = Hesap.gider(id);
    const etkinlikler = Hesap.etkinlikler(id);
    const odemeler = Hesap.odemeler(id).sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));
    const taksitler = Hesap.taksitler(id).sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
    const randevular = Hesap.randevular(id).filter(r => r.tarih >= bugunIso());
    const geciken = Hesap.gecikenTaksitler(id);
    const ilerleme = Hesap.ilerleme(m);
    const sonAsama = m.asama === ASAMALAR.at(-1).id;

    /* --- Hızlı iletişim --- */
    const tel = m.gelinTel || m.damatTel;
    const hizli = `
      <div class="btn-satir" style="margin:16px 0 4px">
        ${tel ? `<button class="btn btn-hayalet btn-s" id="dAra">${ikon('tel','ikon-s')} Ara</button>` : ''}
        ${tel ? `<button class="btn btn-hayalet btn-s" id="dWa">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
        ${m.email ? `<button class="btn btn-hayalet btn-s" id="dMail">${ikon('mail','ikon-s')} E-posta</button>` : ''}
      </div>`;

    /* --- Uyarılar --- */
    let uyarilar = '';
    if (geciken.length) {
      const t = geciken.reduce((s, x) => s + sayi(x.tutar), 0);
      uyarilar += `<div class="uyari uyari-kirmizi" style="margin-top:14px">${ikon('uyari','ikon-s')}
        <div><b>${geciken.length} taksit gecikmiş</b> — toplam ${para(t)}. Vade: ${tarihKisa(geciken[0].tarih)}</div></div>`;
    }
    const yakin = etkinlikler.find(e => e.tarih >= bugunIso());
    if (yakin) {
      const f = gunFarki(yakin.tarih);
      if (f <= 7) {
        uyarilar += `<div class="uyari uyari-sari" style="margin-top:${uyarilar ? '8' : '14'}px">${ikon('saat','ikon-s')}
          <div><b>${etkinlikTipi(yakin.tip).ad} ${gunMetni(yakin.tarih).toLocaleLowerCase('tr')}</b>${yakin.salonAd ? ` — ${kacis(yakin.salonAd)}` : ''}</div></div>`;
      }
    }

    /* --- Finans kutucukları --- */
    const finans = `
      <div class="stat-izgara" style="margin-top:16px">
        ${Arayuz.stat('Sözleşme', para(toplam))}
        ${Arayuz.stat('Tahsil edilen', `<span class="r-yesil">${para(odenen)}</span>`)}
        ${Arayuz.stat('Kalan', kalan > 0.5 ? `<span class="r-kirmizi">${para(kalan)}</span>` : `<span class="r-yesil">0 ₺</span>`)}
        ${Arayuz.stat('Gider', para(gider), gider ? `Net ${para(toplam - gider)}` : '')}
      </div>`;

    /* --- Paket --- */
    const kalemler = (m.paket && m.paket.kalemler) || [];
    const paketHtml = kalemler.length ? `
      <div class="kart">
        ${m.paket.ad ? `<div class="kalin" style="margin-bottom:8px">${kacis(m.paket.ad)}</div>` : ''}
        ${kalemler.map(k => `
          <div class="kalem-satir">
            <span class="kalem-ad">${kacis(k.ad)}</span>
            ${sayi(k.adet) > 1 ? `<span class="kalem-adet">×${sayi(k.adet)}</span>` : ''}
            <span class="kalem-tutar">${para(sayi(k.adet || 1) * sayi(k.fiyat))}</span>
          </div>`).join('')}
        ${sayi(m.paket.indirim) ? `<div class="toplam-satir"><span class="sonuk">İndirim</span><span class="deger r-kirmizi">−${para(m.paket.indirim)}</span></div>` : ''}
        <div class="toplam-satir ana"><span>Toplam</span><span class="deger">${para(toplam)}</span></div>
      </div>` : `
      <div class="kart ortala" style="padding:22px 14px">
        <div class="kucuk sonuk" style="margin-bottom:12px">Henüz paket tanımlanmadı</div>
        <button class="btn btn-hayalet btn-s" id="paketEkle">${ikon('arti','ikon-s')} Paket oluştur</button>
      </div>`;

    /* --- Etkinlikler --- */
    const etkinlikHtml = etkinlikler.length ? `<div class="liste">${etkinlikler.map(e => {
      const t = etkinlikTipi(e.tip);
      const gecmis = e.tarih < bugunIso();
      const d = tarihCoz(e.tarih);
      return `<button class="satir" data-etkinlik="${e.id}">
        <div class="tarih-blok ${e.tarih === bugunIso() ? 'bugun' : ''}" style="${gecmis ? 'opacity:.55' : ''}">
          <div class="gun">${d ? d.getDate() : '–'}</div>
          <div class="ay">${d ? AYLAR_KISA[d.getMonth()] : ''}</div>
        </div>
        <div class="satir-ic">
          <div class="satir-bas"><span class="nokta" style="background:${t.renk};margin-right:6px"></span>${kacis(t.ad)}</div>
          <div class="satir-alt">${e.saat ? kacis(saatYaz(e.saat)) + ' · ' : ''}${kacis(e.salonAd || 'Mekan girilmedi')}</div>
        </div>
        ${ikon('ileri','ikon-s satir-ok')}
      </button>`;
    }).join('')}</div>` : `
      <div class="kart ortala" style="padding:22px 14px">
        <div class="kucuk sonuk" style="margin-bottom:12px">Çekim tarihi eklenmemiş</div>
        <button class="btn btn-hayalet btn-s" id="etkinlikEkle2">${ikon('arti','ikon-s')} Çekim ekle</button>
      </div>`;

    /* --- Ödemeler --- */
    const odemeHtml = (odemeler.length || taksitler.length) ? `
      <div class="liste">
        ${odemeler.map(o => `
          <div class="satir">
            <div class="avatar" style="background:var(--yesil-soft);color:var(--yesil)">${ikon('tik','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(o.tur === 'kapora' ? 'Kapora' : (o.aciklama || 'Ödeme'))}</div>
              <div class="satir-alt">${tarihKisa(o.tarih)}${o.yontem ? ' · ' + kacis(o.yontem) : ''}</div>
            </div>
            <div class="satir-sag"><div class="kucuk kalin r-yesil rakam">+${para(o.tutar)}</div></div>
            <button class="bilgi-eylem" data-odemeSil="${o.id}" aria-label="Sil" style="background:transparent;color:var(--metin-3)">${ikon('cop','ikon-s')}</button>
          </div>`).join('')}
        ${taksitler.filter(t => !t.odendi).map(t => {
          const gec = t.tarih < bugunIso();
          return `<button class="satir" data-taksit="${t.id}">
            <div class="avatar" style="background:${gec ? 'var(--kirmizi-soft)' : 'var(--yuzey-2)'};color:${gec ? 'var(--kirmizi)' : 'var(--metin-3)'}">${ikon('saat','ikon-s')}</div>
            <div class="satir-ic">
              <div class="satir-bas">${kacis(t.aciklama || 'Planlanan taksit')}</div>
              <div class="satir-alt ${gec ? 'r-kirmizi' : ''}">Vade ${tarihKisa(t.tarih)} · ${gunMetni(t.tarih)}</div>
            </div>
            <div class="satir-sag"><div class="kucuk kalin sonuk rakam">${para(t.tutar)}</div><div class="mini sonuk-2">bekliyor</div></div>
          </button>`;
        }).join('')}
      </div>` : `<div class="kart ortala kucuk sonuk" style="padding:20px 14px">Henüz ödeme kaydı yok</div>`;

    /* --- İş akışı --- */
    const akisHtml = `<div class="kart">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
        <span class="kucuk kalin">${kacis(asamaAd(m.asama))}</span>
        <span class="mini sonuk-2">${Math.round(ilerleme * 100)}%</span>
      </div>
      <div class="ilerleme" style="margin-bottom:16px">
        <div class="ilerleme-dolu ${sonAsama ? 'tamam' : ''}" style="width:${ilerleme * 100}%"></div>
      </div>
      <div class="akis">
        ${ASAMALAR.map((a, i) => {
          const simdiki = asamaIndex(m.asama);
          const sinif = i < simdiki ? 'tamam' : i === simdiki ? 'simdi' : '';
          const t = (m.asamaTarih || {})[a.id];
          return `<button class="akis-adim ${sinif}" data-asama="${a.id}">
            <span class="akis-ad">${kacis(a.ad)}</span>
            <span class="akis-tarih">${t ? tarihKisa(t) : ''}</span>
          </button>`;
        }).join('')}
      </div>
    </div>`;

    /* --- Bilgiler --- */
    const bilgiSatir = (ik, et, dg, eylem) => dg ? `
      <div class="bilgi-satir">
        ${ikon(ik)}
        <div class="bilgi-ic"><div class="bilgi-et">${kacis(et)}</div><div class="bilgi-dg">${kacis(dg)}</div></div>
        ${eylem || ''}
      </div>` : '';

    const bilgilerHtml = `<div class="liste">
      ${bilgiSatir('tel', 'Gelin telefonu', telYaz(m.gelinTel),
        m.gelinTel ? `<button class="bilgi-eylem" data-ara="${kacis(m.gelinTel)}">${ikon('tel','ikon-s')}</button>` : '')}
      ${bilgiSatir('tel', 'Damat telefonu', telYaz(m.damatTel),
        m.damatTel ? `<button class="bilgi-eylem" data-ara="${kacis(m.damatTel)}">${ikon('tel','ikon-s')}</button>` : '')}
      ${bilgiSatir('mail', 'E-posta', m.email,
        m.email ? `<button class="bilgi-eylem" data-mail="${kacis(m.email)}">${ikon('mail','ikon-s')}</button>` : '')}
      ${bilgiSatir('users', 'Instagram', m.instagram,
        m.instagram ? `<button class="bilgi-eylem" data-insta="${kacis(String(m.instagram).replace('@',''))}">${ikon('ileri','ikon-s')}</button>` : '')}
      ${bilgiSatir('konum', 'Gelin evi', m.gelinAdres,
        m.gelinAdres ? `<button class="bilgi-eylem" data-harita="${kacis(m.gelinAdres)}">${ikon('konum','ikon-s')}</button>` : '')}
      ${bilgiSatir('konum', 'Damat evi', m.damatAdres,
        m.damatAdres ? `<button class="bilgi-eylem" data-harita="${kacis(m.damatAdres)}">${ikon('konum','ikon-s')}</button>` : '')}
      ${bilgiSatir('akis', 'Nereden buldu', m.kaynak)}
      ${bilgiSatir('users', 'Referans', m.referans)}
    </div>`;

    /* --- Randevular --- */
    const randevuHtml = randevular.length ? `<div class="liste">${randevular.map(r => `
      <button class="satir" data-randevu="${r.id}">
        ${ikon('saat')}
        <div class="satir-ic">
          <div class="satir-bas">${kacis(r.tip || 'Randevu')}</div>
          <div class="satir-alt">${tarihKisa(r.tarih)}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''} · ${gunMetni(r.tarih)}</div>
        </div>
        ${ikon('ileri','ikon-s satir-ok')}
      </button>`).join('')}</div>` : '';

    /* --- Sayfa --- */
    kok.innerHTML = `
      <div class="sayfa">
        <div style="display:flex;gap:14px;align-items:center;margin-top:4px">
          <div class="avatar avatar-l">${kacis(Hesap.harfler(m))}</div>
          <div style="min-width:0;flex:1">
            <h2 class="baslik-l serif" style="word-break:break-word">${kacis(Hesap.ad(m))}</h2>
            <div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap">
              <span class="rozet ${sonAsama ? 'rozet-yesil' : 'rozet-vurgu'}">${kacis(asamaAd(m.asama))}</span>
              ${m.arsiv ? '<span class="rozet">Arşiv</span>' : ''}
            </div>
          </div>
        </div>
        ${hizli}
        ${uyarilar}
        ${finans}

        ${Arayuz.bolum('Çekimler & Organizasyon', '<button class="bolum-eylem" id="etkinlikEkle">+ Ekle</button>')}
        ${etkinlikHtml}

        ${Arayuz.bolum('Paket & Sözleşme', kalemler.length ? '<button class="bolum-eylem" id="paketDuzenle">Düzenle</button>' : '')}
        ${paketHtml}

        ${Arayuz.bolum('Ödemeler', '<button class="bolum-eylem" id="odemeEkle">+ Ödeme</button>')}
        ${odemeHtml}
        <div class="btn-satir" style="margin-top:10px">
          <button class="btn btn-hayalet btn-s" id="taksitEkle">${ikon('saat','ikon-s')} Taksit planla</button>
          <button class="btn btn-hayalet btn-s" id="giderEkle">${ikon('kasa','ikon-s')} Gider ekle</button>
        </div>

        ${Arayuz.bolum('İş Akışı')}
        ${akisHtml}

        ${randevular.length ? Arayuz.bolum('Randevular', '<button class="bolum-eylem" id="randevuEkle">+ Ekle</button>') + randevuHtml
                            : Arayuz.bolum('Randevular', '<button class="bolum-eylem" id="randevuEkle">+ Ekle</button>') +
                              '<div class="kart ortala kucuk sonuk" style="padding:18px">Yaklaşan randevu yok</div>'}

        ${Arayuz.bolum('Bilgiler')}
        ${bilgilerHtml}

        ${m.not ? Arayuz.bolum('Notlar') + `<div class="kart kucuk" style="white-space:pre-wrap;line-height:1.6">${kacis(m.not)}</div>` : ''}

        <div style="height:20px"></div>
        <button class="btn btn-hayalet btn-tam" id="musteriDuzenle">${ikon('kalem','ikon-s')} Müşteri bilgilerini düzenle</button>
      </div>`;

    this.detayOlaylari(m);
  },

  detayOlaylari(m) {
    const kok = $('#g-detay');
    const id = m.id;
    const tel = m.gelinTel || m.damatTel;

    const bagla = (sec, fn) => { const e = $(sec, kok); if (e) e.addEventListener('click', fn); };

    bagla('#dAra',  () => ac.tel(tel));
    bagla('#dWa',   () => this.mesajSec(m));
    bagla('#dMail', () => ac.mail(m.email, 'Fotoğraf çekimi hakkında'));

    bagla('#musteriDuzenle', () => this.formAc(m));
    bagla('#paketEkle',     () => this.paketDuzenle(m));
    bagla('#paketDuzenle',  () => this.paketDuzenle(m));
    bagla('#etkinlikEkle',  () => Etkinlik.formAc(null, id));
    bagla('#etkinlikEkle2', () => Etkinlik.formAc(null, id));
    bagla('#odemeEkle',     () => Finans.odemeFormu(null, id));
    bagla('#taksitEkle',    () => Finans.taksitFormu(null, id));
    bagla('#giderEkle',     () => Finans.giderFormu(null, id));
    bagla('#randevuEkle',   () => Takvim.randevuFormu(null, { musteriId: id }));

    $$('[data-etkinlik]', kok).forEach(b => b.addEventListener('click', () =>
      Etkinlik.detayAc(b.dataset.etkinlik)));

    $$('[data-randevu]', kok).forEach(b => b.addEventListener('click', () =>
      Takvim.randevuFormu(Veri.al('randevular', b.dataset.randevu))));

    $$('[data-taksit]', kok).forEach(b => b.addEventListener('click', () =>
      Finans.taksitFormu(Veri.al('taksitler', b.dataset.taksit))));

    $$('[data-odemeSil]', kok).forEach(b => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const o = Veri.al('odemeler', b.dataset.odemesil || b.getAttribute('data-odemeSil'));
      if (!o) return;
      const onay = await Arayuz.onay({
        baslik: 'Ödemeyi sil',
        metin: `${para(o.tutar)} tutarındaki ${tarihKisa(o.tarih)} tarihli ödeme kaydı silinsin mi?`,
        onayMetin: 'Sil', tehlike: true
      });
      if (onay) { Veri.sil('odemeler', o.id); Arayuz.bildir('Ödeme silindi'); this.detayCiz(id); }
    }));

    $$('[data-ara]', kok).forEach(b => b.addEventListener('click', () => ac.tel(b.dataset.ara)));
    $$('[data-mail]', kok).forEach(b => b.addEventListener('click', () => ac.mail(b.dataset.mail)));
    $$('[data-harita]', kok).forEach(b => b.addEventListener('click', () => ac.harita(b.dataset.harita)));
    $$('[data-insta]', kok).forEach(b => b.addEventListener('click', () =>
      window.open(`https://instagram.com/${b.dataset.insta}`, '_blank')));

    // İş akışı adımına dokunma
    $$('[data-asama]', kok).forEach(b => b.addEventListener('click', () => {
      const yeniAsama = b.dataset.asama;
      const guncel = { ...m };
      guncel.asama = yeniAsama;
      guncel.asamaTarih = { ...(m.asamaTarih || {}) };
      if (!guncel.asamaTarih[yeniAsama]) guncel.asamaTarih[yeniAsama] = bugunIso();
      Veri.yaz('musteriler', guncel);
      titret(14);
      Arayuz.bildir(asamaAd(yeniAsama), 'basari', 1500);
      this.detayCiz(id);
    }));
  },

  /* ═══════════ PAKET / SÖZLEŞME DÜZENLEYİCİ ═══════════ */

  paketDuzenle(m) {
    const paket = m.paket || { ad: '', kalemler: [], indirim: 0 };
    let kalemler = (paket.kalemler || []).map(k => ({ ...k }));
    if (!kalemler.length) kalemler = [{ ad: 'Fotoğraf çekimi', adet: 1, fiyat: '' }];

    const html = `
      <div class="alan tam">
        <label class="alan-etiket">Paket adı</label>
        <input class="girdi" id="pkAd" value="${kacis(paket.ad || '')}" placeholder="Örn. Premium Düğün Paketi">
      </div>
      <div class="etiket" style="margin:20px 0 8px">Kalemler</div>
      <div id="pkKalemler"></div>
      <button class="btn btn-hayalet btn-s btn-tam" id="pkEkle" style="margin-top:10px">${ikon('arti','ikon-s')} Kalem ekle</button>
      <div class="alan tam" style="margin-top:20px">
        <label class="alan-etiket">İndirim</label>
        <div class="girdi-onek"><span class="onek">₺</span>
          <input class="girdi rakam" id="pkIndirim" inputmode="decimal" value="${paket.indirim ? kacis(paket.indirim) : ''}" placeholder="0"></div>
      </div>
      <div class="kart" style="margin-top:18px">
        <div class="toplam-satir"><span class="sonuk">Ara toplam</span><span class="deger rakam" id="pkBrut">0 ₺</span></div>
        <div class="toplam-satir"><span class="sonuk">İndirim</span><span class="deger rakam r-kirmizi" id="pkInd">0 ₺</span></div>
        <div class="toplam-satir ana"><span>Sözleşme tutarı</span><span class="deger rakam" id="pkNet">0 ₺</span></div>
      </div>
      <div style="height:10px"></div>`;

    const c = Arayuz.cekmece({
      baslik: 'Paket & Sözleşme',
      govde: html,
      sagMetin: 'Kaydet',
      onSag: (kapat) => {
        oku();
        const temiz = kalemler.filter(k => String(k.ad || '').trim());
        Veri.yaz('musteriler', {
          ...m,
          paket: {
            ad: $('#pkAd', c.kutu).value.trim(),
            kalemler: temiz.map(k => ({ ad: k.ad.trim(), adet: sayi(k.adet) || 1, fiyat: sayi(k.fiyat) })),
            indirim: sayi($('#pkIndirim', c.kutu).value)
          }
        });
        Arayuz.bildir('Paket kaydedildi', 'basari');
        kapat();
        this.detayCiz(m.id);
      }
    });

    const kutu = c.kutu;

    function kalemCiz() {
      $('#pkKalemler', kutu).innerHTML = kalemler.map((k, i) => `
        <div class="kart" style="padding:11px;margin-bottom:8px" data-k="${i}">
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
            <input class="girdi" style="height:40px;flex:1" data-alan="ad" list="hizmetListesi"
                   value="${kacis(k.ad || '')}" placeholder="Hizmet adı">
            <button class="bilgi-eylem" data-kaldir="${i}" style="background:transparent;color:var(--kirmizi)" aria-label="Kaldır">${ikon('cop','ikon-s')}</button>
          </div>
          <div style="display:grid;grid-template-columns:78px 1fr;gap:8px">
            <input class="girdi rakam" style="height:40px" data-alan="adet" inputmode="numeric"
                   value="${kacis(k.adet ?? 1)}" placeholder="Adet">
            <div class="girdi-onek"><span class="onek">₺</span>
              <input class="girdi rakam" style="height:40px" data-alan="fiyat" inputmode="decimal"
                     value="${k.fiyat === '' || k.fiyat === undefined ? '' : kacis(k.fiyat)}" placeholder="Birim fiyat"></div>
          </div>
        </div>`).join('') + `<datalist id="hizmetListesi">${HIZMETLER.map(h => `<option value="${kacis(h)}">`).join('')}</datalist>`;

      $$('[data-kaldir]', kutu).forEach(b => b.addEventListener('click', () => {
        oku();
        kalemler.splice(Number(b.dataset.kaldir), 1);
        if (!kalemler.length) kalemler.push({ ad: '', adet: 1, fiyat: '' });
        kalemCiz();
      }));

      $$('#pkKalemler input', kutu).forEach(inp =>
        inp.addEventListener('input', () => { oku(); topla(); }));

      topla();
    }

    function oku() {
      $$('#pkKalemler [data-k]', kutu).forEach(satir => {
        const i = Number(satir.dataset.k);
        if (!kalemler[i]) return;
        kalemler[i].ad    = $('[data-alan="ad"]', satir).value;
        kalemler[i].adet  = $('[data-alan="adet"]', satir).value;
        kalemler[i].fiyat = $('[data-alan="fiyat"]', satir).value;
      });
    }

    function topla() {
      const brut = kalemler.reduce((t, k) => t + (sayi(k.adet) || 1) * sayi(k.fiyat), 0);
      const ind = sayi($('#pkIndirim', kutu).value);
      $('#pkBrut', kutu).textContent = para(brut);
      $('#pkInd', kutu).textContent = ind ? '−' + para(ind) : '0 ₺';
      $('#pkNet', kutu).textContent = para(Math.max(0, brut - ind));
    }

    $('#pkEkle', kutu).addEventListener('click', () => {
      oku(); kalemler.push({ ad: '', adet: 1, fiyat: '' }); kalemCiz();
      const sonInput = $$('#pkKalemler [data-alan="ad"]', kutu).at(-1);
      if (sonInput) sonInput.focus();
    });
    $('#pkIndirim', kutu).addEventListener('input', topla);

    kalemCiz();
  },

  /* ═══════════ WHATSAPP ŞABLONLARI ═══════════ */

  mesajSec(m) {
    const tel = m.gelinTel || m.damatTel;
    const et = Hesap.yakinEtkinlik(m.id);
    const degerler = {
      ad: Hesap.adKisa(m),
      tarih: et ? tarihYaz(et.tarih) : '',
      salon: et && et.salonAd ? et.salonAd : '',
      tutar: para(Math.max(0, Hesap.kalan(m.id)))
    };

    Arayuz.eylemler('WhatsApp mesajı', [
      { ad: 'Boş mesaj (sadece sohbeti aç)', ikon: 'wa', fn: () => ac.wa(tel) },
      ...MESAJ_SABLONLARI.map(s => ({
        ad: s.ad, ikon: 'wa',
        fn: () => ac.wa(tel, sablonDoldur(s.metin, degerler))
      }))
    ]);
  }
};
