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
  apiKey:            "AIzaSyBxBQMzcYONN9FdVxlDnFg_7kSrIFOios4",
  authDomain:        "dugun-takip-uygulamasi.firebaseapp.com",
  databaseURL:       "https://dugun-takip-uygulamasi-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "dugun-takip-uygulamasi",
  storageBucket:     "dugun-takip-uygulamasi.firebasestorage.app",
  messagingSenderId: "92733903603",
  appId:             "1:92733903603:web:3d32422fd8460a995add86",
  measurementId:     "G-51ECQT4V65"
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
