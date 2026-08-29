/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · belge.js
   Onay belgesi (yazdır → PDF), Google Takvim bağlantısı, .ics
   ═══════════════════════════════════════════════════════════ */

const Belge = {

  /* ───────────── GOOGLE TAKVİM ───────────── */

  /** 'YYYY-MM-DD' + 'HH:MM' → '20260912T150000' (yerel saat) */
  gtTarih(iso, saat, saatEkle = 0) {
    const d = tarihCoz(iso);
    if (!d) return '';
    const m = String(saat || '').match(/^(\d{1,2}):(\d{2})/);
    let sa = m ? +m[1] : 12, dk = m ? +m[2] : 0;
    d.setHours(sa + saatEkle, dk, 0, 0);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  },

  /** Etkinlik açıklaması — takvim notuna yazılır */
  aciklama(m, e) {
    const toplam = Hesap.paketToplam(m);
    const odenen = Hesap.odenen(m.id);
    const satirlar = [
      `${etkinlikTipi(e.tip).ad} — ${Hesap.ad(m)}`,
      '',
      m.gelinAd ? `Gelin: ${[m.gelinAd, m.gelinSoyad].filter(Boolean).join(' ')}${m.gelinTel ? ' · ' + telYaz(m.gelinTel) : ''}` : '',
      m.damatAd ? `Damat: ${[m.damatAd, m.damatSoyad].filter(Boolean).join(' ')}${m.damatTel ? ' · ' + telYaz(m.damatTel) : ''}` : '',
      m.email ? `E-posta: ${m.email}` : '',
      '',
      e.salonAd ? `Mekan: ${e.salonAd}` : '',
      e.salonAdres ? `Adres: ${e.salonAdres}` : '',
      e.gelinHazirlikSaat ? `Gelin hazırlık: ${saatYaz(e.gelinHazirlikSaat)}${e.gelinHazirlikYer ? ' — ' + e.gelinHazirlikYer : ''}` : '',
      e.damatHazirlikSaat ? `Damat hazırlık: ${saatYaz(e.damatHazirlikSaat)}${e.damatHazirlikYer ? ' — ' + e.damatHazirlikYer : ''}` : '',
      e.gelinAlmaSaat ? `Gelin alma: ${saatYaz(e.gelinAlmaSaat)}` : '',
      e.nikahSaat ? `Nikah: ${saatYaz(e.nikahSaat)}${e.nikahYer ? ' — ' + e.nikahYer : ''}` : '',
      e.misafir ? `Tahmini misafir: ${e.misafir} kişi` : '',
      '',
      (m.paket && m.paket.ad) ? `Paket: ${m.paket.ad}` : '',
      toplam ? `Sözleşme: ${para(toplam)} · Ödenen: ${para(odenen)} · Kalan: ${para(Math.max(0, toplam - odenen))}` : '',
      'Ödemeler nakit olarak alınmaktadır.',
      '',
      e.not ? `Not: ${e.not}` : '',
      m.takipKodu ? `Durum takibi: ${takipLinki(m.takipKodu)}` : ''
    ];
    return satirlar.filter(x => x !== null && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  },

  /** Google Takvim'de ön doldurulmuş etkinlik açar; müşteri davetli eklenir */
  googleTakvimLinki(m, e) {
    const bas = this.gtTarih(e.tarih, e.saat || '12:00');
    const bit = this.gtTarih(e.tarih, e.saat || '12:00', 6);   // varsayılan 6 saat
    const p = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${etkinlikTipi(e.tip).ad} — ${Hesap.adKisa(m)}`,
      dates: `${bas}/${bit}`,
      details: this.aciklama(m, e),
      location: e.salonAdres || e.salonAd || '',
      ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul'
    });
    if (m.email) p.append('add', m.email);
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  },

  googleTakvimeEkle(m, e) {
    window.open(this.googleTakvimLinki(m, e), '_blank');
  },

  /** Takvim dosyası (.ics) — Apple Takvim ve Outlook için */
  icsIndir(m, e) {
    const kacisIcs = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\;')
      .replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const satirlar = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dugun Takvimi//TR',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${e.id}@duguntakvimi`,
      `DTSTAMP:${this.gtTarih(bugunIso(), '12:00')}`,
      `DTSTART:${this.gtTarih(e.tarih, e.saat || '12:00')}`,
      `DTEND:${this.gtTarih(e.tarih, e.saat || '12:00', 6)}`,
      `SUMMARY:${kacisIcs(etkinlikTipi(e.tip).ad + ' — ' + Hesap.adKisa(m))}`,
      `DESCRIPTION:${kacisIcs(this.aciklama(m, e))}`,
      e.salonAdres || e.salonAd ? `LOCATION:${kacisIcs(e.salonAdres || e.salonAd)}` : '',
      m.email ? `ATTENDEE;CN=${kacisIcs(Hesap.adKisa(m))}:mailto:${m.email}` : '',
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY',
      `DESCRIPTION:${kacisIcs('Yarın çekim: ' + Hesap.adKisa(m))}`, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean);
    dosyaIndir(`cekim-${e.tarih}.ics`, satirlar.join('\r\n'), 'text/calendar');
  },

  /* ───────────── WHATSAPP ONAY MESAJI ───────────── */

  onayMetni(m, e) {
    const toplam = Hesap.paketToplam(m);
    const kalan = Math.max(0, toplam - Hesap.odenen(m.id));
    return [
      `Merhaba ${Hesap.adKisa(m)},`, '',
      `${tarihYaz(e.tarih)} tarihli ${etkinlikTipi(e.tip).ad.toLocaleLowerCase('tr')} çekiminiz onaylanmıştır.`, '',
      e.saat ? `Saat: ${saatYaz(e.saat)}` : '',
      e.salonAd ? `Mekan: ${e.salonAd}` : '',
      (m.paket && m.paket.ad) ? `Paket: ${m.paket.ad}` : '',
      toplam ? `Sözleşme: ${para(toplam)}` : '',
      toplam && kalan ? `Kalan: ${para(kalan)}` : '',
      '', 'Ödemeler nakit olarak alınmaktadır.',
      m.takipKodu ? `\nÇekiminizin hangi aşamada olduğunu buradan takip edebilirsiniz:\n${takipLinki(m.takipKodu)}` : ''
    ].filter(Boolean).join('\n');
  },

  whatsappOnay(m, e) {
    const tel = m.gelinTel || m.damatTel;
    if (!tel) { Arayuz.bildir('Bu müşterinin telefon numarası yok', 'hata'); return; }
    ac.wa(tel, this.onayMetni(m, e));
  },

  /* ───────────── ONAY BELGESİ ───────────── */

  /** Yazdırılabilir onay belgesi açar (tarayıcıdan "PDF olarak kaydet") */
  onayBelgesi(m, e) {
    const i = Icerik.al();
    const toplam = Hesap.paketToplam(m);
    const odenen = Hesap.odenen(m.id);
    const kalan = Math.max(0, toplam - odenen);
    const kalemler = (m.paket && m.paket.kalemler) || [];

    const satir = (et, dg) => dg ? `<tr><th>${kacis(et)}</th><td>${kacis(dg)}</td></tr>` : '';

    const html = `
      <div class="belge" id="belgeAlan">
        <div class="belge-ust">
          <div>
            <div class="belge-marka">${kacis(i.studyo.ad)}</div>
            <div class="belge-marka-alt">${kacis(i.studyo.unvan)}</div>
          </div>
          <div class="belge-tarih">
            <div class="belge-no">Belge No: ${kacis(String(m.id).slice(-6).toUpperCase())}</div>
            <div>${tarihYaz(bugunIso())}</div>
          </div>
        </div>

        <h1 class="belge-baslik">Randevu Onay Belgesi</h1>
        <p class="belge-giris">Aşağıda belirtilen tarih ve koşullarla çekim rezervasyonunuz onaylanmıştır.</p>

        <div class="belge-bolum">MÜŞTERİ</div>
        <table class="belge-tablo">
          ${satir('Çift', Hesap.ad(m))}
          ${satir('Telefon', telYaz(m.gelinTel || m.damatTel))}
          ${satir('E-posta', m.email)}
        </table>

        <div class="belge-bolum">ÇEKİM</div>
        <table class="belge-tablo">
          ${satir('Organizasyon', etkinlikTipi(e.tip).ad)}
          ${satir('Tarih', `${tarihYaz(e.tarih)} · ${GUNLER[tarihCoz(e.tarih) ? tarihCoz(e.tarih).getDay() : 0]}`)}
          ${satir('Saat', e.saat ? saatYaz(e.saat) : '')}
          ${satir('Mekan', e.salonAd)}
          ${satir('Adres', e.salonAdres)}
          ${satir('Gelin hazırlık', e.gelinHazirlikSaat ? saatYaz(e.gelinHazirlikSaat) + (e.gelinHazirlikYer ? ' — ' + e.gelinHazirlikYer : '') : '')}
          ${satir('Nikah', e.nikahSaat ? saatYaz(e.nikahSaat) + (e.nikahYer ? ' — ' + e.nikahYer : '') : '')}
        </table>

        ${kalemler.length ? `
          <div class="belge-bolum">PAKET İÇERİĞİ${m.paket.ad ? ' — ' + kacis(m.paket.ad) : ''}</div>
          <table class="belge-tablo belge-kalem">
            ${kalemler.map(k => `<tr>
              <th>${kacis(k.ad)}${sayi(k.adet) > 1 ? ` <span style="opacity:.6">×${sayi(k.adet)}</span>` : ''}</th>
              <td class="sag">${para(sayi(k.adet || 1) * sayi(k.fiyat))}</td></tr>`).join('')}
            ${sayi(m.paket.indirim) ? `<tr><th>İndirim</th><td class="sag">−${para(m.paket.indirim)}</td></tr>` : ''}
          </table>` : ''}

        ${toplam ? `
          <div class="belge-bolum">ÖDEME</div>
          <table class="belge-tablo">
            <tr><th>Sözleşme tutarı</th><td class="sag">${para(toplam)}</td></tr>
            <tr><th>Alınan ödeme</th><td class="sag">${para(odenen)}</td></tr>
            <tr class="belge-toplam"><th>Kalan</th><td class="sag">${para(kalan)}</td></tr>
          </table>` : ''}

        <div class="belge-uyari">Ödemeler nakit olarak alınmaktadır.</div>

        ${m.takipKodu ? `<div class="belge-takip">
          <b>Çekiminizin durumunu takip edin</b><br>
          <span class="belge-link">${kacis(takipLinki(m.takipKodu))}</span>
        </div>` : ''}

        <div class="belge-alt">
          ${[i.studyo.telefon ? telYaz(i.studyo.telefon) : '', i.studyo.email, i.studyo.instagram, i.studyo.sehir]
            .filter(Boolean).map(kacis).join('  ·  ')}
        </div>
      </div>`;

    const c = Arayuz.cekmece({
      baslik: 'Onay Belgesi',
      govde: html + `
        <div class="btn-satir" style="margin-top:20px">
          <button class="btn btn-hayalet" id="blgWa">${ikon('wa','ikon-s')} WhatsApp'tan gönder</button>
          <button class="btn btn-ana" id="blgYazdir">${ikon('not','ikon-s')} Yazdır / PDF kaydet</button>
        </div>
        <p class="mini sonuk-2 ortala" style="margin-top:12px;line-height:1.55">
          Yazdırma penceresinde hedef olarak <b>“PDF olarak kaydet”</b> seçerseniz belge dosya olarak iner.</p>
        <div style="height:10px"></div>`,
      solMetin: 'Kapat',
      sinif: 'cekmece-genis'
    });

    $('#blgYazdir', c.kutu).addEventListener('click', () => {
      document.body.classList.add('yazdiriliyor');
      const temizle = () => { document.body.classList.remove('yazdiriliyor'); window.removeEventListener('afterprint', temizle); };
      window.addEventListener('afterprint', temizle);
      setTimeout(() => { window.print(); setTimeout(temizle, 1500); }, 120);
    });

    $('#blgWa', c.kutu).addEventListener('click', () => this.whatsappOnay(m, e));
  }
};
