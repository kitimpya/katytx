import json,subprocess,os,zipfile,shutil
P=json.load(open("paths.json"));O="/home/claude/explore-katy-tx/public/brand";shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
RED,INK,CREAM="#FA2C34","#0B0B0C","#FFF9EC"
pout,pstar=P["pin"].split("Z",1)
def mark(red=RED,ink=INK,gap="#fff",star="#fff"):
    return f'<path fill="{red}" fill-rule="evenodd" d="{P["map"]}"/><path fill="{gap}" stroke="{gap}" stroke-width="17" stroke-miterlimit="6" d="{pout}Z"/><path fill="{ink}" d="{pout}Z"/><path fill="{star}" d="{pstar}"/>'
def words(red=RED,ink=INK):return f'<path fill="{red}" fill-rule="evenodd" d="{P["words"]}"/><path fill="{ink}" fill-rule="evenodd" d="{P["explore"]}"/>'
def cut(col):  # one colour: the pin becomes a hole
    return f'<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1774" height="887"><path fill="#fff" d="M0 0h1774v887H0z"/><path fill="#000" stroke="#000" stroke-width="17" stroke-miterlimit="6" d="{pout}Z"/></mask><g fill="{col}" fill-rule="evenodd"><path mask="url(#m)" d="{P["map"]}"/><path d="{P["pin"]}"/><path d="{P["words"]}"/><path d="{P["explore"]}"/></g>'
def svg(b,vb,extra=""):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Explore Katy, TX"{extra}>{b}</svg>'
FULL="14 14 1708 868"
# wide lockup for bars: the map is scaled to the height of the lettering
def wide(m,w):return f'<g transform="translate(0 0) scale(.47)">{m}</g><g transform="translate(-420 -278)">{w}</g>'
WIDE="6 6 1296 408"
files={
 "explore-katy-logo":(svg(mark()+words(),FULL),2400,None),
 "explore-katy-logo-light":(svg(mark(ink="#fff",gap=INK,star=INK)+words(ink="#fff"),FULL),2400,None),
 "explore-katy-wide":(svg(wide(mark(),words()),WIDE),2400,None),
 "explore-katy-wide-light":(svg(wide(mark(ink="#fff",gap=INK,star=INK),words(ink="#fff")),WIDE),2400,None),
 "explore-katy-mark":(svg(mark(),"14 14 766 868"),1200,None),
 "explore-katy-logo-black":(svg(cut(INK),FULL),2400,None),
 "explore-katy-logo-white":(svg(cut("#fff"),FULL),2400,None),
}
app=svg(f'<path fill="{CREAM}" d="M0 0h1024v1024H0z"/><g transform="translate(148 98) scale(.93)">{mark(gap=CREAM,star=CREAM)}</g>',"0 0 1024 1024")
files["explore-katy-app-icon"]=(app,1024,None)
for n,(s,w,_) in files.items():
    open(f"{O}/{n}.svg","w").write(s);subprocess.run(["rsvg-convert","-w",str(w),f"{O}/{n}.svg","-o",f"{O}/{n}.png"],check=True)
A="/home/claude/explore-katy-tx/"
# favicon: the pin alone stays readable at 16 px
fav=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="{RED}" d="M32 3C19 3 9.500 12.700 9.500 25.200 9.500 40.500 32 61 32 61s22.500-20.500 22.500-35.800C54.500 12.700 45 3 32 3Z"/><path fill="#fff" d="m32 10.500 3.900 9.100 9.900.900-7.500 6.500 2.200 9.700-8.500-5.100-8.500 5.100 2.200-9.700-7.500-6.500 9.900-.900z"/></svg>'
open(A+"src/app/icon.svg","w").write(fav);open(A+"public/icon.svg","w").write(fav)
subprocess.run(["rsvg-convert","-w","180",f"{O}/explore-katy-app-icon.svg","-o",A+"src/app/apple-icon.png"])
og=svg(f'<path fill="{CREAM}" d="M0 0h1200v630H0z"/><g transform="translate(116 66) scale(.567)">{mark(gap=CREAM,star=CREAM)+words()}</g><path fill="{RED}" d="M0 606h1200v24H0z"/>',"0 0 1200 630")
open("og.svg","w").write(og);subprocess.run(["rsvg-convert","-w","1200","og.svg","-o",A+"public/images/share.png"])
open(f"{O}/README.txt","w").write("Explore Katy TX brand files\n\nPNG: documents, posts and messages. SVG: print and websites.\nKaty red #FA2C34, Ink #0B0B0C, Cream #FFF9EC, Link red #CF1820.\nHow to use the logo: https://www.explorekatytx.com/brand/\n")
with zipfile.ZipFile(f"{O}/explore-katy-brand.zip","w",zipfile.ZIP_DEFLATED) as z:
    for f in sorted(os.listdir(O)):
        if not f.endswith(".zip"):z.write(f"{O}/{f}","explore-katy-brand/"+f)
json.dump({"mark":mark(),"wide":{"light":wide(mark(ink="#fff",gap=INK,star=INK),words(ink="#fff")),"dark":wide(mark(),words())}},open("inline.json","w"))
