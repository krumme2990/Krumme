# Al lyd er syntetiseret her: musik, volapyk-stemmer, beskeder, klokker og fyrværkeri.
import numpy as np, json, wave, sys, os
D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lines.json')))
R=44100; N=int(D['dur']*R); out=np.zeros(N); rng=np.random.default_rng(27)
def add(t,x,v=1.):
    i=int(t*R); n=min(len(x),N-i)
    if n>0: out[i:i+n]+=x[:n]*v
tt=lambda d:np.arange(int(d*R))/R
hz=lambda m:440*2**((m-69)/12)
def lp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+(f/fc)**4),len(x))
def pluck(m,d=.5,k=6):
    t=tt(d); return sum(np.sin(2*np.pi*hz(m)*h*t)/h**1.6 for h in(1,2,3,4))*np.exp(-k*t)*np.minimum(1,t/.004)
def ding():
    a=np.zeros(int(.5*R)); 
    for m,o in((84,0),(91,.09)):
        x=pluck(m,.4,9); i=int(o*R); a[i:i+len(x)]+=x[:len(a)-i]
    return a
def boom():
    t=tt(1.8); n=lp(rng.normal(size=len(t)),500)*6*np.exp(-4*t)
    cr=rng.normal(size=len(t))*(rng.random(len(t))>.9985); cr=np.convolve(cr,np.exp(-np.arange(200)/40),'same')*np.exp(-2*t)*(t>.25)
    return np.sin(2*np.pi*(45*t+25*(1-np.exp(-8*t))/8))*np.exp(-5*t)+n*.5+cr*.35
def whistle():
    t=tt(.65); return np.sin(2*np.pi*(700*t+900*t*t))*np.sin(np.pi*t/.65)**2
def bell(m,d=4):
    t=tt(d); return sum(a*np.sin(2*np.pi*hz(m)*r*t)*np.exp(-k*t) for r,a,k in((.5,.5,.8),(1,1,1),(1.19,.5,1.6),(1.5,.35,2),(2,.6,2.2),(2.74,.25,4),(4.1,.12,6)))*np.minimum(1,t/.003)
F=[(700,1200),(450,1900),(320,2200),(480,900),(600,1700),(350,800)]
def babble(who,d,text):
    f0=205 if who=='M' else 128; up=text.endswith('?'); n=max(1,round(d*6.2)); L=d/n; r=[]
    for i in range(n):
        t=tt(L); u=i/max(1,n-1); p=f0*(1+.1*rng.uniform(-1,1)+(.35*u**2 if up else -.14*u)); 
        if text.startswith('JA'): p=f0*1.7
        ph=2*np.pi*(p*t+p*.03*np.sin(np.pi*t/L)); a,b=F[0] if text.startswith('JA') else F[rng.integers(6)]; x=0
        for h in range(1,26):
            f=h*p; x=x+np.sin(h*ph)*(np.exp(-((f-a)/170)**2)+.55*np.exp(-((f-b)/260)**2)+.08*np.exp(-((f-2900)/400)**2)+.25*(h==1))
        r.append(x*np.minimum(1,t/.02)*np.minimum(1,(L-t)/.035).clip(0))
    return np.concatenate(r)
def music(t0,t1,bpm,ch,v,dr=1,cut=None):
    global out
    keep=out; out=np.zeros(N); b=60/bpm; i=0
    while t0+i*b/2<t1-.05:
        t=t0+i*b/2; c=ch[(i//8)%len(ch)]
        if i%2==0 and dr: k=tt(.25); add(t,np.sin(2*np.pi*(50*k+9*(1-np.exp(-30*k))))*np.exp(-13*k),.9*dr)
        if i%2 and dr: k=tt(.06); add(t,np.diff(rng.normal(size=len(k)+1))*np.exp(-70*k),.16*dr)
        add(t,pluck(c[0]-12,.35,7),.42 if i%2 or not dr else .25)
        add(t,pluck(c[[0,2,1,3][i%4]]+12,.5,6),.2)
        if i%8 in(0,3,6):
            for m in c: add(t,pluck(m,.6,5),.12)
        i+=1
    m=out; e=np.ones(N); T=np.arange(N)/R; e*=np.clip((T-t0)/.08,0,1)*np.clip((t1-T)/.15,0,1); m=m*e
    out=keep+(lp(m,cut) if cut else m)*v
C=[[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67]]; mi=[[57,60,64,69],[53,57,60,65]]
music(0,4.5,124,C,.3); music(4.5,10.5,124,C,.32); music(12,19,92,mi,.3,.5); music(19,27,140,mi,.32); music(27,33.4,124,C,.2)
music(35.5,41,124,C,.26); music(47.2,54.6,76,C,.3,0); music(54.8,58.4,124,C,.32); music(58.4,63,92,C,.26,.4)
for l in D['lines']: add(l['t'],babble(l['who'],l['d'],l['text']),.36)
for t in D['dings']: add(t,ding(),.3)
for t in D['sent']: add(t,pluck(67,.2,18),.3)
for t in D['booms']: add(t,boom(),.3); (t>.7) and add(t-.65,whistle(),.035)
for i in range(6): add(27.5+i,pluck(72,.4,8)+pluck(79,.4,8),.32)      # nedtælling
for i in range(3): add(33.5+i*1.7,bell(55),.3)                        # rådhusklokken
t=tt(4.5); cheer=lp(rng.normal(size=len(t)),1500)*np.minimum(1,t/.1)*np.exp(-.9*t)*(1+.4*np.sin(2*np.pi*5*t)); add(33.5,cheer,.13)
add(41.4,lp(rng.normal(size=int(.6*R)),900)*np.sin(np.pi*np.arange(int(.6*R))/(.6*R))**2,.22)  # suk
add(44.7,np.sin(2*np.pi*(300*tt(.25)+1400*tt(.25)**2))*np.exp(-8*tt(.25)),.25)                 # op!
add(61.25,pluck(96,.8,5)+pluck(103,.8,6),.3)  # skål
e=np.ones(N); k=int(.5*R); e[-k:]=np.linspace(1,0,k); out=np.tanh(out*1.25)*e; out*=.89/abs(out).max()
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((out*32767).astype('<i2').tobytes())
