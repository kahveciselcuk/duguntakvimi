/* ═══════════════════════════════════════════════════════════
   DÜĞÜN TAKVİMİ · takip.js
   Müşterinin kendi işini izlediği herkese açık sayfa.
   index.html?takip=KOD ile açılır. Yalnızca o çiftin
   bilgilerini gösterir; başka müşteri verisine erişilemez.
   ═══════════════════════════════════════════════════════════ */

const Takip = {

  async ac(kod) {
    const kok = $('#g-anasayfa');
    document.body.classList.add('ziyaretci');

    kok.innerHTML = `<div class="takip-sayfa">
      <div class="yukleniyor"><div class="donen"></div></div></div>`;
    kok.classList.add('aktif');

    let veri = null;
    try { veri = await Veri.takipOku(kod); }
    catch (e) { console.warn('Takip okunamadı:', e); }

    if (!veri) {
      kok.innerHTML = `<div class="takip-sayfa">
        <div class="takip-kart">
          ${Arayuz.bosDurum({
            ikon: 'ara',
            bas: 'Kayıt bulunamadı',
            alt: 'Bu takip bağlantısı geçersiz ya da kaldırılmış olabilir. Bağlantıyı size gönderen kişiyle iletişime geçin.'
          })}
          <div class="ortala"><a class="btn btn-hayalet" href="./">Ana sayfaya dön</a></div>
        </div></div>`;
      return;
    }

    this.ciz(veri, kod);
  },

  ciz(v, kod) {
    const i = Icerik.al();
    const sonAsama = v.asama === 'teslim';
    const yuzde = Math.round((v.asamaSira / v.asamaToplam) * 100);
    const yakin = (v.etkinlikler || []).find(e => e.tarih >= bugunIso()) || (v.etkinlikler || [])[0];

    $('#g-anasayfa').innerHTML = `
      <div class="takip-sayfa">
        <header class="takip-ust">
          <div class="takip-marka">
            <div class="takip-marka-ad">${kacis(i.studyo.ad)}</div>
            <div class="takip-marka-alt">${kacis(i.studyo.unvan)}</div>
          </div>
          <a class="btn btn-hayalet btn-s" href="./">Siteye git</a>
        </header>

        <div class="takip-kart">
          <div class="etiket" style="margin-bottom:10px">Çekim Durumunuz</div>
          <h1 class="baslik-xl serif" style="margin-bottom:6px">${kacis(v.ad)}</h1>
          ${yakin ? `<p class="sonuk" style="font-size:15px">
            ${kacis(yakin.tipAd)} · ${tarihYaz(yakin.tarih)}${yakin.saat ? ' · ' + kacis(saatYaz(yakin.saat)) : ''}
            ${yakin.salon ? '<br>' + kacis(yakin.salon) : ''}</p>` : ''}

          <div class="takip-durum ${sonAsama ? 'tamam' : ''}">
            <div class="takip-durum-ust">
              <span class="rozet rozet-l ${sonAsama ? 'rozet-yesil' : 'rozet-vurgu'}">${kacis(v.asamaAd)}</span>
              <span class="mini sonuk-2 rakam">${v.asamaSira} / ${v.asamaToplam} adım</span>
            </div>
            <div class="ilerleme" style="margin-top:12px">
              <div class="ilerleme-dolu ${sonAsama ? 'tamam' : ''}" style="width:${yuzde}%"></div>
            </div>
          </div>

          <div class="etiket" style="margin:26px 0 10px">Süreç</div>
          <div class="akis">
            ${ASAMALAR.map((a, n) => {
              const sinif = n < v.asamaSira - 1 ? 'tamam' : n === v.asamaSira - 1 ? 'simdi' : '';
              const t = (v.asamaTarih || {})[a.id];
              return `<div class="akis-adim ${sinif}" style="pointer-events:none">
                <span class="akis-ad">${kacis(a.ad)}</span>
                <span class="akis-tarih">${t ? tarihKisa(t) : ''}</span>
              </div>`;
            }).join('')}
          </div>

          ${(v.etkinlikler || []).length > 1 ? `
            <div class="etiket" style="margin:26px 0 10px">Çekimleriniz</div>
            <div class="liste">
              ${v.etkinlikler.map(e => `
                <div class="satir" style="cursor:default">
                  <div class="avatar avatar-s">${ikon('kamera','ikon-s')}</div>
                  <div class="satir-ic">
                    <div class="satir-bas">${kacis(e.tipAd)}</div>
                    <div class="satir-alt">${tarihKisa(e.tarih)}${e.saat ? ' · ' + kacis(saatYaz(e.saat)) : ''}${e.salon ? ' · ' + kacis(e.salon) : ''}</div>
                  </div>
                </div>`).join('')}
            </div>` : ''}

          ${v.toplam ? `
            <div class="etiket" style="margin:26px 0 10px">Ödeme Durumu</div>
            <div class="kart">
              ${v.paketAd ? `<div class="kalin" style="margin-bottom:10px">${kacis(v.paketAd)}</div>` : ''}
              <div class="toplam-satir"><span class="sonuk">Sözleşme tutarı</span>
                <span class="deger rakam">${para(v.toplam)}</span></div>
              <div class="toplam-satir"><span class="sonuk">Ödenen</span>
                <span class="deger rakam r-yesil">${para(v.odenen)}</span></div>
              <div class="toplam-satir ana"><span>Kalan</span>
                <span class="deger rakam ${v.kalan > 0.5 ? 'r-kirmizi' : 'r-yesil'}">${para(v.kalan)}</span></div>
              <div class="nakit-uyari" style="margin:16px 0 0">${ikon('kasa','ikon-s')}
                <div>${kacis(i.randevu.uyari)}</div></div>
            </div>` : ''}

          <div class="etiket" style="margin:26px 0 10px">Sorunuz mu var?</div>
          <div class="btn-satir">
            ${i.studyo.telefon ? `<button class="btn btn-hayalet" id="tkpAra">${ikon('tel','ikon-s')} Ara</button>` : ''}
            ${i.studyo.telefon ? `<button class="btn btn-hayalet" id="tkpWa">${ikon('wa','ikon-s')} WhatsApp</button>` : ''}
            ${i.studyo.email ? `<button class="btn btn-hayalet" id="tkpMail">${ikon('mail','ikon-s')} E-posta</button>` : ''}
          </div>

          <p class="mini sonuk-2 ortala" style="margin-top:26px;line-height:1.6">
            Bu sayfa size özeldir; bağlantıyı paylaşmayın.<br>
            Son güncelleme: ${v.guncelleme ? new Date(v.guncelleme).toLocaleString('tr-TR') : '—'}
          </p>
        </div>
      </div>`;

    const bagla = (s, fn) => { const e = $(s); if (e) e.addEventListener('click', fn); };
    bagla('#tkpAra',  () => ac.tel(i.studyo.telefon));
    bagla('#tkpWa',   () => ac.wa(i.studyo.telefon, `Merhaba, ${v.ad} çekimimiz hakkında bilgi almak istiyorum.`));
    bagla('#tkpMail', () => ac.mail(i.studyo.email, `${v.ad} — çekim hakkında`));
  }
};
