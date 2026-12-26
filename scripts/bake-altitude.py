"""Bake periodic elevation, directional relief and cloud density to an RGB lookup table."""
import numpy as np, zlib, struct
from scipy.ndimage import map_coordinates,gaussian_filter
from pathlib import Path
N=1536
rng=np.random.default_rng(4179)
y,x=np.indices((N,N),dtype=np.float32)/N
def noise(k,a=x,b=y):
 g=rng.standard_normal((k,k)).astype('f')
 return map_coordinates(g,[b*k,a*k],order=3,mode='grid-wrap')
def fb(k,n,a=x,b=y,p=.55):
 return sum(noise(k*2**i,a,b)*p**i for i in range(n))
a=x+.027*fb(5,6);b=y+.023*fb(6,6)
land=fb(3,6,a,b,.49)
ridge=np.zeros_like(x);w=1
for i in range(8):
 r=(1-np.minimum(1,abs(noise(6*2**i,a,b))*.71))**2
 ridge+=w*r*.55**i
 w=np.minimum(1,r*1.9+.1)
e=land*.33+.19+ridge*.52*np.clip(land+.57,0,1)
# Put the launch region in a coastal valley, next to higher relief inland.
def shift(v):
 return np.roll(v,(N//2-iy,N//2-ix),(0,1))
def score():
 def at(dy,dx):return np.roll(e,(-dy,-dx),(0,1))
 return abs(e-.28)+abs(at(-110,40)-.22)+abs(at(-100,-90)-.75)+abs(at(-90,120)+.1)+abs(at(-250,0)-1.1)+abs(at(-250,250)+.14)
iy,ix=np.unravel_index(score().argmin(),e.shape)
e=shift(e)
h=np.clip(.32*e+.45*np.maximum(0,e-.45)**1.2,-.45,1.65)
v,u=np.gradient(h*110)
shade=np.clip((.66-u*.65-v*.36)/np.sqrt(1+v*v+u*u),0,1)
for i in (2,5,10,20,40,80):
 shade*=1-.14*np.clip((np.roll(h,(i//2,i),(0,1))-h)*112/i-.42,0,1)
cloud=fb(7,8,x+.014*fb(9,5),y+.014*fb(8,5),.64)
rgb=(255*np.clip(np.stack([.24+h*.45,shade,.5+cloud*.16],axis=-1),0,1)).astype('uint8')
def chunk(k,d):
 return struct.pack('>I',len(d))+k+d+struct.pack('>I',zlib.crc32(k+d))
raw=b''.join(b'\0'+row.tobytes() for row in rgb)
p=Path(__file__).resolve().parents[1]/'public/textures/flight-field.png'
p.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',N,N,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw,6))+chunk(b'IEND',b''))
print(p,p.stat().st_size)
import subprocess
subprocess.run(['convert',str(p),'-quality','91',str(p.with_suffix('.webp'))],check=True)
p.unlink()
