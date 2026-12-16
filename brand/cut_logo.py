# Full-res crest -> transparent, cropped 512px webp (white background removed by flood fill from the edges)
import sys, numpy as np, cv2
from PIL import Image
def cut(src, dst, size=512):
    im = cv2.imread(src, cv2.IMREAD_COLOR)
    im = cv2.resize(im, (1536, 1536), interpolation=cv2.INTER_AREA)
    h, w = im.shape[:2]
    # background = near-white pixels connected to the border
    # background colour = median of the four corner patches; match pixels close to it
    pats = np.concatenate([im[:24, :24].reshape(-1, 3), im[:24, -24:].reshape(-1, 3), im[-24:, :24].reshape(-1, 3), im[-24:, -24:].reshape(-1, 3)])
    bgc = np.median(pats, axis=0)
    white = (np.abs(im.astype(np.int16) - bgc).max(axis=2) < 40).astype(np.uint8)
    mask = np.zeros((h + 2, w + 2), np.uint8); bg = np.zeros((h, w), np.uint8)
    num, lab = cv2.connectedComponents(white, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    for k in border: bg[lab == k] = 1
    alpha = (1 - bg).astype(np.float32)
    # soften the cut: feather 2px and pull white fringe out of the edge pixels
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)
    alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
    alpha[alpha < 0.12] = 0
    ys, xs = np.where(alpha > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    side = int(max(y1 - y0, x1 - x0) * 1.005); cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    rgba = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), (alpha * 255).astype(np.uint8)])
    canvas = np.zeros((side, side, 4), np.uint8)
    sy, sx = cy - side // 2, cx - side // 2
    ys0, xs0 = max(0, sy), max(0, sx); ye, xe = min(h, sy + side), min(w, sx + side)
    canvas[ys0 - sy:ye - sy, xs0 - sx:xe - sx] = rgba[ys0:ye, xs0:xe]
    out = Image.fromarray(canvas, 'RGBA').resize((size, size), Image.LANCZOS)
    a = np.asarray(out).copy(); a[a[:, :, 3] < 24] = 0
    Image.fromarray(a, 'RGBA').save(dst, 'WEBP', quality=90, method=6, exact=False)
if __name__ == '__main__':
    cut(sys.argv[1], sys.argv[2])
