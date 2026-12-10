# Turns every new .png/.jpg in the site's image folders into a small .webp, then moves the
# original into _originals/ (same sub-path, git-ignored, kept only on this PC).
# GitHub Pages allows ~1 GB per site; full-size PNGs were ~6 GB, WebP is ~10x smaller.
#
# Run from the repo root after saving new images:   python tools/optimize_images.py
# Options: --quality 82   --max-side 1536   --dry-run
import os, sys, shutil, argparse
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

FOLDERS = ['unitImages', 'starhaven_chars_image', 'starhaven_places_image', 'starhaven_bestiary',
           'starhaven_scenes_image', 'starhaven_docs_image', 'Lores/weapons']
ORIGINALS = '_originals'
EXTS = ('.png', '.jpg', '.jpeg')

def webp_path(src):
    return os.path.splitext(src)[0] + '.webp'

def convert(args):
    src, dst, quality, max_side = args
    with Image.open(src) as im:
        im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        if max(im.size) > max_side:  # only ever shrink, never enlarge
            im.thumbnail((max_side, max_side), Image.LANCZOS)
        tmp = dst + '.tmp'
        im.save(tmp, 'WEBP', quality=quality, method=6)
    os.replace(tmp, dst)  # never leave a half-written .webp behind
    return src, os.path.getsize(src), os.path.getsize(dst)

def stash(src):
    """Move an original into _originals/, keeping its path. Never overwrites a different file."""
    dst = os.path.join(ORIGINALS, src)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.exists(dst):
        if os.path.getsize(dst) == os.path.getsize(src):
            os.remove(src); return
        base, ext = os.path.splitext(dst)
        n = 2
        while os.path.exists(f'{base}.v{n}{ext}'): n += 1
        dst = f'{base}.v{n}{ext}'
    shutil.move(src, dst)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quality', type=int, default=82)
    ap.add_argument('--max-side', type=int, default=1536)
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    if not os.path.isdir('unitImages'):
        sys.exit('Run this from the repo root.')

    srcs = [os.path.join(d, f).replace('\\', '/') for d in FOLDERS if os.path.isdir(d)
            for f in os.listdir(d) if f.lower().endswith(EXTS)]
    # a .png and .jpg with the same name: the newer one becomes the .webp, both go to _originals/
    best = {}
    for s in srcs:
        w = webp_path(s)
        if w not in best or os.path.getmtime(s) > os.path.getmtime(best[w]):
            best[w] = s
    print(f'{len(srcs)} originals found, {len(best)} webp to write')
    if a.dry_run or not srcs:
        return
    jobs = [(s, w, a.quality, a.max_side) for w, s in best.items()]
    before = after = 0
    with ProcessPoolExecutor() as ex:
        for src, b, w in ex.map(convert, jobs, chunksize=8):
            before += b; after += w
    for s in srcs:  # only after every conversion succeeded
        stash(s)
    print(f'converted {len(jobs)}: {before/2**20:.0f} MB -> {after/2**20:.0f} MB; originals moved to {ORIGINALS}/')

if __name__ == '__main__':
    assert webp_path('unitImages/a.b.png') == 'unitImages/a.b.webp'
    main()
