"""Draws the website badges in public/badges. Letters are outlines, so they look the same on every website.
Run from the project folder: python3 scripts/brand/badges.py  (needs fonttools, brotli and rsvg-convert)"""
import json, math, os, re, shutil, subprocess
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
O = "public/badges"
shutil.rmtree(O, ignore_errors=True); os.makedirs(O)
RED, DEEP, INK, CREAM = "#FA2C34", "#CF1820", "#17171A", "#FFF9EC"
fonts = {w: instantiateVariableFont(TTFont("src/fonts/plus-jakarta-sans-latin-wght-normal.woff2"), {"wght": w}) for w in (600, 800)}
def glyphs(t, w):
    f = fonts[w]; s = f.getGlyphSet(); m = f.getBestCmap()
    return [(s[m[ord(c)]], s[m[ord(c)]].width) for c in t], f["head"].unitsPerEm, s
def width(t, size, w=800, gap=0):
    g, u, _ = glyphs(t, w); return sum(a for _, a in g) * size / u + gap * (len(t) - 1)
def text(t, x, y, size, fill, w=800, gap=0):
    g, u, s = glyphs(t, w); k = size / u; pen = SVGPathPen(s, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for q, a in g:
        q.draw(TransformPen(pen, (k, 0, 0, -k, x, y))); x += a * k + gap
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>'
def arc(t, cx, cy, r, size, fill, mid, inside=False, gap=1.2):
    """Letters on a circle. mid is the angle of the middle letter, 0 at the top."""
    g, u, s = glyphs(t, 800); k = size / u; total = sum(a for _, a in g) * k + gap * (len(t) - 1); at = -total / 2; o = SVGPathPen(s, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for q, a in g:
        c = at + a * k / 2; d = -1 if inside else 1; th = math.radians(mid) + d * c / r; px, py = cx + r * math.sin(th), cy - r * math.cos(th); ro = th + (math.pi if inside else 0); C, S = math.cos(ro), math.sin(ro)
        ox, oy = -a * k / 2, 0
        q.draw(TransformPen(o, (k * C, k * S, k * S, -k * C, px + ox * C, py + ox * S))); at += a * k + gap
    return f'<path fill="{fill}" d="{o.getCommands()}"/>'
src = open("public/brand/explore-katy-mark.svg").read()
inner = re.search(r"<svg[^>]*>(.*)</svg>", src, re.S).group(1)
def mark(x, y, h, land, pin, gap):
    s = inner.replace("#fa2c34", "@L").replace("#fff", "@G").replace("#0b0b0c", "@P").replace("#FA2C34", "@L").replace("#0B0B0C", "@P")
    assert "@L" in s and "@P" in s and "@G" in s, s[-600:]
    k = h / 868; return f'<g transform="translate({x - 14 * k:.2f} {y - 14 * k:.2f}) scale({k:.4f})">{s.replace("@L", land).replace("@P", pin).replace("@G", gap)}</g>'
icons = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
const out = {};
for (const n of ['badge-check','star','trophy','heart','handshake','sparkles','award'])
  out[n] = (await import(process.cwd() + `/node_modules/lucide-react/dist/esm/icons/${n}.mjs`)).__iconData.node;
console.log(JSON.stringify(out))"""], capture_output=True, text=True, check=True).stdout)
def icon(n, x, y, size, col):
    b = "".join(f'<{t} ' + " ".join(f'{k}="{v}"' for k, v in a.items() if k != "key") + "/>" for t, a in icons[n])
    return f'<g transform="translate({x} {y}) scale({size / 24:.4f})" fill="none" stroke="{col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">{b}</g>'
#         background, border, small text, big text, land, pin, gap, disc, icon on disc
C = {"white": ("#fff", "#D9D4CA", "#5A5650", INK, RED, INK, "#fff", DEEP, "#fff"),
     "cream": (CREAM, "#EBDDBB", "#5F5642", INK, RED, INK, CREAM, DEEP, "#fff"),
     "dark": (INK, INK, "#D8D3CA", "#fff", RED, "#fff", INK, RED, "#fff"),
     "red": (DEEP, DEEP, "#FFE3E0", "#fff", "#fff", "#fff", DEEP, "#fff", DEEP)}
NAME = "Explore Katy TX"
def save(n, w, h, label, body):
    f = f"{O}/{n}.svg"
    open(f, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{body}</svg>')
    subprocess.run(["rsvg-convert", "-w", str(w * 3), f, "-o", f"{O}/{n}.png"], check=True)
for c, (bg, line, small, big, land, pin, gap, disc, on) in C.items():
    for n, t in (("listed", "LISTED ON"), ("find-us", "FIND US ON"), ("reviews", "READ OUR REVIEWS ON")):
        W = 244
        save(f"{n}-{c}", W, 64, f"{t.capitalize()} {NAME}", f'<rect x=".75" y=".75" width="{W - 1.5}" height="62.5" rx="13" fill="{bg}" stroke="{line}" stroke-width="1.5"/>' + mark(13, 9, 46, land, pin, gap) + text(t, 65, 25.5, 9.5, small, 800, 0.9) + text(NAME, 64, 46.5, 20, big))
    save(f"compact-{c}", 196, 36, f"Listed on {NAME}", f'<rect x=".75" y=".75" width="194.5" height="34.5" rx="17.25" fill="{bg}" stroke="{line}" stroke-width="1.5"/>' + mark(13, 6, 24, land, pin, gap) + text("On", 41, 22.8, 13, small, 600) + text(NAME, 63.5, 22.8, 14, big))
    save(f"seal-{c}", 136, 136, f"Listed on {NAME}", f'<circle cx="68" cy="68" r="66.5" fill="{bg}" stroke="{line}" stroke-width="1.5"/><circle cx="68" cy="68" r="43" fill="none" stroke="{big}" stroke-opacity=".28" stroke-width="1.2"/>' + arc("LISTED ON", 68, 68, 49.5, 12, big, 0) + arc("EXPLORE KATY TX", 68, 68, 58.6, 12, big, 180, True) + "".join(f'<circle cx="{68 + 54 * s}" cy="66" r="2.2" fill="{land}"/>' for s in (-1, 1)) + mark(46.5, 43, 50, land, pin, gap))
    for n, t, i in (("verified", "Verified business", "badge-check"), ("featured", "Featured business", "star"), ("top-rated", "Top rated", "trophy"), ("local-favorite", "Local favorite", "heart"), ("community-partner", "Community partner", "handshake"), ("new-in-katy", "New in Katy", "sparkles"), ("editors-pick", "Editor’s pick", "award")):
        W = max(214, math.ceil(66 + width(t, 18) + 18))
        save(f"{n}-{c}", W, 64, f"{t} on {NAME}", f'<rect x=".75" y=".75" width="{W - 1.5}" height="62.5" rx="13" fill="{bg}" stroke="{line}" stroke-width="1.5"/><circle cx="34" cy="32" r="21" fill="{disc}"/>' + icon(i, 22, 20, 24, on) + text(t, 65, 29.5, 18, big) + text("on ", 65, 47.5, 12, small, 600) + text(NAME, 82.5, 47.5, 12, small, 800))
sizes = {f[:-4]: [int(v) for v in re.search(r'width="(\d+)" height="(\d+)"', open(f"{O}/{f}").read()).groups()] for f in sorted(os.listdir(O)) if f.endswith("-white.svg")}
print(json.dumps({k[:-6]: v for k, v in sizes.items()}))
