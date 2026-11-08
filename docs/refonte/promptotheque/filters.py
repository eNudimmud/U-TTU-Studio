#!/usr/bin/env python3
"""Reproducible, deterministic medium treatments on preserved Imagine grades.

Run: python3 filters.py [--slugs vhs-memory y2k-dv ...]
Inputs: _filter-sources/<slug>.jpg, never the already filtered output.
Outputs: <slug>.jpg and manifest.json post_processing records.
Pillow and NumPy only. No lettering, objects or generative scene edits.
A single still demonstrates spatial artifacts; actual temporal flicker/weave
cannot be animated in a JPEG. A static exposure field/edge displacement is used.
"""
from pathlib import Path
import argparse
import hashlib
import io
import json
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
VERSION = 'medium-filters-1.0'
PROFILES = {
    'vhs-memory': {'kind': 'vhs', 'strength': 1.0, 'lines': 360},
    'vhs-cel': {'kind': 'vhs', 'strength': 0.52, 'lines': 432},
    'y2k-dv': {'kind': 'dv', 'lines': 480, 'jpeg_quality': 24},
    'analog-lab': {'kind': 'analog', 'grain': 0.047, 'vignette': 0.16},
    '35mm-color': {'kind': 'film', 'grain': 0.039, 'coarse': 0.012,
                   'softness': 0.25, 'halation': 0.29, 'vignette': 0.17},
    '16mm-observation': {'kind': 'film', 'grain': 0.072, 'coarse': 0.034,
                        'softness': 0.7, 'halation': 0.15, 'vignette': 0.30,
                        'dust': 180, 'scratches': 5, 'exposure_drift': 0.055},
    'roadside-grindhouse': {'kind': 'damaged', 'grain': 0.080, 'coarse': 0.040,
                           'softness': 0.55, 'halation': 0.24, 'vignette': 0.32,
                           'dust': 300, 'scratches': 17, 'exposure_drift': 0.07},
    'bleach-bypass': {'kind': 'bleach', 'grain': 0.055, 'coarse': 0.016,
                      'softness': 0.2, 'halation': 0.12, 'vignette': 0.21},
    'silent-elegance': {'kind': 'silent', 'grain': 0.058, 'coarse': 0.020,
                        'softness': 0.55, 'halation': 0.12, 'vignette': 0.29,
                        'dust': 110, 'scratches': 4, 'exposure_drift': 0.035},
    'widescreen-standoff': {'kind': 'film', 'grain': 0.041, 'coarse': 0.012,
                           'softness': 0.3, 'halation': 0.22, 'vignette': 0.20},
}


def image(a):
    return Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + 0.5))


def array(im):
    return np.asarray(im, dtype=np.float32) / 255


def luminance(a):
    return a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def blur(a, radius):
    return array(image(a).filter(ImageFilter.GaussianBlur(radius)))


def soft_noise(rng, h, w, scale=3):
    n = rng.random((max(2, h//scale), max(2, w//scale)), dtype=np.float32)
    return (array(image(n).resize((w, h), Image.Resampling.BILINEAR))-0.5)*3.0


def vignette(a, amount):
    h, w = a.shape[:2]
    yy, xx = np.mgrid[-1:1:complex(h), -1:1:complex(w)]
    r = np.clip((xx*xx + yy*yy)/1.8, 0, 1)
    return a*(1-amount*r[..., None]**1.2)


def grain(a, rng, fine, coarse=0.0):
    h, w = a.shape[:2]
    y = luminance(a)
    weight = 0.62+0.65*np.sqrt(np.clip(1-y, 0, 1))
    mono = rng.normal(0, fine, (h, w)).astype(np.float32)
    mono += soft_noise(rng, h, w, 3)*coarse
    color = rng.normal(0, fine*0.13, a.shape).astype(np.float32)
    return a+mono[..., None]*weight[..., None]+color


def halation(a, amount):
    # Warm spill only around highlight contours, never recolor physical bulbs.
    y = luminance(a)
    mask = np.clip((y-0.66)/0.34, 0, 1)
    halo = np.clip(blur(mask, 7)-mask, 0, 1)
    broad = blur(mask, 17)*0.35
    return a+(halo+broad)[..., None]*np.array([1.0, 0.28, 0.10])*amount


def dirt(a, rng, count, scratches):
    h, w = a.shape[:2]
    out = a.copy()
    for _ in range(count):
        y, x = int(rng.integers(2, h-2)), int(rng.integers(2, w-2))
        r = int(rng.choice([1, 1, 1, 2]))
        value = float(rng.choice([0.03, 0.12, 0.78, 0.91]))
        out[y-r:y+r+1, x-r:x+r+1] = 0.30*out[y-r:y+r+1, x-r:x+r+1]+0.70*value
    for _ in range(scratches):
        x = int(rng.integers(4, w-4))
        start = int(rng.integers(0, h//2))
        end = min(h, start+int(rng.integers(h//5, h)))
        val = float(rng.choice([0.12, 0.72, 0.92]))
        for y in range(start, end):
            if rng.random() > 0.07:
                off = int(np.sin(y/110)*1.1)
                out[y, x+off:x+off+1] = 0.55*out[y, x+off:x+off+1]+0.45*val
    return out


def film(a, p, rng):
    h, w = a.shape[:2]
    out = blur(a, p['softness'])
    if p['kind'] == 'bleach':
        y = luminance(out)[..., None]
        out = 0.40*out+0.60*y
        out = (out-0.45)*1.22+0.43
    if p['kind'] == 'silent':
        y = luminance(out)
        out = np.stack([y*1.015, y*1.005, y*0.98], axis=2)
    out = halation(out, p['halation'])
    out = vignette(out, p['vignette'])
    if p.get('exposure_drift'):
        yy = np.linspace(0, 2*np.pi, h)
        wave = np.sin(yy+float(rng.uniform(0, 6)))
        out *= 1+p['exposure_drift']*wave[:, None, None]
    # Static sample of gate weave: sub-pixel optical registration, no fake frame.
    shifted = np.roll(out, 1, axis=1)
    out = 0.83*out+0.17*shifted
    if p['kind'] == 'damaged':
        yy, xx = np.mgrid[0:h, 0:w]
        burn = np.exp(-(((xx-w*0.03)/(w*0.19))**2+((yy-h*0.92)/(h*0.35))**2))
        out = out*0.93+burn[..., None]*np.array([0.14, 0.045, 0.005])
        out = luminance(out)[..., None]*0.12+out*0.88
        # Narrow partial jump bands represent damaged print transport, not props.
        for y in [int(h*0.12), int(h*0.93)]:
            out[y:y+3] = np.roll(out[y:y+3], 5, axis=1)*0.78
    out = dirt(out, rng, p.get('dust', 0), p.get('scratches', 0))
    return grain(out, rng, p['grain'], p['coarse'])


def vhs(a, p, rng):
    h, w = a.shape[:2]
    s = p['strength']
    lines = p['lines']
    low = image(a).resize((round(w*lines/h), lines), Image.Resampling.BILINEAR)
    low = low.resize((w, h), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(0.45*s))
    yuv = np.asarray(low.convert('YCbCr')).copy()
    for c, shift in [(1, round(9*s)), (2, round(-7*s))]:
        plane = Image.fromarray(yuv[:, :, c]).resize((max(24, w//10), h//2), Image.Resampling.BILINEAR)
        plane = plane.resize((w, h), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(1.5*s))
        yuv[:, :, c] = np.roll(np.asarray(plane), shift, axis=1)
    out = array(Image.fromarray(yuv, 'YCbCr').convert('RGB'))
    # Cyan tint and faded chroma, distinct from the existing Imagine grade.
    y = luminance(out)[..., None]
    out = out*(1-0.13*s)+y*(0.13*s)
    out *= np.array([1-0.065*s, 1+0.015*s, 1+0.045*s])
    out = np.clip((out-0.035*s)/(1-0.035*s), 0, 1)**(1+0.07*s)
    rows = np.arange(h)
    jitter = np.rint((np.sin(rows*0.11)*1.4+rng.normal(0, 0.65, h))*s).astype(int)
    for row in range(h):
        out[row] = np.roll(out[row], jitter[row], axis=0)
    out[::3] *= 1-0.17*s
    out += rng.normal(0, 0.016*s, out.shape)
    start, end = h-round(30*s), h-round(8*s)
    for row in range(start, end):
        out[row] = np.roll(out[row], int(rng.integers(-16, 17)*s), axis=0)
        out[row] += rng.normal(0, 0.07*s, (w, 1))
    for off in [12, 21, 26]:
        row = h-round(off*s)
        x = int(rng.integers(0, w//3))
        out[row:row+1, x:w-int(rng.integers(0, w//5))] += 0.27*s
    return out


def dv(a, p, rng):
    h, w = a.shape[:2]
    hh = p['lines']; ww = round(w*hh/h)
    im = image(a).resize((ww, hh), Image.Resampling.BILINEAR)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=150, threshold=3))
    out = array(im)
    out *= np.array([0.97, 1.015, 1.045])
    out = np.clip((out-0.022)*1.09, 0, 1)
    edges = np.abs(np.diff(luminance(out), axis=1, prepend=0)) > 0.045
    moving = edges & (np.indices((hh, ww))[0] % 2 == 1)
    shifted = np.roll(out, 3, axis=1)
    out[moving] = shifted[moving]
    blocks = rng.normal(0, 0.018, (hh//8+1, ww//8+1, 3))
    blocks = np.repeat(np.repeat(blocks, 8, axis=0), 8, axis=1)[:hh, :ww]
    out += blocks*(1-luminance(out))[..., None]
    buf = io.BytesIO()
    image(out).save(buf, format='JPEG', quality=p['jpeg_quality'], subsampling=2)
    buf.seek(0)
    return array(Image.open(buf).resize((w, h), Image.Resampling.BILINEAR))


def analog(a, p, rng):
    h, w = a.shape[:2]
    out = blur(a, 0.38)
    out[:, :, 0] = np.roll(out[:, :, 0], 2, axis=1)
    out[:, :, 2] = np.roll(out[:, :, 2], -2, axis=1)
    out = halation(out, 0.23)
    out = vignette(out, p['vignette'])
    drift = soft_noise(rng, h, w, 120)*0.045
    out *= 1+drift[..., None]
    out = grain(out, rng, p['grain'], 0.022)
    return dirt(out, rng, 40, 2)


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--slugs', nargs='+', choices=list(PROFILES), default=list(PROFILES))
    args = parser.parse_args()
    manifest_path = ROOT/'manifest.json'
    entries = json.loads(manifest_path.read_text())
    by_slug = {x['slug']: x for x in entries}
    for slug in args.slugs:
        source = ROOT/'_filter-sources'/f'{slug}.jpg'
        if not source.exists():
            raise FileNotFoundError(f'Missing preserved Imagine grade: {source}; refusing cumulative filtering')
        p = PROFILES[slug]
        seed = int.from_bytes(hashlib.sha256((VERSION+slug).encode()).digest()[:8], 'little')
        rng = np.random.default_rng(seed)
        a = array(Image.open(source).convert('RGB'))
        if p['kind'] == 'vhs': out = vhs(a, p, rng)
        elif p['kind'] == 'dv': out = dv(a, p, rng)
        elif p['kind'] == 'analog': out = analog(a, p, rng)
        else: out = film(a, p, rng)
        destination = ROOT/f'{slug}.jpg'
        image(out).save(destination, quality=96, subsampling=0)
        by_slug[slug]['post_processing'] = {
            'applied': True, 'script': str(Path(__file__).resolve()),
            'version': VERSION, 'profile': p, 'seed': seed,
            'input': str(source), 'input_sha256': digest(source),
            'output_sha256': digest(destination),
            'note': 'Deterministic Pillow/NumPy image processing over preserved Imagine grade. Static spatial demonstration; no temporal animation, text or props.'}
        print(slug, p['kind'], digest(destination)[:12])
    manifest_path.write_text(json.dumps(entries, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
