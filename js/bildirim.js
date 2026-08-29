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

  /** Ziyaretçi talep gönderdiğinde çağrılır. Hata olsa bile akışı durdurmaz. */
  async talepGeldi(t) {
    if (!this.ayarliMi()) return false;

    const tip = etkinlikTipi(t.tip);
    const govde = {
      service_id:  EPOSTA_AYAR.servisId,
      template_id: EPOSTA_AYAR.sablonId,
      user_id:     EPOSTA_AYAR.genelAnahtar,
      template_params: {
        gelin:   t.gelinAd || '—',
        damat:   t.damatAd || '—',
        cift:    [t.gelinAd, t.damatAd].filter(Boolean).join(' & ') || '—',
        telefon: telYaz(t.telefon) || '—',
        eposta:  t.email || '—',
        tarih:   t.tarih ? tarihYaz(t.tarih) : '—',
        tur:     tip ? tip.ad : '—',
        paket:   t.paket || 'Belirtilmedi',
        salon:   t.salon || '—',
        not:     t.not || '—',
        gonderim: new Date().toLocaleString('tr-TR')
      }
    };

    try {
      const yanit = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(govde)
      });
      if (!yanit.ok) {
        console.warn('E-posta gönderilemedi:', yanit.status, await yanit.text());
        return false;
      }
      return true;
    } catch (e) {
      console.warn('E-posta gönderilemedi:', e);
      return false;
    }
  }
};
