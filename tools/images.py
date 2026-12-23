# Sizes the artwork for the web app.
from PIL import Image
import os
A, S = 'art/', 'site/'
def png(src, size, dst):
    im = Image.open(A + src).convert('RGBA').resize((size, size), Image.LANCZOS)
    if size > 100: im = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    im.save(S + 'icons/' + dst)
png('icon-any.png', 192, 'icon-192.png'); png('icon-any.png', 512, 'icon-512.png'); png('icon-any.png', 32, 'favicon-32.png'); png('icon-mask.png', 512, 'maskable-512.png')
Image.open(A + 'icon-full.png').convert('RGB').resize((180, 180), Image.LANCZOS).save(S + 'icons/apple-touch-icon.png')
Image.open(A + 'share-final.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(S + 'share.jpg', quality=88, progressive=True)
for f, size in (('wide-1', (1280, 720)), ('wide-2', (1280, 720)), ('tall-1', (720, 1280)), ('tall-2', (720, 1280))):
    if os.path.exists(A + f + '.png'): Image.open(A + f + '.png').convert('RGB').resize(size, Image.LANCZOS).save(S + 'shots/' + f + '.jpg', quality=84, progressive=True)
