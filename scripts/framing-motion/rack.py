# Usage (from the repo root): python3 scripts/framing-motion/rack.py, then encode /tmp/rack-focus-raw.mp4 as in docs/framing/motion-manifest.json.
# Deterministic rack focus from one Grok Imagine still (all sharp) and its Imagine clean plate (cart removed).
# Two layers, real-lens style: disk (bokeh) blur on premultiplied colour + alpha for the foreground, disk blur on the plate behind.
import cv2, numpy as np, subprocess
W,H=1280,720
S=cv2.imread("docs/framing/motion-sources/rack-focus-allsharp.jpg").astype(np.float32)/255
P=cv2.resize(cv2.imread("docs/framing/motion-sources/rack-focus-plate.jpg"),(W,H)).astype(np.float32)/255
d=cv2.GaussianBlur(np.abs(S-P).sum(2),(0,0),2.5)
m=(d>0.28).astype(np.uint8); m[:, int(0.52*W):]=0
n,lab,stats,_=cv2.connectedComponentsWithStats(m)
keep=np.zeros_like(m)
for i in range(1,n):
    if stats[i,cv2.CC_STAT_AREA]>4000: keep[lab==i]=1
keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
# fill holes (spoke gaps stay part of the foreground silhouette)
ff=keep.copy(); h2=np.zeros((H+2,W+2),np.uint8); cv2.floodFill(ff,h2,(W-1,H//2),1); keep=keep|(1-ff)
alpha=cv2.GaussianBlur(keep.astype(np.float32),(0,0),1.5)

def disk(r):
    if r<0.35: return None
    R=int(np.ceil(r)); y,x=np.mgrid[-R:R+1,-R:R+1]; k=np.clip(r+0.5-np.sqrt(x*x+y*y),0,1).astype(np.float32); return k/k.sum()
def blur(img,r):
    k=disk(r); return img if k is None else cv2.filter2D(img,-1,k,borderType=cv2.BORDER_REFLECT)
FPS=24; N=5*FPS; R_FG=24.0; R_BG=13.0
def ease(t):  # hold 0.7 s, pull over 2.6 s, hold
    u=np.clip((t-0.7)/2.6,0,1); return u*u*(3-2*u)
ff=subprocess.Popen(["ffmpeg","-loglevel","error","-y","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-crf","14","-pix_fmt","yuv420p","/tmp/rack-focus-raw.mp4"],stdin=subprocess.PIPE)
fg_pm=S*alpha[...,None]
for i in range(N):
    e=ease(i/FPS); rf=R_FG*e; rb=R_BG*(1-e)
    a=blur(alpha,rf); f=blur(fg_pm,rf); b=blur(P,rb)
    out=f+(1-a[...,None])*b
    ff.stdin.write((np.clip(out,0,1)*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait(); print("ok")
