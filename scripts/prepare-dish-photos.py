"""Prepara le foto dei piatti per la demo.

Legge le foto originali in public/dishes/<id>.jpg (Pexels, vedi FONTI.txt),
le ritaglia tutte nello stesso quadrato, le riduce e le comprime in WebP in
src/assets/dishes/<id>.webp. Vite include questi file dentro il file
pubblicato (npm run build:single), quindi la demo funziona anche offline.

Uso:  python3 scripts/prepare-dish-photos.py      (richiede Pillow: pip install pillow)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "dishes"
OUT = ROOT / "src" / "assets" / "dishes"
SIZE = 288     # lato in px: la foto più grande nella demo è 92 px, quindi basta anche per schermi 3x
QUALITY = 72

# Dove cade il centro del ritaglio quadrato, in orizzontale (0 = sinistra, 1 = destra).
# Di default al centro; spostato solo dove il piatto non è centrato nella foto.
FOCUS_X = {"tr1": 0.535, "tr4": 0.38, "vc1": 0.53, "vc4": 0.64, "vc5": 0.6}
# Lo stesso in verticale, per le foto in formato ritratto (0 = in alto, 1 = in basso).
FOCUS_Y = {"ip2": 0.6}

OUT.mkdir(parents=True, exist_ok=True)
total = 0
for path in sorted(SRC.glob("*.jpg")):
    dish_id = path.stem
    im = Image.open(path).convert("RGB")
    w, h = im.size
    side = min(w, h)
    cx = FOCUS_X.get(dish_id, 0.5) * w
    left = int(max(0, min(w - side, cx - side / 2)))
    cy = FOCUS_Y.get(dish_id, 0.5) * h
    top = int(max(0, min(h - side, cy - side / 2)))
    im = im.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
    out = OUT / f"{dish_id}.webp"
    im.save(out, "WEBP", quality=QUALITY, method=6)
    total += out.stat().st_size
    print(f"{dish_id}: {out.stat().st_size // 1024} kB")
print(f"Totale: {total // 1024} kB")
