/* ═══════════════════════════════════════════════════════════
   KARE · arayuz.js — Arayüz araçları
   Bildirim, alt çekmece, form üretici, onay, eylem listesi
   ═══════════════════════════════════════════════════════════ */

const Arayuz = {

  /* ─────────── Bildirim (toast) ─────────── */
  bildir(metin, tur = 'bilgi', sure = 2600) {
    const kok = $('#bildirimKok');
    if (!kok) return;
    const el = document.createElement('div');
    el.className = `bildirim ${tur}`;
    const ik = tur === 'basari' ? 'tik' : tur === 'hata' ? 'uyari' : '';
    el.innerHTML = (ik ? ikon(ik, 'ikon-s') : '') + `<span>${kacis(metin)}</span>`;
    kok.appendChild(el);
    setTimeout(() => {
      el.classList.add('cikis');
      setTimeout(() => el.remove(), 220);
    }, sure);
  },

  /* ─────────── Alt çekmece altyapısı ─────────── */
  _yigin: [],

  cekmece({ baslik, govde, solMetin = 'İptal', sagMetin = '', onSag = null, onKapat = null, sinif = '' }) {
    const perde = document.createElement('div');
    perde.className = 'perde';

    const kutu = document.createElement('div');
    kutu.className = `cekmece ${sinif}`;
    kutu.innerHTML = `
      <div class="cekmece-tut"></div>
      <div class="cekmece-bas">
        <button class="cekmece-iptal" type="button">${kacis(solMetin)}</button>
        <h2>${kacis(baslik || '')}</h2>
        ${sagMetin ? `<button class="cekmece-kaydet" type="button">${kacis(sagMetin)}</button>` : '<span></span>'}
      </div>
      <div class="cekmece-govde"></div>`;

    const govdeEl = $('.cekmece-govde', kutu);
    if (typeof govde === 'string') govdeEl.innerHTML = govde;
    else if (govde instanceof Node) govdeEl.appendChild(govde);

    const kok = $('#sayfaKok');
    kok.appendChild(perde);
    kok.appendChild(kutu);

    requestAnimationFrame(() => {
      perde.classList.add('gorunur');
      kutu.classList.add('gorunur');
    });

    const kapat = (sonuc) => {
      perde.classList.remove('gorunur');
      kutu.classList.remove('gorunur');
      setTimeout(() => { perde.remove(); kutu.remove(); }, 300);
      this._yigin = this._yigin.filter(x => x.kutu !== kutu);
      if (onKapat) onKapat(sonuc);
      // Son çekmece de kapandıysa arkadaki görünümü güncelle
      if (!this._yigin.length) {
        setTimeout(() => {
          if (!this._yigin.length && typeof Uygulama !== 'undefined') Uygulama.tazele();
        }, 320);
      }
    };

    perde.addEventListener('click', () => kapat());
    $('.cekmece-iptal', kutu).addEventListener('click', () => kapat());

    const kacisTusu = e => { if (e.key === 'Escape') { kapat(); document.removeEventListener('keydown', kacisTusu); } };
    document.addEventListener('keydown', kacisTusu);
    if (sagMetin && onSag) {
      $('.cekmece-kaydet', kutu).addEventListener('click', () => onSag(kapat, kutu));
    }

    // Aşağı sürükleyerek kapatma — yalnızca başlık şeridinden
    let baslangic = null;
    [$('.cekmece-tut', kutu), $('.cekmece-bas', kutu)].forEach(el => {
      el.addEventListener('touchstart', e => {
        if (e.target.closest('button')) return;
        baslangic = e.touches[0].clientY;
      }, { passive: true });
    });
    kutu.addEventListener('touchmove', e => {
      if (baslangic === null) return;
      const fark = e.touches[0].clientY - baslangic;
      if (fark > 0) kutu.style.transform = `translateY(${fark}px)`;
    }, { passive: true });
    kutu.addEventListener('touchend', () => {
      if (baslangic === null) return;
      const m = kutu.style.transform.match(/([\d.]+)px/);
      kutu.style.transform = '';
      if (m && parseFloat(m[1]) > 110) kapat();
      baslangic = null;
    });

    this._yigin.push({ kutu, kapat });
    return { kutu, govde: govdeEl, kapat };
  },

  ustCekmeceyiKapat() {
    const u = this._yigin.at(-1);
    if (u) { u.kapat(); return true; }
    return false;
  },

  /* ─────────── Eylem listesi ─────────── */
  eylemler(baslik, secenekler) {
    const html = `<div class="eylemler">${secenekler.map((s, i) =>
      `<button class="eylem ${s.tehlike ? 'tehlike' : ''}" data-i="${i}">
         ${s.ikon ? ikon(s.ikon) : ''}<span>${kacis(s.ad)}</span>
       </button>`).join('')}</div>`;

    const c = this.cekmece({ baslik, govde: html, solMetin: 'Kapat' });
    $$('.eylem', c.kutu).forEach(b => {
      b.addEventListener('click', () => {
        const s = secenekler[Number(b.dataset.i)];
        c.kapat();
        setTimeout(() => s.fn && s.fn(), 180);
      });
    });
    return c;
  },

  /* ─────────── Onay penceresi ─────────── */
  onay({ baslik, metin, onayMetin = 'Onayla', tehlike = false }) {
    return new Promise(coz => {
      const html = `
        <p class="kucuk sonuk" style="line-height:1.55;margin-bottom:20px">${kacis(metin)}</p>
        <div class="btn-satir" style="margin-bottom:8px">
          <button class="btn btn-hayalet" id="oIptal">Vazgeç</button>
          <button class="btn ${tehlike ? 'btn-tehlike' : 'btn-ana'}" id="oTamam">${kacis(onayMetin)}</button>
        </div>`;
      let verildi = false;
      const c = this.cekmece({
        baslik, govde: html, solMetin: 'Kapat',
        onKapat: () => { if (!verildi) coz(false); }
      });
      $('#oIptal', c.kutu).addEventListener('click', () => { verildi = true; c.kapat(); coz(false); });
      $('#oTamam', c.kutu).addEventListener('click', () => { verildi = true; c.kapat(); coz(true); });
    });
  },

  /* ═══════════════════════════════════════════
     Form üretici
     alanlar: [{ ad, etiket, tip, secenekler, ipucu,
                 yarim, zorunlu, placeholder, varsayilan }]
     tip: metin | alan | tel | eposta | sayi | para | tarih | saat
          | secim | anahtar | baslik | ozel
     ═══════════════════════════════════════════ */
  form({ baslik, alanlar, degerler = {}, kaydetMetin = 'Kaydet', onKaydet, ekstra = '', sil = null, silMetin = 'Sil' }) {
    const dg = { ...degerler };

    const alanHtml = a => {
      const d = dg[a.ad] !== undefined && dg[a.ad] !== null ? dg[a.ad] : (a.varsayilan ?? '');
      const et = `<label class="alan-etiket" for="f_${a.ad}">${kacis(a.etiket)}${a.zorunlu ? ' <span class="zorunlu">*</span>' : ''}</label>`;
      const ph = a.placeholder ? ` placeholder="${kacis(a.placeholder)}"` : '';
      const ip = a.ipucu ? `<div class="alan-ipucu">${kacis(a.ipucu)}</div>` : '';
      let icerik = '';

      switch (a.tip) {
        case 'baslik':
          return `<div class="form-bolum"><span class="form-bolum-bas">${kacis(a.etiket)}</span></div>`;

        case 'ozel':
          return `<div class="alan ${a.yarim ? 'yarim' : 'tam'}" id="ozel_${a.ad}">${a.html || ''}</div>`;

        case 'alan':
          icerik = `<textarea class="girdi" id="f_${a.ad}" name="${a.ad}"${ph} rows="3">${kacis(d)}</textarea>`;
          break;

        case 'secim': {
          const sec = (a.secenekler || []).map(o => {
            const [v, l] = Array.isArray(o) ? o : [o, o];
            return `<option value="${kacis(v)}"${String(d) === String(v) ? ' selected' : ''}>${kacis(l)}</option>`;
          }).join('');
          icerik = `<select class="girdi" id="f_${a.ad}" name="${a.ad}">${a.bosSecenek !== false ? `<option value="">${kacis(a.bosMetin || 'Seçiniz')}</option>` : ''}${sec}</select>`;
          break;
        }

        case 'anahtar':
          return `<div class="alan ${a.yarim ? 'yarim' : 'tam'}">
            <div class="anahtar-satir">
              <div class="anahtar-bilgi">
                <div class="anahtar-bas">${kacis(a.etiket)}</div>
                ${a.ipucu ? `<div class="anahtar-alt">${kacis(a.ipucu)}</div>` : ''}
              </div>
              <button type="button" class="anahtar ${d ? 'acik' : ''}" id="f_${a.ad}" data-ad="${a.ad}" role="switch" aria-checked="${d ? 'true' : 'false'}"></button>
            </div></div>`;

        case 'para':
          icerik = `<div class="girdi-onek"><span class="onek">₺</span>
            <input class="girdi rakam" id="f_${a.ad}" name="${a.ad}" type="text" inputmode="decimal" value="${d === '' ? '' : kacis(d)}"${ph}></div>`;
          break;

        case 'sayi':
          icerik = `<input class="girdi rakam" id="f_${a.ad}" name="${a.ad}" type="number" inputmode="numeric" value="${kacis(d)}"${ph}>`;
          break;

        case 'tarih':
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="date" value="${kacis(d)}">`;
          break;

        case 'saat':
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="time" value="${kacis(d)}">`;
          break;

        case 'tel':
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="tel" inputmode="tel" autocomplete="tel" value="${kacis(d)}"${ph}>`;
          break;

        case 'eposta':
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="email" inputmode="email" autocomplete="email" value="${kacis(d)}"${ph}>`;
          break;

        case 'sifre':
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="password" value="${kacis(d)}"${ph}>`;
          break;

        default:
          icerik = `<input class="girdi" id="f_${a.ad}" name="${a.ad}" type="text" value="${kacis(d)}"${ph}>`;
      }
      return `<div class="alan ${a.yarim ? 'yarim' : 'tam'}">${et}${icerik}${ip}</div>`;
    };

    const govde = `
      <div class="alan-izgara">${alanlar.map(alanHtml).join('')}</div>
      ${ekstra}
      ${sil ? `<button class="btn btn-tehlike btn-tam" id="formSil" style="margin-top:22px">${ikon('cop','ikon-s')} ${kacis(silMetin)}</button>` : ''}
      <div style="height:8px"></div>`;

    const c = this.cekmece({
      baslik,
      govde,
      sagMetin: kaydetMetin,
      onSag: (kapat, kutu) => {
        const sonuc = {};
        let eksik = null;

        alanlar.forEach(a => {
          if (a.tip === 'baslik' || a.tip === 'ozel') return;
          const el = $(`#f_${a.ad}`, kutu);
          if (!el) return;
          let v;
          if (a.tip === 'anahtar')      v = el.classList.contains('acik');
          else if (a.tip === 'para')    v = sayi(el.value);
          else if (a.tip === 'sayi')    v = el.value === '' ? '' : Number(el.value);
          else                          v = el.value.trim();
          if (a.zorunlu && (v === '' || v === null || v === undefined)) eksik = eksik || a;
          sonuc[a.ad] = v;
        });

        if (eksik) {
          $$('.alan-hata', kutu).forEach(h => h.remove());
          $$('.girdi.hatali', kutu).forEach(g => g.classList.remove('hatali'));
          const el = $(`#f_${eksik.ad}`, kutu);
          if (el) {
            el.classList.add('hatali');
            const h = document.createElement('div');
            h.className = 'alan-hata';
            h.innerHTML = `${ikon('uyari','ikon-s')}<span>Bu alan zorunlu</span>`;
            (el.closest('.alan') || el.parentElement).appendChild(h);
            el.focus();
            if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            el.addEventListener('input', () => {
              el.classList.remove('hatali');
              const v = el.closest('.alan');
              if (v) { const x = $('.alan-hata', v); if (x) x.remove(); }
            }, { once: true });
          } else {
            this.bildir(`"${eksik.etiket}" alanı zorunlu`, 'hata');
          }
          return;
        }
        const kaydetBtn = $('.cekmece-kaydet', kutu);
        if (kaydetBtn) kaydetBtn.classList.add('yukleniyor-btn');
        let devam;
        try { devam = onKaydet(sonuc, kutu, kapat); }
        finally { if (kaydetBtn) kaydetBtn.classList.remove('yukleniyor-btn'); }
        if (devam !== false) kapat();
      }
    });

    // Anahtar düğmeleri
    $$('.anahtar', c.kutu).forEach(b => {
      b.addEventListener('click', () => {
        b.classList.toggle('acik');
        b.setAttribute('aria-checked', b.classList.contains('acik') ? 'true' : 'false');
        titret(8);
      });
    });

    // İlk metin alanına odaklan (masaüstünde)
    if (window.matchMedia('(min-width: 720px)').matches) {
      const ilk = $('.girdi', c.kutu);
      if (ilk) setTimeout(() => ilk.focus(), 320);
    }

    return c;
  },

  /* ─────────── Görünüm/başlık yönetimi ─────────── */
  ubar({ baslik, sol = '', sag = '' }) {
    $('#ubarBaslik').textContent = baslik || '';
    $('#ubarSol').innerHTML = sol;
    $('#ubarSag').innerHTML = sag;
  },

  /** Geri butonu HTML'i */
  geriBtn(id = 'ubarGeri') {
    return `<button class="ubar-btn" id="${id}" aria-label="Geri">${ikon('geri')}</button>`;
  },

  ekleBtn(id = 'ubarEkle') {
    return `<button class="ubar-btn vurgulu" id="${id}" aria-label="Ekle">${ikon('arti')}</button>`;
  },

  /* ─────────── Ortak parçalar ─────────── */
  bosDurum({ ikon: ik = 'users', bas, alt, btnMetin, btnId }) {
    return `<div class="bos-durum">
      <div class="bos-ikon">${ikon(ik)}</div>
      <div class="bos-bas">${kacis(bas)}</div>
      ${alt ? `<div class="bos-alt">${kacis(alt)}</div>` : ''}
      ${btnMetin ? `<button class="btn btn-ana" id="${btnId}">${ikon('arti','ikon-s')} ${kacis(btnMetin)}</button>` : ''}
    </div>`;
  },

  stat(etiket, deger, alt = '', sinif = '') {
    return `<div class="stat">
      <div class="stat-etiket">${kacis(etiket)}</div>
      <div class="stat-deger ${sinif}">${deger}</div>
      ${alt ? `<div class="stat-alt">${kacis(alt)}</div>` : ''}
    </div>`;
  },

  bolum(baslik, eylemHtml = '') {
    return `<div class="bolum"><div class="bolum-bas">${kacis(baslik)}</div>${eylemHtml}</div>`;
  }
};
