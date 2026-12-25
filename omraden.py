"""Stadsdelar och öar till Run. python omraden.py ut.json stad=fil.geojson ..."""
import json, sys, math
def simp(p, tol=.00006):
    if len(p) < 5: return p
    keep = [False] * len(p); m = len(p) // 2; keep[0] = keep[m] = keep[-1] = True; st = [(0, m), (m, len(p) - 1)]
    while st:
        a, b = st.pop(); (x0, y0), (x1, y1) = p[a], p[b]; dx, dy = (x1 - x0) * .55, y1 - y0; L = math.hypot(dx, dy); g = 0; k = 0
        for i in range(a + 1, b):
            ex, ey = (p[i][0] - x0) * .55, p[i][1] - y0; d = abs(dy * ex - dx * ey) / L if L > 1e-9 else math.hypot(ex, ey)
            if d > g: g, k = d, i
        if g > tol: keep[k] = True; st += [(a, k), (k, b)]
    return [q for q, f in zip(p, keep) if f]
ut = []
for a in sys.argv[2:]:
    stad, fil = a.split("=")
    for x in json.load(open(fil))["features"]:
        p = x["properties"]; n = p.get("name"); l = p.get("admin_level") if p.get("boundary") == "administrative" else ""; t = p.get("place", "")
        if not n or not (l in ("9", "10", "11") or t in ("suburb", "quarter", "neighbourhood", "island", "islet", "village", "town")): continue
        g = x["geometry"]; P = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        rings = [[[round(u, 5), round(v, 5)] for u, v in simp(q[0])] for q in P]
        yta = sum(abs(sum((a[0] * b[1] - b[0] * a[1]) for a, b in zip(r, r[1:]))) / 2 for r in rings) * 111.3 * 111.3 * .53
        if yta < .08: continue
        ut.append({"n": n, "s": stad, "l": l or "", "t": t, "y": round(yta, 2), "g": rings})
json.dump(ut, open(sys.argv[1], "w"), ensure_ascii=False, separators=(",", ":")); print(len(ut))
