"""Original instrumental miniature in D gong for the lake. No third-party samples."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
r=np.random.default_rng(929)
sr=32000
beat=60/68
bars=32
N=round(bars*4*beat*sr)
buf=np.zeros((2,N+sr*9),dtype='f')
def mix(time,voice,pan):
 start=round(time*sr)%N
 buf[0,start:start+len(voice)]+=voice*np.sqrt(1-pan)
 buf[1,start:start+len(voice)]+=voice*np.sqrt(pan)
def hz(i):
 q,k=divmod(i,5)
 return 293.6647679*2**(q+[0,2,4,7,9][k]/12)
def zither(i,time,amp,pan,bend=0):
 f=hz(i)
 t=np.arange(int(sr*4.8))/sr
 v=(1. + .005*np.exp(-t*34)+.0006*np.sin(t*27.6)+bend*(.5-.5*np.cos(np.pi*np.clip((t-.22)*3.2,0,1)))*np.exp(-np.maximum(t-.5,0)*4))
 phase=np.cumsum(v)*2*np.pi*f/sr
 env=1-np.exp(-t*590)
 data=np.zeros_like(t)
 strike=r.uniform(.16,.28)
 for k in range(1, min(14,int(13500/f))):
  phase_k=phase*k*(1+.000048*k*k)
  d=np.exp(-t*(.8+.002*f+.62*(k-1)))
  data+=np.sin(k*np.pi*strike)*d*(np.sin(phase_k)+.38*np.sin(phase_k*1.0008+.5))/(k**1.07)
 data+=.07*np.exp(-t*115)*r.normal(size=t.size)
 mix(time,amp*data*env,pan)
def flute(i,tm,dur,vol,pan):
 f=hz(i)
 t=np.arange(int((dur+.27)*sr))/sr
 a=np.clip(t/.13,0,1)
 stop=np.clip((dur+.24-t)/.44,0,1)
 env=np.sin(np.pi/2*a)**1.4*np.sin(np.pi/2*stop)**2
 vibrato=np.sin(2*np.pi*(4.55*t-.048*np.cos(4*t)))
 phrase=(1-.028*np.exp(-t*22)+.0039*vibrato*np.clip(1.8*t,0,1)-.004*(1-stop))
 air=sosfilt(butter(2,[f*.8,f*4.4],fs=sr,btype='bandpass',output='sos'),r.normal(size=t.size))
 p=2*np.pi*f*np.cumsum(phrase)/sr
 tone=np.sin(p)+.16*np.sin(2*p+.34)+.091*np.sin(3*p)+.032*np.sin(4*p)
 mix(tm,vol*env*((1+.04*vibrato)*tone+.22*air),pan)
def strings(i,time):
 f=hz(i)
 t=np.arange(7*sr)/sr
 env=np.sin(np.pi*np.minimum(1,t/6.9))**1.65
 for k,pan in [(.9983,.23),(1.0019,.77)]:
  p=t*f*k*2*np.pi+.06*np.sin(13*t+pan)
  mix(time-.88,env*(np.sin(p)+.18*np.sin(2*p)+.065*np.sin(3*p))*.052,pan)
# Scale steps measured from the tonic. Four phrases with space for the birds.
mel=[
 [(1,3,.85),(2,4,.48),(2.6,5,1.3)],[(0,3,2.45),(3,1,.69)],
 [(0,2,1.3),(1.6,1,.48),(2,0,1.8)],[(1.5,-2,.5),(2,0,1.55)],
 [(.5,1,.51),(1.1,2,1.37),(3,3,.9)],[(0,4,1.6),(2,5,.82),(3.15,4,.66)],
 [(0,3,1.45),(1.52,2,.38),(2,1,1.61)],[(.15,0,2.59)],
 [(.07,5,1.22),(1.5,6,.38),(2,7,1.7)],[(0,6,1.33),(1.5,5,.4),(2.15,4,1.36)],
 [(0,3,1.65),(2,4,.41),(2.52,3,.52),(3.11,2,.77)],[(0,1,2.4)],
 [(.55,0,.47),(1,1,.7),(1.9,2,1.73)],[(0,4,1.4),(1.6,3,.41),(2,2,1.3)],
 [(0,1,.74),(1,-2,1.2),(2.44,-1,.67)],[(0,0,2.8)]
]
roots=[-5,-6,-8,-10,-9,-6,-7,-5,-5,-6,-8,-7,-9,-6,-7,-10]
for b in range(bars):
 now=b*4*beat
 root=roots[b%16]
 strings(root,now)
 if b%4<3: strings(root+3,now+.062)
 notes=[(0,0,.29),(.91,3,.132),(1.52,5,.135),(2.6,3,.09)]
 if b%4==3: notes=[(0,0,.22),(.17,3,.18),(.33,5,.15),(2.9,7,.082),(3.3,8,.068)]
 if b>=16 and b%4==1:notes=[(0,0,.23),(.48,3,.11),(.97,5,.17),(1.46,7,.12),(2,8,.081),(3,5,.11)]
 for u,shift,a in notes:
  zither(root+shift,now+beat*u+r.uniform(-.02,.017),a*r.uniform(.88,1.11),.32)
 for u,i,d in mel[b%16]:
  tm=now+u*beat+r.uniform(-.015,.018)
  if 4<=b<12 or 16<=b<24 or b in [26,27,28,29]:
   flute(i,tm,d*beat,.140 if d>1 else .103,.61)
   if d>1.6:zither(i-5,tm+.029,.18,.324)
  else:
   zither(i,tm,.29*r.uniform(.85,1.15),.62,.079 if d>1.2 and i in [1,4] else 0)
   if d>1.58 and b%2==1:zither(i+3,tm+.84,.074,.75)
 if b in [7,15,23]:
  for j in range(6):zither(j-2,now+(3.32+j*.094)*beat,.073,.27+.078*j)
# Circular room response so the last note decays over the pickup.
buf[:,:sr*9]+=buf[:,N:]
buf=buf[:,:N].copy()
for ch in [0,1]:
 t=np.arange(sr*3)/sr
 ir=r.normal(size=t.size)*np.exp(-2.37*t)*np.minimum(1,np.maximum(0,t-.027)*32)
 ir=sosfilt(butter(2,3900,fs=sr,output='sos'),ir)
 ir*=.35/np.linalg.norm(ir)
 for k,db in [(.076,.094),(.177,.055),(.39,.063)]:ir[int((k+.012*ch)*sr)]+=db
 wet=fftconvolve(buf[ch],ir)
 buf[ch]+=wet[:N]
 buf[ch,:len(wet)-N]+=wet[N:]
buf=np.tanh(buf*1.6)
buf*=.86/np.max(np.abs(buf))
write('lotus.wav',sr,(buf.T*32765).astype('int16'))
