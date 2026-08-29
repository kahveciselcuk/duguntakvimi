/* ═══════════════════════════════════════════════════════════
   KARE · firebase-config.js
   ───────────────────────────────────────────────────────────
   BURAYI DOLDUR.

   Firebase Console → Proje Ayarları (⚙️) → "Your apps" → Web
   uygulaması ekle. Sana verdiği bilgileri aşağıya yapıştır.

   Boş bırakırsan program yine çalışır — veriler sadece
   telefonun hafızasında (localStorage) tutulur.
   ═══════════════════════════════════════════════════════════ */

const FIREBASE_AYAR = {
  apiKey:            "",
  authDomain:        "",
  databaseURL:       "",   // https://xxx-default-rtdb.firebaseio.com
  projectId:         "",
  storageBucket:     "",
  messagingSenderId: "",
  appId:             ""
};

/* Firebase'de e-posta/şifre girişi zorunlu olsun mu?
   true  → uygulamayı açan önce e-posta + şifre ile giriş yapar
           (Firebase Console → Authentication → Sign-in method →
            Email/Password'ü etkinleştir ve bir kullanıcı ekle)
   false → giriş yok, herkes veriyi okur/yazar (kuralları açık bırakırsan) */
const FIREBASE_GIRIS_ZORUNLU = true;

/* Veritabanı kök yolu — birden fazla stüdyo/ekip aynı projede
   çalışacaksa burayı değiştirerek veriyi ayırabilirsin. */
const VERI_KOK = "duguntakvimi";
