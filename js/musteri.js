/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · musteri.js
   Müşteri listesi (CRM), detay sayfası, form, paket düzenleyici
   ═══════════════════════════════════════════════════════════ */

const Musteri = {
  arama: '',
  filtre: 'hepsi',
  asamaFiltre: '',
  siralama: 'tarih',
  aktifId: null,

  FILTRELER: [
    { id: 'hepsi',    ad: 'Tümü' },
    { id: 'borclu',   ad: 'Borçlu' },
    { id: 'yaklasan', ad: 'Yaklaşan çekim' },
    { id: 'surecte',  ad: 'Devam eden' },
    { id: 'teslim',   ad: 'Tamamlandı' },
    { id: 'arsiv',    ad: 'Arşiv' }
  ],

  /* ═══════════════ LİSTE ═══════════════ */

  suzulmus(fid = this.filtre) {
    const a = normal(this.arama);
    const b = bugunIso();
    const son = isoTarih(new Date(Date.now() + 60 * 86400000));
    const sonAsama = ASAMALAR.at(-1).id;

    let l = Veri.liste('musteriler').filter(m => {
      switch (fid) {
        case 'arsiv':    return !!m.arsiv;
        case 'borclu':   return !m.arsiv && Hesap.kalan(m.id) > 0.5;
        case 'teslim':   return !m.arsiv && m.asama === sonAsama;
        case 'surecte':  return !m.arsiv && m.asama !== sonAsama;
        case 'yaklasan': return !m.arsiv && Hesap.etkinlikler(m.id).some(e => e.tarih >= b && e.tarih <= son);
        default:         return !m.arsiv;
      }
    });

    if (this.asamaFiltre) l = l.filter(m => asamaGuvenli(m.asama) === this.asamaFiltre);

    if (a) {
      l = l.filter(m => {
        const salonlar = Hesap.etkinlikler(m.id).map(e => e.salonAd).join(' ');
        const havuz = normal([m.gelinAd, m.gelinSoyad, m.damatAd, m.damatSoyad,
          m.email, m.instagram, m.not, m.referans, salonlar].filter(Boolean).join(' '));
        if (havuz.includes(a)) return true;
        const rakamlar = telTemiz(this.arama);
        return rakamlar.length >= 3 &&
          (telTemiz(m.gelinTel) + telTemiz(m.damatTel)).includes(rakamlar);
      });
    }

    return l.sort((x, y) => {
      if (this.siralama === 'ad') return trSirala(Hesap.ad(x), Hesap.ad(y));
      if (this.siralama === 'kalan') return Hesap.kalan(y.id) - Hesap.kalan(x.id);
      if (this.siralama === 'tutar') return Hesap.paketToplam(y) - Hesap.paketToplam(x);
      const ex = Hesap.yakinEtkinlik(x.id), ey = Hesap.yakinEtkinlik(y.id);
      const tx = ex && ex.tarih >= b ? ex.tarih : '9999';
      const ty = ey && ey.tarih >= b ? ey.tarih : '9999';
      if (tx !== ty) return tx.localeCompare(ty);
      return trSirala(Hesap.ad(x), Hesap.ad(y));
    });
  },

  filtreSayisi(fid) {
    const eski = this.arama, eskiAsama = this.asamaFiltre;
    this.arama = ''; this.asamaFiltre = '';
    const n = this.suzulmus(fid).length;
    this.arama = eski; this.asamaFiltre = eskiAsama;
    return n;
  },

  listeCiz() {
    const kok = $('#g-musteriler');
    const liste = this.suzulmus();
    const toplamKayit = Veri.liste('musteriler').length;

    const cipler = this.FILTRELER.map(f => {
      const n = this.filtreSayisi(f.id);
      if (f.id === 'arsiv' && !n) return '';
      return `<button class="cip ${this.filtre === f.id ? 'aktif' : ''}" data-f="${f.id}">
        ${kacis(f.ad)}${n ? ` <span class="cip-sayi">${n}</span>` : ''}</button>`;
    }).join('');

    const asamaSecenek = ASAMALAR.map(a =>
      `<option value="${a.id}"${this.asamaFiltre === a.id ? ' selected' : ''}>${kacis(a.ad)}</option>`).join('');

    kok.innerHTML = `
      <div class="sayfa">
        <div class="filtre-satir" style="display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap">
          <div class="arama-sarma" style="flex:1;min-width:220px">
            ${ikon('ara','ikon-ara')}
            <input class="arama" id="musteriArama" type="search" placeholder="Müşteri ara…"
                   value="${kacis(this.arama)}" autocomplete="off" enterkeyhint="search" aria-label="Müşteri ara">
            ${this.arama ? `<button class="arama-temizle" id="aramaTemizle" aria-label="Aramayı temizle">${ikon('kapat','ikon-s')}</button>` : ''}
          </div>
          <select class="girdi" id="asamaSecim" style="width:auto;min-width:150px" aria-label="Duruma göre filtrele">
            <option value="">Tüm durumlar</option>${asamaSecenek}
          </select>
          <select class="girdi" id="siralamaSecim" style="width:auto;min-width:140px" aria-label="Sıralama">
            <option value="tarih"${this.siralama === 'tarih' ? ' selected' : ''}>Çekim tarihine göre</option>
            <option value="ad"${this.siralama === 'ad' ? ' selected' : ''}>İsme göre</option>
            <option value="kalan"${this.siralama === 'kalan' ? ' selected' : ''}>Kalan borca göre</option>
            <option value="tutar"${this.siralama === 'tutar' ? ' selected' : ''}>Tutara göre</option>
          </select>
          <button class="btn btn-ana sadece-genis" id="musteriEkle">${ikon('arti','ikon-s')} Yeni Müşteri</button>
        </div>

        <div class="cip-satir" style="margin-bottom:16px">${cipler}</div>

        ${liste.length ? this.tabloHtml(liste) + this.kartlarHtml(liste) +
            `<div class="ortala mini sonuk-2" style="margin-top:14px">${liste.length} kayıt gösteriliyor</div>`
          : Arayuz.bosDurum({
              ikon: toplamKayit ? 'ara' : 'users',
              bas: toplamKayit ? 'Sonuç bulunamadı' : 'Henüz müşteri eklenmedi',
              alt: toplamKayit ? 'Farklı bir arama veya filtre deneyin.'
                : 'İlk müşterinizi ekleyerek başlayın — çekim tarihi, paket ve kaporayı tek yerde tutun.',
              btnMetin: toplamKayit ? '' : 'Müşteri Ekle', btnId: 'bosEkle'
            })}
      </div>
      <button class="fab" id="musteriFab" aria-label="Yeni müşteri">${ikon('arti')}</button>`;

    this.listeOlaylari(kok);
  },

  tabloHtml(liste) {
    return `<div class="tablo-sarma sadece-genis">
      <div class="tablo-kaydir"><table class="tablo">
        <thead><tr>
          <th>Müşteri</th>
          <th>Telefon</th>
          <th>Etkinlik</th>
          <th>Tarih</th>
          <th>Paket</th>
          <th class="sag">Toplam</th>
          <th class="sag">Ödenen</th>
          <th class="sag">Kalan</th>
          <th>Durum</th>
          <th style="width:78px"></th>
        </tr></thead>
        <tbody>
          ${liste.map(m => {
            const et = Hesap.yakinEtkinlik(m.id);
            const tip = et ? etkinlikTipi(et.tip) : null;
            const toplam = Hesap.paketToplam(m);
            const odenen = Hesap.odenen(m.id);
            const kalan = toplam - odenen;
            const tel = m.gelinTel || m.damatTel;
            return `<tr data-id="${m.id}" tabindex="0">
              <td class="ana-hucre">
                <div style="display:flex;align-items:center;gap:10px">
                  <span class="avatar avatar-s">${kacis(Hesap.harfler(m))}</span>
                  <span style="min-width:0">
                    <span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px">${kacis(Hesap.ad(m))}</span>
                    ${m.kaynak ? `<span class="mini sonuk-2">${kacis(m.kaynak)}</span>` : ''}
                  </span>
                </div>
              </td>
              <td class="sonuk rakam">${kacis(telYaz(tel)) || '—'}</td>
              <td>${tip ? `<span class="rozet" style="background:${tip.soft};color:${tip.renk}">${kacis(tip.ad)}</span>` : '<span class="sonuk-2">—</span>'}</td>
              <td class="rakam">${et ? tarihKisa(et.tarih) : '<span class="sonuk-2">—</span>'}</td>
              <td class="sonuk">${kacis(kirp((m.paket && m.paket.ad) || '—', 16))}</td>
              <td class="sag">${toplam ? para(toplam) : '—'}</td>
              <td class="sag r-yesil">${odenen ? para(odenen) : '—'}</td>
              <td class="sag ${kalan > 0.5 ? 'r-kirmizi kalin' : 'sonuk-2'}">${kalan > 0.5 ? para(kalan) : '—'}</td>
              <td><span class="rozet ${asamaSinif(m.asama)}">${kacis(asamaKisa(m.asama))}</span></td>
              <td>
                <div class="tablo-islem">
                  ${tel ? `<button data-ara="${kacis(tel)}" aria-label="Ara" title="Ara">${ikon('tel','ikon-s')}</button>` : ''}
                  ${tel ? `<button data-wa="${m.id}" aria-label="WhatsApp" title="WhatsApp">${ikon('wa','ikon-s')}</button>` : ''}
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>
    </div>`;
  },

  kartlarHtml(liste) {
    return `<div class="liste sadece-dar">${liste.map(m => {
      const et = Hesap.yakinEtkinlik(m.id);
      const kalan = Hesap.kalan(m.id);
      const toplam = Hesap.paketToplam(m);
      let alt;
      if (et) {
        const t = etkinlikTipi(et.tip);
        alt = `<span class="nokta" style="background:${t.renk}"></span>
               <span>${kacis(t.ad)} · ${tarihKisa(et.tarih)}</span>`;
      } else {
        alt = `<span class="sonuk-2">Çekim tarihi girilmedi</span>`;
      }
      return `<button class="satir" data-id="${m.id}">
        <div class="avatar">${kacis(Hesap.harfler(m))}</div>
        <div class="satir-ic">
          <div class="satir-bas">${kacis(Hesap.ad(m))}</div>
          <div class="satir-alt">${alt}</div>
        </div>
        <div class="satir-sag">
          ${toplam > 0
            ? (kalan > 0.5
              ? `<div class="kucuk kalin r-kirmizi rakam">${para(kalan)}</div><div class="mini sonuk-2">kalan</div>`
              : `<span class="rozet rozet-yesil">${ikon('tik','ikon-s')} Tahsil</span>`)
            : `<span class="rozet ${asamaSinif(m.asama)}">${kacis(asamaKisa(m.asama))}</span>`}
        </div>
        ${ikon('ileri','ikon-s satir-ok')}
      </button>`;
    }).join('')}</div>`;
  },

  listeOlaylari(kok) {
    const ar = $('#musteriArama', kok);
    if (ar) ar.addEventListener('input', geciktir(e => {
      this.arama = e.target.value;
      const y = window.scrollY;
      this.listeCiz();
      const yeni = $('#musteriArama');
      if (yeni) { yeni.focus(); yeni.setSelectionRange(yeni.value.length, yeni.value.length); }
      window.scrollTo(0, y);
    }, 240));

    const tm = $('#aramaTemizle', kok);
    if (tm) tm.addEventListener('click', () => { this.arama = ''; this.listeCiz(); });

    const asa = $('#asamaSecim', kok);
    if (asa) asa.addEventListener('change', () => { this.asamaFiltre = asa.value; this.listeCiz(); });

    const sir = $('#siralamaSecim', kok);
    if (sir) sir.addEventListener('change', () => { this.siralama = sir.value; this.listeCiz(); });

    $$('.cip[data-f]', kok).forEach(b => b.addEventListener('click', () => {
      this.filtre = b.dataset.f; titret(); this.listeCiz();
    }));

    $$('[data-id]', kok).forEach(b => {
      const git = e => {
        if (e.target.closest('[data-ara],[data-wa]')) return;
        Uygulama.git('detay', { id: b.dataset.id });
      };
      b.addEventListener('click', git);
      b.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); git(e); }
      });
    });

    $$('[data-ara]', kok).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ac.tel(b.dataset.ara); }));
    $$('[data-wa]', kok).forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      const m = Veri.al('musteriler', b.dataset.wa);
      if (m) this.mesajSec(m);
    }));

    ['#musteriEkle', '#musteriFab', '#bosEkle'].forEach(s => {
      const e = $(s, kok);
      if (e) e.addEventListener('click', () => this.formAc());
    });
  },

  /* ═══════════════ MÜŞTERİ FORMU ═══════════════ */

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
        { ad: 'email',      etiket: 'E-posta',   tip: 'eposta', yarim: true, placeholder: 'ornek@mail.com' },
        { ad: 'instagram',  etiket: 'Instagram', tip: 'metin',  yarim: true, placeholder: '@kullaniciadi' },
        { ad: 'gelinAdres', etiket: 'Gelin evi adresi', tip: 'alan', placeholder: 'Gelin alma için' },
        { ad: 'damatAdres', etiket: 'Damat evi adresi', tip: 'alan' },

        { ad: '_b4', tip: 'baslik', etiket: 'Durum ve kaynak' },
        { ad: 'asama',    etiket: 'İş akışı durumu', tip: 'secim', yarim: true, bosSecenek: false,
          secenekler: ASAMALAR.map(a => [a.id, a.ad]), varsayilan: 'teklif' },
        { ad: 'kaynak',   etiket: 'Nereden buldu?', tip: 'secim', yarim: true, secenekler: KAYNAKLAR },
        { ad: 'referans', etiket: 'Referans veren', tip: 'metin', placeholder: 'Kim tavsiye etti?' },

        { ad: '_b5', tip: 'baslik', etiket: 'Notlar' },
        { ad: 'not', etiket: 'Notlar', tip: 'alan', placeholder: 'Tercihler, özel istekler, hatırlanması gerekenler…' }
      ],
      sil: m ? () => {} : null,
      silMetin: 'Müşteriyi sil',
      onKaydet: (v) => {
        const kayit = { ...(m || {}), ...v };
        ['_b1','_b2','_b3','_b4','_b5'].forEach(k => delete kayit[k]);

        if (!kayit.gelinAd && !kayit.damatAd) {
          Arayuz.bildir('En az bir isim girin', 'hata');
          return false;
        }
        kayit.asama = asamaGuvenli(kayit.asama);
        if (!kayit.takipKodu) kayit.takipKodu = takipKodu();
        kayit.asamaTarih = { ...((m && m.asamaTarih) || {}) };
        if (!kayit.asamaTarih[kayit.asama]) kayit.asamaTarih[kayit.asama] = bugunIso();

        const id = Veri.yaz('musteriler', kayit);
        Arayuz.bildir(yeni ? 'Müşteri eklendi' : 'Değişiklikler kaydedildi', 'basari');
        if (yeni) setTimeout(() => Uygulama.git('detay', { id }), 280);
        else this.detayCiz(id);
      }
    });

    const silBtn = $('#formSil', c.kutu);
    if (silBtn && m) silBtn.addEventListener('click', async () => {
      const onay = await Arayuz.onay({
        baslik: 'Müşteriyi sil',
        metin: `${Hesap.ad(m)} ve bu müşteriye ait tüm çekim, ödeme ve randevu kayıtları kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
        onayMetin: 'Kalıcı olarak sil', tehlike: true
      });
      if (!onay) return;
      Veri.musteriSil(m.id);
      Arayuz.ustCekmeceyiKapat();
      Arayuz.bildir('Müşteri silindi');
      Uygulama.git('musteriler');
    });
  },

  /* ═══════════════ DETAY ═══════════════ */

  detayCiz(id) {
    const m = Veri.al('musteriler', id);
    const kok = $('#g-detay');
    if (!m) {
      kok.innerHTML = `<div class="sayfa">${Arayuz.bosDurum({
        bas: 'Kayıt bulunamadı', alt: 'Bu müşteri silinmiş olabilir.',
        btnMetin: 'Müşteri listesine dön', btnId: 'detayGeri' })}</div>`;
      const g = $('#detayGeri', kok);
      if (g) g.addEventListener('click', () => Uygulama.git('musteriler'));
      return;
    }
    this.aktifId = id;

    const toplam = Hesap.paketToplam(m);
    const odenen = Hesap.odenen(id);
    const kalan  = toplam - odenen;
    const gider  = Hesap.gider(id);
    const etkinlikler = Hesap.etkinlikler(id);
    const odemeler = Hesap.odemeler(id).sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));
    const giderler = Hesap.giderler(id).sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));
    const taksitler = Hesap.taksitler(id).filter(t => !t.odendi).sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
    const randevular = Hesap.randevular(id).filter(r => r.tarih >= bugunIso());
    const geciken = Hesap.gecikenTaksitler(id);
    const yakin = etkinlikler.find(e => e.tarih >= bugunIso());
    const tel = m.gelinTel || m.damatTel;
    const asama = asamaGuvenli(m.asama);
    const ilerleme = (asamaIndex(asama) + 1) / ASAMALAR.length;

    /* ── Uyarılar ── */
    let uyarilar = '';
    if (geciken.length) {
      const t = geciken.reduce((s, x) => s + sayi(x.tutar), 0);
      uyarilar += `<div class="uyari uyari-kirmizi">${ikon('uyari','ikon-s')}
        <div><b>${geciken.length} taksit gecikmiş</b> — toplam ${para(t)}. İlk vade: ${tarihKisa(geciken[0].tarih)}</div></div>`;
    }
    if (yakin && gunFarki(yakin.tarih) <= 7) {
      uyarilar += `<div class="uyari uyari-sari">${ikon('saat','ikon-s')}
        <div><b>${etkinlikTipi(yakin.tip).ad} ${gunMetni(yakin.tarih).toLocaleLowerCase('tr')}</b>${yakin.salonAd ? ' — ' + kacis(yakin.salonAd) : ''}</div></div>`;
    }
    if (uyarilar) uyarilar = `<div style="display:flex;flex-direction:column;gap:8px;margin:16px 0">${uyarilar}</div>`;

    kok.innerHTML = `
      <div class="sayfa">
        <!-- Başlık -->
        <div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap">
          <div class="avatar avatar-l">${kacis(Hesap.harfler(m))}</div>
          <div style="min-width:0;flex:1">
            <h2 class="baslik-xl" style="word-break:break-word">${kacis(Hesap.ad(m))}</h2>
            <div class="sonuk" style="margin-top:5px;font-size:14px">
              ${yakin ? `${tarihYaz(yakin.tarih)} · ${etkinlikTipi(yakin.tip).ad}` : 'Çekim tarihi planlanmadı'}
            </div>
            <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">
              <span class="rozet rozet-l ${asamaSinif(asama)}">${kacis(asamaAd(asama))}</span>
              ${m.kaynak ? `<span class="rozet rozet-l">${kacis(m.kaynak)}</span>` : ''}
              ${m.arsiv ? '<span class="rozet rozet-l">Arşiv</span>' : ''}
            </div>
          </div>
          <div class="btn-satir sadece-genis" style="flex:none">
            ${tel ? `<button class="btn btn-hayalet" id="dAra">${ikon('tel','ikon-s')} Ara</button>` : ''}
            ${tel ? `<button class="btn btn-hayalet" id="dWa">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
            <button class="btn btn-hayalet" id="dDuzenle">${ikon('kalem','ikon-s')} Düzenle</button>
          </div>
        </div>

        <div class="btn-satir sadece-dar" style="margin-top:16px">
          ${tel ? `<button class="btn btn-hayalet btn-s" id="dAra2">${ikon('tel','ikon-s')} Ara</button>` : ''}
          ${tel ? `<button class="btn btn-hayalet btn-s" id="dWa2">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
          ${m.email ? `<button class="btn btn-hayalet btn-s" id="dMail">${ikon('mail','ikon-s')} E-posta</button>` : ''}
        </div>

        ${uyarilar}

        <!-- Finans özeti -->
        <div class="kpi-izgara" style="margin-top:18px">
          <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon">${ikon('not','ikon-s')}</span>
            <span class="kpi-etiket">Sözleşme</span></div>
            <div class="kpi-deger orta rakam">${para(toplam)}</div></div>
          <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon yesil">${ikon('tik','ikon-s')}</span>
            <span class="kpi-etiket">Ödenen</span></div>
            <div class="kpi-deger orta rakam r-yesil">${para(odenen)}</div></div>
          <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon ${kalan > 0.5 ? 'kirmizi' : 'yesil'}">${ikon('saat','ikon-s')}</span>
            <span class="kpi-etiket">Kalan</span></div>
            <div class="kpi-deger orta rakam ${kalan > 0.5 ? 'r-kirmizi' : 'r-yesil'}">${para(Math.max(0, kalan))}</div></div>
          <div class="kpi"><div class="kpi-ust"><span class="kpi-ikon mavi">${ikon('grafik','ikon-s')}</span>
            <span class="kpi-etiket">Net (gider sonrası)</span></div>
            <div class="kpi-deger orta rakam">${para(toplam - gider)}</div>
            ${gider ? `<div class="kpi-alt"><span>${para(gider)} gider</span></div>` : ''}</div>
        </div>

        <!-- İş akışı -->
        <div class="bolum"><div class="bolum-bas">İş Akışı</div>
          <span class="mini sonuk-2">${Math.round(ilerleme * 100)}% tamamlandı</span></div>
        <div class="kart">
          <div class="ilerleme" style="margin-bottom:14px">
            <div class="ilerleme-dolu ${asama === 'teslim' ? 'tamam' : ''}" style="width:${ilerleme * 100}%"></div>
          </div>
          <div class="akis-yatay">
            ${ASAMALAR.map((a, i) => {
              const simdiki = asamaIndex(asama);
              const sinif = i < simdiki ? 'tamam' : i === simdiki ? 'simdi' : '';
              return `<button class="akis-adim-y ${sinif}" data-asama="${a.id}" title="${kacis(a.ad)}">
                <div class="no">${String(i + 1).padStart(2, '0')}</div>
                <div class="ad">${kacis(a.kisa)}</div>
              </button>`;
            }).join('')}
          </div>
          <div class="mini sonuk-2 ortala" style="margin-top:6px">Aşamayı değiştirmek için dokunun</div>
        </div>

        <div class="iki-sutun" style="margin-top:6px">
          <div>
            ${this.etkinlikBolumu(etkinlikler)}
            ${this.odemeBolumu(odemeler, taksitler, giderler)}
          </div>
          <div>
            ${this.paketBolumu(m, toplam)}
            ${this.bilgiBolumu(m)}
            ${this.randevuBolumu(randevular)}
            ${this.takipBolumu(m, etkinlikler)}
            ${m.not ? `<div class="bolum"><div class="bolum-bas">Notlar</div>
              <button class="bolum-eylem" id="notDuzenle">Düzenle</button></div>
              <div class="kart kucuk" style="white-space:pre-wrap;line-height:1.65">${kacis(m.not)}</div>` : ''}
          </div>
        </div>

        <div style="margin-top:24px" class="sadece-dar">
          <button class="btn btn-hayalet btn-tam" id="dDuzenle2">${ikon('kalem','ikon-s')} Müşteri bilgilerini düzenle</button>
        </div>
      </div>`;

    this.detayOlaylari(m);
  },

  etkinlikBolumu(etkinlikler) {
    const bas = `<div class="bolum"><div class="bolum-bas">Çekimler & Organizasyon</div>
      <button class="bolum-eylem" id="etkinlikEkle">+ Çekim ekle</button></div>`;
    if (!etkinlikler.length) {
      return bas + `<div class="kart kart-bos ortala" style="padding:26px 18px">
        <div class="kucuk sonuk" style="margin-bottom:12px">Henüz çekim tarihi eklenmedi.</div>
        <button class="btn btn-hayalet btn-s" id="etkinlikEkle2">${ikon('arti','ikon-s')} Çekim ekle</button></div>`;
    }
    return bas + `<div class="liste">${etkinlikler.map(e => {
      const t = etkinlikTipi(e.tip);
      const gecmis = e.tarih < bugunIso();
      const d = tarihCoz(e.tarih);
      return `<button class="satir" data-etkinlik="${e.id}">
        <div class="tarih-blok ${e.tarih === bugunIso() ? 'bugun' : ''}" style="${gecmis ? 'opacity:.5' : ''}">
          <div class="gun">${d ? d.getDate() : '–'}</div>
          <div class="ay">${d ? AYLAR_KISA[d.getMonth()] : ''}</div>
        </div>
        <div class="satir-ic">
          <div class="satir-bas"><span class="nokta" style="background:${t.renk};margin-right:7px"></span>${kacis(t.ad)}</div>
          <div class="satir-alt">${e.saat ? kacis(saatYaz(e.saat)) + ' · ' : ''}${kacis(e.salonAd || 'Mekan girilmedi')}</div>
        </div>
        ${ikon('ileri','ikon-s satir-ok')}
      </button>`;
    }).join('')}</div>`;
  },

  paketBolumu(m, toplam) {
    const kalemler = (m.paket && m.paket.kalemler) || [];
    const bas = `<div class="bolum"><div class="bolum-bas">Paket & Sözleşme</div>
      ${kalemler.length ? '<button class="bolum-eylem" id="paketDuzenle">Düzenle</button>' : ''}</div>`;
    if (!kalemler.length) {
      return bas + `<div class="kart kart-bos ortala" style="padding:26px 18px">
        <div class="kucuk sonuk" style="margin-bottom:12px">Paket tanımlanmadı.</div>
        <button class="btn btn-hayalet btn-s" id="paketEkle">${ikon('arti','ikon-s')} Paket oluştur</button></div>`;
    }
    return bas + `<div class="kart">
      ${m.paket.ad ? `<div class="kalin" style="margin-bottom:10px;font-size:14.5px">${kacis(m.paket.ad)}</div>` : ''}
      ${kalemler.map(k => `
        <div class="kalem-satir">
          <span class="kalem-ad">${kacis(k.ad)}</span>
          ${sayi(k.adet) > 1 ? `<span class="kalem-adet">×${sayi(k.adet)}</span>` : ''}
          <span class="kalem-tutar">${para(sayi(k.adet || 1) * sayi(k.fiyat))}</span>
        </div>`).join('')}
      ${sayi(m.paket.indirim) ? `<div class="toplam-satir"><span class="sonuk">İndirim</span>
        <span class="deger r-kirmizi">−${para(m.paket.indirim)}</span></div>` : ''}
      <div class="toplam-satir ana"><span>Toplam</span><span class="deger">${para(toplam)}</span></div>
    </div>`;
  },

  odemeBolumu(odemeler, taksitler, giderler = []) {
    const bas = `<div class="bolum"><div class="bolum-bas">Ödemeler & Giderler</div>
      <button class="bolum-eylem" id="odemeEkle">+ Ödeme al</button></div>`;
    const govde = (odemeler.length || taksitler.length || giderler.length) ? `<div class="liste">
      ${odemeler.map(o => `
        <div class="satir">
          <div class="avatar avatar-s" style="background:var(--yesil-soft);color:var(--yesil)">${ikon('tik','ikon-s')}</div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(o.tur === 'kapora' ? 'Kapora' : (o.aciklama || 'Ödeme'))}</div>
            <div class="satir-alt">${tarihKisa(o.tarih)}${o.yontem ? ' · ' + kacis(o.yontem) : ''}</div>
          </div>
          <div class="satir-sag"><div class="kucuk kalin r-yesil rakam">+${para(o.tutar)}</div></div>
          <button class="bilgi-eylem" data-odemesil="${o.id}" aria-label="Ödemeyi sil"
                  style="background:transparent;border-color:transparent;color:var(--metin-3)">${ikon('cop','ikon-s')}</button>
        </div>`).join('')}
      ${giderler.map(g => `
        <div class="satir">
          <div class="avatar avatar-s" style="background:var(--kirmizi-soft);color:var(--kirmizi)">${ikon('cop','ikon-s')}</div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(g.aciklama || g.tur || 'Gider')}</div>
            <div class="satir-alt">${tarihKisa(g.tarih)}${g.tur && g.aciklama ? ' · ' + kacis(g.tur) : ''}</div>
          </div>
          <div class="satir-sag"><div class="kucuk kalin r-kirmizi rakam">−${para(g.tutar)}</div></div>
          <button class="bilgi-eylem" data-giderduzenle="${g.id}" aria-label="Gideri düzenle"
                  style="background:transparent;border-color:transparent;color:var(--metin-3)">${ikon('kalem','ikon-s')}</button>
        </div>`).join('')}
      ${taksitler.map(t => {
        const gec = t.tarih < bugunIso();
        return `<button class="satir" data-taksit="${t.id}">
          <div class="avatar avatar-s" style="background:${gec ? 'var(--kirmizi-soft)' : 'var(--yuzey-2)'};color:${gec ? 'var(--kirmizi)' : 'var(--metin-3)'}">${ikon('saat','ikon-s')}</div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(t.aciklama || 'Planlanan taksit')}</div>
            <div class="satir-alt ${gec ? 'r-kirmizi' : ''}">Vade ${tarihKisa(t.tarih)} · ${gunMetni(t.tarih)}</div>
          </div>
          <div class="satir-sag"><div class="kucuk kalin sonuk rakam">${para(t.tutar)}</div>
            <div class="mini sonuk-2">bekliyor</div></div>
        </button>`;
      }).join('')}
    </div>` : `<div class="kart kart-bos ortala kucuk sonuk" style="padding:22px">Henüz ödeme kaydı yok</div>`;

    return bas + govde + `<div class="btn-satir" style="margin-top:10px">
      <button class="btn btn-hayalet btn-s" id="taksitEkle">${ikon('saat','ikon-s')} Taksit planla</button>
      <button class="btn btn-hayalet btn-s" id="giderEkle">${ikon('kasa','ikon-s')} Gider ekle</button>
    </div>`;
  },

  bilgiBolumu(m) {
    const satir = (ik, et, dg, eylem) => dg ? `
      <div class="bilgi-satir">${ikon(ik)}
        <div class="bilgi-ic"><div class="bilgi-et">${kacis(et)}</div><div class="bilgi-dg">${kacis(dg)}</div></div>
        ${eylem || ''}</div>` : '';

    const govde = [
      satir('tel', 'Gelin telefonu', telYaz(m.gelinTel),
        m.gelinTel ? `<button class="bilgi-eylem" data-ara="${kacis(m.gelinTel)}" aria-label="Ara">${ikon('tel','ikon-s')}</button>` : ''),
      satir('tel', 'Damat telefonu', telYaz(m.damatTel),
        m.damatTel ? `<button class="bilgi-eylem" data-ara="${kacis(m.damatTel)}" aria-label="Ara">${ikon('tel','ikon-s')}</button>` : ''),
      satir('mail', 'E-posta', m.email,
        m.email ? `<button class="bilgi-eylem" data-mail="${kacis(m.email)}" aria-label="E-posta gönder">${ikon('mail','ikon-s')}</button>` : ''),
      satir('users', 'Instagram', m.instagram,
        m.instagram ? `<button class="bilgi-eylem" data-insta="${kacis(String(m.instagram).replace('@',''))}" aria-label="Instagram'da aç">${ikon('ileri','ikon-s')}</button>` : ''),
      satir('konum', 'Gelin evi', m.gelinAdres,
        m.gelinAdres ? `<button class="bilgi-eylem" data-harita="${kacis(m.gelinAdres)}" aria-label="Haritada aç">${ikon('konum','ikon-s')}</button>` : ''),
      satir('konum', 'Damat evi', m.damatAdres,
        m.damatAdres ? `<button class="bilgi-eylem" data-harita="${kacis(m.damatAdres)}" aria-label="Haritada aç">${ikon('konum','ikon-s')}</button>` : ''),
      satir('users', 'Referans', m.referans)
    ].join('');

    if (!govde) return '';
    return `<div class="bolum"><div class="bolum-bas">İletişim</div></div><div class="liste">${govde}</div>`;
  },

  /** Müşteri takip bağlantısı + onay belgesi + takvim */
  takipBolumu(m, etkinlikler) {
    const e = etkinlikler.find(x => x.tarih >= bugunIso()) || etkinlikler[0];
    return `<div class="bolum"><div class="bolum-bas">Müşteriyle Paylaş</div></div>
      <div class="liste">
        ${m.takipKodu ? `
          <button class="satir" id="mtKopyala" style="min-height:52px">
            <span class="kpi-ikon vurgu">${ikon('akis','ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Takip bağlantısını kopyala</div>
              <div class="satir-alt">Müşteri işinin hangi aşamada olduğunu görür</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
          <button class="satir" id="mtOnizle" style="min-height:52px">
            <span class="kpi-ikon">${ikon('ara','ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Takip sayfasını önizle</div>
              <div class="satir-alt">Müşterinin gördüğü ekran</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>` : ''}
        ${e ? `
          <button class="satir" id="mtBelge" style="min-height:52px">
            <span class="kpi-ikon sari">${ikon('not','ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Onay belgesi (PDF)</div>
              <div class="satir-alt">Yazdır veya WhatsApp'tan gönder</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
          <button class="satir" id="mtTakvim" style="min-height:52px">
            <span class="kpi-ikon mavi">${ikon('takvim','ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Google Takvim'e ekle</div>
              <div class="satir-alt">${m.email ? 'Müşteri davetli olarak eklenir' : 'Etkinlik olarak eklenir'}</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>
          <button class="satir" id="mtMail" style="min-height:52px">
            <span class="kpi-ikon">${ikon('mail','ikon-s')}</span>
            <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Onay e-postası gönder</div>
              <div class="satir-alt">${m.email ? kacis(m.email) : 'E-posta adresi yok'}</div></div>
            ${ikon('ileri','ikon-s satir-ok')}
          </button>` : ''}
      </div>`;
  },

  randevuBolumu(randevular) {
    const bas = `<div class="bolum"><div class="bolum-bas">Randevular</div>
      <button class="bolum-eylem" id="randevuEkle">+ Ekle</button></div>`;
    if (!randevular.length) {
      return bas + '<div class="kart kart-bos ortala kucuk sonuk" style="padding:20px">Yaklaşan randevu yok</div>';
    }
    return bas + `<div class="liste">${randevular.map(r => `
      <button class="satir" data-randevu="${r.id}" style="min-height:52px">
        ${ikon('saat')}
        <div class="satir-ic">
          <div class="satir-bas" style="font-size:13.5px">${kacis(r.tip || 'Randevu')}</div>
          <div class="satir-alt">${tarihKisa(r.tarih)}${r.saat ? ' · ' + kacis(saatYaz(r.saat)) : ''} · ${gunMetni(r.tarih)}</div>
        </div>
        ${ikon('ileri','ikon-s satir-ok')}
      </button>`).join('')}</div>`;
  },

  detayOlaylari(m) {
    const kok = $('#g-detay');
    const id = m.id;
    const tel = m.gelinTel || m.damatTel;
    const bagla = (sec, fn) => { const e = $(sec, kok); if (e) e.addEventListener('click', fn); };

    bagla('#dAra',  () => ac.tel(tel));
    bagla('#dAra2', () => ac.tel(tel));
    bagla('#dWa',   () => this.mesajSec(m));
    bagla('#dWa2',  () => this.mesajSec(m));
    bagla('#dMail', () => ac.mail(m.email, 'Fotoğraf çekimi hakkında'));
    bagla('#dDuzenle',  () => this.formAc(m));
    bagla('#dDuzenle2', () => this.formAc(m));
    bagla('#notDuzenle',() => this.formAc(m));
    bagla('#paketEkle',    () => this.paketDuzenle(m));
    bagla('#paketDuzenle', () => this.paketDuzenle(m));
    bagla('#etkinlikEkle',  () => Etkinlik.formAc(null, id));
    bagla('#etkinlikEkle2', () => Etkinlik.formAc(null, id));
    bagla('#odemeEkle',  () => Finans.odemeFormu(null, id));
    bagla('#taksitEkle', () => Finans.taksitFormu(null, id));
    bagla('#giderEkle',  () => Finans.giderFormu(null, id));
    bagla('#randevuEkle',() => Takvim.randevuFormu(null, { musteriId: id }));

    $$('[data-etkinlik]', kok).forEach(b => b.addEventListener('click', () => Etkinlik.detayAc(b.dataset.etkinlik)));
    $$('[data-randevu]', kok).forEach(b => b.addEventListener('click', () => Takvim.randevuFormu(Veri.al('randevular', b.dataset.randevu))));
    $$('[data-taksit]', kok).forEach(b => b.addEventListener('click', () => Finans.taksitFormu(Veri.al('taksitler', b.dataset.taksit))));

    $$('[data-odemesil]', kok).forEach(b => b.addEventListener('click', async e => {
      e.stopPropagation();
      const o = Veri.al('odemeler', b.dataset.odemesil);
      if (!o) return;
      const onay = await Arayuz.onay({
        baslik: 'Ödemeyi sil',
        metin: `${para(o.tutar)} tutarındaki ${tarihKisa(o.tarih)} tarihli ödeme kaydı silinsin mi?`,
        onayMetin: 'Sil', tehlike: true
      });
      if (onay) { Veri.sil('odemeler', o.id); Arayuz.bildir('Ödeme silindi'); this.detayCiz(id); }
    }));

    $$('[data-giderduzenle]', kok).forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      Finans.giderFormu(Veri.al('giderler', b.dataset.giderduzenle));
    }));

    const yakinE = Hesap.etkinlikler(id).find(x => x.tarih >= bugunIso()) || Hesap.etkinlikler(id)[0];
    bagla('#mtKopyala', async () => {
      const ok = await panoyaKopyala(takipLinki(m.takipKodu));
      Arayuz.bildir(ok ? 'Takip bağlantısı kopyalandı' : 'Kopyalanamadı', ok ? 'basari' : 'hata');
    });
    bagla('#mtOnizle', () => window.open(takipLinki(m.takipKodu), '_blank'));
    bagla('#mtBelge',  () => { if (yakinE) Belge.onayBelgesi(m, yakinE); });
    bagla('#mtTakvim', () => { if (yakinE) Belge.googleTakvimeEkle(m, yakinE); });
    bagla('#mtMail',   async () => {
      if (!Bildirim.ayarliMi()) { Arayuz.bildir('E-posta ayarlanmamış — Ayarlar → E-posta', 'hata', 4500); return; }
      if (!yakinE) return;
      Arayuz.bildir('Gönderiliyor…');
      const r = await Bildirim.onayGonder(m, yakinE);
      Arayuz.bildir(r.musteri || r.studyo ? 'E-posta gönderildi' : 'Gönderilemedi',
                    r.musteri || r.studyo ? 'basari' : 'hata');
    });

    $$('[data-ara]', kok).forEach(b => b.addEventListener('click', () => ac.tel(b.dataset.ara)));
    $$('[data-mail]', kok).forEach(b => b.addEventListener('click', () => ac.mail(b.dataset.mail)));
    $$('[data-harita]', kok).forEach(b => b.addEventListener('click', () => ac.harita(b.dataset.harita)));
    $$('[data-insta]', kok).forEach(b => b.addEventListener('click', () =>
      window.open(`https://instagram.com/${b.dataset.insta}`, '_blank')));

    $$('[data-asama]', kok).forEach(b => b.addEventListener('click', () => {
      const yeniAsama = b.dataset.asama;
      const guncel = { ...m, asama: yeniAsama };
      guncel.asamaTarih = { ...(m.asamaTarih || {}) };
      if (!guncel.asamaTarih[yeniAsama]) guncel.asamaTarih[yeniAsama] = bugunIso();
      Veri.yaz('musteriler', guncel);
      Veri.takipYaz(guncel);
      titret(14);
      Arayuz.bildir(asamaAd(yeniAsama), 'basari', 1600);
      this.detayCiz(id);
    }));
  },

  /* ═══════════════ PAKET DÜZENLEYİCİ ═══════════════ */

  paketDuzenle(m) {
    const paket = m.paket || { ad: '', kalemler: [], indirim: 0 };
    let kalemler = (paket.kalemler || []).map(k => ({ ...k }));
    if (!kalemler.length) kalemler = [{ ad: 'Fotoğraf çekimi', adet: 1, fiyat: '' }];

    const html = `
      <div class="alan tam">
        <label class="alan-etiket" for="pkAd">Paket adı</label>
        <input class="girdi" id="pkAd" value="${kacis(paket.ad || '')}" placeholder="Örn. Fotoğraf + Video Premium">
      </div>
      <div class="form-bolum"><span class="form-bolum-bas">Kalemler</span></div>
      <div id="pkKalemler"></div>
      <button class="btn btn-hayalet btn-s btn-tam" id="pkEkle" style="margin-top:10px">${ikon('arti','ikon-s')} Kalem ekle</button>
      <div class="alan tam" style="margin-top:18px">
        <label class="alan-etiket" for="pkIndirim">İndirim</label>
        <div class="girdi-onek"><span class="onek">₺</span>
          <input class="girdi rakam" id="pkIndirim" inputmode="decimal" value="${paket.indirim ? kacis(paket.indirim) : ''}" placeholder="0"></div>
      </div>
      <div class="kart" style="margin-top:18px">
        <div class="toplam-satir"><span class="sonuk">Ara toplam</span><span class="deger rakam" id="pkBrut">0 ₺</span></div>
        <div class="toplam-satir"><span class="sonuk">İndirim</span><span class="deger rakam r-kirmizi" id="pkInd">0 ₺</span></div>
        <div class="toplam-satir ana"><span>Sözleşme tutarı</span><span class="deger rakam" id="pkNet">0 ₺</span></div>
      </div>
      <div style="height:8px"></div>`;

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
            <input class="girdi" style="flex:1" data-alan="ad" list="hizmetListesi"
                   value="${kacis(k.ad || '')}" placeholder="Hizmet adı" aria-label="Hizmet adı">
            <button class="bilgi-eylem" data-kaldir="${i}" aria-label="Kalemi kaldır"
                    style="background:transparent;border-color:transparent;color:var(--kirmizi)">${ikon('cop','ikon-s')}</button>
          </div>
          <div style="display:grid;grid-template-columns:80px 1fr;gap:8px">
            <input class="girdi rakam" data-alan="adet" inputmode="numeric"
                   value="${kacis(k.adet ?? 1)}" placeholder="Adet" aria-label="Adet">
            <div class="girdi-onek"><span class="onek">₺</span>
              <input class="girdi rakam" data-alan="fiyat" inputmode="decimal"
                     value="${k.fiyat === '' || k.fiyat === undefined ? '' : kacis(k.fiyat)}" placeholder="Birim fiyat" aria-label="Birim fiyat"></div>
          </div>
        </div>`).join('')
        + `<datalist id="hizmetListesi">${HIZMETLER.map(h => `<option value="${kacis(h)}">`).join('')}</datalist>`;

      $$('[data-kaldir]', kutu).forEach(b => b.addEventListener('click', () => {
        oku();
        kalemler.splice(Number(b.dataset.kaldir), 1);
        if (!kalemler.length) kalemler.push({ ad: '', adet: 1, fiyat: '' });
        kalemCiz();
      }));
      $$('#pkKalemler input', kutu).forEach(inp => inp.addEventListener('input', () => { oku(); topla(); }));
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
      const son = $$('#pkKalemler [data-alan="ad"]', kutu).at(-1);
      if (son) son.focus();
    });
    $('#pkIndirim', kutu).addEventListener('input', topla);

    kalemCiz();
  },

  /* ═══════════════ WHATSAPP ŞABLONLARI ═══════════════ */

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
      { ad: 'Boş mesaj (sohbeti aç)', ikon: 'wa', fn: () => ac.wa(tel) },
      ...MESAJ_SABLONLARI.map(s => ({
        ad: s.ad, ikon: 'wa',
        fn: () => ac.wa(tel, sablonDoldur(s.metin, degerler))
      }))
    ]);
  }
};
