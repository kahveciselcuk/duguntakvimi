#!/bin/bash
# ═══════════════════════════════════════════════════════════
#  Düğün Takvimi — Galeri fotoğraflarını hazırla
#
#  ÇİFT TIKLA, sonra fotoğrafların olduğu KLASÖRÜ pencereye
#  sürükleyip bırak ve Enter'a bas.
#
#  Betik ne yapar:
#   • Fotoğrafları web boyutuna küçültür (macOS'un sips aracıyla)
#   • Büyük (1600px) ve küçük (700px) iki sürüm üretir
#   • assets/galeri/ klasörüne kopyalar
#   • js/galeri.js listesini yeniden yazar
# ═══════════════════════════════════════════════════════════

cd "$(dirname "$0")" || exit 1

BUYUK_EN=1600
KUCUK_EN=700
HEDEF="assets/galeri"

echo ""
echo "  ╭──────────────────────────────────────────╮"
echo "  │   DÜĞÜN TAKVİMİ · GALERİ HAZIRLAMA       │"
echo "  ╰──────────────────────────────────────────╯"
echo ""
echo "  Fotoğrafların olduğu klasörü bu pencereye sürükleyip bırak,"
echo "  sonra Enter'a bas."
echo ""
echo -n "  Klasör: "
read -r KAYNAK

# Sürükle-bırakta gelen tırnak ve kaçış karakterlerini temizle
KAYNAK="${KAYNAK%\"}"; KAYNAK="${KAYNAK#\"}"
KAYNAK="${KAYNAK%\'}"; KAYNAK="${KAYNAK#\'}"
KAYNAK="$(echo "$KAYNAK" | sed 's/\\ / /g')"
KAYNAK="${KAYNAK%/}"

if [ ! -d "$KAYNAK" ]; then
  echo ""
  echo "  ✗ Böyle bir klasör yok: $KAYNAK"
  echo ""
  read -n 1 -s -r -p "  Kapatmak için bir tuşa bas..."
  exit 1
fi

mkdir -p "$HEDEF"

# Mevcut fotoğrafları koruyalım mı?
VAR=$(ls "$HEDEF"/*.jpg 2>/dev/null | wc -l | tr -d ' ')
if [ "$VAR" -gt 0 ]; then
  echo ""
  echo "  Galeride zaten $VAR fotoğraf var."
  echo -n "  [E] üzerine ekle   [S] hepsini sil, baştan başla   : "
  read -r SECIM
  case "$SECIM" in
    s|S) rm -f "$HEDEF"/*.jpg; echo "  Eski fotoğraflar silindi."; VAR=0;;
  esac
fi

echo ""
echo "  Taranıyor..."

SAYAC=$VAR
ISLENEN=0
ATLANAN=0

# Fotoğrafları isme göre sırala, tek tek işle
while IFS= read -r DOSYA; do
  [ -z "$DOSYA" ] && continue

  SAYAC=$((SAYAC + 1))
  AD=$(printf "foto-%03d" "$SAYAC")

  # Büyük sürüm
  if sips -Z $BUYUK_EN -s format jpeg -s formatOptions 78 \
       "$DOSYA" --out "$HEDEF/$AD.jpg" >/dev/null 2>&1; then
    # Küçük sürüm (galeri ızgarası için)
    sips -Z $KUCUK_EN -s format jpeg -s formatOptions 72 \
       "$DOSYA" --out "$HEDEF/$AD-k.jpg" >/dev/null 2>&1
    ISLENEN=$((ISLENEN + 1))
    printf "  ✓ %-42s → %s.jpg\n" "$(basename "$DOSYA" | cut -c1-42)" "$AD"
  else
    ATLANAN=$((ATLANAN + 1))
    SAYAC=$((SAYAC - 1))
    printf "  ✗ okunamadı: %s\n" "$(basename "$DOSYA")"
  fi
done < <(find "$KAYNAK" -maxdepth 1 -type f \
           \( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.png" \
              -o -iname "*.heic" -o -iname "*.tif" -o -iname "*.tiff" \) \
         | sort)

if [ "$ISLENEN" -eq 0 ]; then
  echo ""
  echo "  ✗ Bu klasörde işlenebilir fotoğraf bulunamadı."
  echo "    (jpg, jpeg, png, heic, tif desteklenir — alt klasörlere bakılmaz)"
  echo ""
  read -n 1 -s -r -p "  Kapatmak için bir tuşa bas..."
  exit 1
fi

# ── js/galeri.js listesini üret ──
echo ""
echo "  Liste yazılıyor..."

{
  echo "/* ═══════════════════════════════════════════════════════════"
  echo "   DÜĞÜN TAKVİMİ · galeri.js"
  echo "   ───────────────────────────────────────────────────────────"
  echo "   BU DOSYA OTOMATİK ÜRETİLDİ — elle düzenleme."
  echo "   Üretim tarihi: $(date '+%d.%m.%Y %H:%M')"
  echo "   Fotoğraf sayısı: $(ls "$HEDEF"/*-k.jpg 2>/dev/null | wc -l | tr -d ' ')"
  echo ""
  echo "   Yeniden üretmek için: fotograflari-hazirla.command"
  echo "   ═══════════════════════════════════════════════════════════ */"
  echo ""
  echo "const GALERI = ["
  for K in "$HEDEF"/*-k.jpg; do
    [ -e "$K" ] || continue
    TEMEL=$(basename "$K" -k.jpg)
    [ -e "$HEDEF/$TEMEL.jpg" ] || continue
    OLCU=$(sips -g pixelWidth -g pixelHeight "$K" 2>/dev/null \
            | awk '/pixelWidth/{w=$2} /pixelHeight/{h=$2} END{print w" "h}')
    EN=$(echo "$OLCU" | cut -d' ' -f1)
    BOY=$(echo "$OLCU" | cut -d' ' -f2)
    echo "  { kucuk: '$HEDEF/$TEMEL-k.jpg', buyuk: '$HEDEF/$TEMEL.jpg', en: ${EN:-0}, boy: ${BOY:-0} },"
  done
  echo "];"
  echo ""
  echo "/* Kapakta dönecek fotoğraflar (galeriden ilk N tanesi) */"
  echo "const KAPAK_SAYISI = 5;"
} > js/galeri.js

TOPLAM=$(ls "$HEDEF"/*-k.jpg 2>/dev/null | wc -l | tr -d ' ')
BOYUT=$(du -sh "$HEDEF" 2>/dev/null | cut -f1)

echo ""
echo "  ─────────────────────────────────────────"
echo "  ✓ $ISLENEN fotoğraf işlendi"
[ "$ATLANAN" -gt 0 ] && echo "  ! $ATLANAN dosya atlandı"
echo "  Galeride toplam: $TOPLAM fotoğraf ($BOYUT)"
echo "  ─────────────────────────────────────────"
echo ""
echo "  Şimdi 'yayinla.command' dosyasına çift tıkla,"
echo "  fotoğraflar siteye çıksın."
echo ""
read -n 1 -s -r -p "  Kapatmak için bir tuşa bas..."
echo ""
