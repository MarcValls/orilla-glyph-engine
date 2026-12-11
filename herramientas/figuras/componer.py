"""Rehacer el atlas de imprenta: python herramientas/figuras/componer.py.

Usa Pillow, NumPy y DejaVu Sans Mono. Se ejecuta al preparar recursos, nunca en
el navegador. Las siete imágenes comparten la convención UV de las dos vistas.
"""
from functools import lru_cache
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
TILE = 512
SCALE = 3
STEP_X, STEP_Y = 6, 8
WORDS = ("llave", "rele", "mapa", "senal", "folio", "corzo", "vuelo")


@lru_cache(maxsize=256)
def type_piece(char, angle, bold):
    name = "DejaVuSansMono-Bold.ttf" if bold else "DejaVuSansMono.ttf"
    font = ImageFont.truetype(name, 9 * SCALE)
    piece = Image.new("L", (16 * SCALE, 16 * SCALE))
    draw = ImageDraw.Draw(piece)
    draw.text((8 * SCALE, 8 * SCALE), char, font=font, anchor="mm", fill=255)
    return piece.rotate(angle, resample=Image.Resampling.BICUBIC)


def frame(sheet, index):
    row, col = divmod(index, 4)
    w, h = sheet.size
    crop = sheet.crop((round(w * col / 4), round(h * row / 2),
                       round(w * (col + 1) / 4), round(h * (row + 1) / 2)))
    alpha = crop.getchannel("A")
    bounds = alpha.point(lambda a: 255 if a > 55 else 0).getbbox()
    crop = crop.crop(bounds)
    limits = (418, 476) if index < 5 else (472, 466)
    if index == 6:
        crop = crop.resize((crop.width, round(crop.height * .83)), Image.Resampling.LANCZOS)
        limits = (470, 370)
    ratio = min(limits[0] / crop.width, limits[1] / crop.height)
    crop = crop.resize((round(crop.width * ratio), round(crop.height * ratio)), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (TILE, TILE))
    top = 492 - crop.height if index != 6 else (TILE - crop.height) // 2
    out.paste(crop, ((TILE - crop.width) // 2, top))
    return out


def typeset(art, index):
    rgba = np.asarray(art)
    alpha = rgba[:, :, 3].astype(float) / 255
    rgb = rgba[:, :, :3].astype(float)
    smooth = art.convert("L").filter(ImageFilter.GaussianBlur(radius=1.6))
    lum = np.asarray(smooth, dtype=float)
    dy, dx = np.gradient(lum)
    rng = np.random.default_rng(4110 + index)
    ink = Image.new("L", (TILE * SCALE, TILE * SCALE))
    for j, y in enumerate(range(3, TILE, STEP_Y)):
        for i, x in enumerate(range(3 + 2 * (j % 2), TILE, STEP_X)):
            if alpha[y, x] < .07 and alpha[max(0, y-3):y+4, max(0, x-2):x+3].max() < .18:
                continue
            tone = lum[y, x]
            tangent = math.atan2(dy[y, x], dx[y, x]) + math.pi / 2
            edge = math.hypot(dy[y, x], dx[y, x])
            if edge > 13 and (i + j) % 4:
                slope = tangent % math.pi
                glyph = "-" if slope < .33 or slope > 2.8 else ("/" if slope > 1.85 else ("|" if slope > 1.15 else "\\"))
                rotation = 0
            else:
                letters = WORDS[index] if tone > 58 else ":.ir'"
                glyph = letters[(i + 2 * j) % len(letters)]
                if tone > 140 and (i + j) % 3 == 0:
                    glyph = "S8M"[i % 3]
                rotation = int(np.clip(round(2.4 * math.sin(tangent)), -2, 2)) * 6
            stamp = type_piece(glyph, rotation, tone > 64)
            left = int((x-8) * SCALE + rng.integers(-2, 3))
            top = int((y-8) * SCALE + rng.integers(-3, 4))
            ink.paste(255, (left, top, left + stamp.width, top + stamp.height), stamp)
    mask = np.asarray(ink.resize((TILE, TILE), Image.Resampling.LANCZOS)) / 255.
    # Dos pasadas de imprenta: una tinta oscura, ceñida a la anatomía,
    # conserva la lectura a distancia. Encima se estampa el tipo claro.
    # El canal alfa original deja abiertos los huecos entre dedos, astas o alas.
    interior = np.asarray(art.getchannel("A").filter(ImageFilter.MinFilter(7)),
                          dtype=float) / 255.
    light = np.clip(lum / 200., 0, 1)
    under_alpha = alpha * (.40 + interior * (.44 - .06 * light))
    type_alpha = alpha * np.clip(mask * 1.65, 0, 1)
    coverage = type_alpha + under_alpha * (1 - type_alpha)
    under_rgb = np.clip(rgb * .56 + [12, 14, 11], 0, 255)
    type_rgb = np.clip(rgb * 1.30 + [42, 37, 26], 0, 255)
    premult = type_rgb * type_alpha[:, :, None]
    premult += under_rgb * (under_alpha * (1 - type_alpha))[:, :, None]
    color = premult / np.maximum(coverage[:, :, None], 1e-8)
    pixels = np.dstack((color, coverage * 255)).astype("uint8")
    pixels[pixels[:, :, 3] == 0, :3] = 0
    return Image.fromarray(pixels, "RGBA")


if __name__ == "__main__":
    originals = Image.open(HERE / "ilustraciones.png").convert("RGBA")
    atlas = Image.new("RGBA", (4 * TILE, 2 * TILE))
    for index in range(len(WORDS)):
        art = typeset(frame(originals, index), index)
        atlas.paste(art, (index % 4 * TILE, index // 4 * TILE))
    root = HERE.parent.parent
    output = next((p for p in (root / "dist/campo", root / "campo") if p.is_dir()), None)
    if output is None:
        raise FileNotFoundError("No se encontró dist/campo ni campo en el proyecto.")
    atlas.save(output / "figuras-grabadas.png", optimize=True)
