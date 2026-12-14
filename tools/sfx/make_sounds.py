import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=48000
rng=np.random.default_rng(7)
def t(d): return np.arange(int(SR*d))/SR
def note(n):
    names={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
    base=names[n[0]]; i=1; acc=0
    if n[i]=='#': acc=1; i+=1
    octv=int(n[i:]); semis=(octv-4)*12+base+acc-9
    return 440*2**(semis/12)
def adsr(n,a=0.004,decay=0.3,sustain=None):
    x=np.arange(n)/SR
    e=np.exp(-x/decay)
    na=max(1,int(a*SR)); e[:na]*=0.5-0.5*np.cos(np.pi*np.arange(na)/na)
    return e
def tone(f,d,decay,partials=((1,1.0),(2,0.3),(3,0.1)),a=0.004,sd=None):
    x=t(d); y=np.zeros_like(x)
    for k,(r,amp) in enumerate(partials):
        dec=decay/(1+0.9*k)
        y+=amp*np.sin(2*np.pi*f*r*x+0.0)*np.exp(-x/dec)
    na=int(a*SR); y[:na]*=0.5-0.5*np.cos(np.pi*np.arange(na)/na)
    return y
def bell(f,d,decay): return tone(f,d,decay,((1,1.0),(2.76,0.28),(5.4,0.10),(8.9,0.04)),a=0.002)
def warm(f,d,decay): return tone(f,d,decay,((1,1.0),(2,0.32),(3,0.10),(4,0.04)),a=0.005)
def mello(f,d,decay): return tone(f,d,decay,((1,1.0),(2,0.18),(3,0.05)),a=0.008)
def place(buf,y,at):
    i=int(at*SR); 
    if i+len(y)>len(buf): buf=np.pad(buf,(0,i+len(y)-len(buf)))
    buf[i:i+len(y)]+=y; return buf
def bp(x,lo,hi):
    sos=butter(2,[lo,hi],btype='band',fs=SR,output='sos'); return sosfilt(sos,x)
def hp(x,fc):
    sos=butter(2,fc,btype='high',fs=SR,output='sos'); return sosfilt(sos,x)
def reverb(x,amount=0.14,rt=0.28):
    n=int(rt*SR); h=np.exp(-np.arange(n)/(rt*SR/5))
    outs=[]
    for c in range(2):
        ir=rng.standard_normal(n)*h; ir=bp(ir,300,7000); ir/=np.sqrt((ir**2).sum())
        wet=np.pad(fftconvolve(x,ir),(0,1))[:len(x)+n]
        dry=np.pad(x,(0,n))
        outs.append((1-amount)*dry+amount*wet*1.6)
    return np.stack(outs,axis=1)
def finish(buf,peak,rev=0.14,rt=0.28,tail=0.05):
    buf=hp(buf,70)
    buf=np.pad(buf,(0,int(tail*SR)))
    st=reverb(buf,rev,rt) if rev>0 else np.stack([buf,buf],axis=1)
    m=np.abs(st).max(); st=st/m*peak
    # trim trailing silence below -60dB, then 12 ms fade
    env=np.abs(st).max(axis=1); idx=np.where(env>peak*0.012)[0]; st=st[:idx[-1]+1]
    nf=min(int(0.03*SR),len(st)//3); st[-nf:]*=np.linspace(1,0,nf)[:,None]**2
    ni=int(0.0005*SR); st[:ni]*=np.linspace(0,1,ni)[:,None]
    return st
S={}
# 1 success
b=np.zeros(1); b=place(b,bell(note('D5'),0.5,0.16),0); b=place(b,bell(note('A5'),0.7,0.22),0.10)
S['01-kaam-ho-gaya']=finish(b,0.42)
# 2 vote
b=np.zeros(1)
x=t(0.12); f=90+120*np.exp(-x/0.02); th=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/0.035)
click=bp(rng.standard_normal(len(x)),1500,4500)*np.exp(-x/0.004)*0.25
b=place(b,th*1.0+click,0); b=place(b,bell(note('A5'),0.5,0.14)*0.55,0.075)
S['02-vote-gaya']=finish(b,0.45,0.10,0.2)
# 3 error
b=np.zeros(1); b=place(b,mello(note('A4'),0.4,0.11),0); b=place(b,mello(note('F4'),0.5,0.15),0.13)
S['03-galti']=finish(b,0.42,0.08,0.2)
# 4 playing 10
b=np.zeros(1)
for i,(n,d) in enumerate([('D5',0),('F#5',0.075),('A5',0.15),('D6',0.225)]):
    b=place(b,bell(note(n),0.9 if i==3 else 0.35,0.30 if i==3 else 0.12),d)
b=place(b,bell(note('A6'),0.5,0.18)*0.25,0.24)
S['04-playing-10-tayyar']=finish(b,0.42,0.16,0.32)
# 5 tap
x=t(0.05); y=np.sin(2*np.pi*1900*x)*np.exp(-x/0.006)+0.15*bp(rng.standard_normal(len(x)),2500,6000)*np.exp(-x/0.003)
S['05-button-dabaya']=finish(y,0.28,0.0)
# 6 copy
b=np.zeros(1)
for n,d in ((1500,0),(2250,0.055)):
    x=t(0.09); b=place(b,np.sin(2*np.pi*n*x)*np.exp(-x/0.011),d)
S['06-copy-ho-gaya']=finish(b,0.30,0.05,0.12)
# 7 sign-in
b=np.zeros(1)
for n,d in (('D5',0),('F#5',0.05),('A5',0.10)):
    x=t(0.9); e=np.exp(-x/0.35)*(1-np.exp(-x/0.06)); b=place(b,np.sin(2*np.pi*note(n)*x)*e+0.15*np.sin(2*np.pi*2*note(n)*x)*e,d)
S['07-sign-in']=finish(b,0.38,0.2,0.35)
# 8 sign-out
b=np.zeros(1); b=place(b,bell(note('A5'),0.5,0.14),0); b=place(b,bell(note('D5'),0.7,0.22),0.12)
S['08-sign-out']=finish(b,0.38)
# 9 loaded
S['09-page-load-ho-gaya']=finish(bell(note('E6'),0.5,0.10),0.30,0.12,0.2)
# 10 notification
b=np.zeros(1); b=place(b,warm(note('A5'),0.5,0.16),0); b=place(b,warm(note('E5'),0.7,0.24),0.17)
S['10-nayi-notification']=finish(b,0.42,0.14,0.3)
# 11 bat and ball
x=t(0.3)
crack=bp(rng.standard_normal(len(x)),1200,5000)*np.exp(-x/0.006)
f=420-260*(1-np.exp(-x/0.02)); wood=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/0.03)
thump=np.sin(2*np.pi*95*x)*np.exp(-x/0.05)
y=1.0*crack+0.8*wood+0.5*thump
S['11-bat-aur-gend']=finish(y,0.5,0.10,0.2)
# 12 warning
b=np.zeros(1)
for d in (0,0.15):
    x=t(0.11); e=np.sin(np.pi*np.minimum(x/0.11,1))**0.6*np.exp(-x/0.2)
    b=place(b,(np.sin(2*np.pi*660*x)+0.2*np.sin(2*np.pi*1320*x))*e,d)
S['12-dhyan-dein']=finish(b,0.36,0.06,0.15)
# 13 celebration
b=np.zeros(1)
seq=['D5','E5','F#5','A5','B5','D6']
for i,n in enumerate(seq):
    b=place(b,bell(note(n),0.9 if i==5 else 0.3,0.30 if i==5 else 0.10),i*0.06)
b=place(b,bell(note('D6')*2,0.6,0.2)*0.18,0.36)
S['13-jeet-ka-jashn']=finish(b,0.42,0.18,0.4)
import os
for k,v in S.items():
    pcm=(np.clip(v,-1,1)*32767).astype(np.int16)
    wavfile.write(f'/home/claude/sfx/page/{k}.wav',SR,pcm)
    pk=20*np.log10(np.abs(v).max()); rms=20*np.log10(np.sqrt((v**2).mean()))
    start=np.abs(v[:20]).max(); 
    print(f'{k:28s} {len(v)/SR:5.2f}s peak {pk:5.1f} dBFS  first-20-samples max {start:.4f}  size {os.path.getsize(f"/home/claude/sfx/page/{k}.wav")//1024} KB')
