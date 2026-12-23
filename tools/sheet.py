# python3 tools/sheet.py out.jpg cols width file... : contact sheet
import sys, cv2, numpy as np
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = []
for f in sys.argv[4:]:
    im = cv2.imread(f); h = round(im.shape[0] * w / im.shape[1]); im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA); cv2.putText(im, f.split('/')[-1][:-4], (8, h - 10), cv2.FONT_HERSHEY_SIMPLEX, .5, (0, 0, 0), 3, cv2.LINE_AA); cv2.putText(im, f.split('/')[-1][:-4], (8, h - 10), cv2.FONT_HERSHEY_SIMPLEX, .5, (255, 255, 255), 1, cv2.LINE_AA); ims.append(im)
H = max(i.shape[0] for i in ims); ims = [cv2.copyMakeBorder(i, 0, H - i.shape[0], 0, 0, cv2.BORDER_CONSTANT) for i in ims]
while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
