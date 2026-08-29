/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · arama.js
   Global arama — müşteri, çift, telefon, mekan, etkinlik
   ═══════════════════════════════════════════════════════════ */

const Arama = {
  acik: false,
  sonuclar: [],
  seciliIndex: -1,

  /** Tüm veri kaynaklarında arar, gruplanmış sonuç döner */
  ara(sorgu) {
    const q = normal(sorgu);
    if (q.length < 2) return [];

    const qRakam = telTemiz(sorgu);
    const rakamAra = qRakam.length >= 3;
    const bulunan = [];

    // ── Müşteriler ──
    Veri.liste('musteriler').forEach(m => {
      const etkinlikler = Hesap.etkinlikler(m.id);
      const havuz = normal([
        m.gelinAd, m.gelinSoyad, m.damatAd, m.damatSoyad,
        m.email, m.instagram, m.referans, m.kaynak,
        etkinlikler.map(e => e.salonAd).join(' ')
      ].filter(Boolean).join(' '));
      const telHavuz = telTemiz(m.gelinTel) + ' ' + telTemiz(m.damatTel);

      if (havuz.includes(q) || (rakamAra && telHavuz.includes(qRakam))) {
        const et = Hesap.yakinEtkinlik(m.id);
        const kalan = Hesap.kalan(m.id);
        bulunan.push({
          grup: 'Müşteriler',
          ikon: 'users',
          bas: Hesap.ad(m),
          alt: [
            et ? `${etkinlikTipi(et.tip).ad} · ${tarihKisa(et.tarih)}` : asamaAd(m.asama),
            telYaz(m.gelinTel || m.damatTel)
          ].filter(Boolean).join('  ·  '),
          sag: kalan > 0.5 ? para(kalan) : '',
          git: () => Uygulama.git('detay', { id: m.id })
        });
      }
    });

    // ── Çekimler (mekan / tür / tarih) ──
    Veri.liste('etkinlikler').forEach(e => {
      const m = Veri.al('musteriler', e.musteriId);
      const tip = etkinlikTipi(e.tip);
      const havuz = normal([e.salonAd, e.salonAdres, tip.ad, e.not,
                            e.gelinHazirlikYer, e.nikahYer].filter(Boolean).join(' '));
      const tarihEslesme = String(e.tarih || '').includes(sorgu.trim());
      if (havuz.includes(q) || tarihEslesme) {
        bulunan.push({
          grup: 'Çekimler',
          ikon: 'kamera',
          renk: tip.renk,
          bas: `${tip.ad}${m ? ' — ' + Hesap.adKisa(m) : ''}`,
          alt: [tarihKisa(e.tarih), e.salonAd].filter(Boolean).join('  ·  '),
          git: () => Etkinlik.detayAc(e.id)
        });
      }
    });

    // ── Randevu talepleri ──
    Veri.liste('talepler').forEach(t => {
      const havuz = normal([t.gelinAd, t.damatAd, t.salon, t.email, t.not].filter(Boolean).join(' '));
      if (havuz.includes(q) || (rakamAra && telTemiz(t.telefon).includes(qRakam))) {
        bulunan.push({
          grup: 'Randevu Talepleri',
          ikon: 'not',
          bas: [t.gelinAd, t.damatAd].filter(Boolean).join(' & ') || 'İsimsiz talep',
          alt: [tarihKisa(t.tarih), telYaz(t.telefon)].filter(Boolean).join('  ·  '),
          git: () => Talepler.detayAc(t.id)
        });
      }
    });

    // ── Randevular ──
    Veri.liste('randevular').forEach(r => {
      const m = r.musteriId ? Veri.al('musteriler', r.musteriId) : null;
      const havuz = normal([r.tip, r.yer, r.not, m ? Hesap.ad(m) : ''].filter(Boolean).join(' '));
      if (havuz.includes(q)) {
        bulunan.push({
          grup: 'Randevular',
          ikon: 'saat',
          bas: r.tip || 'Randevu',
          alt: [tarihKisa(r.tarih), m ? Hesap.adKisa(m) : r.yer].filter(Boolean).join('  ·  '),
          git: () => Takvim.randevuFormu(Veri.al('randevular', r.id))
        });
      }
    });

    return bulunan.slice(0, 24);
  },

  /* ═══════════ ARAYÜZ ═══════════ */

  kur() {
    const girdi = $('#genelArama');
    if (!girdi) return;

    const calistir = geciktir(() => {
      this.sonuclar = this.ara(girdi.value);
      this.seciliIndex = -1;
      this.sonucCiz(girdi.value);
    }, 140);

    girdi.addEventListener('input', calistir);
    girdi.addEventListener('focus', () => { if (girdi.value.trim().length >= 2) this.sonucCiz(girdi.value); });

    girdi.addEventListener('keydown', e => {
      const kutu = $('#aramaSonuc');
      if (e.key === 'Escape') { girdi.value = ''; this.kapat(); girdi.blur(); return; }
      if (!kutu) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = this.sonuclar.length;
        if (!n) return;
        this.seciliIndex = e.key === 'ArrowDown'
          ? (this.seciliIndex + 1) % n
          : (this.seciliIndex - 1 + n) % n;
        $$('.arama-oge', kutu).forEach((o, i) => o.classList.toggle('secili', i === this.seciliIndex));
        const sec = $$('.arama-oge', kutu)[this.seciliIndex];
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const hedef = this.sonuclar[this.seciliIndex >= 0 ? this.seciliIndex : 0];
        if (hedef) { this.kapat(); girdi.value = ''; girdi.blur(); hedef.git(); }
      }
    });

    // Dışarı tıklayınca kapan
    document.addEventListener('click', e => {
      if (!e.target.closest('.genel-arama')) this.kapat();
    });

    // ⌘K / Ctrl+K kısayolu
    if (!this._kisayol) {
      this._kisayol = true;
      document.addEventListener('keydown', e => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          const g = $('#genelArama');
          if (g) { g.focus(); g.select(); }
        }
      });
    }
  },

  sonucCiz(sorgu) {
    this.kapat();
    if (String(sorgu).trim().length < 2) return;

    const sarma = $('.genel-arama');
    if (!sarma) return;

    const kutu = document.createElement('div');
    kutu.className = 'arama-sonuc';
    kutu.id = 'aramaSonuc';
    kutu.setAttribute('role', 'listbox');

    if (!this.sonuclar.length) {
      kutu.innerHTML = `<div class="arama-bos">
        <div style="margin-bottom:4px">“${kacis(kirp(sorgu, 30))}” için sonuç yok</div>
        <div class="mini">İsim, telefon, mekan veya etkinlik türü deneyin</div></div>`;
    } else {
      const gruplar = {};
      this.sonuclar.forEach((s, i) => { (gruplar[s.grup] = gruplar[s.grup] || []).push({ ...s, i }); });
      kutu.innerHTML = Object.entries(gruplar).map(([ad, liste]) => `
        <div class="arama-grup-bas">${kacis(ad)}</div>
        ${liste.map(s => `
          <button class="arama-oge" data-i="${s.i}" role="option">
            <span class="avatar avatar-s" ${s.renk ? `style="background:${s.renk}18;color:${s.renk}"` : ''}>
              ${ikon(s.ikon, 'ikon-s')}</span>
            <span style="flex:1;min-width:0">
              <span class="arama-oge-bas" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${kacis(s.bas)}</span>
              ${s.alt ? `<span class="arama-oge-alt" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${kacis(s.alt)}</span>` : ''}
            </span>
            ${s.sag ? `<span class="mini kalin rakam r-kirmizi">${kacis(s.sag)}</span>` : ''}
          </button>`).join('')}`).join('');
    }

    sarma.appendChild(kutu);
    this.acik = true;

    $$('.arama-oge', kutu).forEach(b => b.addEventListener('click', () => {
      const s = this.sonuclar[Number(b.dataset.i)];
      const g = $('#genelArama');
      if (g) { g.value = ''; g.blur(); }
      this.kapat();
      if (s) s.git();
    }));
  },

  kapat() {
    const k = $('#aramaSonuc');
    if (k) k.remove();
    this.acik = false;
  },

  /** Mobil: tam ekran arama çekmecesi */
  cekmeceAc() {
    const govde = `
      <div class="genel-arama" style="max-width:none">
        <div class="arama-sarma">
          ${ikon('ara','ikon-ara')}
          <input class="arama" id="genelArama" type="search" autocomplete="off"
                 placeholder="Müşteri, telefon veya etkinlik ara…" enterkeyhint="search">
        </div>
      </div>
      <div style="min-height:280px"></div>`;
    const c = Arayuz.cekmece({ baslik: 'Ara', govde, solMetin: 'Kapat' });
    this.kur();
    setTimeout(() => { const g = $('#genelArama', c.kutu); if (g) g.focus(); }, 320);
  }
};
