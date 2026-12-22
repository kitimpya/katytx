from PIL import Image
import numpy as np, vtracer, re, cv2, json
src=Image.open("/mnt/user-data/uploads/6a0b6652-image.png").convert("RGBA")
S=3
im=np.asarray(src.resize((1774*S,887*S),Image.LANCZOS)).astype(int)
r,g,b,a=[im[...,i] for i in range(4)]
op=a>128
red=(op&(r>150)&(g<148)&(r-g>70)).astype('uint8'); blk=(op&(r<125)&(g<125)).astype('uint8')
W=820*S
def clean(m,k):
    n,l,s,_=cv2.connectedComponentsWithStats(m,connectivity=8);o=np.zeros_like(m)
    for i in range(1,n):
        if s[i,4]>=k:o[l==i]=1
    return o
# map: straight-edged shapes
m=red.copy();m[:,W:]=0;m=clean(m,900)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)))
pp=np.array([[565-60,508],[565+60,508],[565,616]])*S
cv2.circle(m,(565*S,508*S),60*S,1,-1);cv2.fillPoly(m,[pp],1)
cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
d=""
for i,c in enumerate(cs):
    if cv2.contourArea(c)<700:continue
    p=(cv2.approxPolyDP(c,3.6,True)[:,0,:]/S).round(1)
    n=len(p)
    for _ in range(2):
        for j in range(n):
            k=(j+1)%n
            dx,dy=abs(p[j]-p[k])
            if dx<3.2 and dy>dx*3:p[j][0]=p[k][0]=round((p[j][0]+p[k][0])/2,1)
            elif dy<3.2 and dx>dy*3:p[j][1]=p[k][1]=round((p[j][1]+p[k][1])/2,1)
    d+="M"+"L".join(f"{x:g} {y:g}" for x,y in p)+"Z"
def spline(m,k,ct=70,lt=8):
    m=clean(m,k);rgba=np.full(m.shape+(4,),255,'uint8');rgba[m>0]=(0,0,0,255)
    s=vtracer.Config(clustering="binary",mode="spline",filter_speckle=6,corner_threshold=ct,length_threshold=lt,splice_threshold=45,path_precision=1).convert_pixels(rgba.tobytes(),m.shape[1],m.shape[0])
    return s
def paths(s):
    out=[]
    for t in re.findall(r"<path[^>]*>",s):
        dd=re.search(r' d="([^"]+)"',t).group(1);tr=re.search(r'translate\(([-\d.]+)[ ,]+([-\d.]+)\)',t);out.append((dd,tuple(map(float,tr.groups())) if tr else (0,0)))
    return out
def absol(dd,t):
    o=[];x=y=sx=sy=0
    f=lambda v:f"{v/S:.1f}".rstrip("0").rstrip(".") or "0"
    for c,args in re.findall(r"([a-zA-Z])([^a-zA-Z]*)",dd):
        n=[float(v) for v in re.findall(r"-?(?:\d+\.?\d*|\.\d+)",args)]
        C=c.upper();rel=c.islower()
        if C=="Z":o.append("Z");x,y=sx,sy;continue
        if C in"HV":
            for v in n:
                if C=="H":x=v+(x if rel else 0)
                else:y=v+(y if rel else 0)
                o.append("L"+f(x+t[0])+" "+f(y+t[1]))
            continue
        k={"M":2,"L":2,"C":6}[C]
        for q in range(0,len(n),k):
            z=[v+((x,y)[u%2] if rel else 0) for u,v in enumerate(n[q:q+k])]
            x,y=z[-2:]
            if C=="M" and q==0:sx,sy=x,y
            o.append(("L" if C=="M" and q else C)+" ".join(f(v+t[u%2]) for u,v in enumerate(z)))
    return "".join(o)
w=red.copy();w[:,:W]=0;w=spline(w,300)
k=blk.copy();k[:,:W]=0;k=spline(k,300,28,3.5)
import math
cx,cy,R=565,507.5,46.5
A=math.radians(28)
# tangent point where the circle meets the straight sides
tx,ty=R*math.cos(A),R*math.sin(A)
star="M"+"L".join(f"{cx+rr*math.sin(t*math.pi/5):.1f} {cy+3-rr*math.cos(t*math.pi/5):.1f}" for t in range(10) for rr in [29 if t%2==0 else 11.4])+"Z"
pin=f"M{cx-tx:.1f} {cy+ty:.1f}A{R} {R} 0 1 1 {cx+tx:.1f} {cy+ty:.1f}L{cx} 594.5Z"+star
res={"map":d,"words":"".join(absol(*p) for p in paths(w)),"explore":"".join(absol(*p) for p in paths(k)),"pin":pin}
json.dump(res,open("paths.json","w"));print({x:len(y) for x,y in res.items()},len(paths(w)),len(paths(k)))
svg=lambda inner,vb,bg="":f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{bg}{inner}</svg>'
RED="#FA2C34"
body=lambda ink:f'<path fill="{RED}" fill-rule="evenodd" d="{res["map"]}"/><path fill="#0B0B0C" stroke="#fff" stroke-width="17" stroke-linejoin="miter" stroke-miterlimit="6" paint-order="stroke" fill-rule="evenodd" d="{res["pin"]}"/><path fill="{RED}" fill-rule="evenodd" d="{res["words"]}"/><path fill="{ink}" fill-rule="evenodd" d="{res["explore"]}"/>'
open("t.svg","w").write(svg(body("#0B0B0C"),"0 0 1774 887",'<rect width="1774" height="887" fill="#fff"/>'))
