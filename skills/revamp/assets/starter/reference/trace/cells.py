"""Finds plots on a plan by their fill colour, so corners are read by machine and not by eye.

    cells(img, colours)      outlines of every patch of those colours, in pixels
    words(pdf, page, dpi)    printed words and where they sit, for matching numbers to plots
"""
import cv2, fitz
import numpy as np


def render(pdf, page, dpi):
    p = fitz.open(pdf)[page].get_pixmap(dpi=dpi)
    return cv2.cvtColor(np.frombuffer(p.samples, np.uint8).reshape(p.h, p.w, p.n)[:, :, :3], cv2.COLOR_RGB2BGR)


def words(pdf, page, dpi):
    k = dpi / 72
    return [(w[4], (w[0] + w[2]) / 2 * k, (w[1] + w[3]) / 2 * k, (w[3] - w[1]) * k) for w in fitz.open(pdf)[page].get_text("words")]


def cells(img, colours, tol=26, least=1500, text=7, eps=0.011):
    """`text` is the width in pixels of the lettering to close over. Neighbours of different colours never join."""
    out = []
    for c in colours:
        near = (np.abs(img.astype(int) - np.array(c[::-1])).max(axis=2) < tol).astype(np.uint8)
        n, lab, stats, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
        for i in range(1, n):
            x, y, w, h, a = stats[i]
            if a < least:
                continue
            m = np.pad((lab[y : y + h, x : x + w] == i).astype(np.uint8), text + 2)
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((text, text), np.uint8))
            cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            k = max(cs, key=cv2.contourArea)
            q = cv2.approxPolyDP(k, eps * cv2.arcLength(k, True), True)[:, 0, :].astype(float)
            out.append(dict(poly=[(px + x - text - 2, py + y - text - 2) for px, py in q], area=cv2.contourArea(k), box=(x, y, w, h)))
    return out


def grow(poly, by):
    """Push every side of a convex shape outward, to take in the half of the border line the fill stops short of."""
    p = [np.array(q, float) for q in poly]
    if cv2.contourArea(np.array(poly, np.float32), True) < 0:
        p = p[::-1]
    lines = []
    for a, b in zip(p, p[1:] + p[:1]):
        d = (b - a) / np.hypot(*(b - a))
        lines.append((a + np.array([d[1], -d[0]]) * by, d))
    out = []
    for (a, d), (b, e) in zip(lines[-1:] + lines[:-1], lines):
        k = d[0] * e[1] - d[1] * e[0]
        out.append(list(a + d * (((b - a)[0] * e[1] - (b - a)[1] * e[0]) / k)) if abs(k) > 0.02 else list(b))
    return out


def draw(img, cs, labels, path, size=1800):
    o = img.copy()
    for c, l in zip(cs, labels):
        p = np.array(c["poly"], np.int32)
        cv2.polylines(o, [p], True, (0, 0, 255), 3)
        for x, y in p:
            cv2.circle(o, (int(x), int(y)), 6, (255, 0, 255), -1)
        cv2.putText(o, str(l), (int(p[:, 0].mean()) - 20, int(p[:, 1].mean()) + 34), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 80, 0), 4)
    k = size / max(o.shape[:2])
    cv2.imwrite(path, cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA))
