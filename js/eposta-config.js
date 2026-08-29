/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · eposta-config.js
   ───────────────────────────────────────────────────────────
   Yeni randevu talebi geldiğinde mail kutuna bildirim düşsün
   istiyorsan burayı doldur. Boş bırakırsan sorun olmaz —
   talepler yine panelde görünür, sadece mail gelmez.

   KURULUM (5 dakika, ücretsiz):
     1. emailjs.com → Sign Up (ücretsiz plan: ayda 200 mail)
     2. Email Services → Add New Service → Gmail → hesabını bağla
        → sana bir Service ID verir  (örn. service_ab12cde)
     3. Email Templates → Create New Template
        Konu   : Yeni randevu talebi — {{gelin}}
        İçerik : aşağıdaki değişkenleri kullanabilirsin
                 {{gelin}} {{damat}} {{telefon}} {{eposta}}
                 {{tarih}} {{tur}} {{paket}} {{salon}} {{not}}
        "To Email" alanına kendi mail adresini yaz
        → sana bir Template ID verir  (örn. template_xy34fgh)
     4. Account → General → Public Key  (örn. AbCdEfGhIjKlMn)
     5. Üçünü aşağıya yapıştır ve yayinla.command'a çift tıkla
   ═══════════════════════════════════════════════════════════ */

const EPOSTA_AYAR = {
  servisId:  "",   // EmailJS Service ID
  sablonId:  "",   // EmailJS Template ID
  genelAnahtar: "" // EmailJS Public Key
};
