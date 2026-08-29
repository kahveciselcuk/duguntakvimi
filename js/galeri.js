/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · galeri.js
   ───────────────────────────────────────────────────────────
   BU DOSYA OTOMATİK ÜRETİLİR — elle düzenleme.

   Fotoğraf eklemek için:
     1. Fotoğrafları bir klasöre koy
     2. "fotograflari-hazirla.command" dosyasına çift tıkla
     3. Klasörü sürükleyip bırak
   Betik fotoğrafları küçültür, assets/galeri/ içine koyar ve
   bu dosyayı yeniden yazar.
   ═══════════════════════════════════════════════════════════ */

const GALERI = [];

/* Kapakta dönecek fotoğraflar (galeriden ilk N tanesi kullanılır) */
const KAPAK_SAYISI = 5;
