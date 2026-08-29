# Düğün Takvimi — Fotoğrafçı Müşteri Takip

Düğün fotoğrafçıları için müşteri, çekim, kapora, borç ve teslimat takip programı.
iPhone'da ana ekrana eklenip normal bir uygulama gibi tam ekran çalışır.

![ikon](assets/icon-192.png)

---

## Ne yapar?

| Modül | İçerik |
|---|---|
| **Panel** | Bugünün çekimleri, yaklaşan işler, geciken ödemeler, çakışma uyarısı, aylık özet |
| **Müşteriler** | Gelin/damat bilgileri, telefon, adres, Instagram, kaynak takibi, arama ve filtreleme |
| **Çekimler** | Düğün · nişan · kına · dış çekim… tarih, salon, kuaför saati, nikah, gelin alma, ekip ataması, gün planı |
| **Paket & Sözleşme** | Kalem kalem hizmet listesi (albüm, drone, klip…), adet, fiyat, indirim, toplam |
| **Finans** | Kapora, taksit planı, tahsilat, gider, kalan borç, aylık kâr, yıllık grafik, kaynak analizi |
| **Takvim** | Aylık görünüm, **"bu tarih müsait mi?"** hızlı kontrol, çakışma uyarısı, randevular |
| **İş akışı** | Teklif → sözleşme → kapora → çekim → seçim → tasarım → matbaa → teslim (takılan işler uyarısı) |
| **Ekstra** | PIN kilidi, koyu/açık tema, WhatsApp mesaj şablonları, JSON yedek, Excel (CSV) dışa aktarma |

---

## 1. Hemen denemek

Klasördeki `index.html` dosyasına çift tıkla — tarayıcıda açılır ve çalışır.
Veriler o tarayıcının hafızasında (localStorage) tutulur.

Telefonda test etmek için bilgisayarda bir yerel sunucu başlat:

```bash
cd ~/Desktop/duguntakvimi
python3 -m http.server 8080
```

Sonra telefondan `http://<bilgisayarın-IP-adresi>:8080` adresine gir.
(IP'yi öğrenmek için: `ipconfig getifaddr en0`)

---

## 2. GitHub'da yayınlamak (ücretsiz)

```bash
cd ~/Desktop/duguntakvimi
git init
git add .
git commit -m "İlk sürüm"
git branch -M main
git remote add origin https://github.com/kahveciselcuk/duguntakvimi.git
git push -u origin main
```

Sonra GitHub'da: **Settings → Pages → Source: `main` / `(root)` → Save**

Bir iki dakika içinde adres hazır olur:
`https://kahveciselcuk.github.io/duguntakvimi/`

> ⚠️ Depo **public** ise adresi bilen herkes sayfayı açabilir.
> Verileri koruyan şey Firebase kurallarıdır (aşağıya bak) — PIN kilidi
> sadece telefonu eline alan birine karşıdır.

---

## 3. iPhone'a kurmak

1. Safari'de sitenin adresini aç
2. Alttaki **Paylaş** (kare + ok) simgesine dokun
3. **Ana Ekrana Ekle** → **Ekle**

Artık ana ekranda ikonu var, tam ekran açılıyor, internet olmadan da çalışıyor.

> Not: "Ana Ekrana Ekle" yalnızca **Safari**'de vardır (Chrome'da yoktur).

---

## 4. Firebase bağlamak (veriler buluta kaydolsun)

Bağlamazsan program çalışır ama veriler sadece o telefonda durur.
Bağlarsan telefon değişse de veriler durur, bilgisayardan da erişirsin.

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project**
2. **Build → Realtime Database → Create Database** → bölge `europe-west1` → *Start in locked mode*
3. **Build → Authentication → Get started → Email/Password**'ü aç,
   **Users** sekmesinden kendine bir kullanıcı oluştur
4. **⚙️ Project Settings → Your apps → Web (`</>`)** → verdiği bilgileri kopyala
5. `js/firebase-config.js` dosyasını aç, `FIREBASE_AYAR` içini doldur
6. **Realtime Database → Rules** sekmesine şunu yapıştır ve **Publish**:

```json
{
  "rules": {
    "duguntakvimi": {
      ".read":  "auth != null",
      ".write": "auth != null"
    }
  }
}
```

Bu kural olmadan veriyi herkes okuyabilir. Mutlaka uygula.

Uygulama içinden de: **Ayarlar → Bulut → "Firebase'i nasıl bağlarım?"**

---

## 5. Kendi domain'ine taşımak

Hosting'e sadece bu klasörün içeriğini (`index.html`, `css/`, `js/`, `assets/`,
`manifest.json`, `sw.js`) yükle — başka hiçbir şey gerekmez. Sunucu tarafı yok.

GitHub Pages'te kendi domain'ini kullanmak istersen:
**Settings → Pages → Custom domain** kısmına yaz, domain sağlayıcında
`CNAME` kaydını `kahveciselcuk.github.io` olarak ayarla.

---

## Dosya yapısı

```
duguntakvimi/
├── index.html              Ana sayfa ve ikon seti
├── manifest.json           Ana ekrana ekleme ayarları
├── sw.js                   Çevrimdışı çalışma (service worker)
├── css/
│   ├── base.css            Renkler, tipografi, sıfırlama
│   ├── layout.css          Üst bar, alt menü, kilit ekranı
│   └── components.css      Kart, form, takvim, çekmece…
├── js/
│   ├── firebase-config.js  ← Firebase bilgilerini buraya yaz
│   ├── sabitler.js         Etkinlik türleri, aşamalar, şablonlar
│   ├── yardimci.js         Tarih, para, telefon yardımcıları
│   ├── veri.js             Veri katmanı + hesaplamalar
│   ├── arayuz.js           Form üretici, çekmece, bildirim
│   ├── musteri.js          Müşteri listesi, detay, paket
│   ├── etkinlik.js         Çekim kayıtları, ekip, gün planı
│   ├── finans.js           Ödeme, taksit, gider, raporlar
│   ├── takvim.js           Aylık takvim, müsaitlik, randevu
│   ├── panel.js            Ana ekran
│   ├── ayarlar.js          Tema, PIN, yedekleme
│   └── uygulama.js         Başlatma ve yönlendirme
├── assets/                 İkonlar
└── test/duman-testi.js     Otomatik test (bkz. aşağıda)
```

## İki sayfa

| Adres | Kim görür | Ne var |
|---|---|---|
| `index.html` | **Herkes** | Tanıtım sitesi, galeri, paketler, randevu formu |
| `index.html?takip=KOD` | **Müşteri** | Kendi çekiminin hangi aşamada olduğu |
| `yonetim.html` | **Sadece sen** | Panel, müşteriler, takvim, finans, raporlar |

Yönetim paneli e-posta + şifre ister. Ana ekrana eklerken `yonetim.html`
adresini eklersen uygulama doğrudan panele açılır.

## Test

Kodda değişiklik yaptıktan sonra:

```bash
cd ~/Desktop/duguntakvimi/test
npm install jsdom
node duman-testi.js    # yönetim paneli — 121 kontrol
node site-testi.js     # tanıtım sitesi — 34 kontrol
```

Hepsi ✓ ise sorun yok.

---

## Güncelleme yaparken

`sw.js` içindeki `const SURUM = 'kare-v1'` satırındaki numarayı artır
(`kare-v2`, `kare-v3`…). Yoksa telefonlar eski sürümü göstermeye devam eder.

---

## Günlük kullanım — değişikliği yayına almak

Klasör: **`~/Desktop/duguntakvimi`**
Site:   **https://kahveciselcuk.github.io/duguntakvimi/**

Dosyalarda bir şey değiştirdikten sonra klasördeki
**`yayinla.command`** dosyasına **çift tıkla**. Gerisini kendi yapar:

1. Değişen dosyaları listeler
2. `sw.js` sürüm numarasını otomatik artırır (telefonlar yeniyi görsün diye)
3. Ne değiştiğini sorar — boş geçebilirsin
4. GitHub'a gönderir

1-2 dakika sonra site güncellenir.

> macOS ilk açılışta "geliştirici doğrulanamadı" derse: dosyaya **sağ tıkla → Aç**
> de, bir kere onayla; sonraki seferler çift tıklamak yeter.

Komut satırını tercih edersen:

```bash
cd ~/Desktop/duguntakvimi
git add -A && git commit -m "ne değişti" && git push
```
