/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · isler.js
   Çekimlerin operasyonel listesi — üretim hattı görünümü
   ═══════════════════════════════════════════════════════════ */

const Isler = {
  filtre: 'yaklasan',
  arama: '',

  FILTRELER: [
    { id: 'yaklasan', ad: 'Yaklaşan' },
    { id: 'bugun',    ad: 'Bugün' },
    { id: 'uretim',   ad: 'Üretimde' },
    { id: 'teslim',   ad: 'Teslim bekleyen' },
    { id: 'gecmis',   ad: 'Geçmiş' },
    { id: 'hepsi',    ad: 'Tümü' }
  ],

  suzulmus(fid = this.filtre) {
    const b = bugunIso();
    let l = Hesap.tumEtkinlikler();

    l = l.filter(e => {
      const m = Veri.al('musteriler', e.musteriId);
      if (!m || m.arsiv) return false;
      const i = asamaIndex(m.asama);
      switch (fid) {
        case 'bugun':    return e.tarih === b;
        case 'yaklasan': return e.tarih >= b;
        case 'gecmis':   return e.tarih < b;
        case 'uretim':   return i >= asamaIndex('cekim') && i < asamaIndex('matbaaGeldi');
        case 'teslim':   return i >= asamaIndex('matbaaGeldi') && m.asama !== 'teslim';
        default:         return true;
      }
    });

    if (this.arama) {
      const q = normal(this.arama);
      l = l.filter(e => {
        const m = Veri.al('musteriler', e.musteriId);
        return normal([Hesap.ad(m), e.salonAd, etkinlikTipi(e.tip).ad].join(' ')).includes(q);
      });
    }

    if (fid === 'gecmis') l.reverse();
    return l;
  },

  sayi(fid) {
    const eskiArama = this.arama;
    this.arama = '';
    const n = this.suzulmus(fid).length;
    this.arama = eskiArama;
    return n;
  },

  ciz() {
    const kok = $('#g-isler');
    const liste = this.suzulmus();

    const cipler = this.FILTRELER.map(f => {
      const n = this.sayi(f.id);
      return `<button class="cip ${this.filtre === f.id ? 'aktif' : ''}" data-f="${f.id}">
        ${kacis(f.ad)}${n ? ` <span class="cip-sayi">${n}</span>` : ''}</button>`;
    }).join('');

    kok.innerHTML = `
      <div class="sayfa">
        <div class="filtre-satir" style="display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap">
          <div class="arama-sarma" style="flex:1;min-width:220px">
            ${ikon('ara','ikon-ara')}
            <input class="arama" id="islerArama" type="search" placeholder="İş ara…"
                   value="${kacis(this.arama)}" autocomplete="off">
            ${this.arama ? `<button class="arama-temizle" id="islerTemizle" aria-label="Temizle">${ikon('kapat','ikon-s')}</button>` : ''}
          </div>
          <button class="btn btn-ana sadece-genis" id="isEkle">${ikon('arti','ikon-s')} Yeni İş</button>
        </div>

        <div class="cip-satir" style="margin-bottom:16px">${cipler}</div>

        ${liste.length ? this.tabloHtml(liste) + this.kartlarHtml(liste)
          : Arayuz.bosDurum({
              ikon: 'is',
              bas: this.arama ? 'Sonuç bulunamadı' : 'Bu listede iş yok',
              alt: this.arama ? 'Farklı bir arama deneyin.'
                : 'Yeni bir çekim ekleyerek üretim hattını takip etmeye başlayın.',
              btnMetin: this.arama ? '' : 'Yeni iş ekle', btnId: 'isEkleBos'
            })}
      </div>
      <button class="fab" id="islerFab" aria-label="Yeni iş">${ikon('arti')}</button>`;

    this.olaylar(kok);
  },

  tabloHtml(liste) {
    return `<div class="tablo-sarma sadece-genis">
      <div class="tablo-kaydir"><table class="tablo">
        <thead><tr>
          <th style="width:112px">Tarih</th>
          <th>Müşteri</th>
          <th>Tür</th>
          <th>Mekan</th>
          <th>Aşama</th>
          <th class="sag">Kalan</th>
        </tr></thead>
        <tbody>
          ${liste.map(e => {
            const m = Veri.al('musteriler', e.musteriId);
            const tip = etkinlikTipi(e.tip);
            const kalan = m ? Hesap.kalan(m.id) : 0;
            const f = gunFarki(e.tarih);
            return `<tr data-etkinlik="${e.id}" tabindex="0">
              <td>
                <div class="kalin rakam" style="font-size:13px">${tarihKisa(e.tarih)}</div>
                <div class="mini sonuk-2">${f >= 0 ? gunMetni(e.tarih) : ''}</div>
              </td>
              <td class="ana-hucre">${kacis(m ? Hesap.ad(m) : '—')}
                ${e.saat ? `<div class="mini sonuk-2 rakam">${kacis(saatYaz(e.saat))}</div>` : ''}</td>
              <td><span class="rozet" style="background:${tip.soft};color:${tip.renk}">${kacis(tip.ad)}</span></td>
              <td class="sonuk">${kacis(kirp(e.salonAd || '—', 26))}</td>
              <td>${m ? `<span class="rozet ${asamaSinif(m.asama)}">${kacis(asamaKisa(m.asama))}</span>` : ''}</td>
              <td class="sag ${kalan > 0.5 ? 'r-kirmizi kalin' : 'sonuk-2'}">${kalan > 0.5 ? para(kalan) : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>
    </div>`;
  },

  kartlarHtml(liste) {
    return `<div class="liste sadece-dar">
      ${liste.map(e => {
        const m = Veri.al('musteriler', e.musteriId);
        const tip = etkinlikTipi(e.tip);
        const d = tarihCoz(e.tarih);
        const kalan = m ? Hesap.kalan(m.id) : 0;
        return `<button class="satir" data-etkinlik="${e.id}">
          <div class="tarih-blok ${e.tarih === bugunIso() ? 'bugun' : ''}">
            <div class="gun">${d ? d.getDate() : '–'}</div>
            <div class="ay">${d ? AYLAR_KISA[d.getMonth()] : ''}</div>
          </div>
          <div class="satir-ic">
            <div class="satir-bas">${kacis(m ? Hesap.ad(m) : '—')}</div>
            <div class="satir-alt">
              <span class="nokta" style="background:${tip.renk}"></span>
              ${kacis(tip.ad)}${e.salonAd ? ' · ' + kacis(kirp(e.salonAd, 18)) : ''}
            </div>
          </div>
          <div class="satir-sag">
            ${m ? `<div class="rozet ${asamaSinif(m.asama)}">${kacis(asamaKisa(m.asama))}</div>` : ''}
            ${kalan > 0.5 ? `<div class="mini r-kirmizi kalin rakam" style="margin-top:4px">${para(kalan)}</div>` : ''}
          </div>
        </button>`;
      }).join('')}
    </div>`;
  },

  olaylar(kok) {
    const ar = $('#islerArama', kok);
    if (ar) ar.addEventListener('input', geciktir(e => {
      this.arama = e.target.value;
      const y = window.scrollY;
      this.ciz();
      const yeni = $('#islerArama');
      if (yeni) { yeni.focus(); yeni.setSelectionRange(yeni.value.length, yeni.value.length); }
      window.scrollTo(0, y);
    }, 240));

    const tm = $('#islerTemizle', kok);
    if (tm) tm.addEventListener('click', () => { this.arama = ''; this.ciz(); });

    $$('.cip[data-f]', kok).forEach(b => b.addEventListener('click', () => {
      this.filtre = b.dataset.f; titret(); this.ciz();
    }));

    $$('[data-etkinlik]', kok).forEach(b => {
      b.addEventListener('click', () => Etkinlik.detayAc(b.dataset.etkinlik));
      b.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Etkinlik.detayAc(b.dataset.etkinlik); }
      });
    });

    ['#isEkle', '#isEkleBos', '#islerFab'].forEach(s => {
      const e = $(s, kok);
      if (e) e.addEventListener('click', () => Etkinlik.formAc());
    });
  }
};
