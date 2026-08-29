/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · site.js
   Herkese açık tanıtım sayfası ve randevu talebi
   ═══════════════════════════════════════════════════════════ */

const Site = {
  ALANLAR: ['rzGelin', 'rzDamat', 'rzTel', 'rzMail', 'rzTip', 'rzPaket', 'rzSalon', 'rzSaat', 'rzNot'],
  formVeri: {},
  gonderildi: false,
  kapakIndex: 0,
  kapakZaman: null,
  seciliTarih: '',
  takvimYil: null,
  takvimAy: null,
  buyutecIndex: 0,

  /* ═══════════ ANA ÇİZİM ═══════════ */

  /** Kullanıcı forma bir şey yazmış mı? (yeniden çizim bunu silmemeli) */
  formDolu() {
    if (this.gonderildi) return true;
    if (this.seciliTarih) return true;
    return this.ALANLAR.some(id => {
      const e = $('#' + id);
      return e && e.value && e.value.trim() && !e.matches('select') ;
    }) || !!Object.values(this.formVeri).filter(v => v && String(v).trim()).length;
  },

  /** Form değerlerini hafızaya al */
  formKaydet() {
    this.ALANLAR.forEach(id => { const e = $('#' + id); if (e) this.formVeri[id] = e.value; });
  },

  /** Hafızadaki değerleri forma geri koy */
  formGeriYukle() {
    this.ALANLAR.forEach(id => {
      const e = $('#' + id);
      if (e && this.formVeri[id] !== undefined && this.formVeri[id] !== '') e.value = this.formVeri[id];
    });
  },

  ciz() {
    this.formKaydet();
    const i = Icerik.al();
    const kok = $('#g-anasayfa');

    kok.innerHTML = `
      <div class="site">
        ${this.kapakHtml(i)}
        ${this.hakkimdaHtml(i)}
        ${this.galeriHtml()}
        ${this.paketlerHtml(i)}
        ${this.surecHtml(i)}
        ${this.videolarHtml(i)}
        ${this.randevuHtml(i)}
        ${this.sssHtml(i)}
        ${this.iletisimHtml(i)}
        ${this.dipnotHtml(i)}
      </div>
      <button class="randevu-fab" id="randevuFab">${ikon('takvim','ikon-s')} Randevu Al</button>`;

    this.olaylar();
    this.formGeriYukle();
    this.kapakBaslat();
    this.gorselleriYukle();
  },

  /* ═══════════ KAPAK ═══════════ */

  kapakHtml(i) {
    const kareler = GALERI.slice(0, KAPAK_SAYISI);
    const slider = kareler.length
      ? `<div class="kapak-slider">${kareler.map((g, n) =>
          `<div class="kapak-kare ${n === 0 ? 'aktif' : ''}" data-arka="${kacis(g.buyuk)}"></div>`).join('')}</div>
         <div class="kapak-noktalar">${kareler.map((_, n) =>
          `<span class="kapak-nokta ${n === 0 ? 'aktif' : ''}"></span>`).join('')}</div>`
      : `<div class="kapak-bos"></div>`;

    return `<header class="kapak">
      ${slider}
      <div class="kapak-perde"></div>
      <div class="kapak-marka">
        <div>
          <div class="kapak-marka-ad">${kacis(i.studyo.ad)}</div>
          <div class="kapak-marka-alt">${kacis(i.studyo.unvan)}</div>
        </div>
      </div>
      <div class="kapak-ic">
        <h1 class="kapak-baslik">${kacis(i.kapak.baslik)}</h1>
        <p class="kapak-alt">${kacis(i.kapak.altBaslik)}</p>
        <div class="kapak-btnler">
          <button class="btn btn-ana" data-git="randevu">${kacis(i.kapak.butonMetin)}</button>
          <button class="btn btn-hayalet" data-git="galeri">${kacis(i.kapak.ikinciButon)}</button>
        </div>
      </div>
    </header>`;
  },

  kapakBaslat() {
    // Arka plan görsellerini yükle
    $$('.kapak-kare').forEach(el => {
      const url = el.dataset.arka;
      if (!url) return;
      const im = new Image();
      im.onload = () => { el.style.backgroundImage = `url("${url}")`; };
      im.src = url;
    });

    const kareler = $$('.kapak-kare');
    const noktalar = $$('.kapak-nokta');
    if (kareler.length < 2) return;

    clearInterval(this.kapakZaman);
    this.kapakZaman = setInterval(() => {
      kareler[this.kapakIndex].classList.remove('aktif');
      if (noktalar[this.kapakIndex]) noktalar[this.kapakIndex].classList.remove('aktif');
      this.kapakIndex = (this.kapakIndex + 1) % kareler.length;
      kareler[this.kapakIndex].classList.add('aktif');
      if (noktalar[this.kapakIndex]) noktalar[this.kapakIndex].classList.add('aktif');
    }, 5200);
  },

  /* ═══════════ HAKKIMDA ═══════════ */

  hakkimdaHtml(i) {
    const h = i.hakkimda;
    if (!h.metin) return '';
    const foto = h.foto
      ? `<div class="hakkimda-foto" style="background-image:url('${kacis(h.foto)}')"></div>`
      : `<div class="hakkimda-foto">${ikon('kamera','ikon-l')}</div>`;
    return `<section class="blm" id="s-hakkimda">
      <div class="hakkimda">
        ${foto}
        <div>
          <div class="blm-etiket">${kacis(h.baslik)}</div>
          <h2 class="blm-baslik" style="text-align:left;margin-bottom:20px">${kacis(i.studyo.ad)}</h2>
          <div class="hakkimda-metin">${kacis(h.metin)}</div>
        </div>
      </div>
    </section>`;
  },

  /* ═══════════ GALERİ ═══════════ */

  galeriHtml() {
    const g = GALERI;
    return `<section class="blm blm-koyu" id="s-galeri">
      <div class="blm-ust">
        <div class="blm-etiket">Çalışmalarım</div>
        <h2 class="blm-baslik">Kareler</h2>
        <p class="blm-alt">Daha önce çektiğim düğün, nişan ve dış çekimlerden bir seçki.</p>
      </div>
      ${g.length ? `<div class="galeri">${g.map((f, n) => `
        <button class="galeri-kare" data-buyutec="${n}" aria-label="Fotoğrafı büyüt">
          <img data-kaynak="${kacis(f.kucuk)}" alt="${kacis(f.ad || 'Düğün fotoğrafı')}"
               ${f.en && f.boy ? `width="${f.en}" height="${f.boy}"` : ''} loading="lazy">
        </button>`).join('')}</div>`
        : `<div class="galeri-bos">
             Henüz fotoğraf eklenmedi.<br>
             <span class="mini">Fotoğrafları eklemek için bilgisayarda
             <b>fotograflari-hazirla.command</b> dosyasını çalıştır.</span>
           </div>`}
    </section>`;
  },

  gorselleriYukle() {
    const gorseller = $$('.galeri-kare img[data-kaynak]');
    if (!gorseller.length) return;

    const yukle = im => {
      if (im.dataset.yuklendi) return;
      im.dataset.yuklendi = '1';
      im.src = im.dataset.kaynak;
      im.addEventListener('load', () => im.classList.add('yuklendi'), { once: true });
      im.addEventListener('error', () => { im.closest('.galeri-kare').style.display = 'none'; }, { once: true });
    };

    if (!('IntersectionObserver' in window)) { gorseller.forEach(yukle); return; }
    const gozcu = new IntersectionObserver((girisler, g) => {
      girisler.forEach(x => { if (x.isIntersecting) { yukle(x.target); g.unobserve(x.target); } });
    }, { rootMargin: '400px' });
    gorseller.forEach(im => gozcu.observe(im));
  },

  /* ═══════════ BÜYÜTEÇ ═══════════ */

  buyutecAc(n) {
    if (!GALERI.length) return;
    this.buyutecIndex = n;
    const el = document.createElement('div');
    el.className = 'buyutec';
    el.innerHTML = `
      <button class="buyutec-kapat" aria-label="Kapat">${ikon('kapat')}</button>
      <button class="buyutec-ok sol" aria-label="Önceki">${ikon('geri')}</button>
      <img alt="">
      <button class="buyutec-ok sag" aria-label="Sonraki">${ikon('ileri')}</button>
      <div class="buyutec-sayac"></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('gorunur'));

    const im = $('img', el);
    const sayac = $('.buyutec-sayac', el);
    const goster = () => {
      const f = GALERI[this.buyutecIndex];
      im.src = f.buyuk || f.kucuk;
      im.alt = f.ad || '';
      sayac.textContent = `${this.buyutecIndex + 1} / ${GALERI.length}`;
    };
    const kaydir = yon => {
      this.buyutecIndex = (this.buyutecIndex + yon + GALERI.length) % GALERI.length;
      goster();
    };
    const kapat = () => {
      el.classList.remove('gorunur');
      document.removeEventListener('keydown', klavye);
      setTimeout(() => el.remove(), 250);
    };
    const klavye = e => {
      if (e.key === 'Escape') kapat();
      if (e.key === 'ArrowRight') kaydir(1);
      if (e.key === 'ArrowLeft') kaydir(-1);
    };

    goster();
    $('.buyutec-kapat', el).addEventListener('click', kapat);
    $('.buyutec-ok.sol', el).addEventListener('click', e => { e.stopPropagation(); kaydir(-1); });
    $('.buyutec-ok.sag', el).addEventListener('click', e => { e.stopPropagation(); kaydir(1); });
    el.addEventListener('click', e => { if (e.target === el || e.target === im) kapat(); });
    document.addEventListener('keydown', klavye);

    // Kaydırma hareketi
    let x0 = null;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x0 === null) return;
      const fark = e.changedTouches[0].clientX - x0;
      if (Math.abs(fark) > 45) kaydir(fark < 0 ? 1 : -1);
      x0 = null;
    });
  },

  /* ═══════════ PAKETLER ═══════════ */

  paketlerHtml(i) {
    const p = i.paketler || [];
    if (!p.length) return '';
    return `<section class="blm" id="s-paketler">
      <div class="blm-ust">
        <div class="blm-etiket">Paketler</div>
        <h2 class="blm-baslik">Fiyatlar</h2>
        <p class="blm-alt">Paketler ihtiyacına göre özelleştirilebilir — aklındaki farklıysa çekinmeden yaz.</p>
      </div>
      <div class="paketler">
        ${p.map(k => `
          <div class="paket ${k.vurgu ? 'vurgulu' : ''}">
            ${k.vurgu ? '<span class="paket-rozet">En çok tercih edilen</span>' : ''}
            <div class="paket-ad">${kacis(k.ad)}</div>
            ${k.aciklama ? `<div class="paket-aciklama">${kacis(k.aciklama)}</div>` : ''}
            <div class="paket-fiyat ${sayi(k.fiyat) ? '' : 'sor'}">
              ${sayi(k.fiyat) ? para(k.fiyat) + '<span class="birim">’den başlayan</span>' : 'Fiyat için görüşelim'}
            </div>
            <div class="paket-liste">
              ${(k.ozellikler || []).map(o => `
                <div class="paket-ozellik">${ikon('tik','ikon-s')}<span>${kacis(o)}</span></div>`).join('')}
            </div>
            <button class="btn btn-${k.vurgu ? 'ana' : 'hayalet'} btn-tam" data-paket="${kacis(k.ad)}">
              Bu paket için randevu al</button>
          </div>`).join('')}
      </div>
      <div class="nakit-uyari" style="max-width:560px;margin:26px auto 0">
        ${ikon('kasa','ikon-s')}<div>${kacis(i.randevu.uyari)}</div>
      </div>
    </section>`;
  },

  /* ═══════════ SÜREÇ ═══════════ */

  surecHtml(i) {
    const s = i.surec || [];
    if (!s.length) return '';
    return `<section class="blm blm-koyu blm-dar" id="s-surec">
      <div class="blm-ust">
        <div class="blm-etiket">Nasıl çalışıyoruz</div>
        <h2 class="blm-baslik">Süreç</h2>
      </div>
      <div class="surec">
        ${s.map((a, n) => `
          <div class="surec-satir">
            <div class="surec-no">${String(n + 1).padStart(2, '0')}</div>
            <div>
              <div class="surec-bas">${kacis(a.baslik)}</div>
              <div class="surec-metin">${kacis(a.metin)}</div>
            </div>
          </div>`).join('')}
      </div>
    </section>`;
  },

  /* ═══════════ VİDEOLAR ═══════════ */

  videolarHtml(i) {
    const v = i.videolar || [];
    if (!v.length) return '';
    return `<section class="blm" id="s-videolar">
      <div class="blm-ust">
        <div class="blm-etiket">Video</div>
        <h2 class="blm-baslik">Hikâye filmleri</h2>
      </div>
      <div class="videolar">
        ${v.map(k => `
          <button class="video-kart" data-video="${kacis(k.id)}"
                  style="background-image:url('https://i.ytimg.com/vi/${kacis(k.id)}/hqdefault.jpg')">
            <span class="video-oynat"><span class="video-oynat-daire"></span></span>
            ${k.baslik ? `<span class="video-baslik">${kacis(k.baslik)}</span>` : ''}
          </button>`).join('')}
      </div>
    </section>`;
  },

  /* ═══════════ RANDEVU ═══════════ */

  randevuHtml(i) {
    return `<section class="blm blm-koyu blm-dar" id="s-randevu">
      <div class="blm-ust">
        <div class="blm-etiket">Tarih ayırt</div>
        <h2 class="blm-baslik">${kacis(i.randevu.baslik)}</h2>
        <p class="blm-alt">${kacis(i.randevu.aciklama)}</p>
      </div>
      <div id="randevuAlan">${this.formHtml()}</div>
    </section>`;
  },

  formHtml() {
    return `
      <div class="rz-takvim" id="rzTakvim"></div>
      <div id="rzSecili"></div>
      <div class="alan-izgara" style="margin-top:22px">
        <div class="alan yarim">
          <label class="alan-etiket" for="rzGelin">Gelin adı <span class="zorunlu">*</span></label>
          <input class="girdi" id="rzGelin" placeholder="Ayşe" autocomplete="off">
        </div>
        <div class="alan yarim">
          <label class="alan-etiket" for="rzDamat">Damat adı</label>
          <input class="girdi" id="rzDamat" placeholder="Mehmet" autocomplete="off">
        </div>
        <div class="alan tam">
          <label class="alan-etiket" for="rzTel">Telefon <span class="zorunlu">*</span></label>
          <input class="girdi" id="rzTel" type="tel" inputmode="tel" placeholder="0532 000 00 00" autocomplete="tel">
        </div>
        <div class="alan tam">
          <label class="alan-etiket" for="rzMail">E-posta</label>
          <input class="girdi" id="rzMail" type="email" inputmode="email" placeholder="ornek@mail.com" autocomplete="email">
        </div>
        <div class="alan yarim">
          <label class="alan-etiket" for="rzTip">Organizasyon</label>
          <select class="girdi" id="rzTip">
            ${ETKINLIK_TIPLERI.filter(t => t.id !== 'diger').map(t =>
              `<option value="${t.id}"${t.id === 'dugun' ? ' selected' : ''}>${kacis(t.ad)}</option>`).join('')}
          </select>
        </div>
        <div class="alan yarim">
          <label class="alan-etiket" for="rzPaket">İlgilendiğin paket</label>
          <select class="girdi" id="rzPaket">
            <option value="">Kararsızım</option>
            ${(Icerik.al().paketler || []).map(p => `<option value="${kacis(p.ad)}">${kacis(p.ad)}</option>`).join('')}
          </select>
        </div>
        <div class="alan yarim">
          <label class="alan-etiket" for="rzSaat">Tercih ettiğin saat</label>
          <input class="girdi" id="rzSaat" type="time" aria-label="Tercih ettiğin saat">
        </div>
        <div class="alan yarim">
          <label class="alan-etiket" for="rzSalon">Salon / mekan</label>
          <input class="girdi" id="rzSalon" placeholder="Biliyorsan yaz">
        </div>
        <div class="alan tam">
          <label class="alan-etiket" for="rzNot">Eklemek istediğin bir şey</label>
          <textarea class="girdi" id="rzNot" rows="3" placeholder="Aklındaki fikirler, özel istekler…"></textarea>
        </div>
      </div>

      <div class="nakit-uyari">${ikon('kasa','ikon-s')}
        <div><b>${kacis(Icerik.al().randevu.uyari)}</b><br>
        <span style="opacity:.85">Tarihiniz onaylandıktan sonra kapora ve ödeme planını görüşmede birlikte belirliyoruz.</span></div>
      </div>

      <button class="btn btn-ana btn-tam" id="rzGonder" style="height:52px">
        ${ikon('tik','ikon-s')} Randevu talebi gönder</button>
      <div id="rzHata"></div>
      <p class="mini sonuk-2 ortala" style="margin-top:12px;line-height:1.5">
        Bu bir ön taleptir, tarih henüz kesinleşmez.<br>Onayladıktan sonra sizi arayacağım.</p>`;
  },

  /* --- Ziyaretçi takvimi --- */
  takvimCiz() {
    const kutu = $('#rzTakvim');
    if (!kutu) return;

    if (this.takvimYil === null) {
      const d = new Date();
      this.takvimYil = d.getFullYear();
      this.takvimAy = d.getMonth();
    }

    const gunSayisi = new Date(this.takvimYil, this.takvimAy + 1, 0).getDate();
    const bosluk = (new Date(this.takvimYil, this.takvimAy, 1).getDay() + 6) % 7;
    const bugun = bugunIso();

    let hucreler = '';
    for (let n = 0; n < bosluk; n++) hucreler += '<div class="tk-hucre bos"></div>';

    for (let g = 1; g <= gunSayisi; g++) {
      const iso = `${this.takvimYil}-${String(this.takvimAy + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
      const dolu = Hesap.gunDolu(iso);
      const gecmis = iso < bugun;
      const sinif = ['tk-hucre', 'rz-hucre',
        dolu ? 'dolu' : '', gecmis ? 'gecmis' : '',
        iso === this.seciliTarih ? 'secili' : ''].filter(Boolean).join(' ');
      hucreler += `<button class="${sinif}" data-rzgun="${iso}"><span>${g}</span></button>`;
    }

    const buAy = new Date().getFullYear() === this.takvimYil && new Date().getMonth() === this.takvimAy;

    kutu.innerHTML = `
      <div class="takvim-bas" style="padding-bottom:12px">
        <div class="takvim-ay" style="font-size:18px">${AYLAR[this.takvimAy]} ${this.takvimYil}</div>
        <div class="takvim-nav">
          <button id="rzGeri" ${buAy ? 'disabled style="opacity:.3"' : ''} aria-label="Önceki ay">${ikon('geri','ikon-s')}</button>
          <button id="rzIleri" aria-label="Sonraki ay">${ikon('ileri','ikon-s')}</button>
        </div>
      </div>
      <div class="takvim-gunler">${GUNLER_KISA.map(g => `<span>${g}</span>`).join('')}</div>
      <div class="takvim-izgara">${hucreler}</div>
      <div class="rz-aciklama">
        <span><i class="rz-kutu" style="background:var(--yuzey-2);border:1px solid var(--cizgi)"></i> Müsait</span>
        <span><i class="rz-kutu" style="background:var(--kirmizi-soft)"></i> Dolu</span>
        <span><i class="rz-kutu" style="background:var(--vurgu)"></i> Seçtiğin gün</span>
      </div>`;

    const geri = $('#rzGeri', kutu), ileri = $('#rzIleri', kutu);
    if (geri && !buAy) geri.addEventListener('click', () => {
      const d = new Date(this.takvimYil, this.takvimAy - 1, 1);
      this.takvimYil = d.getFullYear(); this.takvimAy = d.getMonth(); this.takvimCiz();
    });
    if (ileri) ileri.addEventListener('click', () => {
      const d = new Date(this.takvimYil, this.takvimAy + 1, 1);
      this.takvimYil = d.getFullYear(); this.takvimAy = d.getMonth(); this.takvimCiz();
    });

    $$('[data-rzgun]', kutu).forEach(b => b.addEventListener('click', () => {
      this.seciliTarih = b.dataset.rzgun;
      titret(10);
      this.takvimCiz();
      this.seciliGunCiz();
    }));
  },

  seciliGunCiz() {
    const el = $('#rzSecili');
    if (!el) return;
    if (!this.seciliTarih) { el.innerHTML = ''; return; }
    const d = tarihCoz(this.seciliTarih);
    const araliklar = (Veri.genel.doluSaatler || {})[this.seciliTarih] || [];

    el.innerHTML = `<div class="rz-secili-gun">
        <div class="mini sonuk">Seçtiğin tarih</div>
        <div class="tarih">${tarihYaz(this.seciliTarih)} · ${GUNLER[d.getDay()]}</div>
      </div>
      ${araliklar.length ? `<div class="uyari uyari-sari" style="margin-top:10px">${ikon('saat','ikon-s')}
        <div>Bu tarihte <b>${araliklar.map(a => `${kacis(saatYaz(a.bas))}–${kacis(saatYaz(a.bit))}`).join(', ')}</b>
        arası müsait değil. Tercih ettiğin saati bu aralık dışından seçmen iyi olur.</div></div>` : ''}`;
  },

  /* --- Talep gönder --- */
  async talepGonder() {
    const deger = id => { const e = $('#' + id); return e ? e.value.trim() : ''; };
    const gelin = deger('rzGelin');
    const tel   = deger('rzTel');

    if (!gelin)             return this.hataGoster('Lütfen gelin adını yaz', 'rzGelin');
    if (!tel)               return this.hataGoster('Lütfen telefon numarası yaz', 'rzTel');
    if (telTemiz(tel).length < 10) return this.hataGoster('Telefon numarası eksik görünüyor', 'rzTel');
    if (!this.seciliTarih)  {
      Arayuz.bildir('Takvimden bir tarih seç', 'hata');
      const t = $('#rzTakvim');
      kaydir(t, 'center');
      return;
    }

    const eskiHata = $('#rzHata');
    if (eskiHata) eskiHata.innerHTML = '';

    const btn = $('#rzGonder');
    btn.disabled = true;
    btn.innerHTML = 'Gönderiliyor…';

    try {
      await Veri.talepGonder({
        gelinAd:     gelin,
        damatAd:     deger('rzDamat'),
        telefon:     tel,
        email:       deger('rzMail'),
        tarih:       this.seciliTarih,
        saatTercihi: deger('rzSaat'),
        tip:         deger('rzTip') || 'dugun',
        paket:       deger('rzPaket'),
        salon:       deger('rzSalon'),
        not:         deger('rzNot')
      });
      this.gonderildi = true;

      Bildirim.talepGeldi({
        gelinAd: gelin, damatAd: deger('rzDamat'), telefon: tel,
        email: deger('rzMail'), tarih: this.seciliTarih, saatTercihi: deger('rzSaat'),
        tip: deger('rzTip'), paket: deger('rzPaket'), salon: deger('rzSalon'), not: deger('rzNot')
      });

      this.tesekkurGoster();
    } catch (e) {
      console.error('Talep gönderilemedi:', e);
      btn.disabled = false;
      btn.innerHTML = `${ikon('tik','ikon-s')} Randevu talebi gönder`;
      this.hataGosterAyrintili(e, {
        gelinAd: gelin, damatAd: deger('rzDamat'), telefon: tel, email: deger('rzMail'),
        tarih: this.seciliTarih, saat: deger('rzSaat'), tip: deger('rzTip'),
        paket: deger('rzPaket'), salon: deger('rzSalon'), not: deger('rzNot')
      });
    }
  },

  /** Gönderim başarısızsa: gerçek sebebi göster + WhatsApp yedeği sun */
  hataGosterAyrintili(e, bilgi) {
    const kod = String((e && (e.code || e.message)) || '').toLowerCase();
    let baslik, aciklama;

    if (kod.includes('permission') || kod.includes('denied')) {
      baslik = 'Talebiniz kaydedilemedi';
      aciklama = 'Sistemde geçici bir sorun var. Aşağıdaki WhatsApp düğmesiyle bilgilerinizi doğrudan gönderebilirsiniz — hiçbir şey kaybolmaz.';
    } else if (kod.includes('network') || kod.includes('unavailable') || kod.includes('failed')) {
      baslik = 'Bağlantı kurulamadı';
      aciklama = 'İnternet bağlantınızı kontrol edip tekrar deneyin. Ya da WhatsApp\'tan doğrudan yazabilirsiniz.';
    } else if (kod.includes('auth') || kod.includes('storage')) {
      baslik = 'Tarayıcı izin vermedi';
      aciklama = 'Gizli sekmede veya çerezleri kısıtlayan bir tarayıcıda olabilirsiniz. Normal sekmede tekrar deneyin ya da WhatsApp\'tan yazın.';
    } else {
      baslik = 'Gönderilemedi';
      aciklama = 'Beklenmeyen bir sorun oldu. Tekrar deneyin ya da WhatsApp\'tan doğrudan yazın.';
    }

    const i = Icerik.al();
    const tel = i.studyo.telefon;
    const mesaj = [
      'Merhaba, siteden randevu talebi göndermek istedim ama gönderilemedi. Bilgilerim:',
      '',
      `Gelin: ${bilgi.gelinAd || '—'}`,
      bilgi.damatAd ? `Damat: ${bilgi.damatAd}` : '',
      `Telefon: ${telYaz(bilgi.telefon)}`,
      bilgi.email ? `E-posta: ${bilgi.email}` : '',
      `Tarih: ${bilgi.tarih ? tarihYaz(bilgi.tarih) : '—'}${bilgi.saat ? ' · ' + saatYaz(bilgi.saat) : ''}`,
      `Organizasyon: ${etkinlikTipi(bilgi.tip).ad}`,
      bilgi.paket ? `Paket: ${bilgi.paket}` : '',
      bilgi.salon ? `Mekan: ${bilgi.salon}` : '',
      bilgi.not ? `Not: ${bilgi.not}` : ''
    ].filter(Boolean).join('\n');

    const kutu = $('#rzHata');
    const html = `<div class="uyari uyari-kirmizi" style="margin-top:14px;flex-direction:column;gap:10px">
        <div style="display:flex;gap:11px;align-items:flex-start">
          ${ikon('uyari','ikon-s')}
          <div><b>${kacis(baslik)}</b><br>${kacis(aciklama)}</div>
        </div>
        <div class="btn-satir" style="width:100%">
          ${tel ? `<button class="btn btn-ana" id="rzWa">${ikon('wa','ikon-s')} WhatsApp'tan gönder</button>` : ''}
          ${i.studyo.telefon ? `<button class="btn btn-hayalet" id="rzAra">${ikon('tel','ikon-s')} Ara</button>` : ''}
          <button class="btn btn-hayalet" id="rzTekrar">Tekrar dene</button>
        </div>
      </div>`;

    if (kutu) kutu.innerHTML = html;
    else {
      const alan = document.createElement('div');
      alan.id = 'rzHata';
      alan.innerHTML = html;
      const g = $('#rzGonder');
      if (g && g.parentElement) g.parentElement.insertBefore(alan, g.nextSibling);
    }

    const wa = $('#rzWa');
    if (wa) wa.addEventListener('click', () => ac.wa(tel, mesaj));
    const ara = $('#rzAra');
    if (ara) ara.addEventListener('click', () => ac.tel(tel));
    const tekrar = $('#rzTekrar');
    if (tekrar) tekrar.addEventListener('click', () => {
      const h = $('#rzHata'); if (h) h.innerHTML = '';
      this.talepGonder();
    });

    kaydir($('#rzHata'), 'center');
  },

  hataGoster(mesaj, alanId) {
    Arayuz.bildir(mesaj, 'hata');
    const e = $('#' + alanId);
    if (e) {
      e.focus();
      e.style.borderColor = 'var(--kirmizi)';
      setTimeout(() => { e.style.borderColor = ''; }, 2400);
    }
  },

  tesekkurGoster() {
    this.formVeri = {};
    const i = Icerik.al();
    const alan = $('#randevuAlan');
    alan.innerHTML = `
      <div class="tesekkur">
        <div class="tesekkur-daire">${ikon('tik')}</div>
        <h3 class="blm-baslik" style="font-size:26px;margin-bottom:12px">Talebin bana ulaştı</h3>
        <p class="blm-alt" style="margin-bottom:8px">${kacis(i.randevu.tesekkur)}</p>
        <div class="rz-secili-gun" style="max-width:320px;margin:22px auto 0">
          <div class="mini sonuk">Talep ettiğin tarih</div>
          <div class="tarih">${tarihYaz(this.seciliTarih)}</div>
        </div>
        <div class="nakit-uyari" style="max-width:400px;margin:20px auto 0;text-align:left">
          ${ikon('kasa','ikon-s')}<div>${kacis(i.randevu.uyari)}</div>
        </div>
        ${i.studyo.telefon ? `<button class="btn btn-hayalet" id="tsWa" style="margin-top:18px">
          ${ikon('wa','ikon-s')} WhatsApp'tan da yaz</button>` : ''}
      </div>`;
    kaydir(alan, 'center');
    const wa = $('#tsWa');
    if (wa) wa.addEventListener('click', () =>
      ac.wa(i.studyo.telefon, `Merhaba, siteden ${tarihYaz(this.seciliTarih)} tarihi için randevu talebi gönderdim.`));
  },

  /* ═══════════ SSS ═══════════ */

  sssHtml(i) {
    const s = i.sss || [];
    if (!s.length) return '';
    return `<section class="blm blm-dar" id="s-sss">
      <div class="blm-ust">
        <div class="blm-etiket">Merak edilenler</div>
        <h2 class="blm-baslik">Sık sorulan sorular</h2>
      </div>
      <div>${s.map((k, n) => `
        <div class="sss-satir" data-sss="${n}">
          <button class="sss-soru">${kacis(k.soru)}</button>
          <div class="sss-cevap"><div class="sss-cevap-ic">${kacis(k.cevap)}</div></div>
        </div>`).join('')}</div>
    </section>`;
  },

  /* ═══════════ İLETİŞİM ═══════════ */

  iletisimHtml(i) {
    const s = i.studyo;
    const kart = (ik, et, dg, eylem) => dg ? `
      <button class="iletisim-kart" ${eylem}>
        ${ikon(ik)}
        <div><div class="iletisim-et">${kacis(et)}</div><div class="iletisim-dg">${kacis(dg)}</div></div>
      </button>` : '';

    const kartlar = [
      kart('tel',  'Telefon',   telYaz(s.telefon), `data-il-ara="${kacis(s.telefon)}"`),
      kart('wa',   'WhatsApp',  s.telefon ? telYaz(s.telefon) : '', `data-il-wa="${kacis(s.telefon)}"`),
      kart('mail', 'E-posta',   s.email,     `data-il-mail="${kacis(s.email)}"`),
      kart('users','Instagram', s.instagram, `data-il-insta="${kacis(String(s.instagram || '').replace('@',''))}"`),
      kart('konum','Adres',     s.adres,     `data-il-harita="${kacis(s.adres)}"`)
    ].filter(Boolean).join('');

    if (!kartlar) return '';

    return `<section class="blm blm-koyu blm-dar" id="s-iletisim">
      <div class="blm-ust">
        <div class="blm-etiket">Ulaş</div>
        <h2 class="blm-baslik">${kacis(i.iletisim.baslik)}</h2>
        <p class="blm-alt">${kacis(i.iletisim.metin)}</p>
      </div>
      <div class="iletisim-satir">${kartlar}</div>
    </section>`;
  },

  /* ═══════════ DİPNOT ═══════════ */

  dipnotHtml(i) {
    return `<footer class="dipnot">
      <div class="dipnot-ad">${kacis(i.studyo.ad)}</div>
      <div class="dipnot-alt">${kacis(i.studyo.unvan)}${i.studyo.sehir ? ' · ' + kacis(i.studyo.sehir) : ''}</div>
      <div class="dipnot-alt" style="margin-top:14px">© ${new Date().getFullYear()} · Tüm hakları saklıdır</div>
      <a class="dipnot-yonetici" href="yonetim.html">${ikon('kilit')} Yönetici girişi</a>
    </footer>`;
  },

  /* ═══════════ OLAYLAR ═══════════ */

  olaylar() {
    const kok = $('#g-anasayfa');

    // Kapak butonları / bölüme kaydırma
    $$('[data-git]', kok).forEach(b => b.addEventListener('click', () => {
      const hedef = $('#s-' + b.dataset.git);
      kaydir(hedef);
    }));

    // Paket seçip randevuya git
    $$('[data-paket]', kok).forEach(b => b.addEventListener('click', () => {
      const sec = $('#rzPaket');
      if (sec) sec.value = b.dataset.paket;
      const hedef = $('#s-randevu');
      kaydir(hedef);
    }));

    // Galeri
    $$('[data-buyutec]', kok).forEach(b =>
      b.addEventListener('click', () => this.buyutecAc(Number(b.dataset.buyutec))));

    // Video
    $$('[data-video]', kok).forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.video;
      b.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0"
        title="Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen></iframe>`;
      b.style.backgroundImage = 'none';
    }));

    // SSS aç/kapa
    $$('[data-sss]', kok).forEach(satir => {
      $('.sss-soru', satir).addEventListener('click', () => {
        const acik = satir.classList.contains('acik');
        $$('[data-sss]', kok).forEach(s => s.classList.remove('acik'));
        if (!acik) satir.classList.add('acik');
      });
    });

    // İletişim
    $$('[data-il-ara]', kok).forEach(b => b.addEventListener('click', () => ac.tel(b.dataset.ilAra)));
    $$('[data-il-wa]', kok).forEach(b => b.addEventListener('click', () =>
      ac.wa(b.dataset.ilWa, 'Merhaba, düğün fotoğrafçılığı hakkında bilgi almak istiyorum.')));
    $$('[data-il-mail]', kok).forEach(b => b.addEventListener('click', () => ac.mail(b.dataset.ilMail)));
    $$('[data-il-insta]', kok).forEach(b => b.addEventListener('click', () =>
      window.open(`https://instagram.com/${b.dataset.ilInsta}`, '_blank')));
    $$('[data-il-harita]', kok).forEach(b => b.addEventListener('click', () => ac.harita(b.dataset.ilHarita)));

    // Randevu — her değişiklikte değerleri sakla
    this.ALANLAR.forEach(id => {
      const e = $('#' + id, kok);
      if (e) {
        e.addEventListener('input',  () => { this.formVeri[id] = e.value; });
        e.addEventListener('change', () => { this.formVeri[id] = e.value; });
      }
    });

    const gonder = $('#rzGonder', kok);
    if (gonder) gonder.addEventListener('click', () => this.talepGonder());
    this.takvimCiz();
    this.seciliGunCiz();

    // Yüzen randevu butonu — kapaktan sonra görünsün
    const fab = $('#randevuFab');
    fab.addEventListener('click', () => {
      const hedef = $('#s-randevu');
      kaydir(hedef);
    });
    const kapak = $('.kapak', kok);
    const dipnot = $('.dipnot', kok);
    if ('IntersectionObserver' in window) {
      let kapakGorunur = true, dipnotGorunur = false;
      const guncelle = () => fab.classList.toggle('gorunur', !kapakGorunur && !dipnotGorunur);
      if (kapak) new IntersectionObserver(([x]) => { kapakGorunur = x.isIntersecting; guncelle(); },
        { threshold: .12 }).observe(kapak);
      if (dipnot) new IntersectionObserver(([x]) => { dipnotGorunur = x.isIntersecting; guncelle(); },
        { threshold: .05 }).observe(dipnot);
    }
  }
};
