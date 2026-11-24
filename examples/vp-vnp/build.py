"""Storyboard for the video "VP ≠ VNP" (24 Nov 2026). Facts and quotes: facts.md.

Run:  python3 build.py   ->  storyboard.json      (standard library only)
Everything that is a number is worked out here: the six products of a 3 × 3 grid, 20!, the growth curves and the
schematic chart of the new floor. Charts are schematic and say so on screen (the paper gives no value for c or m0).
"""
import itertools
import json
import math

OUT = lambda n: f"{n}-0.3"                       # a scene leaves just before line n starts


def L(text, dy, cin, out, size=44, **kw):         # a free line of text, y = 150 + dy
    return {"t": "label", "text": text, "area": "full", "y": "top", "dy": dy, "size": size, "in": cin, "out": out, **kw}


# ---- the schematic chart: x = log of the grid size, y = log of the number of steps
C = 1.2
floor = [[round(x, 2), round(C * x ** (4 / 3), 3)] for x in [i * 0.25 for i in range(161)]]       # c (log m)^(4/3)
powers = {k: [[0, 0], [40, 40 * k]] for k in (2, 3, 4)}                                           # m^k: a straight line
cross = {k: (k / C) ** 3 for k in powers}                                                         # where the floor overtakes m^k
best = [[round(x, 3), round(2 ** x, 3)] for x in [i * 0.05 for i in range(int(math.log2(170) / 0.05) + 1)]]  # 2^m steps

# ---- growth of the two recipes' costs (stand-ins, labelled schematic): m^3 and m * 2^m
det = [[m, round(math.log10(m ** 3), 3)] for m in range(1, 31)]
perm = [[m, round(math.log10(m * 2 ** m), 3)] for m in range(1, 31)]

# ---- the six ways to pick one entry from each row of a 3 × 3 grid, no column twice
picks3 = [list(p) for p in itertools.permutations(range(3))]
assert len(picks3) == math.factorial(3) == 6
twenty = f"{math.factorial(20):,}"
assert twenty == "2,432,902,008,176,640,000"


def circle(cx, cy, r, n=120, start=90):
    return [[round(cx + r * math.cos(math.radians(start + 360 * i / n)), 3), round(cy + r * math.sin(math.radians(start + 360 * i / n)), 3)] for i in range(n + 1)]


def triangle(cx, bulge, n=24):                    # sides bend outwards (bulge > 0), stay straight (0) or cave in (< 0)
    V = [(cx - 3.5, 2.0), (cx + 3.5, 2.0), (cx, 8.0)]
    g = (cx, 4.0)
    pts = []
    for a, b in zip(V, V[1:] + V[:1]):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        d = math.hypot(mx - g[0], my - g[1])
        qx, qy = mx + bulge * (mx - g[0]) / d, my + bulge * (my - g[1]) / d
        for i in range(n):
            u = i / n
            pts.append([round((1 - u) ** 2 * a[0] + 2 * u * (1 - u) * qx + u * u * b[0], 3), round((1 - u) ** 2 * a[1] + 2 * u * (1 - u) * qy + u * u * b[1], 3)])
    return pts + [pts[0]]


els = []

# A. the opening card (lines 1-3)
els.append({"t": "hero", "in": "1", "out": "4-0.4", "title": "VP ≠ VNP", "lsize": 48,
            "lines": ["A proof written by Claude, published 23 November 2026.", "{mark:It answers a question open since 1979.}", "{mark:Checked by a computer. Not yet by a human.}", "Here is the idea, and what it leaves open."],
            "lin": ["1:published", "2:question", "3:computer", "3:here"],
            "curve": {"y": 650, "h": 270, "points": floor, "lines": list(powers.values()), "dots": [[cross[k], k * cross[k]] for k in powers], "base": 0, "in": "1+0.5", "dur": 13,
                      "note": "schematic: each straight line is a fixed power of the grid size · the curve is the newly proved floor"}})

# B. two recipes (lines 4-9)
els.append({"t": "matrix", "in": "4", "out": OUT(10), "x": 960, "y": 70, "cell": 150, "n": 3, "ssize": 74,
            "picks": [{"perm": picks3[0], "in": "5:pick"}] + [{"perm": p, "in": f"6:every+{0.55 * i:.2f}"} for i, p in enumerate(picks3[1:])],
            "restAt": "7", "signsAt": "8:signs",
            "sums": [{"label": "permanent", "mode": "perm", "y": 590, "in": "5:multiply"}, {"label": "determinant", "mode": "det", "y": 730, "in": "7:determinant"}]})
els.append(L("two recipes turn the grid into one number", 460, "4:recipes", "5:multiply-0.2", 46, c="muted"))
els.append({"t": "label", "text": "one entry from each row,\nno column twice", "c": "muted", "size": 44, "area": "full", "x": 0.84, "y": "top", "dy": 80, "in": "5:never", "out": "7"})
els.append({"t": "label", "text": "the same six products,\nonly the signs differ", "c": "mark", "size": 44, "area": "full", "x": 0.84, "y": "top", "dy": 80, "in": "8", "out": OUT(10)})

# C. the cost (lines 10-13)
els.append({"t": "stats", "area": "full", "y": "top", "dy": -60, "size": 170, "subSize": 46, "in": "10:six", "out": OUT(11),
            "items": [{"big": "6", "sub": "products in a 3 × 3 grid", "in": "10:six", "c": "ink"}]})
els.append(L(twenty, 370, "10:twenty", OUT(11), 118, serif=True, c="mark"))
els.append(L("products in a 20 × 20 grid", 530, "10:twenty+0.2", OUT(11), 46, c="muted", weight=500))
els.append({"t": "diagram", "area": "full", "size": 84, "in": "11", "out": OUT(12),
            "nodes": [{"id": "a", "text": "a", "kind": "text", "serif": True, "size": 84, "x": 0.34, "y": 0.06, "in": "11"},
                      {"id": "b", "text": "b", "kind": "text", "serif": True, "size": 84, "x": 0.50, "y": 0.06, "in": "11+0.1"},
                      {"id": "c", "text": "c", "kind": "text", "serif": True, "size": 84, "x": 0.66, "y": 0.06, "in": "11+0.2"},
                      {"id": "plus", "text": "+", "x": 0.42, "y": 0.36, "in": "11:adds"},
                      {"id": "times", "text": "×", "x": 0.54, "y": 0.64, "in": "11:multiplies"},
                      {"id": "o", "text": "(a + b) · c", "kind": "text", "serif": True, "c": "mark", "size": 72, "x": 0.54, "y": 0.92, "in": "11:two"},
                      {"id": "n1", "text": "one step =\none + or one ×", "kind": "text", "c": "muted", "size": 44, "x": 0.16, "y": 0.36, "in": "11:step"},
                      {"id": "n2", "text": "a list of such steps\nis called a circuit", "kind": "text", "c": "muted", "size": 44, "x": 0.82, "y": 0.64, "in": "11:two"}],
            "edges": [{"a": "a", "b": "plus", "in": "11:adds-0.2"}, {"a": "b", "b": "plus", "in": "11:adds-0.1"},
                      {"a": "plus", "b": "times", "in": "11:multiplies-0.2"}, {"a": "c", "b": "times", "in": "11:multiplies-0.1"},
                      {"a": "times", "b": "o", "c": "mark", "in": "11:two-0.2"}]})
els.append({"t": "plot", "in": "12", "out": OUT(14), "x": 470, "y": 200, "w": 1000, "h": 600, "xr": [0, 31], "yr": [0, 12],
            "title": "how the number of steps grows", "titleIn": "12",
            "axes": {"in": "12", "x": {"at": 0, "ticks": [10, 20, 30], "label": "grid size"}, "y": {"at": 0, "ticks": [[3, "1,000"], [6, "a million"], [9, "a billion"], [12, "a trillion"]], "label": "steps"}},
            "curves": [{"points": det, "c": "ink", "w": 5, "in": "12:shortcut", "dur": 1.4, "label": "determinant: a power of the grid size", "at": 0.74, "rot": True, "dy": 50, "lsize": 34},
                       {"points": perm, "c": "mark", "w": 5, "in": "13:permanent", "dur": 1.6, "label": "permanent: best known methods", "at": 0.6, "rot": True, "dy": -52, "lsize": 34}],
            "note": "schematic: m³ and m · 2ᵐ stand in for “a power” and “exponential”", "noteIn": "12:grows", "nsize": 30})

# D. the question (lines 14-17)
els.append(L("1979", -50, "14", OUT(15), 170, serif=True))
els.append(L("Leslie Valiant asks:", 170, "14:leslie", OUT(15), 46, c="muted"))
els.append(L("does the permanent\nhave a shortcut too?", 270, "14:does", OUT(15), 104, serif=True, c="mark"))
els.append({"t": "plot", "in": "15", "out": OUT(17), "x": 60, "y": 120, "w": 1400, "h": 784, "xr": [-10, 10], "yr": [-5.6, 5.6],
            "curves": [{"points": circle(-1.5, -0.8, 2.6), "c": "ink", "w": 4, "in": "15:vp", "dur": 1.0},
                       {"points": circle(0, 0, 5.0), "c": "ink", "w": 4, "in": "15:vnp", "dur": 1.3}],
            "dots": [{"x": -3.0, "y": -1.7, "c": "ink", "r": 11, "in": "15:shortcut", "label": "determinant", "mono": False, "lsize": 34, "lc": "ink"},
                     {"x": 1.5, "y": 1.7, "c": "mark", "r": 12, "in": "15:contains", "label": "permanent", "mono": False, "lsize": 34, "lc": "mark"}],
            "notes": [{"x": -1.5, "y": 0.55, "text": "VP", "c": "ink", "size": 60, "weight": 700, "anchor": "center", "in": "15:vp"},
                      {"x": -1.5, "y": -0.3, "text": "has a shortcut", "c": "muted", "size": 30, "anchor": "center", "in": "15:formulas"},
                      {"x": 0, "y": 4.05, "text": "VNP", "c": "ink", "size": 60, "weight": 700, "anchor": "center", "in": "15:vnp"},
                      {"x": 0, "y": 3.2, "text": "a larger class", "c": "muted", "size": 30, "anchor": "center", "in": "15:larger"}]})
els.append({"t": "label", "text": "Valiant's conjecture", "c": "muted", "size": 44, "area": "full", "x": 0.835, "y": "top", "dy": 200, "in": "16", "out": OUT(17)})
els.append({"t": "label", "text": "VP ≠ VNP", "serif": True, "c": "mark", "size": 124, "area": "full", "x": 0.835, "y": "top", "dy": 270, "in": "16:vp", "out": OUT(17)})
els.append({"t": "label", "text": "the permanent really is\noutside VP", "size": 40, "area": "full", "x": 0.835, "y": "top", "dy": 450, "in": "16:vnp", "out": OUT(17)})
els.append(L("47 years", -50, "17", OUT(18), 160, serif=True))
els.append(L("1979 → 2026", 150, "17+0.3", OUT(18), 42, c="muted"))
els.append(L("m² log m", 280, "17:tiny-0.3", OUT(18), 140, serif=True, c="mark"))
els.append(L("steps: the best proven floor for the permanent before this paper", 470, "17:tiny", OUT(18), 42))
els.append(L("the grid itself has m² entries", 560, "17:slightly", OUT(18), 42, c="muted"))

# E. the result (lines 18-21)
els.append({"t": "formula", "tex": "more than\\,\\,\\, m^{c (\\log m)^{1/3}} \\,\\,\\,steps", "area": "top", "dy": -40, "size": 78, "in": "18:higher", "out": OUT(22)})
els.append({"t": "plot", "in": "18", "out": OUT(22), "x": 300, "y": 290, "w": 1100, "h": 540, "xr": [0, 40], "yr": [0, 170],
            "axes": {"in": "18", "x": {"at": 0, "label": "grid size, log scale"}, "y": {"at": 0, "label": "steps, log scale"}},
            "curves": [{"points": floor, "c": "mark", "w": 6, "in": "20:curves", "dur": 2.0, "ease": "linear", "label": "the new floor", "at": 0.74, "rot": True, "dy": -50, "lsize": 36}]
                      + [{"points": powers[k], "c": "muted", "w": 3, "in": f"19:fixed+{0.2 * i:.1f}", "dur": 0.8} for i, k in enumerate(powers)],
            "dots": [{"x": cross[k], "y": k * cross[k], "c": "mark", "r": 12, "on": 0} for k in powers],
            "notes": [{"x": 40.7, "y": 40 * k, "text": f"m{sup}", "size": 38, "in": f"19:straight+{0.15 * i:.2f}"} for i, (k, sup) in enumerate(zip(powers, "²³⁴"))]
                     + [{"x": 22.5, "y": 26, "text": "the old floor ran just above the m² line", "size": 30, "in": "19:line"}],
            "note": "schematic: the paper gives no value for the constant c", "noteIn": "19", "nsize": 30})
els.append({"t": "label", "text": "VP ≠ VNP", "serif": True, "c": "mark", "size": 118, "area": "full", "x": 0.305, "y": "top", "dy": 170, "in": "21:vp", "out": OUT(22)})
els.append({"t": "label", "text": "for large grids: no shortcut", "size": 38, "area": "full", "x": 0.305, "y": "top", "dy": 320, "in": "21:shortcut", "out": OUT(22)})

# F. the proof (lines 22-28)
els.append(L("How do you prove that a shortcut\ndoes not exist?", 140, "22", OUT(23), 100, serif=True))
els.append(L("you cannot try every possible circuit", 450, "22:cannot", OUT(23), 46, c="muted"))
els.append(L("the size of a circuit   →   lengths in a geometry", -10, "23:size", OUT(24), 52))
els.append({"t": "plot", "in": "23:kind", "out": OUT(24), "x": 160, "y": 290, "w": 1600, "h": 480, "xr": [0, 30], "yr": [0, 9],
            "curves": [{"points": triangle(5, 0.95), "c": "ink", "w": 5, "in": "23:kind", "dur": 1.0},
                       {"points": triangle(15, 0), "c": "ink", "w": 5, "in": "23:kind+0.3", "dur": 1.0},
                       {"points": triangle(25, -0.95), "c": "ink", "w": 5, "in": "23:kind+0.6", "dur": 1.0},
                       {"points": [[1.6, 1.4], [8.4, 8.6]], "c": "red", "w": 7, "in": "23:never", "dur": 0.3},
                       {"points": [[1.6, 8.6], [8.4, 1.4]], "c": "red", "w": 7, "in": "23:never+0.25", "dur": 0.3}],
            "notes": [{"x": 5, "y": 0.6, "text": "curved like a sphere", "c": "red", "size": 36, "anchor": "center", "in": "23:kind+0.5"},
                      {"x": 15, "y": 0.6, "text": "flat", "c": "ink", "size": 36, "anchor": "center", "in": "23:kind+0.8"},
                      {"x": 25, "y": 0.6, "text": "curved like a saddle", "c": "ink", "size": 36, "anchor": "center", "in": "23:kind+1.1"}]})
els.append({"t": "diagram", "area": "full", "size": 46, "in": "24", "out": OUT(29),
            "nodes": [{"id": "r", "text": "a geometry that never curves like a sphere", "x": 0.5, "y": 0.02, "in": "24"},
                      {"id": "f", "text": "flat case", "x": 0.27, "y": 0.22, "in": "24:two"},
                      {"id": "k", "text": "contracting case", "x": 0.71, "y": 0.22, "in": "24:two+0.15"},
                      {"id": "f1", "text": "the geometry alone forces\nevery circuit to be large", "x": 0.27, "y": 0.47, "in": "25:geometry"},
                      {"id": "k1", "text": "a small circuit would give\nan accelerator that speeds up\nevery computation", "x": 0.71, "y": 0.45, "in": "26:small"},
                      {"id": "k2", "text": "fed to itself:   V = 1 + V", "c": "red", "x": 0.71, "y": 0.69, "in": "27:itself"},
                      {"id": "k3", "text": "impossible", "kind": "text", "c": "red", "size": 40, "x": 0.925, "y": 0.69, "in": "27:no"},
                      {"id": "e", "text": "no shortcut", "serif": True, "c": "mark", "size": 72, "x": 0.5, "y": 0.90, "in": "28:no"}],
            "edges": [{"a": "r", "b": "f", "elbow": True, "mid": 0.12, "in": "24:two-0.2"}, {"a": "r", "b": "k", "elbow": True, "mid": 0.12, "in": "24:two-0.05"},
                      {"a": "f", "b": "f1", "elbow": True, "in": "25"}, {"a": "k", "b": "k1", "elbow": True, "in": "26"}, {"a": "k1", "b": "k2", "elbow": True, "in": "27"},
                      {"a": "f1", "b": "e", "elbow": True, "mid": 0.795, "c": "mark", "in": "28"}, {"a": "k2", "b": "e", "elbow": True, "mid": 0.795, "c": "mark", "in": "28+0.1"}]})

# G. the check (lines 29-32)
els.append(L("Was it checked?", -60, "29", OUT(31), 96, serif=True))
els.append({"t": "stats", "area": "full", "y": "top", "dy": 90, "size": 190, "subSize": 48, "in": "29:formal", "out": OUT(31),
            "items": [{"big": "324", "sub": "Lean files", "count": True, "dur": 1.4, "in": "29:formal", "c": "mark"}]})
els.append(L("Lean: a language in which a computer checks every step of a proof", 440, "29:lean", OUT(31), 38, c="muted", weight=500))
els.append(L("{mark:✓}   Lean's own kernel", 540, "30:two", OUT(31), 48))
els.append(L("{mark:✓}   nanoda, a second checker written independently", 620, "30:written", OUT(31), 48))
els.append(L("“No human mathematician\nhas checked the proofs.”", 10, "31:no", OUT(33), 92, serif=True, c="mark"))
els.append(L("the paper, Section 3", 250, "31:no+0.4", OUT(33), 34, c="muted", weight=500))
els.append(L("“Whether the statements say what is meant\nwas judged only by AI readers.”", 380, "32", OUT(33), 62, serif=True))
els.append(L("the paper, Appendix Q", 560, "32+0.4", OUT(33), 34, c="muted", weight=500))

# H. the limits (lines 33-35)
els.append(L("P vs NP", -60, "33", OUT(35), 180, serif=True))
els.append(L("still open", 160, "33:solve", OUT(35), 64, c="mark"))
els.append({"t": "diagram", "area": "full", "size": 46, "in": "34", "out": OUT(35),
            "nodes": [{"id": "a", "text": "arithmetic circuits\n{muted:must work for every number}", "x": 0.21, "y": 0.68, "in": "34:every"},
                      {"id": "b", "text": "ordinary programs\n{muted:only zeros and ones}", "x": 0.80, "y": 0.68, "in": "34:zeros"}],
            "edges": [{"a": "a", "b": "b", "dash": True, "label": "says nothing about", "in": "34:nothing"}]})
els.append({"t": "plot", "in": "35", "out": OUT(36), "x": 300, "y": 230, "w": 1100, "h": 560, "xr": [0, 40], "yr": [0, 170],
            "axes": {"in": "35", "x": {"at": 0, "label": "grid size, log scale"}, "y": {"at": 0, "label": "steps, log scale"}},
            "curves": [{"points": floor, "c": "mark", "w": 6, "in": "35:floor", "dur": 1.2, "label": "the new floor", "at": 0.86, "rot": True, "dy": -52, "lsize": 36},
                       {"points": best, "c": "ink", "w": 5, "in": "35:best", "dur": 0.9}],
            "lines": [{"x": 7, "from": round(C * 7 ** (4 / 3), 1), "to": 128, "c": "muted", "w": 3, "dash": True, "in": "35:far", "dur": 0.6}],
            "notes": [{"x": 8.4, "y": 152, "text": "best known methods:\nabout 2ᵐ steps", "c": "ink", "size": 34, "in": "35:best"},
                      {"x": 8.0, "y": 70, "text": "the gap", "size": 34, "in": "35:far+0.3"}],
            "note": "schematic", "noteIn": "35", "nsize": 30})
els.append({"t": "label", "text": "“still plenty of room\nto tighten the bounds”", "serif": True, "c": "mark", "size": 58, "area": "full", "x": 0.60, "y": "top", "dy": 440, "in": "35:still", "out": OUT(36)})
els.append({"t": "label", "text": "the paper, Section 1", "c": "muted", "size": 32, "weight": 500, "area": "full", "x": 0.60, "y": "top", "dy": 590, "in": "35:still+0.4", "out": OUT(36)})

# I. the end (lines 36-37)
els.append(L("if it holds up", 40, "36", OUT(37), 46, c="muted"))
els.append(L("VP ≠ VNP", 120, "36:conjecture-0.5", OUT(37), 170, serif=True, c="mark"))
els.append(L("a 47-year-old conjecture", 360, "36:conjecture", OUT(37), 54))
els.append(L("settled by a proof that no person wrote", 450, "36:proof", OUT(37), 54))
els.append({"t": "title", "text": "VP ≠ VNP over every field", "wrap": True, "maxw": 1700, "size": 100, "dy": 230, "in": "37"})
els.append({"t": "end", "area": "full", "y": "center", "dy": 220, "size": 34, "in": "37:link-0.3"})

sb = {
    "paper": {"id": "github.com/anthropics/formal-math · vp-vnp", "title": "VP ≠ VNP over every field", "link": "github.com/anthropics/formal-math/tree/main/vp-vnp", "byline": "Claude (Anthropic) · paper and Lean proof · 23 Nov 2026"},
    "els": els,
}
open("storyboard.json", "w").write(json.dumps(sb, ensure_ascii=False))
print(f"storyboard: {len(els)} elements; 20! = {twenty}; the floor overtakes m^2, m^3, m^4 at x = " + ", ".join(f"{cross[k]:.1f}" for k in cross))
