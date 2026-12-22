"""DEMO. How the sample layout was drawn, as a pattern to copy for a real one.

Name the file and page the plan came from here, the scale you worked out, and from which printed
dimensions. Someone will come back to this to correct a corner.

    python reference/trace/example.py            print how the traced areas compare with the stated ones
    python reference/trace/example.py --write    write it into src/data/layouts.json and plots.json
"""
from shape import R, face, save

# Work in feet, x to the right of the plan and z down it. When reading pixels, divide by pixels per foot first.
ROADS = [R(-148, -15, 124, 15), R(-110, -119, 124, -95), R(100, -119, 124, 55)]
GREEN = [R(-110, 15, -50, 55)]
WALL = R(-132, -121, 126, 57)

# Sizes come from the plan's own area statement and never from the trace.
SIZE = {n: 1200 for n in range(1, 20)}
# Status comes from the company, with the date they gave it. Use "ask" for any plot nobody has confirmed.
STATUS = dict(zip(range(1, 20), "available sold sold booked available sold available sold available sold sold available sold booked sold available sold available sold".split()))

shapes = {}
for i in range(7):
    shapes[1 + i] = R(-110 + 30 * i, -55, -80 + 30 * i, -15)
    shapes[8 + i] = R(-110 + 30 * i, -95, -80 + 30 * i, -55)
for i in range(5):
    shapes[15 + i] = R(-50 + 30 * i, 15, -20 + 30 * i, 55)

plots = {str(n): dict(poly=p, size=SIZE[n], facing=face(p, ROADS), status=STATUS[n]) for n, p in shapes.items()}
save("sample-gardens", "North", plots, ROADS, GREEN, WALL)
