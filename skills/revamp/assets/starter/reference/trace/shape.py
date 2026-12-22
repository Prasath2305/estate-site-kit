"""Shared by the tracing scripts: areas, and writing plots and layouts back without touching the others."""
import json, sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "src" / "data"


def area(p):
    return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2)


def R(x0, y0, x1, y1):
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def save(slug, up, plots, roads, green, boundary, also=()):
    """`plots` is {n: dict(poly, size, facing, status, seen?)} in feet. Centres the layout and prints how far it moved."""
    xs = [p[0] for b in (boundary, *also) for p in b]
    ys = [p[1] for b in (boundary, *also) for p in b]
    cx, cy = round((min(xs) + max(xs)) / 2, 1), round((min(ys) + max(ys)) / 2, 1)
    f = lambda poly: [[round(x - cx, 1), round(y - cy, 1)] for x, y in poly]
    out = [dict(n=n, **{k: v for k, v in p.items() if k != "poly" and v is not None}, poly=f(p["poly"])) for n, p in plots.items()]
    for p in out:
        a = area(p["poly"])
        if abs(a / p["size"] - 1) > 0.08:
            print(f"  {p['n']:>8} traced {a:6.0f}  recorded {p['size']:6}  {100 * (a / p['size'] - 1):+.0f}%")
    made = dict(slug=slug, up=up, plots=out, roads=[f(x) for x in roads], green=[f(x) for x in green], boundary=f(boundary))
    if also:
        made["also"] = [f(x) for x in also]
    print(f"{slug}: {len(out)} plots, {sum(p['size'] for p in out):,} sq ft, moved by {-cx}, {-cy}")
    if "--write" in sys.argv:
        for name, value in (("layouts.json", made), ("plots.json", [{k: v for k, v in p.items() if k != "poly"} for p in out])):
            now = json.loads((DATA / name).read_text("utf8"))
            now[slug] = value
            (DATA / name).write_text(json.dumps(now, separators=(",", ":"), ensure_ascii=False), "utf8")
    return lambda x, y: (round(x - cx, 1), round(y - cy, 1))


def inside(q, poly):
    hit, j = False, len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > q[1]) != (yj > q[1]) and q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def face(poly, roads, names=("North", "East", "South", "West"), off=4, need=0.6):
    """The sides with a road on them. `names` go clockwise from the top of the plan. North or south comes first."""
    seen = {}
    cx, cy = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
    for a, b in zip(poly, poly[1:] + poly[:1]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = (dx * dx + dy * dy) ** 0.5
        if n < 9:
            continue
        nx, ny = dy / n, -dx / n
        if (cx - a[0]) * nx + (cy - a[1]) * ny > 0:
            nx, ny = -nx, -ny
        ts = [0.05 + 0.1 * i for i in range(10)]
        on = sum(any(inside((a[0] + dx * t + nx * off, a[1] + dy * t + ny * off), r) for r in roads) for t in ts) / len(ts)
        if on >= need:
            side = names[(1 if nx > 0 else 3) if abs(nx) > abs(ny) else (0 if ny < 0 else 2)]
            seen[side] = seen.get(side, 0) + n
    if not seen and need > 0.1:
        return face(poly, roads, names, off, need - 0.25)  # at the head of a street the road meets only part of a side
    two = sorted(seen, key=lambda s: (s in ("East", "West"), -seen[s]))[:2]
    return "-".join(two if two and two[0] in ("North", "South") and two[-1] in ("East", "West") else two[:1])
