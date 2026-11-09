# Usage (from the repo root): python3 scripts/framing-motion/truck.py, then encode /tmp/tracking-raw.mp4 as in docs/framing/motion-manifest.json.
# Deterministic lateral truck from the shared reference still (Grok Imagine) and its Imagine clean plate (empty hall).
# The subjects stay still on the floor; only the camera slides right. Parallax follows the hall's geometry:
# disparity = T/Z for the floor, the two side walls, the ceiling and the end wall (one-point perspective box,
# vanishing point measured from the floorboards), almost none for the lake and mountains through the arch.
import cv2, numpy as np, subprocess
W,H=1280,720; VX,VY=505.0,317.0
B=cv2.resize(cv2.imread("public/promptotheque/framing/eye-level.webp"),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
P=cv2.imread("docs/framing/motion-sources/tracking-plate.jpg").astype(np.float32)/255
# subjects = what the clean plate removed
d=cv2.GaussianBlur(np.abs(B-P).sum(2),(0,0),2.5)
m=(d>0.30).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(m)
keep=np.zeros_like(m)
for i in range(1,n):
    if st[i,cv2.CC_STAT_AREA]>3000 and st[i,cv2.CC_STAT_TOP]+st[i,cv2.CC_STAT_HEIGHT]>0.55*H: keep[lab==i]=1
keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
ff=keep.copy(); h2=np.zeros((H+2,W+2),np.uint8); cv2.floodFill(ff,h2,(0,0),1); keep=keep|(1-ff)
n,lab,st,_=cv2.connectedComponentsWithStats(keep)
TOTAL=150.0                      # disparity range at the bottom row, in px over the whole move
k=TOTAL/(H-VY); dEnd=k*(397-VY)
kL=dEnd/(VX-164); kR=dEnd/(844-VX); kC=dEnd/(VY-50)
y,x=np.mgrid[0:H,0:W].astype(np.float32)
disp=np.maximum.reduce([np.where(y>VY,k*(y-VY),0),np.where(x<VX,kL*(VX-x),0),np.where(x>VX,kR*(x-VX),0),np.where(y<VY,kC*(VY-y),0),np.full_like(x,dEnd)])
# the opening of the arch (sky, lake, mountains), found on the plate itself
Pi=(P*255).astype(int); far=((Pi[...,0]-Pi[...,2]>6)|(Pi.mean(2)>165)).astype(np.uint8)
far=cv2.morphologyEx(far,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
_,fl=cv2.connectedComponents(far); arch=(fl==fl[250,505]).astype(np.uint8)
af=arch.copy(); h3=np.zeros((H+2,W+2),np.uint8); cv2.floodFill(af,h3,(0,0),1); arch=(arch|(1-af))>0
disp=np.where(arch,1.5,disp); disp=cv2.GaussianBlur(disp,(0,0),2)
# Ground contact line of each subject, read on the still: soles of the woman, soles of the man, cart wheels.
# Above it a subject moves as one rigid body at the depth of its contact; below it (the contact shadow)
# it moves with the floor, row by row, so nothing slides against the planks.
def contact(cx):
    if cx<600: return np.full_like(x[0],623.0)                      # woman's soles
    return np.interp(x[0],[845,898,1065],[610,639,630])             # man's soles, front wheel, rear wheel
layers=[]
for i in range(1,n):
    a=cv2.erode((lab==i).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))).astype(np.float32)
    a=cv2.GaussianBlur(a,(0,0),1.2)
    cx=st[i,cv2.CC_STAT_LEFT]+st[i,cv2.CC_STAT_WIDTH]/2
    yc=contact(cx)[None,:]
    dl=k*(np.maximum(y,yc)-VY)
    layers.append((a,dl))
print("subjects", len(layers), "end wall", round(dEnd,1))

FPS=24; N=5*FPS; M=int(TOTAL/2+8); CW=W-2*M; CH=round(CW*9/16)
ffp=subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-crf","14","-pix_fmt","yuv420p","/tmp/tracking-raw.mp4"],stdin=subprocess.PIPE)
for i in range(N):
    u=i/(N-1); s=-0.5+u*u*(3-2*u)
    out=cv2.remap(P,x+s*disp,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    for a,dl in layers:
        mx=(x+s*dl).astype(np.float32)
        aa=cv2.remap(a,mx,y,cv2.INTER_LINEAR,borderValue=0); cc=cv2.remap(B*a[...,None],mx,y,cv2.INTER_LINEAR,borderValue=0)
        out=cc+(1-aa[...,None])*out
    y0=(H-CH)//2; fr=cv2.resize(out[y0:y0+CH,M:M+CW],(W,H),interpolation=cv2.INTER_CUBIC)
    ffp.stdin.write((np.clip(fr,0,1)*255).astype(np.uint8).tobytes())
ffp.stdin.close(); ffp.wait(); print("ok")
