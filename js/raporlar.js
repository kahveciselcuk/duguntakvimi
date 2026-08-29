/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · raporlar.js
   İşletme raporları — ciro, çekim dağılımı, tahsilat, kaynak
   ═══════════════════════════════════════════════════════════ */

const Raporlar = {
  yil: null,

  aktifYil() {
    if (!this.yil) this.yil = new Date().getFullYear();
    return this.yil;
  },

  /* ═══════════ HESAPLAMALAR ═══════════ */

  yilOzeti(yil) {
    const aylar = Array.from({ length: 12 }, (_, i) => {
      const key = `${yil}-${String(i + 1).padStart(2, '0')}`;
      const o = Hesap.ayOzeti(key);
      return { i, key, ad: AYLAR[i], kisa: AYLAR_KISA[i], ...o };
    });
    return {
      aylar,
      cekim:    aylar.reduce((t, a) => t + a.cekimSayisi, 0),
      tahsilat: aylar.reduce((t, a) => t + a.tahsilat, 0),
      gider:    aylar.reduce((t, a) => t + a.gider, 0),
      net:      aylar.reduce((t, a) => t + a.net, 0)
    };
  },

  turDagilimi(yil) {
    const say = {};
    Hesap.tumEtkinlikler()
      .filter(e => String(e.tarih).startsWith(String(yil)))
      .forEach(e => { say[e.tip] = (say[e.tip] || 0) + 1; });
    return Object.entries(say)
      .map(([tip, n]) => ({ tip, n, bilgi: etkinlikTipi(tip) }))
      .sort((a, b) => b.n - a.n);
  },

  asamaDagilimi() {
    const say = {};
    Veri.liste('musteriler').filter(m => !m.arsiv).forEach(m => {
      const a = asamaGuvenli(m.asama);
      say[a] = (say[a] || 0) + 1;
    });
    return ASAMALAR.map(a => ({ ...a, n: say[a.id] || 0 })).filter(a => a.n > 0);
  },

  ortalamaPaket() {
    const l = Veri.liste('musteriler').filter(m => !m.arsiv).map(m => Hesap.paketToplam(m)).filter(x => x > 0);
    if (!l.length) return 0;
    return Math.round(l.reduce((t, x) => t + x, 0) / l.length);
  },

  /* ═══════════ GÖRÜNÜM ═══════════ */

  ciz() {
    const kok = $('#g-raporlar');
    const yil = this.aktifYil();
    const o = this.yilOzeti(yil);
    const oncekiYil = this.yilOzeti(yil - 1);
    const turler = this.turDagilimi(yil);
    const asamalar = this.asamaDagilimi();
    const alacaklar = Hesap.alacaklar();
    const genel = Hesap.genel();
    const enYuksek = Math.max(1, ...o.aylar.map(a => Math.max(a.tahsilat, a.gider)));

    const fark = (yeni, eski) => {
      if (!eski) return null;
      return Math.round(((yeni - eski) / eski) * 100);
    };
    const farkHtml = (f, ek = 'geçen yıla göre') => {
      if (f === null || !isFinite(f)) return '';
      const artis = f >= 0;
      return `<div class="kpi-alt">
        <span class="kpi-fark ${artis ? 'artis' : 'azalis'}">
          <span class="ok">${artis ? '▲' : '▼'}</span>%${Math.abs(f)}</span>
        <span>${kacis(ek)}</span></div>`;
    };

    kok.innerHTML = `
      <div class="sayfa">
        <div class="takvim-bas">
          <div>
            <div class="takvim-ay">${yil} Raporu</div>
            <div class="kucuk sonuk" style="margin-top:2px">İşletmenin yıllık özeti</div>
          </div>
          <div class="takvim-nav">
            <button id="rpGeri" aria-label="Önceki yıl">${ikon('geri','ikon-s')}</button>
            <button id="rpIleri" aria-label="Sonraki yıl" ${yil >= new Date().getFullYear() ? 'disabled style="opacity:.35"' : ''}>${ikon('ileri','ikon-s')}</button>
          </div>
        </div>

        <div class="kpi-izgara">
          <div class="kpi">
            <div class="kpi-ust"><span class="kpi-ikon vurgu">${ikon('kamera','ikon-s')}</span>
              <span class="kpi-etiket">Toplam Çekim</span></div>
            <div class="kpi-deger rakam">${o.cekim}</div>
            ${farkHtml(fark(o.cekim, oncekiYil.cekim))}
          </div>
          <div class="kpi">
            <div class="kpi-ust"><span class="kpi-ikon yesil">${ikon('kasa','ikon-s')}</span>
              <span class="kpi-etiket">Tahsilat</span></div>
            <div class="kpi-deger orta rakam">${para(o.tahsilat)}</div>
            ${farkHtml(fark(o.tahsilat, oncekiYil.tahsilat))}
          </div>
          <div class="kpi">
            <div class="kpi-ust"><span class="kpi-ikon kirmizi">${ikon('cop','ikon-s')}</span>
              <span class="kpi-etiket">Gider</span></div>
            <div class="kpi-deger orta rakam">${para(o.gider)}</div>
            ${farkHtml(fark(o.gider, oncekiYil.gider))}
          </div>
          <div class="kpi">
            <div class="kpi-ust"><span class="kpi-ikon mavi">${ikon('grafik','ikon-s')}</span>
              <span class="kpi-etiket">Net Kazanç</span></div>
            <div class="kpi-deger orta rakam ${o.net >= 0 ? 'r-yesil' : 'r-kirmizi'}">${para(o.net)}</div>
            ${farkHtml(fark(o.net, oncekiYil.net))}
          </div>
        </div>

        <div class="iki-sutun" style="margin-top:18px">
          <div>
            <div class="bolum"><div class="bolum-bas">Aylık gelir ve gider</div>
              <div class="mini sonuk-2">
                <span class="nokta" style="background:var(--vurgu);display:inline-block;margin-right:4px"></span>Gelir
                <span class="nokta" style="background:var(--yuzey-3);display:inline-block;margin:0 4px 0 10px"></span>Gider
              </div>
            </div>
            <div class="kart">
              <div class="grafik" style="height:160px">
                ${o.aylar.map(a => `
                  <div class="grafik-sutun" title="${a.ad}: ${para(a.tahsilat)}">
                    <div style="width:100%;display:flex;gap:2px;align-items:flex-end;height:100%">
                      <div class="grafik-cubuk aktif" style="height:${Math.max(2, (a.tahsilat / enYuksek) * 100)}%"></div>
                      <div class="grafik-cubuk" style="height:${Math.max(2, (a.gider / enYuksek) * 100)}%"></div>
                    </div>
                    <span class="grafik-etiket">${a.kisa[0]}</span>
                  </div>`).join('')}
              </div>
              <div class="toplam-satir ana">
                <span>Yıl toplamı</span>
                <span class="deger rakam">${para(o.tahsilat)}</span>
              </div>
            </div>

            <div class="bolum"><div class="bolum-bas">Aylık döküm</div></div>
            <div class="tablo-sarma">
              <div class="tablo-kaydir"><table class="tablo">
                <thead><tr>
                  <th>Ay</th><th class="sag">Çekim</th><th class="sag">Tahsilat</th>
                  <th class="sag">Gider</th><th class="sag">Net</th>
                </tr></thead>
                <tbody>
                  ${o.aylar.filter(a => a.cekimSayisi || a.tahsilat || a.gider).map(a => `
                    <tr>
                      <td class="ana-hucre">${a.ad}</td>
                      <td class="sag">${a.cekimSayisi || '—'}</td>
                      <td class="sag r-yesil">${a.tahsilat ? para(a.tahsilat) : '—'}</td>
                      <td class="sag r-kirmizi">${a.gider ? para(a.gider) : '—'}</td>
                      <td class="sag kalin ${a.net >= 0 ? '' : 'r-kirmizi'}">${para(a.net)}</td>
                    </tr>`).join('') || '<tr><td colspan="5" class="ortala sonuk" style="padding:26px">Bu yıla ait kayıt yok</td></tr>'}
                </tbody>
              </table></div>
            </div>
          </div>

          <div>
            <div class="bolum"><div class="bolum-bas">Çekim türleri</div></div>
            ${turler.length ? `<div class="kart">
              ${turler.map(t => {
                const yuzde = Math.round((t.n / o.cekim) * 100);
                return `<div style="margin-bottom:13px">
                  <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:5px">
                    <span><span class="nokta" style="background:${t.bilgi.renk};margin-right:7px"></span>${kacis(t.bilgi.ad)}</span>
                    <span class="sonuk rakam">${t.n} · %${yuzde}</span></div>
                  <div class="ilerleme" style="height:5px">
                    <div class="ilerleme-dolu" style="width:${yuzde}%;background:${t.bilgi.renk}"></div></div>
                </div>`;
              }).join('')}
            </div>` : '<div class="kart ortala kucuk sonuk" style="padding:24px">Bu yıl çekim kaydı yok</div>'}

            <div class="bolum"><div class="bolum-bas">İşler hangi aşamada</div></div>
            ${asamalar.length ? `<div class="liste">
              ${asamalar.map(a => `
                <button class="satir" data-asama="${a.id}" style="min-height:46px;padding:9px 14px">
                  <span class="rozet ${ASAMA_RENK[a.grup]}">${kacis(a.kisa)}</span>
                  <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">${kacis(a.ad)}</div></div>
                  <div class="satir-sag kalin rakam">${a.n}</div>
                </button>`).join('')}
            </div>` : '<div class="kart ortala kucuk sonuk" style="padding:24px">Kayıt yok</div>'}

            <div class="bolum"><div class="bolum-bas">Özet göstergeler</div></div>
            <div class="liste">
              <div class="satir" style="min-height:46px">
                <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Ortalama paket tutarı</div></div>
                <div class="satir-sag kalin rakam">${para(this.ortalamaPaket())}</div></div>
              <div class="satir" style="min-height:46px">
                <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Bekleyen tahsilat</div></div>
                <div class="satir-sag kalin rakam ${genel.alacak > 0 ? 'r-kirmizi' : ''}">${para(genel.alacak)}</div></div>
              <div class="satir" style="min-height:46px">
                <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Borçlu müşteri</div></div>
                <div class="satir-sag kalin rakam">${alacaklar.length}</div></div>
              <div class="satir" style="min-height:46px">
                <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Tamamlanan iş</div></div>
                <div class="satir-sag kalin rakam">${Veri.liste('musteriler').filter(m => m.asama === 'teslim').length}</div></div>
              <div class="satir" style="min-height:46px">
                <div class="satir-ic"><div class="satir-bas" style="font-size:13.5px">Teslim bekleyen</div></div>
                <div class="satir-sag kalin rakam">${Isler.sayi('teslim')}</div></div>
            </div>

            ${this.kaynakHtml()}
          </div>
        </div>

        <div style="margin-top:24px">
          <button class="btn btn-hayalet" id="rpDisaAktar">${ikon('bulut','ikon-s')} Raporu CSV olarak indir</button>
        </div>
      </div>`;

    this.olaylar(kok);
  },

  kaynakHtml() {
    const dag = Hesap.kaynakDagilimi();
    if (!dag.length) return '';
    const toplam = dag.reduce((t, [, n]) => t + n, 0);
    return `<div class="bolum"><div class="bolum-bas">Müşteriler nereden geliyor</div></div>
      <div class="kart">
        ${dag.map(([k, n]) => {
          const yuzde = Math.round((n / toplam) * 100);
          return `<div style="margin-bottom:11px">
            <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:5px">
              <span>${kacis(k)}</span><span class="sonuk rakam">${n} · %${yuzde}</span></div>
            <div class="ilerleme" style="height:5px"><div class="ilerleme-dolu" style="width:${yuzde}%"></div></div>
          </div>`;
        }).join('')}
      </div>`;
  },

  olaylar(kok) {
    const g = $('#rpGeri', kok), i = $('#rpIleri', kok);
    if (g) g.addEventListener('click', () => { this.yil = this.aktifYil() - 1; this.ciz(); });
    if (i) i.addEventListener('click', () => {
      if (this.aktifYil() < new Date().getFullYear()) { this.yil = this.aktifYil() + 1; this.ciz(); }
    });

    $$('[data-asama]', kok).forEach(b => b.addEventListener('click', () => {
      Musteri.filtre = 'hepsi';
      Musteri.asamaFiltre = b.dataset.asama;
      Uygulama.git('musteriler');
    }));

    const d = $('#rpDisaAktar', kok);
    if (d) d.addEventListener('click', () => this.csvIndir());
  },

  csvIndir() {
    const yil = this.aktifYil();
    const o = this.yilOzeti(yil);
    const sat = [['Ay', 'Çekim', 'Tahsilat', 'Gider', 'Net']];
    o.aylar.forEach(a => sat.push([a.ad, a.cekimSayisi, a.tahsilat, a.gider, a.net]));
    sat.push(['TOPLAM', o.cekim, o.tahsilat, o.gider, o.net]);
    const csv = sat.map(r => r.join(';')).join('\r\n');
    dosyaIndir(`rapor-${yil}.csv`, '﻿' + csv, 'text/csv');
    Arayuz.bildir('Rapor indirildi', 'basari');
  }
};
