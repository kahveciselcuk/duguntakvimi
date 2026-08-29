/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · eposta-config.js
   ───────────────────────────────────────────────────────────
   E-posta bildirimleri. Boş bırakırsan program çalışır,
   sadece mail gitmez.

   KURULUM (ücretsiz, ~5 dakika):

   1. emailjs.com → Sign Up  (ücretsiz plan: ayda 200 mail)

   2. Email Services → Add New Service → Gmail → hesabını bağla
      → Service ID verir   (örn. service_ab12cde)

   3. Email Templates → Create New Template
      ÖNEMLİ — şu üç alanı aynen böyle doldur:
         To Email : {{alici}}
         Subject  : {{konu}}
         Content  : {{mesaj}}
      (İstersen içeriği zenginleştirmek için şu değişkenleri de
       kullanabilirsin: {{cift}} {{gelin}} {{damat}} {{telefon}}
       {{eposta}} {{tarih}} {{gun}} {{saat}} {{tur}} {{salon}}
       {{adres}} {{paket}} {{toplam}} {{odenen}} {{kalan}}
       {{not}} {{takip_link}} {{odeme_notu}})
      → Template ID verir  (örn. template_xy34fgh)

   4. Account → General → Public Key  (örn. AbCdEfGhIjKlMn)

   5. Aşağıyı doldur, sonra yayinla.command'a çift tıkla.
   ═══════════════════════════════════════════════════════════ */

const EPOSTA_AYAR = {
  servisId:       "",   // EmailJS Service ID
  sablonId:       "",   // EmailJS Template ID
  genelAnahtar:   "",   // EmailJS Public Key

  /* Bildirimlerin geleceği kendi adresin */
  studyoEpostasi: "kahveciselcuk@gmail.com",

  /* Müşteriye de otomatik e-posta gitsin mi?
     false → yalnızca sana bildirim gelir; müşteriye onayı
             WhatsApp'tan (takip bağlantısıyla birlikte) sen gönderirsin.
     true  → onaylayınca müşterinin adresine de mail gider. */
  musteriyeGonder: false
};
