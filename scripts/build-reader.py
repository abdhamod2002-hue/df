"""Builds a page-image reader edition from a rendered + OCR'd scan.

Input  (from scripts/render-ocr.ps1):  <src>/pages/NNNN.png  and  <src>/ocr/NNNN.json
Output (served as-is by Next):        public/reader/<slug>/<volume>/
    p/NNNN.webp       the printed page, black and white as scanned, lossless
    w/NNNN.json       word boxes for the page, per-mille of width/height, in reading order
    text.json         every page's words in reading order (for search and the hidden text layer)
    manifest.json     page count, page aspect, blank pages

Usage: python -I scripts/build-reader.py <src> <slug> <volume>
"""
import json
import os
import struct
import subprocess
import sys

src, slug, volume = sys.argv[1], sys.argv[2], sys.argv[3]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'public', 'reader', slug, volume)
os.makedirs(os.path.join(out, 'p'), exist_ok=True)
os.makedirs(os.path.join(out, 'w'), exist_ok=True)

names = sorted(n[:-5] for n in os.listdir(os.path.join(src, 'ocr')) if n.endswith('.json'))
texts, blank, aspect = [], [], None
for name in names:
    page = json.load(open(os.path.join(src, 'ocr', name + '.json'), encoding='utf-8-sig'))
    # Windows renders at the display's scale, so the PNG's own size is the OCR's coordinate space.
    with open(os.path.join(src, 'pages', name + '.png'), 'rb') as f:
        w, h = struct.unpack('>II', f.read(24)[16:24])
    aspect = aspect or round(h / w, 4)
    words, boxes = [], []
    # Windows OCR lists a line's words left to right; Arabic reads right to left.
    for line in sorted(page['lines'], key=lambda l: min((b[2] for b in l['w']), default=0)):
        for text, x, y, bw, bh in sorted(line['w'], key=lambda b: -b[1]):
            words.append(text)
            boxes.append([round(x * 1000 / w), round(y * 1000 / h), round(bw * 1000 / w), round(bh * 1000 / h)])
    if not words:
        blank.append(int(name))
    texts.append(' '.join(words))
    json.dump(boxes, open(os.path.join(out, 'w', name + '.json'), 'w'), separators=(',', ':'))
    target = os.path.join(out, 'p', name + '.webp')
    if not os.path.exists(target):
        png = os.path.join(src, 'pages', name + '.png')
        colour = os.path.getsize(png) > 1_200_000  # the cover is a colour photograph
        # The scan is 1-bit (JBIG2): thresholding the render back to black and white loses nothing
        # and makes a page about 40 KB.
        args = ['-c:v', 'libwebp', '-quality', '80'] if colour else ['-vf', "format=gray,lut=y='if(gt(val,150),255,0)'", '-pix_fmt', 'gray', '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6']
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', png, *args, target], check=True)

json.dump(texts, open(os.path.join(out, 'text.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({'pages': len(names), 'aspect': aspect, 'blank': blank}, open(os.path.join(out, 'manifest.json'), 'w'), separators=(',', ':'))
print(f'{len(names)} pages, {len(blank)} blank, aspect {aspect}')
