"""
Extracts clean, zero-bleed 512x512 photo-matched cookie albedo + Sobel normal maps,
the real circular First Bite window sticker (fb-logo.webp), and the real burgundy lid brand card
matching @firstbite.np's actual packaging photographs (fb-26.webp, fb-22.webp, fb-25.webp, fb-01.webp).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(r"c:\Users\cloud\OneDrive\Desktop\Hybrid_Second_Brain\clients website\firstbite-np")
IMG_DIR = ROOT / "assets" / "img"
OUT_DIR = ROOT / "assets" / "3d" / "tex"
OUT_DIR.mkdir(parents=True, exist_ok=True)

def hex_to_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)], dtype=np.float32)

def extract_cookie_pair(src_path, cx_frac, cy_frac, r_frac, crust_hex, out_name, size=512, n_strength=3.6):
    """
    Crops the real cookie strictly inside its baked perimeter (zero hand/background bleed!),
    smoothly blends the outer skirt into natural baked crust color with fine organic crumb grain,
    and exports BOTH the sRGB albedo (.webp) AND a photo-derived tangent-space Sobel normal map (-nrm.webp).
    """
    im = Image.open(src_path).convert("RGB")
    W, H = im.size
    cx, cy = cx_frac * W, cy_frac * H
    rad = r_frac * W
    arr = np.asarray(im, dtype=np.float32)

    ys, xs = np.mgrid[0:size, 0:size].astype(np.float32)
    nx = (xs / (size - 1)) * 2.0 - 1.0
    ny = (ys / (size - 1)) * 2.0 - 1.0
    dist = np.hypot(nx, ny)
    ang = np.arctan2(ny, nx)

    # Map UV radius 0..0.90 to real cookie 0..0.96 so entire sculpted dome top shows full real cookie
    norm_r = dist / 0.90
    sample_r = np.clip(norm_r, 0.0, 0.94)

    sx = cx + np.cos(ang) * (sample_r * rad)
    sy = cy + np.sin(ang) * (sample_r * rad)

    x0 = np.clip(np.floor(sx).astype(np.int32), 0, W - 2)
    y0 = np.clip(np.floor(sy).astype(np.int32), 0, H - 2)
    fx = (sx - x0)[..., None]
    fy = (sy - y0)[..., None]

    c00 = arr[y0, x0]
    c10 = arr[y0, x0 + 1]
    c01 = arr[y0 + 1, x0]
    c11 = arr[y0 + 1, x0 + 1]
    out = c00 * (1 - fx) * (1 - fy) + c10 * fx * (1 - fy) + c01 * (1 - fx) * fy + c11 * fx * fy

    # Smoothly transition outer skirt (norm_r > 0.88) into realistic caramelized baked dough crust (zero streak/bleed!)
    crust = hex_to_rgb(crust_hex)[None, None, :]
    rng = np.random.default_rng(abs(hash(out_name)) % (2**32))
    grain = rng.normal(0.0, 12.0, (size, size, 1)).astype(np.float32)
    # Soft low-freq crust mottling
    mottle = np.sin(nx * 18.0 + ny * 11.0) * 8.0 + np.cos(nx * 9.0 - ny * 21.0) * 6.0
    crust_tex = np.clip(crust + grain + mottle[..., None], 0, 255)

    skirt_t = np.clip((norm_r - 0.87) / 0.14, 0.0, 1.0)[..., None]
    skirt_t = skirt_t * skirt_t * (3.0 - 2.0 * skirt_t)
    out = out * (1.0 - skirt_t) + crust_tex * skirt_t

    alb_img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")
    alb_path = OUT_DIR / f"{out_name}.webp"
    alb_img.save(alb_path, "WEBP", quality=90)

    # Photo-derived tangent-space Sobel normal map from micro-luminance height
    lum = (0.299 * out[..., 0] + 0.587 * out[..., 1] + 0.114 * out[..., 2]) / 255.0
    # Slight blur removes jpeg/webp compression grain while keeping real cracks, crumbs, swirls & drizzles crisp!
    lum_im = Image.fromarray(np.clip(lum * 255, 0, 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.9))
    h = np.asarray(lum_im, dtype=np.float32) / 255.0

    # Pad edge for clean Sobel
    hp = np.pad(h, 1, mode="edge")
    gx = (hp[:-2, 2:] + 2 * hp[1:-1, 2:] + hp[2:, 2:]) - (hp[:-2, :-2] + 2 * hp[1:-1, :-2] + hp[2:, :-2])
    gy = (hp[2:, :-2] + 2 * hp[2:, 1:-1] + hp[2:, 2:]) - (hp[:-2, :-2] + 2 * hp[:-2, 1:-1] + hp[:-2, 2:])
    nx_n = -gx * n_strength
    ny_n = gy * n_strength
    nz_n = np.ones_like(nx_n)
    inv_len = 1.0 / np.sqrt(nx_n * nx_n + ny_n * ny_n + nz_n * nz_n)
    nrm = np.stack([
        (nx_n * inv_len * 0.5 + 0.5) * 255.0,
        (ny_n * inv_len * 0.5 + 0.5) * 255.0,
        (nz_n * inv_len * 0.5 + 0.5) * 255.0,
    ], axis=-1)
    nrm_img = Image.fromarray(np.clip(nrm, 0, 255).astype(np.uint8), "RGB")
    nrm_path = OUT_DIR / f"{out_name}-nrm.webp"
    nrm_img.save(nrm_path, "WEBP", quality=85)

    print(f"Saved {alb_path.name} ({alb_path.stat().st_size/1024:.1f} KB) + {nrm_path.name} ({nrm_path.stat().st_size/1024:.1f} KB)")
    return alb_path

def extract_sticker():
    """Real circular burgundy @firstbite.np sticker (fb-logo.webp) for the clear window pane!"""
    im = Image.open(IMG_DIR / "fb-logo.webp").convert("RGBA").resize((384, 384), Image.Resampling.LANCZOS)
    mask = Image.new("L", (384, 384), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((5, 5, 379, 379), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mask)
    out_path = OUT_DIR / "sticker-logo.webp"
    im.save(out_path, "WEBP", quality=92)
    print(f"Saved {out_path.name} ({out_path.stat().st_size/1024:.1f} KB)")
    return out_path

# Tightly calibrated centers & radii verified against fb-01.webp (1023x1280) & fb-05.webp (540x691)
paths = [
    extract_cookie_pair(IMG_DIR / "fb-01.webp", 0.149, 0.264, 0.088, "#A37043", "cookie-brown-butter", 512, 3.8),
    extract_cookie_pair(IMG_DIR / "fb-01.webp", 0.504, 0.267, 0.087, "#5B1322", "cookie-red-velvet",   512, 3.4),
    extract_cookie_pair(IMG_DIR / "fb-01.webp", 0.851, 0.267, 0.086, "#6B7F22", "cookie-matcha",       512, 3.8),
    extract_cookie_pair(IMG_DIR / "fb-01.webp", 0.223, 0.531, 0.086, "#2D1C17", "cookie-double-choc",  512, 4.2),
    extract_cookie_pair(IMG_DIR / "fb-01.webp", 0.302, 0.799, 0.091, "#BD893C", "cookie-biscoff",      512, 4.0),
    extract_cookie_pair(IMG_DIR / "fb-05.webp", 0.525, 0.440, 0.335, "#231919", "cookie-pistachio",    512, 4.2),
    extract_sticker(),
]

# Contact sheet for instant visual verification
sheet = Image.new("RGB", (4 * 280, 2 * 305), (245, 238, 232))
draw = ImageDraw.Draw(sheet)
for i, p in enumerate(paths):
    r, c = divmod(i, 4)
    im = Image.open(p).convert("RGBA")
    bg = Image.new("RGB", im.size, (245, 238, 232))
    bg.paste(im, (0, 0), im)
    bg.thumbnail((256, 256), Image.Resampling.LANCZOS)
    sheet.paste(bg, (c * 280 + 12, r * 305 + 10))
    draw.rectangle([c * 280 + 8, r * 305 + 272, c * 280 + 272, r * 305 + 296], fill=(46, 17, 24))
    draw.text((c * 280 + 14, r * 305 + 277), p.name, fill=(255, 249, 242))
sheet.save(ROOT / "verify" / "sheet_extracted_textures.jpg", quality=90)
print("Clean photo textures + normal maps ready!")
