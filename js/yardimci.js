/* ═══════════════════════════════════════════════
   KARE · yardimci.js — Genel yardımcı fonksiyonlar
   ═══════════════════════════════════════════════ */

/* ---------- DOM ---------- */
const $  = (sec, kok = document) => kok.querySelector(sec);
const $$ = (sec, kok = document) => Array.from(kok.querySelectorAll(sec));

/** HTML kaçışı — kullanıcı verisi şablona girmeden önce mutlaka kullan */
function kacis(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** SVG ikon etiketi üretir */
const ikon = (ad, sinif = '') => `<svg class="ikon ${sinif}"><use href="#i-${ad}"/></svg>`;

/** Benzersiz kimlik */
function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Tahmin edilemez takip kodu — müşteriye gönderilen linkte kullanılır */
function takipKodu() {
  const harfler = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  if (window.crypto && crypto.getRandomValues) {
    const b = new Uint8Array(28);
    crypto.getRandomValues(b);
    b.forEach(x => { s += harfler[x % harfler.length]; });
  } else {
    for (let i = 0; i < 28; i++) s += harfler[Math.floor(Math.random() * harfler.length)];
  }
  return s;
}

/** Saat aralığı çakışıyor mu? 'HH:MM' biçiminde */
function saatCakisiyor(bas1, bit1, bas2, bit2) {
  const dk = t => { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  const a1 = dk(bas1), b1 = dk(bit1), a2 = dk(bas2), b2 = dk(bit2);
  if (a1 === null || b1 === null || a2 === null || b2 === null) return false;
  return a1 < b2 && a2 < b1;
}

/** Takip bağlantısı üretir */
function takipLinki(kod) {
  const temel = location.origin + location.pathname.replace(/index\.html$/, '');
  return `${temel}?takip=${encodeURIComponent(kod)}`;
}

/* ---------- Tarih ---------- */

/** Date → "2026-08-29" */
function isoTarih(d) {
  const t = (d instanceof Date) ? d : new Date(d);
  if (isNaN(t)) return '';
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

const bugunIso = () => isoTarih(new Date());

/** "2026-08-29" → Date (yerel saat, saat dilimi kaymasız) */
function tarihCoz(iso) {
  if (!iso) return null;
  const [y, a, g] = String(iso).split('-').map(Number);
  if (!y || !a || !g) return null;
  return new Date(y, a - 1, g);
}

/** "2026-08-29" → "29 Ağustos 2026" */
function tarihYaz(iso, kisa = false) {
  const d = tarihCoz(iso);
  if (!d) return '—';
  const ay = kisa ? AYLAR_KISA[d.getMonth()] : AYLAR[d.getMonth()];
  return `${d.getDate()} ${ay} ${d.getFullYear()}`;
}

/** "2026-08-29" → "29 Ağu Cmt" */
function tarihKisa(iso) {
  const d = tarihCoz(iso);
  if (!d) return '—';
  const gunAdi = GUNLER[d.getDay()].slice(0, 3);
  return `${d.getDate()} ${AYLAR_KISA[d.getMonth()]} ${gunAdi}`;
}

/** Bugünden fark: -3 (3 gün önce), 0 (bugün), 5 (5 gün sonra) */
function gunFarki(iso) {
  const d = tarihCoz(iso);
  if (!d) return null;
  const b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((d - b) / 86400000);
}

/** "Bugün" / "Yarın" / "3 gün sonra" / "12 gün önce" */
function gunMetni(iso) {
  const f = gunFarki(iso);
  if (f === null) return '';
  if (f === 0) return 'Bugün';
  if (f === 1) return 'Yarın';
  if (f === -1) return 'Dün';
  if (f > 0)  return `${f} gün sonra`;
  return `${Math.abs(f)} gün önce`;
}

/** "14:30" doğrula/temizle */
function saatYaz(s) {
  if (!s) return '';
  const m = String(s).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return '';
  return `${String(m[1]).padStart(2, '0')}:${m[2]}`;
}

/* ---------- Para ---------- */

/** 12500 → "12.500 ₺" */
function para(n, isaret = true) {
  const s = Number(n) || 0;
  const yazi = s.toLocaleString('tr-TR', { maximumFractionDigits: 0 });
  return isaret ? `${yazi} ₺` : yazi;
}

/** Kullanıcı girdisini sayıya çevirir: "12.500,50" veya "12500" */
function sayi(v) {
  if (typeof v === 'number') return v;
  if (!v) return 0;
  const t = String(v).replace(/\s/g, '').replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '');
  return parseFloat(t) || 0;
}

/* ---------- Telefon ---------- */

/** "0532 123 45 67" → "905321234567" (WhatsApp / tel: için) */
function telTemiz(t) {
  if (!t) return '';
  let s = String(t).replace(/\D/g, '');
  if (s.startsWith('90') && s.length === 12) return s;
  if (s.startsWith('0'))  s = s.slice(1);
  if (s.length === 10)    return '90' + s;
  return s;
}

/** "5321234567" → "0532 123 45 67" */
function telYaz(t) {
  if (!t) return '';
  let s = String(t).replace(/\D/g, '');
  if (s.startsWith('90') && s.length === 12) s = s.slice(2);
  if (s.startsWith('0')) s = s.slice(1);
  if (s.length !== 10) return t;
  return `0${s.slice(0,3)} ${s.slice(3,6)} ${s.slice(6,8)} ${s.slice(8)}`;
}

/* ---------- Metin ---------- */

/** Baş harfler: "Ayşe Yılmaz" → "AY" */
function basHarf(...parcalar) {
  const kelimeler = parcalar.filter(Boolean).join(' ').trim().split(/\s+/);
  if (!kelimeler.length || !kelimeler[0]) return '?';
  if (kelimeler.length === 1) return kelimeler[0].slice(0, 2).toLocaleUpperCase('tr');
  return (kelimeler[0][0] + kelimeler[kelimeler.length - 1][0]).toLocaleUpperCase('tr');
}

/** Türkçe duyarlı arama normalleştirmesi */
function normal(s) {
  return String(s || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .trim();
}

/** Türkçe alfabetik sıralama */
const trSirala = (a, b) => String(a || '').localeCompare(String(b || ''), 'tr');

function kirp(s, n = 40) {
  const t = String(s || '');
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

/* ---------- Cihaz ---------- */

function titret(ms = 12) {
  if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
}

/** Telefon araması / WhatsApp / harita / e-posta aç */
const ac = {
  tel:  t => { const n = telTemiz(t); if (n) location.href = `tel:+${n}`; },
  wa:   (t, mesaj = '') => {
    const n = telTemiz(t);
    if (!n) return;
    const q = mesaj ? `?text=${encodeURIComponent(mesaj)}` : '';
    window.open(`https://wa.me/${n}${q}`, '_blank');
  },
  mail: (e, konu = '') => { if (e) location.href = `mailto:${e}${konu ? '?subject=' + encodeURIComponent(konu) : ''}`; },
  harita: adres => {
    if (!adres) return;
    window.open(`https://maps.apple.com/?q=${encodeURIComponent(adres)}`, '_blank');
  }
};

/** Metni panoya kopyala */
async function panoyaKopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = metin;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) {}
    ta.remove();
    return ok;
  }
}

/** Dosya indir (yedekleme) */
function dosyaIndir(adi, icerik, tur = 'application/json') {
  const blob = new Blob([icerik], { type: tur + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = adi;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Şablon içindeki {ad} {tarih} gibi yer tutucuları doldurur */
function sablonDoldur(metin, degerler) {
  return String(metin).replace(/\{(\w+)\}/g, (_, k) =>
    degerler[k] !== undefined && degerler[k] !== '' ? degerler[k] : '—');
}

/** Öğeye yumuşakça kaydır — desteklenmeyen ortamda sessizce atlar */
function kaydir(el, konum = 'start') {
  if (!el) return;
  try {
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: konum });
    }
  } catch (e) { /* önemsiz */ }
}

/** Basit gecikmeli çağrı (arama kutusu için) */
function geciktir(fn, ms = 220) {
  let z;
  return (...a) => { clearTimeout(z); z = setTimeout(() => fn(...a), ms); };
}
