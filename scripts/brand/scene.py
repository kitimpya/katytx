import math,random,subprocess
random.seed(77)
INK="#0B0B0C";W=1800;G=206 # ground line
o=[]
def f(v):return f"{v:.1f}".rstrip("0").rstrip(".")
def smooth(p,closed=True,t=.5):
    n=len(p);d=f"M{f(p[0][0])} {f(p[0][1])}"
    for i in range(n if closed else n-1):
        a,b,c,e=p[(i-1)%n],p[i],p[(i+1)%n],p[(i+2)%n]
        if not closed:
            if i==0:a=b
            if i==n-2:e=c
        k=t/3*1.0
        d+=f"C{f(b[0]+(c[0]-a[0])*k)} {f(b[1]+(c[1]-a[1])*k)} {f(c[0]-(e[0]-b[0])*k)} {f(c[1]-(e[1]-b[1])*k)} {f(c[0])} {f(c[1])}"
    return d+("Z" if closed else "")
def poly(p):return "M"+"L".join(f"{f(x)} {f(y)}" for x,y in p)+"Z"
def T(p,x,s,y=G,flip=False):return [(x+(-a if flip else a)*s,y+b*s) for a,b in p]
def add(d,extra=""):o.append(f'<path d="{d}"{extra}/>')
def line(pts,w,x=0,s=1,flip=False,y=G):
    q=T(pts,x,s,y,flip);add(smooth(q,False,.5) if len(q)>2 else f"M{f(q[0][0])} {f(q[0][1])}L{f(q[1][0])} {f(q[1][1])}",f' fill="none" stroke="{INK}" stroke-width="{f(w*s)}" stroke-linecap="round" stroke-linejoin="round"')
# ---- longhorn, facing right, feet at 0
def longhorn(x,s,flip=False,graze=False):
    body=[(-46,-52),(-40,-57),(-20,-56),(0,-55),(16,-59),(27,-62),(36,-60),(40,-52),(38,-42),(33,-33),(24,-27),(8,-25),(-12,-25),(-28,-28),(-40,-31),(-48,-40)]
    add(smooth(T(body,x,s,flip=flip)))
    # legs
    for L in ([(-46,-44),(-34,-40),(-35,-24),(-39,-14),(-37,-2),(-36,0),(-43,0),(-43,-14),(-45,-26)],[(-38,-34),(-26,-32),(-29,-18),(-28,-2),(-27,0),(-34,0),(-34,-14),(-37,-22)],
              [(20,-34),(32,-36),(30,-20),(30,-2),(31,0),(24,0),(24,-16)],[(28,-38),(39,-46),(38,-24),(39,-2),(40,0),(33,0),(33,-18)]):
        add(smooth(T(L,x,s,flip=flip),t=.35))
    # tail
    line([(-46,-51),(-52,-44),(-52,-30),(-51,-20)],2.2,x,s,flip);add(smooth(T([(-53,-23),(-49,-23),(-49,-12),(-52,-8),(-55,-13)],x,s,flip=flip)))
    dy=26 if graze else 0;dx=4 if graze else 0
    neck=[(26,-61),(38,-62),(52+dx,-67+dy),(56+dx,-56+dy),(46,-46+dy*.4),(36,-38)]
    add(smooth(T(neck,x,s,flip=flip)))
    head=[(48,-68),(56,-71),(63,-68),(69,-58),(74,-50),(74,-46),(69,-44),(64,-47),(57,-53),(50,-58)]
    add(smooth(T([(a+dx,b+dy) for a,b in head],x,s,flip=flip),t=.42))
    add(poly(T([(a+dx,b+dy) for a,b in [(50,-66),(41,-65),(43,-61),(51,-61)]],x,s,flip=flip)))
    # horns: one sweeping forward, one back
    def horn(p,w0):
        n=len(p);up=[];dn=[]
        for i,(a,b) in enumerate(p):
            q=p[min(i+1,n-1)];r=p[max(i-1,0)];ang=math.atan2(q[1]-r[1],q[0]-r[0])+math.pi/2;w=w0*(1-i/(n-1))**.8+.35
            up.append((a+math.cos(ang)*w+dx,b+math.sin(ang)*w+dy));dn.append((a-math.cos(ang)*w+dx,b-math.sin(ang)*w+dy))
        add(smooth(T(up+dn[::-1],x,s,flip=flip),t=.5))
    horn([(56,-69),(64,-75),(74,-78),(84,-80),(91,-86),(94,-94)],2.7);horn([(54,-69),(46,-76),(36,-80),(26,-82),(19,-88),(17,-96)],2.7)
# ---- cowboy on horse, facing left when flipped
def rider(x,s,flip=False):
    body=[(-38,-60),(-30,-67),(-14,-66),(2,-63),(16,-66),(26,-66),(31,-58),(30,-48),(24,-40),(10,-36),(-8,-36),(-22,-40),(-34,-43),(-41,-50)]
    add(smooth(T(body,x,s,flip=flip)))
    neck=[(16,-66),(26,-78),(35,-92),(41,-97),(47,-92),(44,-82),(39,-70),(32,-54),(22,-52)]
    add(smooth(T(neck,x,s,flip=flip)))
    head=[(37,-96),(43,-101),(50,-97),(57,-87),(62,-80),(60,-75),(54,-76),(47,-82),(40,-85)]
    add(smooth(T(head,x,s,flip=flip),t=.45));add(poly(T([(40,-98),(41,-106),(45,-99)],x,s,flip=flip)))
    line([(33,-92),(24,-81),(17,-70)],4,x,s,flip)
    for L in ([(-41,-54),(-26,-48),(-28,-36),(-37,-24),(-33,-10),(-30,0),(-37,0),(-40,-11),(-43,-24),(-38,-36)],[(-32,-46),(-20,-42),(-21,-32),(-24,-22),(-16,-10),(-12,0),(-19,0),(-22,-9),(-31,-21),(-29,-33)],
              [(16,-46),(28,-48),(27,-30),(24,-17),(25,-2),(26,0),(19,0),(19,-16),(19,-30)],[(22,-50),(33,-52),(37,-37),(45,-29),(41,-17),(39,-13),(34,-15),(39,-27),(31,-33)]):
        add(smooth(T(L,x,s,flip=flip),t=.38))
    add(smooth(T([(-38,-61),(-46,-57),(-51,-44),(-50,-26),(-46,-20),(-45,-34),(-42,-46),(-36,-52)],x,s,flip=flip)))
    # rider
    add(smooth(T([(-9,-66),(-8,-80),(-7,-93),(-1,-98),(6,-96),(8,-86),(7,-74),(8,-65)],x,s,flip=flip),t=.4))
    add(smooth(T([(-6,-69),(6,-70),(13,-58),(13,-46),(12,-37),(20,-34),(19,-31),(6,-32),(6,-46),(2,-56)],x,s,flip=flip),t=.35))
    line([(3,-91),(12,-82),(22,-80)],4.6,x,s,flip);line([(22,-80),(34,-80),(50,-80)],1,x,s,flip)
    q=T([(1,-103)],x,s,flip=flip)[0];o.append(f'<circle cx="{f(q[0])}" cy="{f(q[1])}" r="{f(5.2*s)}"/>')
    add(smooth(T([(-14,-108),(-7,-106),(-5,-115),(-1,-117),(2,-115),(6,-116),(8,-106),(16,-109),(12,-104),(1,-102.5),(-10,-104)],x,s,flip=flip),t=.35))
def windmill(x,h=150):
    y=G-h
    for a,b in((-19,-2.5),(19,2.5)):add(f"M{x+a} {G}L{x+b} {y}",f' fill="none" stroke="{INK}" stroke-width="3"')
    n=5
    for i in range(n+1):
        t=i/n;w=19-(16.5)*t;yy=G-h*t
        add(f"M{f(x-w)} {f(yy)}H{f(x+w)}",f' stroke="{INK}" stroke-width="2"')
        if i<n:
            w2=19-16.5*(i+1)/n;y2=G-h*(i+1)/n;add(f"M{f(x-w)} {f(yy)}L{f(x+w2)} {f(y2)}M{f(x+w)} {f(yy)}L{f(x-w2)} {f(y2)}",f' stroke="{INK}" stroke-width="1.300"')
    r=31
    for i in range(16):
        a=i*math.pi/8;b=a+.24;add(poly([(x+9*math.cos(a),y+9*math.sin(a)),(x+r*math.cos(a-.02),y+r*math.sin(a-.02)),(x+r*math.cos(b),y+r*math.sin(b)),(x+9*math.cos(b-.05),y+9*math.sin(b-.05))]))
    o.append(f'<circle cx="{x}" cy="{y}" r="4.500"/><circle cx="{x}" cy="{y}" r="22" fill="none" stroke="{INK}" stroke-width="1.500"/>')
    add(f"M{x} {y}H{x+46}",f' stroke="{INK}" stroke-width="3"');add(poly([(x+42,y-3),(x+68,y-15),(x+64,y),(x+68,y+15),(x+42,y+3)]))
def oak(x,s=1):
    add(smooth(T([(-9,2),(-6,-22),(-8,-38),(-30,-54),(-28,-58),(-6,-48),(-3,-66),(3,-66),(4,-47),(27,-60),(30,-56),(10,-36),(8,-20),(13,2)],x,s),t=.4))
    for a,b,r in((-44,-62,19),(-28,-76,22),(-6,-86,24),(18,-84,23),(38,-72,21),(52,-58,16),(-58,-52,13),(6,-68,22),(-20,-60,14),(30,-58,15)):
        n=13;p=[(a+(r+random.uniform(-2.6,2.6))*math.cos(i*2*math.pi/n),b+.8*(r+random.uniform(-2.6,2.6))*math.sin(i*2*math.pi/n)) for i in range(n)]
        add(smooth(T(p,x,s),t=.6))
def dryer(x):
    # Katy rice dryer: bins, headhouse, conveyor
    for i in range(7):
        a=x+60+i*19;add(f"M{a} {G}V{G-92}q8.500 -9 17 0V{G}Z")
    add(poly([(x+56,G),(x+56,G-128),(x+66,G-140),(x+76,G-128),(x+76,G)]));add(poly([(x+22,G),(x+22,G-106),(x+38,G-122),(x+54,G-106),(x+54,G)]))
    add(poly([(x-14,G),(x-14,G-52),(x+20,G-70),(x+20,G)]));add(poly([(x+74,G-108),(x+196,G-108),(x+196,G-101),(x+74,G-101)]))
    for i in range(6):add(f"M{x+92+i*18} {G-101}v8",f' stroke="{INK}" stroke-width="3"')
    for a,b,w,h in((x+61,G-122,10,9),(x+30,G-96,16,11),(x+30,G-72,16,9),(x+30,G-50,16,9),(x-6,G-40,18,14),(x-4,G-18,16,18)):o.append(f'<rect class="c" x="{a}" y="{b}" width="{w}" height="{h}"/>')
    o.append(f'<path class="c" d="{star(x+38,G-107,6)}"/>')
def star(x,y,r):return "M"+"L".join(f"{f(x+(r if t%2==0 else r*.4)*math.sin(t*math.pi/5))} {f(y-(r if t%2==0 else r*.4)*math.cos(t*math.pi/5))}" for t in range(10))+"Z"
def tower(x):
    y=G-158
    add(f"M{x-34} {y+6}C{x-34} {y-14} {x-15} {y-20} {x} {y-20}S{x+34} {y-14} {x+34} {y+6}V{y+32}C{x+34} {y+46} {x+14} {y+52} {x} {y+52}S{x-34} {y+46} {x-34} {y+32}Z")
    add(f"M{x-39} {y+31}h78v4.500h-78zM{x-2} {y-28}h4v10h-4z");add(f"M{x-4} {y+50}h8V{G}h-8z")
    for a,b in((-30,-40),(30,40),(-13,-17),(13,17)):add(f"M{x+a} {y+35}L{x+b} {G}",f' stroke="{INK}" stroke-width="3.600"')
    for q in(.36,.7):
        yy=y+35+(G-y-35)*q;w=30+10*q;add(f"M{f(x-w)} {f(yy)}H{f(x+w)}",f' stroke="{INK}" stroke-width="2.200"')
    add(f"M{x-31} {y+46}L{x+37} {G-36}M{x+31} {y+46}L{x-37} {G-36}",f' stroke="{INK}" stroke-width="1.100"')
    o.append(f'<path class="c" d="{star(x,y+7,16)}"/>')
def pump(x,flip=False):
    F=lambda p:T(p,x,1,flip=flip)
    add(poly(F([(-46,0),(-46,-6),(44,-6),(44,0)])));add(poly(F([(-10,-6),(-1,-66),(3,-66),(12,-6),(7,-6),(1,-50),(-5,-6)])));add(poly(F([(-6,-28),(8,-28),(8,-25),(-6,-25)])))
    add(poly(F([(-44,-58),(38,-78),(40,-71),(-42,-50)])));add(smooth(F([(36,-85),(45,-82),(50,-72),(49,-60),(44,-52),(41,-62),(37,-70)]),t=.45))
    line([(47,-54),(47,-4)],1.6,x,1,flip);add(poly(F([(-52,-22),(-30,-36),(-22,-24),(-44,-10)])));line([(-40,-54),(-36,-24)],3,x,1,flip);add(poly(F([(42,-10),(52,-10),(52,0),(42,0)])))
def truck(x):
    add(f"M{x} {G-9}V{G-31}q0 -3 3 -3h45l9 -18q1.500 -3 5 -3h21q3.500 0 5.500 3l9 18 21 3.500q6 1.200 6 7V{G-9}z");o.append(f'<path class="c" d="M{x+60} {G-50}h11v15h-18.500zM{x+75} {G-50}h9l7.500 15h-16.500z"/>')
    for a in(25,100):o.append(f'<circle class="c" cx="{x+a}" cy="{G-9}" r="12.500"/><circle cx="{x+a}" cy="{G-9}" r="10"/><circle class="c" cx="{x+a}" cy="{G-9}" r="4"/>')
    for i in range(3):add(f"M{x+4+i*14} {G-34}q6.500 -13 13 0z")
def fence(a,b):
    for x in range(a,b,38):add(f"M{x} {G}V{G-26}l3 -3 3 3V{G}z")
    for h in(21,12):add(f"M{a} {G-h}H{b-30}",f' stroke="{INK}" stroke-width="2.400"')
def grass(a,b,h0,flowers=.12):
    x=a;d=""
    while x<b:
        h=h0*random.uniform(.45,1.1);l=random.uniform(-7,7);w=random.uniform(1.100,2)
        d+=f"M{f(x-w)} {G+1}Q{f(x+l*.2)} {f(G-h*.6)} {f(x+l)} {f(G-h)}Q{f(x+l*.35)} {f(G-h*.5)} {f(x+w)} {G+1}Z";x+=random.uniform(2.600,4.500)
    add(d)
    x=a+6
    while x<b:
        if random.random()<flowers*4:
            h=h0*random.uniform(1,1.5);add(f"M{f(x)} {G}V{f(G-h)}",f' stroke="{INK}" stroke-width="1.300"')
            top=G-h;o.append(f'<ellipse cx="{f(x)}" cy="{f(top)}" rx="1.4" ry="2.4"/>')
            for i,w in enumerate((1.7,2.5,3,3.1,2.8)):
                yy=top+3.4+i*3.1
                if yy<G-6:o.append(f'<circle cx="{f(x-w)}" cy="{f(yy)}" r="1.75"/><circle cx="{f(x+w)}" cy="{f(yy)}" r="1.75"/>')
        x+=random.uniform(9,17)
def bird(x,y,s,flap=1):
    # scissor-tailed flycatcher
    P=lambda p:[(x+a*s,y+b*s) for a,b in p]
    add(smooth(P([(16,-1),(12,-4),(5,-3),(-6,1),(-9,3),(0,5),(9,4)]),t=.5));add(poly(P([(15,-2),(21,0),(15,1)])))
    add(smooth(P([(6,-2),(3,-14*flap),(-5,-22*flap),(-11,-24*flap),(-7,-12*flap),(-3,0)]),t=.5));add(smooth(P([(8,-2),(12,-13*flap),(9,-21*flap),(4,-23*flap),(4,-10*flap),(3,0)]),t=.5))
    add(poly(P([(-6,1),(-34,-3),(-35,-1),(-8,4)])));add(poly(P([(-6,3),(-31,10),(-31,12),(-7,5)])))
grass(0,300,24);oak(96,1.32);windmill(236,150)
fence(300,470);longhorn(392,1.0);longhorn(545,1.16);longhorn(675,.86,True,True)
rider(800,.98);dryer(905)
truck(1130);pump(1330);longhorn(1512,.9,True,True);tower(1610);oak(1728,1.05);grass(1500,1800,22);grass(300,480,9,.04);grass(470,900,6,0);grass(1240,1510,8,.05)
for b in((395,62,.95),(450,40,.75,.8),(1205,58,.9,.9),(1262,80,.7)):bird(*b)
body="".join(o)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 212" fill="{INK}"><style>.c{{fill:#FFF9EC}}</style>{body}<path d="M0 {G}h{W}v8H0z"/></svg>'
import re
svg=re.sub(r"(\.\d*?)0+(?=[^\d])",lambda m:m.group(1) if len(m.group(1))>1 else "",svg)
open("/home/claude/explore-katy-tx/public/images/texas-footer.svg","w").write(svg);print(len(svg))
