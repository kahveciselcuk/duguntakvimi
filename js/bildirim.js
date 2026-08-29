/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · bildirim.js
   Yeni randevu talebi geldiğinde e-posta gönderir (EmailJS).
   Ayarlanmamışsa sessizce atlanır — akış hiç bozulmaz.
   ═══════════════════════════════════════════════════════════ */

const Bildirim = {

  ayarliMi() {
    return typeof EPOSTA_AYAR !== 'undefined'
        && !!EPOSTA_AYAR.servisId
        && !!EPOSTA_AYAR.sablonId
        && !!EPOSTA_AYAR.genelAnahtar;
  },

  /** EmailJS'e tek bir mail gönderir */
  async gonder(parametreler) {
    if (!this.ayarliMi()) return false;
    try {
      const yanit = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id:  EPOSTA_AYAR.servisId,
          template_id: EPOSTA_AYAR.sablonId,
          user_id:     EPOSTA_AYAR.genelAnahtar,
          template_params: parametreler
        })
      });
      if (!yanit.ok) { console.warn('E-posta gönderilemedi:', yanit.status, await yanit.text()); return false; }
      return true;
    } catch (e) { console.warn('E-posta gönderilemedi:', e); return false; }
  },

  /** Randevu onaylandığında bildirim */
  async onayGonder(m, e) {
    if (!this.ayarliMi()) return { musteri: false, studyo: false };

    const tip = etkinlikTipi(e.tip);
    const toplam = Hesap.paketToplam(m);
    const odenen = Hesap.odenen(m.id);
    const link = m.takipKodu ? takipLinki(m.takipKodu) : '';

    const ortak = {
      cift:    Hesap.ad(m),
      gelin:   [m.gelinAd, m.gelinSoyad].filter(Boolean).join(' ') || '—',
      damat:   [m.damatAd, m.damatSoyad].filter(Boolean).join(' ') || '—',
      telefon: telYaz(m.gelinTel || m.damatTel) || '—',
      eposta:  m.email || '—',
      tur:     tip.ad,
      tarih:   tarihYaz(e.tarih),
      gun:     GUNLER[tarihCoz(e.tarih) ? tarihCoz(e.tarih).getDay() : 0],
      saat:    e.saat ? saatYaz(e.saat) : 'Belirlenecek',
      salon:   e.salonAd || '—',
      adres:   e.salonAdres || '—',
      paket:   (m.paket && m.paket.ad) || 'Belirlenecek',
      toplam:  toplam ? para(toplam) : 'Görüşülecek',
      odenen:  para(odenen),
      kalan:   para(Math.max(0, toplam - odenen)),
      not:     e.not || m.not || '—',
      takip_link: link,
      odeme_notu: 'Ödemeler nakit olarak alınmaktadır.'
    };

    const sonuc = { musteri: false, studyo: false };

    if (m.email && EPOSTA_AYAR.musteriyeGonder === true) {
      sonuc.musteri = await this.gonder({
        ...ortak,
        alici: m.email,
        alici_adi: Hesap.adKisa(m),
        konu: `Randevunuz onaylandı — ${tarihYaz(e.tarih)}`,
        mesaj: [
          `Merhaba ${Hesap.adKisa(m)},`, '',
          `${tarihYaz(e.tarih)} tarihli ${tip.ad.toLocaleLowerCase('tr')} çekiminiz onaylanmıştır.`, '',
          `Tarih: ${tarihYaz(e.tarih)} ${GUNLER[tarihCoz(e.tarih) ? tarihCoz(e.tarih).getDay() : 0]}`,
          e.saat ? `Saat: ${saatYaz(e.saat)}` : '',
          e.salonAd ? `Mekan: ${e.salonAd}` : '',
          (m.paket && m.paket.ad) ? `Paket: ${m.paket.ad}` : '',
          toplam ? `Sözleşme tutarı: ${para(toplam)}` : '',
          '', 'Ödemeler nakit olarak alınmaktadır.',
          link ? `\nÇekiminizin hangi aşamada olduğunu buradan takip edebilirsiniz:\n${link}` : ''
        ].filter(Boolean).join('\n')
      });
    }

    const studyoAdresi = (EPOSTA_AYAR.studyoEpostasi || '').trim();
    if (studyoAdresi) {
      sonuc.studyo = await this.gonder({
        ...ortak,
        alici: studyoAdresi,
        alici_adi: Icerik.al().studyo.ad,
        konu: `Randevu onaylandı — ${Hesap.adKisa(m)} · ${tarihYaz(e.tarih)}`,
        mesaj: [
          `${Hesap.ad(m)} çiftinin randevusu onaylandı.`, '',
          `Tür: ${tip.ad}`,
          `Tarih: ${tarihYaz(e.tarih)}${e.saat ? ' · ' + saatYaz(e.saat) : ''}`,
          `Telefon: ${telYaz(m.gelinTel || m.damatTel) || '—'}`,
          `E-posta: ${m.email || '—'}`,
          e.salonAd ? `Mekan: ${e.salonAd}` : '',
          (m.paket && m.paket.ad) ? `Paket: ${m.paket.ad}` : '',
          toplam ? `Sözleşme: ${para(toplam)} · Kalan: ${para(Math.max(0, toplam - odenen))}` : '',
          link ? `\nMüşteri takip bağlantısı: ${link}` : ''
        ].filter(Boolean).join('\n')
      });
    }

    return sonuc;
  },

  /** Ziyaretçi talep gönderdiğinde çağrılır. Hata olsa bile akışı durdurmaz. */
  async talepGeldi(t) {
    if (!this.ayarliMi()) return false;

    const tip = etkinlikTipi(t.tip);
    const cift = [t.gelinAd, t.damatAd].filter(Boolean).join(' & ') || '—';
    return this.gonder({
      alici:   (EPOSTA_AYAR.studyoEpostasi || '').trim(),
      alici_adi: Icerik.al().studyo.ad,
      konu:    `Yeni randevu talebi — ${cift}`,
      gelin:   t.gelinAd || '—',
      damat:   t.damatAd || '—',
      cift,
      telefon: telYaz(t.telefon) || '—',
      eposta:  t.email || '—',
      tarih:   t.tarih ? tarihYaz(t.tarih) : '—',
      saat:    t.saatTercihi ? saatYaz(t.saatTercihi) : 'Belirtilmedi',
      tur:     tip ? tip.ad : '—',
      paket:   t.paket || 'Belirtilmedi',
      salon:   t.salon || '—',
      not:     t.not || '—',
      takip_link: '',
      odeme_notu: 'Ödemeler nakit olarak alınmaktadır.',
      mesaj: [
        `Siteden yeni bir randevu talebi geldi.`, '',
        `Çift: ${cift}`,
        `Telefon: ${telYaz(t.telefon) || '—'}`,
        `E-posta: ${t.email || '—'}`,
        `Tarih: ${t.tarih ? tarihYaz(t.tarih) : '—'}${t.saatTercihi ? ' · ' + saatYaz(t.saatTercihi) : ''}`,
        `Tür: ${tip ? tip.ad : '—'}`,
        `Paket: ${t.paket || 'Belirtilmedi'}`,
        t.salon ? `Mekan: ${t.salon}` : '',
        t.not ? `Not: ${t.not}` : ''
      ].filter(Boolean).join('\n'),
      gonderim: new Date().toLocaleString('tr-TR')
    });
  }
};
