#!/bin/bash
# ═══════════════════════════════════════════════════════════
#  Düğün Takvimi — Yayınla
#  Bu dosyaya ÇİFT TIKLA: değişiklikler GitHub'a gider ve
#  1-2 dakika içinde sitede görünür.
# ═══════════════════════════════════════════════════════════

cd "$(dirname "$0")" || exit 1

ADRES="https://kahveciselcuk.github.io/duguntakvimi/"

echo ""
echo "  ╭──────────────────────────────────────╮"
echo "  │        DÜĞÜN TAKVİMİ · YAYINLA       │"
echo "  ╰──────────────────────────────────────╯"
echo ""

# --- Değişiklik var mı? ---
if [ -z "$(git status --porcelain)" ] && [ -z "$(git log origin/main..HEAD 2>/dev/null)" ]; then
  echo "  Değişiklik yok — her şey zaten yayında."
  echo ""
  echo "  $ADRES"
  echo ""
  read -n 1 -s -r -p "  Kapatmak için bir tuşa bas..."
  exit 0
fi

echo "  Değişen dosyalar:"
git status --porcelain | sed 's/^/    /'
echo ""

# --- Telefonların yeni sürümü görmesi için sw.js sürümünü artır ---
if [ -f sw.js ]; then
  ESKI=$(grep -o "kare-v[0-9]*" sw.js | head -1)
  if [ -n "$ESKI" ]; then
    NO=${ESKI#kare-v}
    YENI="kare-v$((NO + 1))"
    sed -i '' "s/$ESKI/$YENI/" sw.js
    echo "  Sürüm: $ESKI  →  $YENI"
    echo ""
  fi
fi

# --- Commit mesajı ---
echo -n "  Ne değişti? (boş bırakabilirsin): "
read -r MESAJ
[ -z "$MESAJ" ] && MESAJ="Güncelleme — $(date '+%d.%m.%Y %H:%M')"

echo ""
echo "  Gönderiliyor..."
git add -A || { echo "  ✗ git add başarısız"; read -n 1 -s -r; exit 1; }
git commit -q -m "$MESAJ" || { echo "  ✗ commit başarısız"; read -n 1 -s -r; exit 1; }

if git push -q origin main 2>/dev/null; then
  echo ""
  echo "  ✓ Yayınlandı."
  echo ""
  echo "  $ADRES"
  echo ""
  echo "  Not: Sitede görünmesi 1-2 dakika sürer."
  echo "  Telefonda eskisi duruyorsa uygulamayı kapatıp aç."
else
  echo ""
  echo "  ✗ Gönderilemedi. İnternet bağlantını kontrol et."
  echo "    Sorun sürerse şunu çalıştır:  gh auth login"
fi

echo ""
read -n 1 -s -r -p "  Kapatmak için bir tuşa bas..."
echo ""
