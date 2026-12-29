#!/usr/bin/env python3
"""Make ink/ from the museum's photographs and the typefaces.

    python3 scripts/export_ink.py <photographs> <fonts>

<photographs> is a folder for the full-size photographs listed in
ink/sources.json: any that are missing are downloaded there, and each must
match its recorded digest. <fonts> holds Spectral-400-latin.woff2,
Spectral-500-latin.woff2 and HankenGrotesk-400-latin.woff2.

Each picture is cropped inside its printed border, the paper is taken out so
that only the ink stays, and the ink is printed in the journal's own black.
Two things are added: the red sun on the cover and the red of the September
moon. Needs Pillow, numpy, fonttools and brotli.
"""
import hashlib
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageFilter

INK = np.array([0x20, 0x30, 0x2B], float)
RED = np.array([0xB4, 0x40, 0x2A], float)
BONE = np.array([0xEF, 0xE9, 0xDC], float)
WIDTH = 1240
OUT = Path(__file__).resolve().parent.parent / 'ink'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def photograph(folder, item):
    path = folder / urllib.parse.unquote(item['image'].rsplit('/', 1)[1])
    if not path.exists():
        request = urllib.request.Request(urllib.parse.quote(item['image'], safe=':/%'), headers={'User-Agent': 'Mozilla/5.0'})
        path.write_bytes(urllib.request.urlopen(request, timeout=120).read())
    if sha(path.read_bytes()) != item['imageSha256']:
        sys.exit(f'{path} is not the recorded photograph')
    return Image.open(path).convert('L').crop(item['box'])


def disc(shape, cx, cy, r):
    yy, xx = np.mgrid[:shape[0], :shape[1]]
    return np.clip(r - np.hypot(xx - cx, yy - cy), 0, 1)[..., None]


def draw(image, kind):
    grey = np.asarray(image.filter(ImageFilter.GaussianBlur(0.8)), float)
    ink = np.clip((0.93 - grey / np.percentile(grey, 97)) / 0.57, 0, 1) ** 0.95
    h, w = ink.shape
    ground = np.full((h, w, 3), 255.0)
    if kind.startswith('cover'):
        fade = np.clip(np.arange(h) / (0.05 * h), 0, 1)[:, None]
        ink = np.clip((ink - 0.06) / 0.94, 0, 1) * fade
        ink[:int(0.10 * h), :int(0.09 * w)] = 0  # the small printed title
        if kind == 'cover':
            sun = disc(ink.shape, 0.29 * w, 0.125 * h, 0.085 * w)
            ground = BONE * (1 - sun) + RED * sun
    if kind == 'month-09':
        # The moon is the paper left white in the sky, near the top.
        near = disc(ink.shape, 0.44 * w, 0.043 * h, 0.09 * w)[..., 0] > 0
        light = np.asarray(Image.fromarray((ink * 255).astype('uint8')).filter(ImageFilter.MedianFilter(9))) < 30
        ys, xs = np.where(near & light)
        moon = disc(ink.shape, np.median(xs), np.median(ys), np.sqrt(len(xs) / np.pi) - 3)
        ground = ground * (1 - moon) + RED * moon
    page = ground * (1 - ink[..., None]) + INK * ink[..., None]
    result = Image.fromarray(page.clip(0, 255).astype('uint8'))
    if kind == 'cover-plain':
        result = result.convert('L')
    return result.resize((WIDTH, round(h * WIDTH / w)), Image.LANCZOS)


def typeface(folder, source, face):
    font = TTFont(folder / source)
    if 'fvar' in font:
        font = instancer.instantiateVariableFont(font, {axis.axisTag: 400 if axis.axisTag == 'wght' else axis.defaultValue for axis in font['fvar'].axes})
    options = subset.Options(layout_features=[], hinting=False, notdef_outline=True, name_IDs=[0, 1, 2, 3, 4, 5, 6, 13, 14])
    maker = subset.Subsetter(options)
    maker.populate(unicodes=[*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC])
    maker.subset(font)
    font.flavor = None
    font.recalcTimestamp = False
    path = OUT / f'{face}.ttf'
    font.save(path)
    return {'face': face, 'file': path.name, 'from': source, 'sha256': sha(path.read_bytes())}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    photographs, fonts = map(Path, sys.argv[1:])
    sources = json.loads((OUT / 'sources.json').read_text())
    pictures = []
    for item in sources['pictures']:
        image = photograph(photographs, item)
        for kind in ([item['id'], 'cover-plain'] if item['id'] == 'cover' else [item['id']]):
            path = OUT / f'{kind}.jpg'
            result = draw(image, kind)
            result.save(path, quality=68, optimize=True)
            pictures.append({'id': kind, 'file': path.name, 'width': result.width, 'height': result.height, 'sha256': sha(path.read_bytes())})
            print(path.name, result.size, path.stat().st_size)
    faces = [typeface(fonts, *pair) for pair in (('Spectral-400-latin.woff2', 'serif'), ('Spectral-500-latin.woff2', 'medium'), ('HankenGrotesk-400-latin.woff2', 'sans'))]
    (OUT / 'ink.json').write_text(json.dumps({'about': 'Made by scripts/export_ink.py; see NOTICE.md.', 'pictures': pictures, 'fonts': faces}, indent=2) + '\n')


main()
