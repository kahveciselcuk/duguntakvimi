/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · uygulama-site.js
   Herkese açık sitenin başlatıcısı (index.html).
   Yönetim paneli ayrı bir sayfadır: yonetim.html
   ═══════════════════════════════════════════════════════════ */

const Uygulama = {
  aktif: 'anasayfa',

  async baslat() {
    // Tanıtım sitesi asla yönetici verisi yüklemez
    Veri.sadeceZiyaretci = true;
    Tema.uygula('acik');

    // Veri değişince (dolu günler güncellenirse) sayfayı tazele
    Veri.dinle(() => this.tazele());

    await Veri.baslat();

    const p = new URLSearchParams(location.search);
    const kod = p.get('takip');

    if (kod) {
      await Takip.ac(kod);
      return;
    }

    $('#g-anasayfa').classList.add('aktif');
    Site.ciz();
  },

  /** Site yeniden çizilir — ama kullanıcı formu doldurduysa dokunulmaz */
  tazele() {
    if (!Veri.hazir) return;
    if (Arayuz._yigin.length) return;
    if (new URLSearchParams(location.search).get('takip')) return;
    if (Site.formDolu && Site.formDolu()) {
      // Randevu formu dolu: sadece takvimin doluluk bilgisini güncelle
      if (Site.takvimCiz) Site.takvimCiz();
      return;
    }
    Site.ciz();
  }
};

/* Tema yardımcısı — ayarlar.js bu sayfada yüklenmiyor */
const Tema = {
  uygula(tema) {
    document.documentElement.dataset.tema = tema;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', tema === 'koyu' ? '#131315' : '#f8f7f4');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  Uygulama.baslat().catch(e => {
    console.error('Başlatma hatası:', e);
    const kok = document.getElementById('g-anasayfa');
    if (kok) {
      kok.classList.add('aktif');
      kok.innerHTML = `<div class="takip-sayfa"><div class="takip-kart ortala">
        <div class="bos-bas">Sayfa yüklenemedi</div>
        <div class="bos-alt">Lütfen sayfayı yenileyin. Sorun sürerse bizimle iletişime geçin.</div>
        <button class="btn btn-ana" onclick="location.reload()">Yenile</button>
      </div></div>`;
    }
  });
});
